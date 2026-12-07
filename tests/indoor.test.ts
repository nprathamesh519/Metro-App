import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { StationIndoorMap } from '../shared/indoorTypes.js';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import {
  type GeminiModelClient,
  GoogleGeminiService,
} from '../server/src/services/geminiService.js';
import { IndoorMapRepository } from '../server/src/services/indoorMapRepository.js';
import { IndoorNavigationEngine } from '../server/src/services/indoorNavigationEngine.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';

const ROOT_DIR = process.cwd();

/**
 * Isolated test-only multi-floor fixture used ONLY in unit/HTTP tests to verify
 * graph pathfinding, multi-floor lift vs stairs handling, minimizeWalking weights,
 * unverified distances, accessibility failure cases, QR parsing, and Gemini simplification.
 * Production data/indoor-maps.json remains honestly unavailable until verified blueprints exist.
 */
const TEST_MULTI_FLOOR_STATION: StationIndoorMap = {
  stationId: 'district-court',
  stationName: 'District Court',
  lines: ['purple', 'aqua'],
  operationalStatus: 'operational',
  mapAvailability: 'available',
  floors: [
    { floorId: 'G', level: 0, name: 'Ground Entrance' },
    { floorId: 'C', level: 1, name: 'Concourse' },
    { floorId: 'P', level: 2, name: 'Platform Level' },
  ],
  locations: [
    {
      locationId: 'gate-1',
      nodeId: 'n-gate-1',
      name: 'Main Entrance',
      type: 'entrance',
      floorId: 'G',
      isStartSelectable: true,
      isDestinationSelectable: true,
    },
    {
      locationId: 'ticket-1',
      nodeId: 'n-ticket',
      name: 'Ticket Counter',
      type: 'ticket_counter',
      floorId: 'C',
      isStartSelectable: true,
      isDestinationSelectable: true,
    },
    {
      locationId: 'platform-2',
      nodeId: 'n-platform-2',
      name: 'Platform 2',
      type: 'platform',
      floorId: 'P',
      isStartSelectable: true,
      isDestinationSelectable: true,
    },
    {
      locationId: 'stairs-only-mezzanine',
      nodeId: 'n-stairs-only',
      name: 'Stairs-Only Mezzanine',
      type: 'corridor',
      floorId: 'C',
      isStartSelectable: false,
      isDestinationSelectable: true,
    },
    {
      locationId: 'isolated-room',
      nodeId: 'n-isolated',
      name: 'Disconnected Room',
      type: 'help_desk',
      floorId: 'C',
      isStartSelectable: false,
      isDestinationSelectable: true,
    },
  ],
  facilities: [
    {
      facilityId: 'lift',
      name: 'Lift / Elevator',
      type: 'lift',
      floorId: 'G',
      documentedAvailable: true,
      liveOperationalStatus: 'unknown_requires_confirmation',
      note: 'Verify live operation with staff.',
    },
  ],
  navigationNodes: [
    { nodeId: 'n-gate-1', name: 'Main Entrance', type: 'entrance', floorId: 'G', floorLevel: 0, coordinates: { x: 100, y: 220 } },
    { nodeId: 'n-lift-g', name: 'Ground Lift', type: 'lift', floorId: 'G', floorLevel: 0, coordinates: { x: 260, y: 120 } },
    { nodeId: 'n-stairs-g', name: 'Ground Stairs', type: 'stairs', floorId: 'G', floorLevel: 0, coordinates: { x: 260, y: 300 } },
    { nodeId: 'n-lift-c', name: 'Concourse Lift', type: 'lift', floorId: 'C', floorLevel: 1, coordinates: { x: 260, y: 120 } },
    { nodeId: 'n-stairs-c', name: 'Concourse Stairs', type: 'stairs', floorId: 'C', floorLevel: 1, coordinates: { x: 260, y: 300 } },
    { nodeId: 'n-ticket', name: 'Ticket Counter', type: 'ticket_counter', floorId: 'C', floorLevel: 1, coordinates: { x: 440, y: 200 } },
    { nodeId: 'n-lift-c2p', name: 'Platform Access Lift', type: 'lift', floorId: 'C', floorLevel: 1, coordinates: { x: 580, y: 120 } },
    { nodeId: 'n-platform-2', name: 'Platform 2', type: 'platform', floorId: 'P', floorLevel: 2, coordinates: { x: 580, y: 120 } },
    { nodeId: 'n-stairs-only', name: 'Stairs-Only Mezzanine', type: 'corridor', floorId: 'C', floorLevel: 1, coordinates: { x: 640, y: 340 } },
    { nodeId: 'n-isolated', name: 'Disconnected Room', type: 'help_desk', floorId: 'C', floorLevel: 1, coordinates: { x: 700, y: 80 } },
  ],
  navigationEdges: [
    // Step-free longer path via lift
    { fromNodeId: 'n-gate-1', toNodeId: 'n-lift-g', connectionType: 'walkway', distanceMeters: 25, stepFreeStatus: 'step_free', verificationStatus: 'verified', bidirectional: true },
    { fromNodeId: 'n-lift-g', toNodeId: 'n-lift-c', connectionType: 'lift', distanceMeters: 5, stepFreeStatus: 'step_free', verificationStatus: 'verified', bidirectional: true },
    { fromNodeId: 'n-lift-c', toNodeId: 'n-ticket', connectionType: 'corridor', distanceMeters: 20, stepFreeStatus: 'step_free', verificationStatus: 'verified', bidirectional: true },
    // Shorter stairs path from Gate 1 to Ticket Counter
    { fromNodeId: 'n-gate-1', toNodeId: 'n-stairs-g', connectionType: 'walkway', distanceMeters: 10, stepFreeStatus: 'step_free', verificationStatus: 'verified', bidirectional: true },
    { fromNodeId: 'n-stairs-g', toNodeId: 'n-stairs-c', connectionType: 'stairs', distanceMeters: 6, stepFreeStatus: 'not_step_free', verificationStatus: 'verified', bidirectional: true },
    { fromNodeId: 'n-stairs-c', toNodeId: 'n-ticket', connectionType: 'corridor', distanceMeters: 10, stepFreeStatus: 'step_free', verificationStatus: 'verified', bidirectional: true },
    // Concourse to Platform 2 via Lift (with one unverified distance to test null propagation!)
    { fromNodeId: 'n-ticket', toNodeId: 'n-lift-c2p', connectionType: 'corridor', distanceMeters: 15, stepFreeStatus: 'step_free', verificationStatus: 'verified', bidirectional: true },
    { fromNodeId: 'n-lift-c2p', toNodeId: 'n-platform-2', connectionType: 'lift', distanceMeters: null, stepFreeStatus: 'step_free', verificationStatus: 'verified', bidirectional: true },
    // Stairs-only area (unusable when avoidStairs=true)
    { fromNodeId: 'n-ticket', toNodeId: 'n-stairs-only', connectionType: 'stairs', distanceMeters: 12, stepFreeStatus: 'not_step_free', verificationStatus: 'verified', bidirectional: true },
  ],
  qrStartPoints: [
    { qrCode: 'QR-DC-GATE1', locationId: 'gate-1', nodeId: 'n-gate-1' },
  ],
  accessibilityProperties: {
    liftsDocumented: true,
    rampsDocumented: true,
    tactilePathwaysDocumented: true,
    accessibleRestroomsDocumented: true,
    audioAnnouncementsDocumented: true,
    liveLiftStatus: 'unknown_requires_confirmation',
    note: 'Live lift status requires confirmation from station staff.',
  },
  sourceReference: 'pune-metro:station:district-court',
  sourceUrl: 'https://www.punemetrorail.org',
  verificationDate: '2026-12-05',
};

