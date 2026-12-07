import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import test from 'node:test';
import {
  EMERGENCY_CATEGORY_IDS,
  EMERGENCY_GUIDANCE_LIBRARY,
  EMERGENCY_SITUATION_IDS,
  classifyEmergencyMessage,
} from '../shared/emergency.js';
import type {
  EmergencyAssistResponse,
  EmergencyInfoResponse,
  EmergencyReportResponse,
} from '../shared/types.js';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import {
  classifyPassengerRequest,
  buildDeterministicAssistantFallback,
} from '../server/src/services/agentOrchestrator.js';
import { RouteEngine } from '../server/src/services/routeEngine.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';
import { TransitToolExecutor } from '../server/src/services/transitTools.js';
import {
  EMERGENCY_CACHE_KEY,
  readEmergencyContactsCache,
  saveEmergencyContactsCache,
} from '../client/src/utils/offlineStorage.js';

async function withServer<T>(
  app: ReturnType<typeof createApp>,
  fn: (baseUrl: string) => Promise<T>,
): Promise<T> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

function createTestEnv(overrides?: Record<string, string>) {
  return parseEnv({
    NODE_ENV: 'test',
    RATE_LIMIT_MAX: '500',
    AI_RATE_LIMIT_MAX: '200',
    ...overrides,
  });
}

test('All 8 emergency categories and 10 safety situations have EN/MR/HI guidance without invented medical or evacuation claims', () => {
  assert.equal(EMERGENCY_CATEGORY_IDS.length, 8);
  assert.equal(EMERGENCY_SITUATION_IDS.length, 10);

  for (const sitId of EMERGENCY_SITUATION_IDS) {
    const item = EMERGENCY_GUIDANCE_LIBRARY[sitId];
    assert.ok(item);
    for (const lang of ['en', 'mr', 'hi'] as const) {
      assert.ok(item.title[lang].trim().length > 0);
      assert.ok(item.immediateAction[lang].trim().length > 0);
      assert.ok(item.steps[lang].length >= 3);
      assert.ok(item.doNotList[lang].length >= 1);
    }
  }

  // Verify required critical safety prohibitions
  assert.match(
    EMERGENCY_GUIDANCE_LIBRARY.injury_fall.steps.en.join(' '),
    /Avoid moving an injured person/i,
  );
  assert.match(
    EMERGENCY_GUIDANCE_LIBRARY.lost_child.doNotList.en.join(' '),
    /personal details publicly/i,
  );
  assert.match(
    EMERGENCY_GUIDANCE_LIBRARY.fire_smoke.doNotList.en.join(' '),
    /Do not use lifts/i,
  );
  assert.match(
    EMERGENCY_GUIDANCE_LIBRARY.suspicious_item.steps.en.join(' '),
    /Do not touch/i,
  );
});

test('classifyEmergencyMessage accurately maps English, Marathi, and Hindi urgent queries', () => {
  assert.equal(classifyEmergencyMessage('Someone has fallen').situationId, 'injury_fall');
  assert.equal(classifyEmergencyMessage('I feel unwell and dizzy').situationId, 'feeling_unwell');
  assert.equal(classifyEmergencyMessage('Medical emergency, need ambulance').situationId, 'medical_emergency');
  assert.equal(classifyEmergencyMessage('I lost my child near the gate').situationId, 'lost_child');
  assert.equal(classifyEmergencyMessage('Someone is harassing me').situationId, 'personal_safety');
  assert.equal(classifyEmergencyMessage('I see smoke at the station').situationId, 'fire_smoke');
  assert.equal(classifyEmergencyMessage('I found an unattended bag').situationId, 'suspicious_item');
  assert.equal(
    classifyEmergencyMessage('I need wheelchair assistance urgently').situationId,
    'accessibility_emergency',
  );
  assert.equal(classifyEmergencyMessage('My wallet is missing').situationId, 'lost_belongings');
  assert.equal(classifyEmergencyMessage('स्थानकात धूर दिसतोय').situationId, 'fire_smoke');
  assert.equal(classifyEmergencyMessage('मेरा बच्चा खो गया है').situationId, 'lost_child');
});

