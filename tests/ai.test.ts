import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import { validateAndNormalizeGuidance } from '../server/src/services/evidenceValidator.js';
import {
  GoogleGeminiService,
  type GeminiModelClient,
  type GeminiSdkGenerateParams,
} from '../server/src/services/geminiService.js';

const SAMPLE_TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const SAMPLE_CONTEXT = {
  profile: 'wheelchair_user' as const,
  language: 'mr' as const,
  accessibility: {
    avoidStairs: true,
    preferStepFree: true,
    minimizeWalking: true,
    simplifiedInstructions: false,
    largeText: false,
    voiceAssistance: true,
  },
  journey: {
    origin: 'Vanaz',
    destination: 'Shivajinagar',
    currentStation: 'Ideal Colony',
    journeyStage: 'concourse' as const,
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

test('validateAndNormalizeGuidance downgrades unsupported VERIFIED claims and strips confidence percentages', () => {
  const result = validateAndNormalizeGuidance(
    {
      intent: 'signage_interpretation',
      language: 'en',
      observations: ['Platform 2 arrow pointing left (95% confidence)'],
      summary: 'Platform 2 is to the left.',
      nextActions: ['Follow the left corridor.'],
      accessibilityNotes: ['Step-free lift location is not shown in the image.'],
      evidence: [
        { category: 'OBSERVED', detail: 'Arrow points left to Platform 2.' },
        {
          category: 'VERIFIED',
          detail: 'Next train departs in 3 minutes (99% confidence).',
          sourceRef: 'invented-schedule',
        },
        {
          category: 'VERIFIED',
          detail: 'Official station dataset record.',
          sourceRef: 'pune-metro:stations-v1',
        },
      ],
      unknownInformation: [],
      clarificationQuestion: null,
      requiresStaffConfirmation: false,
    },
    'en',
    new Set(['pune-metro:stations-v1']),
  );

  assert.equal(result.downgradedVerifiedClaims, 1);
  assert.equal(result.guidance.evidence[0].category, 'OBSERVED');
  assert.equal(result.guidance.evidence[1].category, 'UNCONFIRMED');
  assert.equal(result.guidance.evidence[1].sourceRef, 'unverified:invented-schedule');
  assert.equal(result.guidance.evidence[2].category, 'VERIFIED');
  assert.equal(result.guidance.requiresStaffConfirmation, true);
  assert.equal(result.guidance.observations[0].includes('95%'), false);
  assert.equal(result.guidance.evidence[1].detail.includes('99%'), false);
});

test('POST /api/ai/vision and /api/ai/assistant return 503 when Gemini credentials are missing', async () => {
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: '' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const visionRes = await fetch(`${baseUrl}/api/ai/vision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        question: 'Where is the lift?',
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(visionRes.status, 503);
    const visionErr = (await visionRes.json()) as { error: { code: string } };
    assert.equal(visionErr.error.code, 'GEMINI_NOT_CONFIGURED');

    const assistantRes = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'How do I find step-free exit?',
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(assistantRes.status, 503);
    const assistantErr = (await assistantRes.json()) as { error: { code: string } };
    assert.equal(assistantErr.error.code, 'GEMINI_NOT_CONFIGURED');
  });
});

test('POST /api/ai/vision rejects unsupported mimeType and invalid base64 with 400', async () => {
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: '' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const badMimeRes = await fetch(`${baseUrl}/api/ai/vision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/gif', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(badMimeRes.status, 400);

    const badBase64Res = await fetch(`${baseUrl}/api/ai/vision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: '!!!not-valid-base64!!!' },
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(badBase64Res.status, 400);
  });
});

test('POST /api/ai/assistant rejects blank message with 400 and enforces AI rate limit', async () => {
  const env = parseEnv({ NODE_ENV: 'test', AI_RATE_LIMIT_MAX: '2' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const r1 = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ', context: SAMPLE_CONTEXT }),
    });
    assert.equal(r1.status, 400);

    const r2 = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello', context: SAMPLE_CONTEXT }),
    });
    assert.equal(r2.status, 503);

    const r3 = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello again', context: SAMPLE_CONTEXT }),
    });
    assert.equal(r3.status, 429);
  });
});

test('GoogleGeminiService retries transient 503 and returns validated structured output with usageMetadata (isolated test double)', async () => {
  let calls = 0;
  let capturedParams: GeminiSdkGenerateParams | undefined;

  const testDoubleClient: GeminiModelClient = {
    async generateContent(params) {
      calls += 1;
      capturedParams = params;
      if (calls === 1) {
        const transientErr = new Error('Service temporarily unavailable') as Error & {
          status: number;
        };
        transientErr.status = 503;
        throw transientErr;
      }
      return {
        text: JSON.stringify({
          intent: 'signage_interpretation',
          language: 'mr',
          observations: ['लिफ्ट चिन्ह डावीकडे दाखवले आहे.'],
          summary: 'पायरी-मुक्त प्रवेशासाठी लिफ्ट डाव्या बाजूला आहे.',
          nextActions: ['डाव्या कॉरिडॉरने लिफ्टकडे जा.'],
          accessibilityNotes: ['व्हीलचेअर वापरकर्त्यांसाठी पायरी-मुक्त पर्यायास प्राधान्य दिले आहे.'],
          evidence: [
            { category: 'OBSERVED', detail: 'दिशा फलकावर लिफ्ट चिन्ह डावीकडे आहे.' },
            { category: 'VERIFIED', detail: 'लिफ्ट सध्या सुरू आहे.', sourceRef: 'fake-live-lift' },
          ],
          unknownInformation: ['लिफ्ट सध्या सुरू आहे की नाही हे चित्रावरून स्पष्ट नाही.'],
          clarificationQuestion: null,
          requiresStaffConfirmation: false,
        }),
        usageMetadata: {
          promptTokenCount: 120,
          candidatesTokenCount: 85,
          totalTokenCount: 205,
        },
      };
    },
  };

  const env = parseEnv({
    NODE_ENV: 'test',
    GEMINI_API_KEY: 'isolated-test-only-key',
    GEMINI_MAX_RETRIES: '2',
  });
  const service = new GoogleGeminiService(env, new Set(), testDoubleClient);

  const app = createApp({ env, geminiService: service });
  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/vision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        question: 'Where is the lift?',
        context: SAMPLE_CONTEXT,
      }),
    });

    assert.equal(res.status, 200);
    assert.equal(calls, 2);
    const body = (await res.json()) as {
      guidance: {
        language: string;
        requiresStaffConfirmation: boolean;
        evidence: Array<{ category: string }>;
      };
      meta: {
        downgradedVerifiedClaims: number;
        usage?: { totalTokens?: number };
      };
    };

    assert.equal(body.guidance.language, 'mr');
    assert.equal(body.meta.downgradedVerifiedClaims, 1);
    assert.equal(body.guidance.evidence[1].category, 'UNCONFIRMED');
    assert.equal(body.guidance.requiresStaffConfirmation, true);
    assert.equal(body.meta.usage?.totalTokens, 205);
    assert.ok(JSON.stringify(capturedParams?.contents).includes('wheelchair_user'));
    assert.ok(JSON.stringify(capturedParams?.contents).includes('Vanaz'));
  });
});

test('GoogleGeminiService maps 401 auth errors without retrying or leaking keys', async () => {
  let calls = 0;
  const authFailClient: GeminiModelClient = {
    async generateContent() {
      calls += 1;
      const err = new Error('API key not valid') as Error & { status: number };
      err.status = 401;
      throw err;
    },
  };

  const secretPlaceholder = 'should-never-leak-in-response';
  const env = parseEnv({
    NODE_ENV: 'test',
    GEMINI_API_KEY: secretPlaceholder,
    GEMINI_MAX_RETRIES: '2',
  });
  const service = new GoogleGeminiService(env, new Set(), authFailClient);
  const app = createApp({ env, geminiService: service });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Which exit has a ramp?',
        context: SAMPLE_CONTEXT,
      }),
    });
    const text = await res.text();
    assert.equal(res.status, 502);
    assert.equal(calls, 1);
    assert.equal(text.includes(secretPlaceholder), false);
    const parsed = JSON.parse(text) as { error: { code: string } };
    assert.equal(parsed.error.code, 'GEMINI_AUTH_ERROR');
  });
});
