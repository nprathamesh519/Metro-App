import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import {
  DEFAULT_PASSENGER_PREFERENCES,
  PROFILE_SUGGESTED_DEFAULTS,
} from '../shared/preferences.js';
import { passengerMobilityContextSchema } from '../shared/aiSchemas.js';
import { classifyPassengerRequest } from '../server/src/services/agentOrchestrator.js';
import {
  type GeminiModelClient,
  GoogleGeminiService,
} from '../server/src/services/geminiService.js';
import { RouteEngine } from '../server/src/services/routeEngine.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';
import { TransitToolExecutor } from '../server/src/services/transitTools.js';

const ROOT_DIR = process.cwd();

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

test('Extended accessibility preferences defaults, profile presets, and backward-compatible Zod schema validate cleanly', () => {
  assert.equal(DEFAULT_PASSENGER_PREFERENCES.highContrast, false);
  assert.equal(DEFAULT_PASSENGER_PREFERENCES.speechRate, 'normal');
  assert.equal(PROFILE_SUGGESTED_DEFAULTS.wheelchair_user.wheelchairUser, true);
  assert.equal(PROFILE_SUGGESTED_DEFAULTS.wheelchair_user.extraTransferTime, true);
  assert.equal(PROFILE_SUGGESTED_DEFAULTS.senior_citizen.speechRate, 'slow');

  // Legacy 6-flag payload still validates and receives safe defaults
  const legacyParsed = passengerMobilityContextSchema.parse({
    profile: 'wheelchair_user',
    language: 'en',
    accessibility: {
      avoidStairs: true,
      preferStepFree: true,
      minimizeWalking: true,
      simplifiedInstructions: false,
      largeText: false,
      voiceAssistance: false,
    },
    journey: { journeyStage: 'pre_trip' },
  });
  assert.equal(legacyParsed.accessibility.highContrast, false);
  assert.equal(legacyParsed.accessibility.speechRate, 'normal');

  // Full advanced accessibility payload validates
  const fullParsed = passengerMobilityContextSchema.parse({
    profile: 'wheelchair_user',
    language: 'mr',
    accessibility: {
      avoidStairs: true,
      preferStepFree: true,
      minimizeWalking: true,
      simplifiedInstructions: true,
      largeText: true,
      voiceAssistance: true,
      wheelchairUser: true,
      extraTransferTime: true,
      staffAssistanceNeeded: true,
      highContrast: true,
      screenReaderFriendly: true,
      hearingImpaired: true,
      visualAlerts: true,
      speechRate: 'slow',
    },
    journey: { originId: 'vanaz', destinationId: 'ramwadi', journeyStage: 'concourse' },
  });
  assert.equal(fullParsed.accessibility.highContrast, true);
  assert.equal(fullParsed.accessibility.speechRate, 'slow');
});

test('RouteEngine & POST /api/journey/plan evaluate accessibility honestly, build en/mr/hi simple steps, and never fabricate unavailable metrics', async () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);

  const route = engine.calculateRoute('vanaz', 'swargate', {
    avoidStairs: true,
    preferStepFree: true,
    minimizeWalking: true,
    wheelchairUser: true,
    extraTransferTime: true,
    staffAssistanceNeeded: true,
  });

  assert.equal(route.reachable, true);
  assert.equal(route.walkingDistanceMeters, null);
  assert.equal(route.travelTimeMinutes, null);
  assert.equal(route.accessibilityAssessment.preferenceApplied, true);
  assert.equal(route.accessibilityAssessment.liveStatusConfirmationRequired, true);
  assert.ok((route.accessibilityAssessment.confirmedFeatures?.length ?? 0) >= 1);
  assert.ok((route.accessibilityAssessment.unavailableData?.length ?? 0) >= 2);
  assert.ok(
    route.accessibilityAssessment.staffConfirmationItems?.some((item) =>
      /District Court/i.test(item),
    ),
  );
  assert.ok(
    route.accessibilityAssessment.staffConfirmationItems?.some((item) => /extra transfer/i.test(item)),
  );
  assert.ok((route.simpleSteps?.en.length ?? 0) >= 3);
  assert.ok((route.simpleSteps?.mr.length ?? 0) >= 3);
  assert.ok((route.simpleSteps?.hi.length ?? 0) >= 3);

  // Non-operational Range Hill reports unavailable accessibility
  const closedRoute = engine.calculateRoute('range-hill', 'swargate', { wheelchairUser: true });
  assert.equal(closedRoute.reachable, false);
  assert.equal(closedRoute.accessibilityAssessment.documentedStepFreeSupport, 'unavailable');

  // HTTP POST /api/journey/plan passes extended accessibility preferences end-to-end
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: '' });
  const app = createApp({ env, rootDir: ROOT_DIR });
  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/journey/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originId: 'vanaz',
        destinationId: 'ramwadi',
        preferences: {
          avoidStairs: true,
          preferStepFree: true,
          wheelchairUser: true,
          extraTransferTime: true,
          staffAssistanceNeeded: true,
        },
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      route: {
        accessibilityAssessment: {
          staffConfirmationItems?: string[];
          unavailableData?: string[];
        };
        simpleSteps?: { en: string[]; mr: string[]; hi: string[] };
      };
    };
    assert.ok((body.route.accessibilityAssessment.staffConfirmationItems?.length ?? 0) >= 2);
    assert.ok((body.route.simpleSteps?.mr.length ?? 0) >= 3);
  });
});