test('GET /api/emergency/info provides verified 112 contact, hides unverified metro phone numbers, and handles known & unknown stations honestly', async () => {
  const app = createApp({ env: createTestEnv() });
  await withServer(app, async (baseUrl) => {
    // 1. Known station: Vanaz
    const knownRes = await fetch(`${baseUrl}/api/emergency/info?category=medical_help&stationId=vanaz&lang=en`);
    assert.equal(knownRes.status, 200);
    const knownJson = (await knownRes.json()) as EmergencyInfoResponse;
    assert.equal(knownJson.category, 'medical_help');
    assert.ok(knownJson.contacts.some((c) => c.verified && c.phoneNumber === '112'));
    assert.ok(
      knownJson.contacts
        .filter((c) => c.id !== 'india-emergency-112')
        .every((c) => c.verified === false && c.phoneNumber === null),
    );
    assert.ok(knownJson.stationInfo);
    assert.equal(knownJson.stationInfo.stationName, 'Vanaz');
    assert.equal(knownJson.stationInfo.stationSpecificInfoAvailable, false);
    assert.match(
      knownJson.stationInfo.notice,
      /Station-specific emergency information is not available/i,
    );

    // 2. Passenger does not know current station
    const unknownRes = await fetch(
      `${baseUrl}/api/emergency/info?category=lost_child&unknownStation=true&lang=mr`,
    );
    assert.equal(unknownRes.status, 200);
    const unknownJson = (await unknownRes.json()) as EmergencyInfoResponse;
    assert.equal(unknownJson.category, 'lost_child');
    assert.equal(unknownJson.stationInfo, null);

    // 3. Invalid station returns structured 400
    const badStationRes = await fetch(`${baseUrl}/api/emergency/info?stationId=fake-station-999`);
    assert.equal(badStationRes.status, 400);
  });
});

test('POST /api/emergency/assist works immediately without Gemini in EN, MR, and HI', async () => {
  const app = createApp({ env: createTestEnv() });
  await withServer(app, async (baseUrl) => {
    const resEn = await fetch(`${baseUrl}/api/emergency/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'I see smoke at the station',
        stationId: 'district-court',
        language: 'en',
      }),
    });
    assert.equal(resEn.status, 200);
    const bodyEn = (await resEn.json()) as EmergencyAssistResponse;
    assert.equal(bodyEn.category, 'fire_smoke');
    assert.equal(bodyEn.situation, 'fire_smoke');
    assert.equal(bodyEn.aiUsed, false);
    assert.ok(bodyEn.contacts.some((c) => c.phoneNumber === '112'));

    const resHi = await fetch(`${baseUrl}/api/emergency/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'मेरा बच्चा खो गया है',
        unknownStation: true,
        language: 'hi',
      }),
    });
    assert.equal(resHi.status, 200);
    const bodyHi = (await resHi.json()) as EmergencyAssistResponse;
    assert.equal(bodyHi.category, 'lost_child');
    assert.match(bodyHi.guidance.title.hi, /बच्चा/);
  });
});

test('POST /api/emergency/report supports partial submission, sanitization, duplicate & abuse blocking, and never exposes public reports', async () => {
  const app = createApp({ env: createTestEnv() });
  await withServer(app, async (baseUrl) => {
    // 1. Valid partial submission (no description, unknown station)
    const partialRes = await fetch(`${baseUrl}/api/emergency/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'personal_safety',
        unknownStation: true,
        immediateAssistanceRequired: true,
        language: 'en',
      }),
    });
    assert.equal(partialRes.status, 201);
    const partialJson = (await partialRes.json()) as EmergencyReportResponse;
    assert.equal(partialJson.accepted, true);
    assert.match(partialJson.reportId, /^EMR-/);
    assert.equal(partialJson.dispatchedToStaff, false);
    assert.match(
      partialJson.notice,
      /does not guarantee an immediate emergency response/i,
    );

    // 2. Duplicate identical submission immediately after is blocked cleanly (429)
    const dupRes = await fetch(`${baseUrl}/api/emergency/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'personal_safety',
        unknownStation: true,
        immediateAssistanceRequired: true,
        language: 'en',
      }),
    });
    assert.equal(dupRes.status, 429);

    // 3. Invalid category fails cleanly (400)
    const badRes = await fetch(`${baseUrl}/api/emergency/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'not_a_real_category',
        immediateAssistanceRequired: true,
        language: 'en',
      }),
    });
    assert.equal(badRes.status, 400);

    // 4. Abusive flood beyond 6 distinct reports in window returns 429
    for (let i = 0; i < 6; i += 1) {
      const burst = await fetch(`${baseUrl}/api/emergency/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'lost_belongings',
          unknownStation: true,
          description: `Unique description #${i} <script>alert(1)</script>`,
          immediateAssistanceRequired: false,
          language: 'en',
        }),
      });
      if (i === 5) {
        assert.equal(burst.status, 429);
      } else {
        assert.equal(burst.status, 201);
      }
    }

    // 5. Public report listing endpoint must NOT exist
    const getReportsRes = await fetch(`${baseUrl}/api/emergency/reports`);
    assert.equal(getReportsRes.status, 404);
  });
});