const CLOSED_TEST_STATION: StationIndoorMap = {
  ...TEST_MULTI_FLOOR_STATION,
  stationId: 'range-hill',
  stationName: 'Range Hill',
  operationalStatus: 'non_operational',
  mapAvailability: 'unavailable',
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

test('Production indoor-maps dataset reports all 29 Pune Metro stations honestly as unavailable maps', async () => {
  const env = parseEnv({ NODE_ENV: 'test' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/indoor/stations`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      count: number;
      availableMapCount: number;
      stations: Array<{ stationId: string; mapAvailability: string; operationalStatus: string }>;
    };
    assert.equal(body.count, 29);
    assert.equal(body.availableMapCount, 0);
    assert.equal(
      body.stations.find((s) => s.stationId === 'range-hill')?.operationalStatus,
      'non_operational',
    );

    const routeRes = await fetch(`${baseUrl}/api/indoor/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'district-court',
        startLocationId: 'gate-1',
        destinationLocationId: 'platform-2',
      }),
    });
    assert.equal(routeRes.status, 409);
    const err = (await routeRes.json()) as { error: { code: string } };
    assert.equal(err.error.code, 'INDOOR_MAP_UNAVAILABLE');

    const facRes = await fetch(`${baseUrl}/api/indoor/facilities/district-court`);
    assert.equal(facRes.status, 200);
    const fac = (await facRes.json()) as {
      liveConfirmationRequired: boolean;
      facilities: Array<{ facilityId: string }>;
    };
    assert.equal(fac.liveConfirmationRequired, true);
    assert.ok(fac.facilities.length >= 5);
  });
});