test('Agentic intent classifier & AI assistant respect accessibility preferences, simple mode, and Gemini-unavailable deterministic fallback', async () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);
  const toolExecutor = new TransitToolExecutor(repo, engine);

  const a11yContext = passengerMobilityContextSchema.parse({
    profile: 'wheelchair_user',
    language: 'mr',
    accessibility: {
      avoidStairs: true,
      preferStepFree: true,
      minimizeWalking: true,
      simplifiedInstructions: true,
      largeText: true,
      voiceAssistance: true,
      wheelchairUser: true,
      extraTransferTime: true,
      staffAssistanceNeeded: true,
      highContrast: true,
      screenReaderFriendly: true,
      hearingImpaired: true,
      visualAlerts: true,
      speechRate: 'slow',
    },
    journey: {
      origin: 'Vanaz',
      destination: 'Swargate',
      currentStation: 'Vanaz',
      journeyStage: 'concourse',
    },
  });

  const stairFreeIntent = classifyPassengerRequest({
    message: 'Find a route without stairs to Swargate',
    hasImage: false,
    hasAudio: false,
    context: a11yContext,
    transitRepo: repo,
  });
  assert.equal(stairFreeIntent.intent, 'route_planning');
  assert.ok(stairFreeIntent.accessibilityRequirements.includes('wheelchairUser'));
  assert.ok(stairFreeIntent.accessibilityRequirements.includes('hearingImpaired'));

  // Simulate Gemini 503 outage -> deterministic accessible route fallback in Marathi still responds cleanly
  const unavailableClient: GeminiModelClient = {
    async generateContent() {
      const err = new Error('Service unavailable') as Error & { status: number };
      err.status = 503;
      throw err;
    },
  };
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-key', GEMINI_MAX_RETRIES: '0' });
  const service = new GoogleGeminiService(env, repo.getVerifiedSourceRefs(), unavailableClient, toolExecutor, repo);
  const app = createApp({ env, rootDir: ROOT_DIR, geminiService: service });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Find a route without stairs from Vanaz to Swargate',
        context: a11yContext,
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      guidance: { language: string; requiresStaffConfirmation: boolean };
      agentResponse: {
        fallbackUsed?: boolean;
        preferencesApplied: string[];
        routeInformation: { origin: { stationId: string }; destination: { stationId: string } } | null;
      };
    };
    assert.equal(body.guidance.language, 'mr');
    assert.equal(body.guidance.requiresStaffConfirmation, true);
    assert.equal(body.agentResponse.fallbackUsed, true);
    assert.ok(body.agentResponse.preferencesApplied.includes('highContrast'));
    assert.equal(body.agentResponse.routeInformation?.origin.stationId, 'vanaz');
    assert.equal(body.agentResponse.routeInformation?.destination.stationId, 'swargate');
  });
});
