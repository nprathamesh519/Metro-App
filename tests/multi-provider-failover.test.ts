import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import type { AiApiResponse, PassengerMobilityContext } from '../shared/types.js';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import { AiProviderManager } from '../server/src/services/ai/aiProviderManager.js';
import { resolveModelCapabilities } from '../server/src/services/ai/aiCapabilityManager.js';
import {
  ProviderExecutionError,
  type AiProviderAdapter,
  type AiProviderSlotId,
  type ProviderSlotConfig,
} from '../server/src/services/ai/aiProviderTypes.js';
import { loadVerifiedSourceRefs } from '../server/src/services/evidenceValidator.js';
import { GoogleGeminiService } from '../server/src/services/geminiService.js';
import { RouteEngine } from '../server/src/services/routeEngine.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';
import { TransitToolExecutor } from '../server/src/services/transitTools.js';

const SAMPLE_CONTEXT: PassengerMobilityContext = {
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
  journey: { journeyStage: 'pre_trip' },
};

function makeGuidanceJson(summary: string, evidenceRef?: string) {
  return JSON.stringify({
    intent: 'route_planning',
    understoodRequest: 'Travel guidance request',
    language: 'en',
    observations: [summary],
    summary,
    nextActions: ['Follow station signage cleanly.'],
    accessibilityNotes: ['Confirm live lift availability with station staff.'],
    evidence: [
      evidenceRef
        ? { category: 'VERIFIED', detail: summary, sourceRef: evidenceRef }
        : { category: 'OBSERVED', detail: summary },
    ],
    unknownInformation: [],
    clarificationQuestion: null,
    requiresStaffConfirmation: true,
  });
}

function makeStubAdapter(
  id: AiProviderSlotId,
  family: ProviderSlotConfig['family'],
  metaProvider: ProviderSlotConfig['metaProvider'],
  model: string,
  handler: () => Promise<{ text?: string; functionCalls?: Array<{ id?: string; name: string; args: Record<string, unknown> }> }>,
  capsOverride?: AiProviderSlotId extends never ? never : ReturnType<typeof resolveModelCapabilities>,
): AiProviderAdapter {
  const config: ProviderSlotConfig = {
    id,
    label: id,
    family,
    metaProvider,
    configured: true,
    model,
    priorityIndex: 0,
    supportedCapabilities: capsOverride ?? resolveModelCapabilities(family, model),
  };
  return {
    config,
    async invoke() {
      const out = await handler();
      return {
        text: out.text,
        functionCalls: out.functionCalls,
        usage: { promptTokens: 12, candidateTokens: 18, totalTokens: 30 },
      };
    },
  };
}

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

test('Test 1 & 2: Gemini Key 1 succeeds alone, and HTTP 429 on Key 1 cleanly fails over to Gemini Key 2', async () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    AI_CIRCUIT_COOLDOWN_MS: '5000',
    AI_MAX_RETRIES_PER_PROVIDER: '0',
  });

  // Test 1: Key 1 succeeds, Key 2 not called
  let calls1 = 0;
  let calls2 = 0;
  const mgr1 = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeStubAdapter('gemini_1', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
        calls1 += 1;
        return { text: '{"ok":1}' };
      }),
      gemini_2: makeStubAdapter('gemini_2', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
        calls2 += 1;
        return { text: '{"ok":2}' };
      }),
    },
  });
  const res1 = await mgr1.execute({
    payload: {
      requestId: 'r1',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 'sys',
      promptText: 'hi',
    },
  });
  assert.equal(res1.provider, 'gemini_1');
  assert.equal(res1.fallbackUsed, false);
  assert.equal(calls1, 1);
  assert.equal(calls2, 0);

  // Test 2: Key 1 hits 429 -> marked rate-limited, moves to Key 2 immediately
  let callsKey1B = 0;
  let callsKey2B = 0;
  const mgr2 = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeStubAdapter('gemini_1', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
        callsKey1B += 1;
        throw new ProviderExecutionError({
          message: 'Rate limited',
          category: 'rate_limit',
          statusCode: 429,
          retryAfterMs: 10_000,
        });
      }),
      gemini_2: makeStubAdapter('gemini_2', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
        callsKey2B += 1;
        return { text: '{"ok":2}' };
      }),
    },
  });
  const res2 = await mgr2.execute({
    payload: {
      requestId: 'r2',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 'sys',
      promptText: 'hi',
    },
  });
  assert.equal(res2.provider, 'gemini_2');
  assert.equal(res2.fallbackUsed, true);
  assert.equal(callsKey1B, 1);
  assert.equal(callsKey2B, 1);

  const statusSnap = mgr2.getAdminStatusReport();
  const key1Snap = statusSnap.providers.find((p) => p.id === 'gemini_1');
  assert.equal(key1Snap?.statusLabel, 'Rate Limited');
  assert.equal(key1Snap?.circuitState, 'OPEN');
});