test('IndoorNavigationEngine computes multi-floor routes, obeys accessibility preferences, and generates en/mr/hi steps', () => {
  const transitRepo = new TransitRepository(ROOT_DIR);
  const indoorRepo = new IndoorMapRepository(transitRepo, ROOT_DIR, [
    TEST_MULTI_FLOOR_STATION,
    CLOSED_TEST_STATION,
  ]);
  const engine = new IndoorNavigationEngine(indoorRepo);

  // Minimize walking WITHOUT avoiding stairs picks shorter stairs route (26 m vs 50 m)
  const fastRoute = engine.calculateIndoorRoute({
    stationId: 'district-court',
    startLocationId: 'gate-1',
    destinationLocationId: 'ticket-1',
    language: 'en',
    preferences: { avoidStairs: false, preferStepFree: false, minimizeWalking: true },
  });
  assert.equal(fastRoute.reachable, true);
  assert.equal(fastRoute.totalDistanceMeters, 26);
  assert.equal(fastRoute.accessibilityUsed.stepFreeVerified, false);

  // With avoidStairs + preferStepFree, skips stairs and takes Lift across 3 floors (G -> C -> P)
  const accessibleMultiFloor = engine.calculateIndoorRoute({
    stationId: 'district-court',
    startLocationId: 'gate-1',
    destinationLocationId: 'platform-2',
    language: 'mr',
    preferences: { avoidStairs: true, preferStepFree: true, minimizeWalking: true },
  });
  assert.equal(accessibleMultiFloor.reachable, true);
  assert.deepEqual(accessibleMultiFloor.floorsTraversed, ['G', 'C', 'P']);
  assert.equal(accessibleMultiFloor.accessibilityUsed.stepFreeVerified, true);
  assert.equal(accessibleMultiFloor.accessibilityUsed.liveConfirmationRequired, true);
  // One edge had distanceMeters: null -> totalDistanceMeters MUST be null rather than fabricated!
  assert.equal(accessibleMultiFloor.totalDistanceMeters, null);
  assert.equal(accessibleMultiFloor.pathNodeIds.includes('n-stairs-g'), false);
  assert.match(accessibleMultiFloor.steps[0].description, /[\u0900-\u097F]/);
  assert.ok(
    accessibleMultiFloor.steps.some((s) => s.accessibilityNote && /[\u0900-\u097F]/.test(s.accessibilityNote)),
  );

  // Hindi localized steps
  const hiRoute = engine.calculateIndoorRoute({
    stationId: 'district-court',
    startLocationId: 'gate-1',
    destinationLocationId: 'ticket-1',
    language: 'hi',
    preferences: { avoidStairs: true },
  });
  assert.match(hiRoute.steps[0].description, /[\u0900-\u097F]/);
});