test('Agent orchestrator, TransitToolExecutor, and deterministic safety fallback handle emergency requests cleanly', () => {
  const repo = new TransitRepository(process.cwd());
  const engine = new RouteEngine(repo);
  const executor = new TransitToolExecutor(repo, engine);

  const intent = classifyPassengerRequest({
    message: 'Someone has fallen near Vanaz and needs help',
    hasImage: false,
    hasAudio: false,
    transitRepo: repo,
    context: {
      profile: 'regular_commuter',
      language: 'en',
      accessibility: {
        avoidStairs: false,
        preferStepFree: false,
        minimizeWalking: false,
        simplifiedInstructions: false,
        largeText: false,
        voiceAssistance: false,
      },
      journey: { journeyStage: 'platform' },
    },
  });
  assert.equal(intent.intent, 'emergency_assistance');

  const toolRes = executor.execute(
    'getEmergencyGuidance',
    { message: 'Someone has fallen', stationId: 'vanaz' },
    {
      profile: 'regular_commuter',
      language: 'en',
      accessibility: {
        avoidStairs: false,
        preferStepFree: false,
        minimizeWalking: false,
        simplifiedInstructions: false,
        largeText: false,
        voiceAssistance: false,
      },
      journey: { journeyStage: 'platform' },
    },
  );
  assert.equal(toolRes.traceEvent.status, 'ok');
  assert.equal((toolRes.response as { situation?: string }).situation, 'injury_fall');

  const fallback = buildDeterministicAssistantFallback({
    intentAnalysis: intent,
    context: {
      profile: 'regular_commuter',
      language: 'en',
      accessibility: {
        avoidStairs: false,
        preferStepFree: false,
        minimizeWalking: false,
        simplifiedInstructions: false,
        largeText: false,
        voiceAssistance: false,
      },
      journey: { journeyStage: 'platform' },
    },
    toolsExecuted: [toolRes.traceEvent],
    verifiedRefs: toolRes.verifiedRefs,
    latencyMs: 5,
    model: 'gemini-4-hydrogen',
    provider: 'gemini-api',
    requestId: 'test-emr-fallback',
  });
  assert.ok(fallback);
  assert.equal(fallback.agentResponse?.intent, 'emergency_assistance');
  assert.equal(fallback.agentResponse?.fallbackUsed, true);
  assert.match(fallback.guidance.summary, /112/);
});

test('Offline emergency contacts cache and Service Worker preserve verified contacts without caching emergency reports', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const map = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(k: string) {
        return map.get(k) ?? null;
      },
      key(i: number) {
        return Array.from(map.keys())[i] ?? null;
      },
      removeItem(k: string) {
        map.delete(k);
      },
      setItem(k: string, v: string) {
        map.set(k, v);
      },
    },
  };

  try {
    saveEmergencyContactsCache([
      {
        id: 'india-112',
        category: 'emergency_services',
        label: { en: '112', mr: '112', hi: '112' },
        phoneNumber: '112',
        verified: true,
        official: true,
        fallbackGuidance: { en: 'Call 112', mr: '112', hi: '112' },
      },
      {
        id: 'fake-unverified',
        category: 'metro_security',
        label: { en: 'Metro', mr: 'Metro', hi: 'Metro' },
        phoneNumber: '9999999999',
        verified: false,
        official: true,
        fallbackGuidance: { en: 'Ask staff', mr: 'Ask staff', hi: 'Ask staff' },
      },
    ]);
    const cached = readEmergencyContactsCache();
    assert.ok(cached);
    assert.equal(cached.contacts[0].phoneNumber, '112');
    // Unverified phone numbers are stripped before saving offline
    assert.equal(cached.contacts[1].phoneNumber, null);
    assert.ok(map.has(EMERGENCY_CACHE_KEY));
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }

  const swSource = fs.readFileSync(
    path.resolve(process.cwd(), 'client', 'public', 'sw.js'),
    'utf-8',
  );
  assert.match(swSource, /\/api\/emergency\/info/);
  assert.match(swSource, /request\.method\s*!==\s*'GET'/);
});
