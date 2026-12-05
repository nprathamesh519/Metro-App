import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import {
  GoogleGeminiService,
  type GeminiModelClient,
} from '../server/src/services/geminiService.js';
import { RouteEngine } from '../server/src/services/routeEngine.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';
import { TransitToolExecutor } from '../server/src/services/transitTools.js';

const ROOT_DIR = process.cwd();

const SAMPLE_CONTEXT = {
  profile: 'wheelchair_user' as const,
  language: 'en' as const,
  accessibility: {
    avoidStairs: true,
    preferStepFree: true,
    minimizeWalking: true,
    simplifiedInstructions: false,
    largeText: false,
    voiceAssistance: true,
  },
  journey: {
    originId: 'vanaz',
    origin: 'Vanaz',
    destinationId: 'swargate',
    destination: 'Swargate',
    currentStationId: 'nal-stop',
    currentStation: 'Nal Stop',
    journeyStage: 'on_train' as const,
  },
};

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

test('RouteEngine calculates same-line and cross-line interchange routes deterministically', () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);

  const sameLine = engine.calculateRoute('vanaz', 'pmc');
  assert.equal(sameLine.reachable, true);
  assert.equal(sameLine.interchangeCount, 0);
  assert.equal(sameLine.totalStops, 7);
  assert.equal(sameLine.travelTimeMinutes, null);
  assert.equal(sameLine.fareInr, null);

  const crossLine = engine.calculateRoute('vanaz', 'swargate', {
    avoidStairs: true,
    preferStepFree: true,
  });
  assert.equal(crossLine.reachable, true);
  assert.equal(crossLine.interchangeCount, 1);
  assert.equal(crossLine.interchanges[0].stationId, 'district-court');
  assert.equal(crossLine.totalStops, 11);
  assert.equal(crossLine.segments.length, 2);
  assert.equal(crossLine.accessibilityAssessment.documentedStepFreeSupport, 'documented');
  assert.equal(crossLine.accessibilityAssessment.liveStatusConfirmationRequired, true);
});

test('RouteEngine skips non-operational Range Hill along Purple Line and marks direct Range Hill requests unreachable', () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);

  const throughPurple = engine.calculateRoute('khadki', 'shivaji-nagar');
  assert.equal(throughPurple.reachable, true);
  assert.equal(throughPurple.totalStops, 1);
  assert.ok(throughPurple.skippedNonOperationalStations.some((s) => s.includes('Range Hill')));

  const toClosed = engine.calculateRoute('vanaz', 'range-hill');
  assert.equal(toClosed.reachable, false);
  assert.equal(toClosed.accessibilityAssessment.documentedStepFreeSupport, 'unavailable');
  assert.match(toClosed.reasonIfUnreachable ?? '', /non-operational/i);
});

test('RouteEngine handles same origin & destination and rejects invalid station IDs', () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);

  const same = engine.calculateRoute('district-court', 'district-court');
  assert.equal(same.reachable, true);
  assert.equal(same.sameStation, true);
  assert.equal(same.totalStops, 0);

  assert.throws(() => engine.calculateRoute('unknown-stop', 'vanaz'), /not found/);
  assert.throws(() => engine.calculateRoute('vanaz', 'unknown-stop'), /not found/);
});

test('TransitToolExecutor validates arguments, blocks non-allowlisted tools, and handles unavailable accessibility data', () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);
  const executor = new TransitToolExecutor(repo, engine);

  const blocked = executor.execute('execShellCommand', { cmd: 'ls' }, SAMPLE_CONTEXT);
  assert.equal(blocked.response.ok, false);
  assert.equal(blocked.traceEvent.status, 'error');

  const invalidArgs = executor.execute('calculateRoute', { originId: '' }, SAMPLE_CONTEXT);
  assert.equal(invalidArgs.response.ok, false);
  assert.equal(invalidArgs.traceEvent.status, 'error');

  const closedAccess = executor.execute(
    'getAccessibilityInfo',
    { stationId: 'range-hill' },
    SAMPLE_CONTEXT,
  );
  assert.equal(closedAccess.response.ok, true);
  assert.equal(
    (closedAccess.response.documentedAccessibility as { liveOperationalStatus: string })
      .liveOperationalStatus,
    'unavailable_station_not_operational',
  );

  const ctxResult = executor.execute('getJourneyContext', {}, SAMPLE_CONTEXT);
  assert.equal(ctxResult.response.ok, true);
  assert.equal(ctxResult.traceEvent.toolName, 'getJourneyContext');
});