test('Indoor endpoints reject invalid station, non-operational station, inaccessible path, disconnected nodes, and bad QR codes', async () => {
  const fakeClient: GeminiModelClient = {
    async generateContent() {
      return {
        text: JSON.stringify({
          intent: 'accessibility_guidance',
          language: 'en',
          observations: ['Verified lift path from Main Entrance to Platform 2.'],
          summary: 'Take the lift from Ground Entrance to Concourse and then to Platform 2.',
          nextActions: ['Ask station staff to confirm the lift is operating.'],
          accessibilityNotes: ['Step-free route verified without stairs.'],
          evidence: [
            {
              category: 'VERIFIED',
              detail: 'Verified District Court station reference.',
              sourceRef: 'pune-metro:station:district-court',
            },
          ],
          unknownInformation: ['Live lift working status.'],
          clarificationQuestion: null,
          requiresStaffConfirmation: true,
        }),
      };
    },
  };

  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-placeholder' });
  const transitRepo = new TransitRepository(ROOT_DIR);
  const verifiedRefs = transitRepo.getVerifiedSourceRefs();
  const geminiService = new GoogleGeminiService(env, verifiedRefs, fakeClient);
  const app = createApp({
    env,
    geminiService,
    indoorMapsOverride: [TEST_MULTI_FLOOR_STATION, CLOSED_TEST_STATION],
  });

  await withServer(app, async (baseUrl) => {
    // Unknown station -> 404
    const missingStation = await fetch(`${baseUrl}/api/indoor/stations/invalid-station-id/map`);
    assert.equal(missingStation.status, 404);

    // Non-operational station -> 400
    const closedRes = await fetch(`${baseUrl}/api/indoor/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'range-hill',
        startLocationId: 'gate-1',
        destinationLocationId: 'platform-2',
      }),
    });
    assert.equal(closedRes.status, 400);

    // Invalid location -> 400
    const badLoc = await fetch(`${baseUrl}/api/indoor/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'district-court',
        startLocationId: 'nonexistent-gate',
        destinationLocationId: 'platform-2',
      }),
    });
    assert.equal(badLoc.status, 400);

    // Stairs-only area with avoidStairs=true -> 422 ACCESSIBILITY_ROUTE_UNAVAILABLE
    const blockedAcc = await fetch(`${baseUrl}/api/indoor/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'district-court',
        startLocationId: 'gate-1',
        destinationLocationId: 'stairs-only-mezzanine',
        preferences: { avoidStairs: true },
      }),
    });
    assert.equal(blockedAcc.status, 422);
    const blockedBody = (await blockedAcc.json()) as { error: { code: string } };
    assert.equal(blockedBody.error.code, 'ACCESSIBILITY_ROUTE_UNAVAILABLE');

    // Disconnected location -> 422 INDOOR_ROUTE_NOT_FOUND
    const unreachable = await fetch(`${baseUrl}/api/indoor/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'district-court',
        startLocationId: 'gate-1',
        destinationLocationId: 'isolated-room',
      }),
    });
    assert.equal(unreachable.status, 422);
    const unreachableBody = (await unreachable.json()) as { error: { code: string } };
    assert.equal(unreachableBody.error.code, 'INDOOR_ROUTE_NOT_FOUND');

    // Valid QR code formats
    const goodQr = await fetch(`${baseUrl}/api/indoor/qr/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrPayload: 'QR-DC-GATE1' }),
    });
    assert.equal(goodQr.status, 200);
    const qrBody = (await goodQr.json()) as { stationId: string; locationId: string };
    assert.equal(qrBody.stationId, 'district-court');
    assert.equal(qrBody.locationId, 'gate-1');

    // Invalid QR code -> 400 INVALID_QR_CODE
    const badQr = await fetch(`${baseUrl}/api/indoor/qr/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrPayload: 'garbage-qr-string' }),
    });
    assert.equal(badQr.status, 400);

    // Gemini indoor assist endpoint grounded on computed route
    const assistRes = await fetch(`${baseUrl}/api/indoor/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: 'district-court',
        startLocationId: 'gate-1',
        destinationLocationId: 'platform-2',
        question: 'Can I avoid stairs?',
        context: {
          profile: 'wheelchair_user',
          language: 'en',
          accessibility: {
            avoidStairs: true,
            preferStepFree: true,
            minimizeWalking: true,
            simplifiedInstructions: true,
            largeText: false,
            voiceAssistance: false,
          },
          journey: { journeyStage: 'concourse' },
        },
      }),
    });
    assert.equal(assistRes.status, 200);
    const assistBody = (await assistRes.json()) as {
      guidance: { evidence: Array<{ category: string }> };
    };
    assert.equal(assistBody.guidance.evidence[0].category, 'VERIFIED');
  });
});
