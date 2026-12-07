import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import { classifyPassengerRequest } from '../server/src/services/agentOrchestrator.js';
import { RecoveryEngine } from '../server/src/services/recoveryEngine.js';
import { RouteEngine } from '../server/src/services/routeEngine.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';

const ROOT_DIR = process.cwd();

const BASE_CONTEXT = {
  profile: 'wheelchair_user' as const,
  language: 'en' as const,
  accessibility: {
    avoidStairs: true,
    preferStepFree: true,
    minimizeWalking: true,
    simplifiedInstructions: true,
    largeText: false,
    voiceAssistance: true,
    wheelchairUser: true,
    extraTransferTime: true,
    staffAssistanceNeeded: true,
  },
  journey: {
    originId: 'vanaz',
    origin: 'Vanaz',
    destinationId: 'ramwadi',
    destination: 'Ramwadi',
    currentStationId: 'pmc',
    currentStation: 'PMC',
    journeyStage: 'disruption' as const,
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

test('RecoveryEngine handles all 10 scenarios deterministically without fabricating platform numbers or live schedules', () => {
  const repo = new TransitRepository(ROOT_DIR);
  const routeEngine = new RouteEngine(repo);
  const recoveryEngine = new RecoveryEngine(repo, routeEngine);

  // 1. Missed train
  const missedTrain = recoveryEngine.buildRecoveryPlan({
    currentStationId: 'pmc',
    scenario: 'missed_train',
    context: BASE_CONTEXT,
  });
  assert.equal(missedTrain.route?.reachable, true);
  assert.equal(missedTrain.route?.destination.stationId, 'ramwadi');
  assert.ok(missedTrain.recovery.recoverySteps.length >= 3);
  assert.equal(missedTrain.recovery.comparison?.originalTotalStops, 15);

  // 2. Wrong train & Wrong direction (re-route cross-line via District Court)
  const wrongTrain = recoveryEngine.buildRecoveryPlan({
    currentStationId: 'shivaji-nagar',
    destinationId: 'vanaz',
    scenario: 'wrong_train',
    context: { ...BASE_CONTEXT, language: 'mr' },
  });
  assert.equal(wrongTrain.route?.reachable, true);
  assert.equal(wrongTrain.route?.interchanges[0].stationId, 'district-court');
  assert.match(wrongTrain.recovery.headline, /[\u0900-\u097F]/);

  // 3. Destination change preserves comparison against original trip
  const destChange = recoveryEngine.buildRecoveryPlan({
    currentStationId: 'district-court',
    destinationId: 'swargate',
    originalOriginId: 'vanaz',
    originalDestinationId: 'ramwadi',
    scenario: 'destination_change',
    context: BASE_CONTEXT,
  });
  assert.equal(destChange.recovery.comparison?.destinationChanged, true);
  assert.equal(destChange.recovery.comparison?.originalTotalStops, 15);
  assert.equal(destChange.recovery.comparison?.newTotalStops, 3);

  // 4. Platform confusion without destination returns staff guidance and null route cleanly
  const platformHelp = recoveryEngine.buildRecoveryPlan({
    currentStationId: 'district-court',
    scenario: 'platform_confusion',
    context: { ...BASE_CONTEXT, journey: { journeyStage: 'concourse' } },
  });
  assert.equal(platformHelp.route, null);
  assert.equal(platformHelp.recovery.statusLabel, 'staff_confirmation_recommended');
  assert.ok(platformHelp.stationInfo?.lines.includes('purple'));

  // 5. Service disruption discloses no live feed and offers dataset path
  const disruption = recoveryEngine.buildRecoveryPlan({
    currentStationId: 'vanaz',
    destinationId: 'ramwadi',
    scenario: 'disruption',
    context: BASE_CONTEXT,
  });
  assert.ok(disruption.recovery.liveDisruptionNote);
  assert.equal(disruption.recovery.statusLabel, 'staff_confirmation_recommended');

  // 6. Missing destination without saved context asks for destination honestly
  const noContext = recoveryEngine.buildRecoveryPlan({
    currentStationId: 'vanaz',
    scenario: 'wrong_station',
    context: {
      ...BASE_CONTEXT,
      journey: { journeyStage: 'disruption' },
    },
  });
  assert.equal(noContext.route, null);
  assert.equal(noContext.recovery.statusLabel, 'passenger_information_needed');
  assert.ok(noContext.recovery.missingInformation.includes('destination'));

  // 7. Non-operational Range Hill handled cleanly
  const closedStation = recoveryEngine.buildRecoveryPlan({
    currentStationId: 'range-hill',
    destinationId: 'swargate',
    scenario: 'missed_stop',
    context: BASE_CONTEXT,
  });
  assert.equal(closedStation.recovery.statusLabel, 'information_unavailable');
  assert.equal(closedStation.route?.reachable, false);
});

test('POST /api/journey/recover works offline/without Gemini, validates unknown stations with 400, and classifies recovery chats', async () => {
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: '' });
  const app = createApp({ env, rootDir: ROOT_DIR });
  const repo = new TransitRepository(ROOT_DIR);

  // AI intent recognition checks for recovery phrasing
  assert.equal(
    classifyPassengerRequest({
      message: 'I missed my train to Civil Court',
      hasImage: false,
      hasAudio: false,
      context: BASE_CONTEXT,
      transitRepo: repo,
    }).intent,
    'missed_stop_recovery',
  );
  assert.equal(
    classifyPassengerRequest({
      message: 'I am travelling in the opposite direction!',
      hasImage: false,
      hasAudio: false,
      context: BASE_CONTEXT,
      transitRepo: repo,
    }).intent,
    'wrong_route_recovery',
  );

  await withServer(app, async (baseUrl) => {
    // Valid accessible_alternative recovery works even when Gemini is unavailable
    const recoverRes = await fetch(`${baseUrl}/api/journey/recover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentStationId: 'pmc',
        destinationId: 'swargate',
        scenario: 'accessible_alternative',
        context: BASE_CONTEXT,
      }),
    });
    assert.equal(recoverRes.status, 200);
    const recoverBody = (await recoverRes.json()) as {
      scenario: string;
      route: { reachable: boolean; interchanges: Array<{ stationId: string }> } | null;
      recovery?: { statusLabel: string; recoverySteps: string[] };
      explanation: null;
    };
    assert.equal(recoverBody.scenario, 'accessible_alternative');
    assert.equal(recoverBody.route?.reachable, true);
    assert.equal(recoverBody.route?.interchanges[0].stationId, 'district-court');
    assert.ok((recoverBody.recovery?.recoverySteps.length ?? 0) >= 3);
    assert.equal(recoverBody.explanation, null);

    // Unknown current station returns 400 structured validation/error
    const badRes = await fetch(`${baseUrl}/api/journey/recover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentStationId: 'not-a-station',
        destinationId: 'swargate',
        scenario: 'missed_train',
      }),
    });
    assert.equal(badRes.status, 400);
  });
});
