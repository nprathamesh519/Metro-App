import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import { GoogleGeminiService } from '../server/src/services/geminiService.js';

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

test('parseEnv sets defaults and treats blank GEMINI_API_KEY as undefined', () => {
  const parsed = parseEnv({
    NODE_ENV: 'test',
    GEMINI_API_KEY: '   ',
  });
  assert.equal(parsed.PORT, 8080);
  assert.equal(parsed.API_PORT, 3001);
  assert.equal(parsed.GEMINI_API_KEY, undefined);
  assert.equal(parsed.GEMINI_MODEL, 'gemini-4-hydrogen');
  assert.equal(parsed.GOOGLE_GENAI_USE_VERTEXAI, false);
});

test('parseEnv rejects invalid PORT values and Vertex AI without project', () => {
  assert.throws(() => parseEnv({ PORT: 'not-a-number' }), /Invalid environment configuration/);
  assert.throws(
    () => parseEnv({ GOOGLE_GENAI_USE_VERTEXAI: 'true' }),
    /GOOGLE_CLOUD_PROJECT is required/,
  );
});

test('GET /api/health returns ok status and security headers', async () => {
  const env = parseEnv({ NODE_ENV: 'test' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);

    const body = (await res.json()) as { status: string; service: string; environment: string };
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'metromitra-api');
    assert.equal(body.environment, 'test');
  });
});

test('GET /api/capabilities accurately reports Phase 5 Pune Metro dataset and feature flags', async () => {
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: '' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/capabilities`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      phase: string;
      gemini: {
        configured: boolean;
        endpointsImplemented: boolean;
        functionCallingEnabled: boolean;
        status: string;
        activeEndpoints: string[];
      };
      storage: {
        transitDatasetLoaded: boolean;
        stationCount: number;
        operationalStationCount: number;
      };
      features: Record<string, { implemented: boolean; status: string }>;
    };

    assert.equal(body.phase, 'phase-5');
    assert.equal(body.gemini.configured, false);
    assert.equal(body.gemini.endpointsImplemented, true);
    assert.equal(body.gemini.functionCallingEnabled, true);
    assert.deepEqual(body.gemini.activeEndpoints, [
      '/api/ai/vision',
      '/api/ai/assistant',
      '/api/ai/audio',
      '/api/ai/assistance-card',
      '/api/reports/generate',
      '/api/indoor/assist',
    ]);
    assert.equal(body.gemini.status, 'unconfigured');
    assert.equal(body.storage.transitDatasetLoaded, true);
    assert.equal(body.storage.stationCount, 29);
    assert.equal(body.storage.operationalStationCount, 28);
    assert.equal(body.features.home.implemented, true);
    assert.equal(body.features.preferences.implemented, true);
    assert.equal(body.features.aboutResponsibleAi.implemented, true);
    assert.equal(body.features.visualNavigator.implemented, true);
    assert.equal(body.features.aiAssistant.implemented, true);
    assert.equal(body.features.journeyPlanner.implemented, true);
    assert.equal(body.features.indoorNavigation.implemented, true);
    assert.equal(body.features.journeyRecovery.implemented, true);
    assert.equal(body.features.announcementInterpreter.implemented, true);
    assert.equal(body.features.smartAssistanceCard.implemented, true);
    assert.equal(body.features.issueReporting.implemented, true);
  });
});

test('GET /api/capabilities reports ready without leaking key when GEMINI_API_KEY is set', async () => {
  const fakeKey = 'test-only-placeholder-value';
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: fakeKey });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/capabilities`);
    const text = await res.text();
    assert.equal(res.status, 200);
    assert.equal(text.includes(fakeKey), false);
    const body = JSON.parse(text) as { gemini: { configured: boolean; status: string } };
    assert.equal(body.gemini.configured, true);
    assert.equal(body.gemini.status, 'ready');
  });
});

test('Unknown API route returns structured 404 JSON', async () => {
  const env = parseEnv({ NODE_ENV: 'test' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'NOT_FOUND');
  });
});

test('Unconfigured GoogleGeminiService rejects Phase 5 interpretAnnouncement with GEMINI_NOT_CONFIGURED', async () => {
  const env = parseEnv({ NODE_ENV: 'test' });
  const service = new GoogleGeminiService(env);
  assert.equal(service.isConfigured(), false);
  await assert.rejects(
    () =>
      service.interpretAnnouncement({
        audio: {
          mimeType: 'audio/webm',
          dataBase64: 'AAAAQUFBQUFBQUFBQUFBQUFBQQ==',
        },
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
      }),
    (err: unknown) =>
      err instanceof Error &&
      'code' in err &&
      (err as { code?: string }).code === 'GEMINI_NOT_CONFIGURED',
  );
});

test('Vercel serverless entry (api/index.ts) and vercel.json route /api/* and SPA assets behind X-Forwarded-For proxy', async () => {
  const vercelRaw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8');
  const vercelCfg = JSON.parse(vercelRaw) as {
    outputDirectory?: string;
    buildCommand?: string;
    rewrites?: Array<{ source: string; destination: string }>;
  };
  assert.equal(vercelCfg.outputDirectory, 'dist/client');
  assert.equal(vercelCfg.buildCommand, 'npm run build:client');
  assert.ok(vercelCfg.rewrites?.some((r) => r.destination === '/api/index.ts'));
  assert.ok(vercelCfg.rewrites?.some((r) => r.destination === '/index.html'));

  const mod = (await import('../api/index.js')) as { default: ReturnType<typeof createApp> };
  await withServer(mod.default, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { 'X-Forwarded-For': '203.0.113.10' },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { status: string };
    assert.equal(body.status, 'ok');
  });
});