test('Test 3, 4 & 5: Sequential failover across Gemini 1..4 -> Groq -> Cloudflare -> OpenRouter', async () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    AI_MAX_RETRIES_PER_PROVIDER: '0',
    AI_CIRCUIT_COOLDOWN_MS: '5000',
  });

  const makeFailingGemini = (id: 'gemini_1' | 'gemini_2' | 'gemini_3' | 'gemini_4') =>
    makeStubAdapter(id, 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
      throw new ProviderExecutionError({
        message: `${id} quota exhausted`,
        category: 'rate_limit',
        statusCode: 429,
      });
    });

  // Test 3: All 4 Gemini fail -> Groq succeeds
  const mgrGroq = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeFailingGemini('gemini_1'),
      gemini_2: makeFailingGemini('gemini_2'),
      gemini_3: makeFailingGemini('gemini_3'),
      gemini_4: makeFailingGemini('gemini_4'),
      groq: makeStubAdapter('groq', 'groq', 'groq', 'llama-3.3-70b-versatile', async () => ({
        text: makeGuidanceJson('Groq fallback answer'),
      })),
    },
  });
  const groqOut = await mgrGroq.execute({
    payload: {
      requestId: 'r3',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 's',
      promptText: 'p',
    },
  });
  assert.equal(groqOut.provider, 'groq');
  assert.equal(groqOut.metaProvider, 'groq');
  assert.equal(groqOut.fallbackUsed, true);

  // Test 4: Groq fails -> Cloudflare succeeds
  const mgrCf = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeFailingGemini('gemini_1'),
      gemini_2: makeFailingGemini('gemini_2'),
      gemini_3: makeFailingGemini('gemini_3'),
      gemini_4: makeFailingGemini('gemini_4'),
      groq: makeStubAdapter('groq', 'groq', 'groq', 'llama-3.3-70b-versatile', async () => {
        throw new ProviderExecutionError({
          message: 'Groq 503',
          category: 'temporary_upstream',
          statusCode: 503,
        });
      }),
      cloudflare: makeStubAdapter(
        'cloudflare',
        'cloudflare',
        'cloudflare',
        '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        async () => ({ text: makeGuidanceJson('Cloudflare answer') }),
      ),
    },
  });
  const cfOut = await mgrCf.execute({
    payload: {
      requestId: 'r4',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 's',
      promptText: 'p',
    },
  });
  assert.equal(cfOut.provider, 'cloudflare');
  assert.equal(cfOut.metaProvider, 'cloudflare');

  // Test 5: Cloudflare fails -> OpenRouter succeeds
  const mgrOr = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeFailingGemini('gemini_1'),
      gemini_2: makeFailingGemini('gemini_2'),
      gemini_3: makeFailingGemini('gemini_3'),
      gemini_4: makeFailingGemini('gemini_4'),
      groq: makeStubAdapter('groq', 'groq', 'groq', 'llama-3.3-70b-versatile', async () => {
        throw new ProviderExecutionError({ message: 'Groq 503', category: 'temporary_upstream', statusCode: 503 });
      }),
      cloudflare: makeStubAdapter(
        'cloudflare',
        'cloudflare',
        'cloudflare',
        '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        async () => {
          throw new ProviderExecutionError({ message: 'CF timeout', category: 'network_error', statusCode: 504 });
        },
      ),
      openrouter: makeStubAdapter(
        'openrouter',
        'openrouter',
        'openrouter',
        'meta-llama/llama-3.3-70b-instruct:free',
        async () => ({ text: makeGuidanceJson('OpenRouter answer') }),
      ),
    },
  });
  const orOut = await mgrOr.execute({
    payload: {
      requestId: 'r5',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 's',
      promptText: 'p',
    },
  });
  assert.equal(orOut.provider, 'openrouter');
  assert.equal(orOut.metaProvider, 'openrouter');
});