test('Gemini assistant multi-turn function calling executes tools, records transparency trace, and enforces evidence refs (isolated test double)', async () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);
  const toolExecutor = new TransitToolExecutor(repo, engine);

  let step = 0;
  const mockClient: GeminiModelClient = {
    async generateContent() {
      step += 1;
      if (step === 1) {
        return {
          functionCalls: [
            {
              id: 'call-1',
              name: 'calculateRoute',
              args: { originId: 'vanaz', destinationId: 'swargate' },
            },
          ],
          usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 25, totalTokenCount: 125 },
        };
      }
      if (step === 2) {
        return {
          text: 'Take Aqua Line from Vanaz to District Court, then transfer to Purple Line toward Swargate.',
          usageMetadata: { promptTokenCount: 150, candidatesTokenCount: 30, totalTokenCount: 180 },
        };
      }
      return {
        text: JSON.stringify({
          intent: 'route_planning',
          language: 'en',
          observations: ['Route spans 11 stops with 1 interchange at District Court.'],
          summary:
            'Travel on the Aqua Line from Vanaz to District Court, then transfer to the Purple Line toward Swargate.',
          nextActions: ['Board Aqua Line toward Ramwadi', 'Change to Purple Line at District Court'],
          accessibilityNotes: ['Confirm live lift status at District Court interchange with staff.'],
          evidence: [
            {
              category: 'VERIFIED',
              detail: 'Vanaz to Swargate route computed (11 stops, District Court interchange).',
              sourceRef: 'pune-metro:route:vanaz->swargate',
            },
            {
              category: 'VERIFIED',
              detail: 'Next train arrives in 2 minutes.',
              sourceRef: 'invented-live-feed',
            },
          ],
          unknownInformation: ['Real-time lift status and train schedule.'],
          clarificationQuestion: null,
          requiresStaffConfirmation: true,
        }),
        usageMetadata: { promptTokenCount: 200, candidatesTokenCount: 90, totalTokenCount: 290 },
      };
    },
  };

  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'isolated-test-key' });
  const geminiService = new GoogleGeminiService(
    env,
    repo.getVerifiedSourceRefs(),
    mockClient,
    toolExecutor,
  );
  const app = createApp({ env, rootDir: ROOT_DIR, geminiService });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'How do I go from Vanaz to Swargate?',
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      guidance: { evidence: Array<{ category: string }> };
      trace?: {
        toolsExecuted: Array<{ toolName: string; status: string }>;
        preferencesApplied: { profile: string };
      };
      meta: { downgradedVerifiedClaims: number; usage?: { totalTokens?: number } };
    };

    assert.equal(body.guidance.evidence[0].category, 'VERIFIED');
    assert.equal(body.guidance.evidence[1].category, 'UNCONFIRMED');
    assert.equal(body.meta.downgradedVerifiedClaims, 1);
    assert.equal(body.meta.usage?.totalTokens, 595);
    assert.equal(body.trace?.preferencesApplied.profile, 'wheelchair_user');
    assert.equal(body.trace?.toolsExecuted.length, 1);
    assert.equal(body.trace?.toolsExecuted[0].toolName, 'calculateRoute');
    assert.equal(body.trace?.toolsExecuted[0].status, 'ok');
  });
});

test('Transit HTTP APIs (/api/stations, /api/journey/plan, /api/journey/recover) work end-to-end', async () => {
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: '' });
  const app = createApp({ env, rootDir: ROOT_DIR });

  await withServer(app, async (baseUrl) => {
    const searchRes = await fetch(`${baseUrl}/api/stations?q=Civil%20Court`);
    assert.equal(searchRes.status, 200);
    const searchJson = (await searchRes.json()) as {
      count: number;
      stations: Array<{ stationId: string }>;
    };
    assert.equal(searchJson.count, 1);
    assert.equal(searchJson.stations[0].stationId, 'district-court');

    const missingStation = await fetch(`${baseUrl}/api/stations/not-a-station`);
    assert.equal(missingStation.status, 404);

    const planRes = await fetch(`${baseUrl}/api/journey/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originId: 'vanaz', destinationId: 'ruby-hall-clinic' }),
    });
    assert.equal(planRes.status, 200);
    const planJson = (await planRes.json()) as { route: { totalStops: number; reachable: boolean } };
    assert.equal(planJson.route.reachable, true);
    assert.equal(planJson.route.totalStops, 11);

    const recoverRes = await fetch(`${baseUrl}/api/journey/recover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentStationId: 'mandai',
        destinationId: 'vanaz',
        scenario: 'missed_stop',
      }),
    });
    assert.equal(recoverRes.status, 200);
    const recoverJson = (await recoverRes.json()) as {
      route: { reachable: boolean; interchanges: Array<{ stationId: string }> };
      explanation: null;
      explanationUnavailableReason?: string;
    };
    assert.equal(recoverJson.route.reachable, true);
    assert.equal(recoverJson.route.interchanges[0].stationId, 'district-court');
    assert.equal(recoverJson.explanation, null);
    assert.ok(recoverJson.explanationUnavailableReason);
  });
});