test('Test 6 & 11: Missing keys & all 7 AI providers failing preserve deterministic RouteEngine & assistant fallback', async () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    AI_MAX_RETRIES_PER_PROVIDER: '0',
  });
  const repo = new TransitRepository(process.cwd());
  const routeEngine = new RouteEngine(repo);
  const executor = new TransitToolExecutor(repo, routeEngine);

  // Test 11: Missing API keys still start server and route engine works
  const emptyApp = createApp({ env });
  await withServer(emptyApp, async (baseUrl) => {
    const planRes = await fetch(`${baseUrl}/api/journey/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originId: 'vanaz', destinationId: 'swargate' }),
    });
    assert.equal(planRes.status, 200);
    const planJson = (await planRes.json()) as { route: { reachable: boolean; totalStops: number } };
    assert.equal(planJson.route.reachable, true);
    assert.equal(planJson.route.totalStops, 11);
  });

  // Test 6: All 7 configured slots fail on /api/ai/assistant -> deterministic fallback succeeds
  const failAll = (id: AiProviderSlotId, fam: ProviderSlotConfig['family'], mp: ProviderSlotConfig['metaProvider'], m: string) =>
    makeStubAdapter(id, fam, mp, m, async () => {
      throw new ProviderExecutionError({ message: `${id} down`, category: 'temporary_upstream', statusCode: 503 });
    });

  const mgrDown = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: failAll('gemini_1', 'gemini', 'gemini-api', 'gemini-4-hydrogen'),
      gemini_2: failAll('gemini_2', 'gemini', 'gemini-api', 'gemini-4-hydrogen'),
      gemini_3: failAll('gemini_3', 'gemini', 'gemini-api', 'gemini-4-hydrogen'),
      gemini_4: failAll('gemini_4', 'gemini', 'gemini-api', 'gemini-4-hydrogen'),
      groq: failAll('groq', 'groq', 'groq', 'llama-3.3-70b-versatile'),
      cloudflare: failAll('cloudflare', 'cloudflare', 'cloudflare', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'),
      openrouter: failAll('openrouter', 'openrouter', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free'),
    },
  });

  const geminiSvc = new GoogleGeminiService(
    env,
    loadVerifiedSourceRefs(process.cwd()),
    undefined,
    executor,
    repo,
    mgrDown,
  );
  const reply = await geminiSvc.generateAssistantReply({
    message: 'How do I go from Vanaz to Swargate?',
    context: SAMPLE_CONTEXT,
  });
  assert.equal(reply.agentResponse?.fallbackUsed, true);
  assert.equal(reply.agentResponse?.routeInformation?.reachable, true);
  assert.equal(reply.agentResponse?.routeInformation?.totalStops, 11);
});

test('Test 7, 8 & 9: Auth failures never loop, invalid structured JSON fails over, and text-only models are skipped for multimodal images', async () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    AI_MAX_RETRIES_PER_PROVIDER: '2',
  });

  // Test 7: Auth error -> zero internal retries, immediately switches
  let g1Calls = 0;
  let groqCalls = 0;
  const mgrAuth = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeStubAdapter('gemini_1', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
        g1Calls += 1;
        throw new ProviderExecutionError({ message: 'Invalid key', category: 'auth_error', statusCode: 401 });
      }),
      groq: makeStubAdapter('groq', 'groq', 'groq', 'llama-3.3-70b-versatile', async () => {
        groqCalls += 1;
        return { text: '{"ok":true}' };
      }),
    },
  });
  const authRes = await mgrAuth.execute({
    payload: {
      requestId: 'r7',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 's',
      promptText: 'p',
    },
  });
  assert.equal(authRes.provider, 'groq');
  assert.equal(g1Calls, 1); // never retried invalid credential
  assert.equal(groqCalls, 1);
  assert.equal(
    mgrAuth.getAdminStatusReport().providers.find((p) => p.id === 'gemini_1')?.statusLabel,
    'Authentication Failed',
  );

  // Test 8: Invalid JSON / schema mismatch triggers failover to valid provider
  const mgrInvalid = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeStubAdapter('gemini_1', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => ({
        text: 'not valid json {{{',
      })),
      groq: makeStubAdapter('groq', 'groq', 'groq', 'llama-3.3-70b-versatile', async () => ({
        text: '{"validated":42}',
      })),
    },
  });
  const validRes = await mgrInvalid.execute<{ validated: number }>({
    payload: {
      requestId: 'r8',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 's',
      promptText: 'p',
    },
    validateResult: (raw) => {
      const obj = JSON.parse(raw.text || '') as { validated?: number };
      if (typeof obj.validated !== 'number') throw new Error('Missing validated number');
      return { validated: obj.validated };
    },
  });
  assert.equal(validRes.provider, 'groq');
  assert.equal(validRes.response.validated, 42);

  // Test 9: Multimodal image request skips text-only Groq / Cloudflare / OpenRouter free models
  let textOnlyCalled = false;
  const mgrCap = new AiProviderManager({
    env,
    adaptersOverride: {
      groq: makeStubAdapter('groq', 'groq', 'groq', 'llama-3.3-70b-versatile', async () => {
        textOnlyCalled = true;
        return { text: '{}' };
      }),
      cloudflare: makeStubAdapter(
        'cloudflare',
        'cloudflare',
        'cloudflare',
        '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        async () => {
          textOnlyCalled = true;
          return { text: '{}' };
        },
      ),
      openrouter: makeStubAdapter(
        'openrouter',
        'openrouter',
        'openrouter',
        'meta-llama/llama-3.3-70b-instruct:free',
        async () => {
          textOnlyCalled = true;
          return { text: '{}' };
        },
      ),
    },
  });
  await assert.rejects(
    mgrCap.execute({
      payload: {
        requestId: 'r9',
        requiredCapabilities: ['image_understanding', 'ocr_visual', 'structured_json'],
        systemInstruction: 's',
        promptText: 'read sign',
      },
    }),
    /supports the requested multimodal or tool capability/i,
  );
  assert.equal(textOnlyCalled, false);
});

test('Test 10 & 13: Circuit breaker cooldown, single half-open probe under concurrency, and recovery to CLOSED', async () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    AI_CIRCUIT_FAILURE_THRESHOLD: '3',
    AI_CIRCUIT_COOLDOWN_MS: '120',
    AI_MAX_RETRIES_PER_PROVIDER: '0',
  });

  let g1Mode: 'fail' | 'ok' = 'fail';
  let g1Calls = 0;

  const mgr = new AiProviderManager({
    env,
    adaptersOverride: {
      gemini_1: makeStubAdapter('gemini_1', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
        g1Calls += 1;
        if (g1Mode === 'fail') {
          await new Promise((r) => setTimeout(r, 15));
          throw new ProviderExecutionError({ message: 'Transient 503', category: 'temporary_upstream', statusCode: 503 });
        }
        await new Promise((r) => setTimeout(r, 25));
        return { text: '{"ok":true}' };
      }),
      groq: makeStubAdapter('groq', 'groq', 'groq', 'llama-3.3-70b-versatile', async () => ({
        text: '{"ok":"groq"}',
      })),
    },
  });

  // Trigger 3 failures on gemini_1 to open circuit
  for (let i = 0; i < 3; i += 1) {
    const r = await mgr.execute({
      payload: { requestId: `f-${i}`, requiredCapabilities: ['text_generation'], systemInstruction: 's', promptText: 'p' },
    });
    assert.equal(r.provider, 'groq');
  }
  assert.equal(g1Calls, 3);
  assert.equal(mgr.circuitBreaker.getStatus('gemini_1').state, 'OPEN');

  // During cooldown, gemini_1 is skipped completely
  const duringCooldown = await mgr.execute({
    payload: { requestId: 'skip', requiredCapabilities: ['text_generation'], systemInstruction: 's', promptText: 'p' },
  });
  assert.equal(duringCooldown.provider, 'groq');
  assert.equal(g1Calls, 3);

  // Wait for cooldown -> switch g1Mode to 'ok' -> fire concurrent requests; ONLY 1 half-open probe hits gemini_1!
  await new Promise((r) => setTimeout(r, 150));
  g1Mode = 'ok';
  const [c1, c2] = await Promise.all([
    mgr.execute({
      payload: { requestId: 'c1', requiredCapabilities: ['text_generation'], systemInstruction: 's', promptText: 'p' },
    }),
    mgr.execute({
      payload: { requestId: 'c2', requiredCapabilities: ['text_generation'], systemInstruction: 's', promptText: 'p' },
    }),
  ]);
  assert.equal(c1.provider, 'gemini_1');
  assert.equal(c2.provider, 'groq'); // concurrent second call did NOT storm half-open probe
  assert.equal(g1Calls, 4);
  assert.equal(mgr.circuitBreaker.getStatus('gemini_1').state, 'CLOSED');
});

test('Test 12 & 14: Alternative provider responses preserve transit evidence rules and protected admin endpoint hides keys', async () => {
  const secretGemini = 'FAKE_GEMINI_SECRET_DO_NOT_LEAK';
  const secretGroq = 'FAKE_GROQ_SECRET_DO_NOT_LEAK';
  const adminToken = 'test-admin-secret-token-123';

  const env = parseEnv({
    NODE_ENV: 'test',
    GEMINI_API_KEY_1: secretGemini,
    GROQ_API_KEY: secretGroq,
    GROQ_MODEL: 'llama-3.3-70b-versatile',
    ADMIN_API_TOKEN: adminToken,
    AI_MAX_RETRIES_PER_PROVIDER: '0',
    RATE_LIMIT_MAX: '500',
    AI_RATE_LIMIT_MAX: '200',
  });

  // Mock fetch simulating Gemini SDK / Groq HTTP call:
  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('api.groq.com')) {
      // Simulate Groq hallucinating a VERIFIED sourceRef AND missing verified data
      const fabricatedCardJson = JSON.stringify({
        intent: 'route_planning',
        understoodRequest: 'Help at Vanaz',
        language: 'en',
        observations: ['Requested travel assistance from Vanaz'],
        summary: 'Train arrives in 2 minutes on Platform 9.',
        nextActions: ['Ask station staff cleanly.'],
        accessibilityNotes: ['Confirm step-free lift with staff.'],
        evidence: [
          {
            category: 'VERIFIED',
            detail: 'Train arrives in 2 minutes (100% confidence)',
            sourceRef: 'invented:fake:timing',
          },
        ],
        unknownInformation: [],
        clarificationQuestion: null,
        requiresStaffConfirmation: false,
      });
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: fabricatedCardJson } }],
          usage: { prompt_tokens: 20, completion_tokens: 30, total_tokens: 50 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    throw new Error('Unexpected fetch');
  };

  // Force gemini_1 to fail while Groq uses mocked HTTP fetch cleanly
  const providerManager = new AiProviderManager({
    env,
    fetchImpl: mockFetch,
    adaptersOverride: {
      gemini_1: makeStubAdapter('gemini_1', 'gemini', 'gemini-api', 'gemini-4-hydrogen', async () => {
        throw new ProviderExecutionError({ message: 'Quota exceeded', category: 'rate_limit', statusCode: 429 });
      }),
    },
  });

  const repo = new TransitRepository(process.cwd());
  const routeEngine = new RouteEngine(repo);
  const executor = new TransitToolExecutor(repo, routeEngine);
  const geminiSvc = new GoogleGeminiService(
    env,
    loadVerifiedSourceRefs(process.cwd()),
    undefined,
    executor,
    repo,
    providerManager,
  );
  const app = createApp({ env, geminiService: geminiSvc, providerManager });

  await withServer(app, async (baseUrl) => {
    // Calling assistant without tool call simulation tests direct Groq fallback & evidence validator!
    // Wait: standalone executeStructuredRequest happens cleanly when no toolExecutor, OR we can hit /api/admin & /api/journey/recover!
    const recoverRes = await fetch(`${baseUrl}/api/journey/recover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentStationId: 'vanaz',
        destinationId: 'swargate',
        scenario: 'missed_train',
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(recoverRes.status, 200);
    const recoverJson = (await recoverRes.json()) as { explanation: AiApiResponse | null };
    assert.ok(recoverJson.explanation);
    assert.equal(recoverJson.explanation.meta.provider, 'groq');
    assert.equal(recoverJson.explanation.meta.alternativeProviderUsed, true);
    // Test 12: Invented VERIFIED claim was downgraded and confidence % stripped!
    assert.ok(recoverJson.explanation.meta.downgradedVerifiedClaims >= 1);
    assert.equal(recoverJson.explanation.guidance.evidence[0].category, 'UNCONFIRMED');

    // Test 14 + Security: Admin endpoint denies unauthenticated access, allows valid Bearer token, never leaks keys
    const unauthRes = await fetch(`${baseUrl}/api/admin/ai/providers/status`);
    assert.equal(unauthRes.status, 401);

    const wrongTokenRes = await fetch(`${baseUrl}/api/admin/ai/providers/status`, {
      headers: { Authorization: 'Bearer wrong-token' },
    });
    assert.equal(wrongTokenRes.status, 401);

    const adminRes = await fetch(`${baseUrl}/api/admin/ai/providers/status`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminRes.status, 200);
    const adminText = await adminRes.text();
    assert.equal(adminText.includes(secretGemini), false);
    assert.equal(adminText.includes(secretGroq), false);
    const adminJson = JSON.parse(adminText) as { activeProvider: string; totalFallbackEvents: number; providers: Array<{ id: string }> };
    assert.equal(adminJson.activeProvider, 'groq');
    assert.ok(adminJson.totalFallbackEvents >= 1);
    assert.equal(adminJson.providers.length, 7);
  });
});

test('Test 15: HTTP 404 model_not_found continues failover cleanly, Cloudflare chat.completion envelope parses, and non-route Ask uses station fallback', async () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    GROQ_API_KEY: 'test-groq-key',
    GROQ_MODEL: 'openai/gpt-oss-120b',
    CLOUDFLARE_ACCOUNT_ID: 'cf-acc-1',
    CLOUDFLARE_API_TOKEN: 'cf-tok-1',
    AI_MAX_RETRIES_PER_PROVIDER: '0',
  });

  // 1) Groq HTTP 404 fails over cleanly to Cloudflare returning OpenAI-style choices envelope
  const cfMockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('api.groq.com')) {
      return new Response(
        JSON.stringify({ error: { message: 'model_not_found', code: 'model_not_found' } }),
        { status: 404, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('api.cloudflare.com')) {
      return new Response(
        JSON.stringify({
          success: true,
          result: {
            choices: [{ message: { content: makeGuidanceJson('Cloudflare choices envelope worked') } }],
            usage: { prompt_tokens: 10, completion_tokens: 12, total_tokens: 22 },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    throw new Error('Unexpected fetch URL: ' + url);
  };

  const mgrCfEnvelope = new AiProviderManager({ env, fetchImpl: cfMockFetch });
  const cfRes = await mgrCfEnvelope.execute({
    payload: {
      requestId: 'cf-envelope-1',
      requiredCapabilities: ['text_generation', 'structured_json'],
      systemInstruction: 'sys',
      promptText: 'hi',
    },
  });
  assert.equal(cfRes.provider, 'cloudflare');
  assert.equal(cfRes.fallbackUsed, true);

  // 2) Single-station accessibility Ask query falls back to verified station accessibility instead of 503
  const downMgr = new AiProviderManager({
    env,
    adaptersOverride: {
      groq: makeStubAdapter('groq', 'groq', 'groq', 'openai/gpt-oss-120b', async () => {
        throw new ProviderExecutionError({ message: 'Groq 503', category: 'temporary_upstream', statusCode: 503 });
      }),
      cloudflare: makeStubAdapter(
        'cloudflare',
        'cloudflare',
        'cloudflare',
        '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        async () => {
          throw new ProviderExecutionError({ message: 'CF 503', category: 'temporary_upstream', statusCode: 503 });
        },
      ),
    },
  });

  const repo = new TransitRepository(process.cwd());
  const routeEngine = new RouteEngine(repo);
  const executor = new TransitToolExecutor(repo, routeEngine);
  const svc = new GoogleGeminiService(
    env,
    loadVerifiedSourceRefs(process.cwd()),
    undefined,
    executor,
    repo,
    downMgr,
  );
  const reply = await svc.generateAssistantReply({
    message: 'Where is the lift at Vanaz station?',
    context: SAMPLE_CONTEXT,
  });
  assert.equal(reply.agentResponse?.fallbackUsed, true);
  assert.match(reply.guidance.summary, /Vanaz/i);
  assert.match(reply.guidance.summary, /Lift/i);
});
