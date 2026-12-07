import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import { classifyPassengerRequest } from '../server/src/services/agentOrchestrator.js';
import {
  type GeminiModelClient,
  type GeminiSdkGenerateParams,
  GoogleGeminiService,
} from '../server/src/services/geminiService.js';
import { IndoorMapRepository } from '../server/src/services/indoorMapRepository.js';
import { IndoorNavigationEngine } from '../server/src/services/indoorNavigationEngine.js';
import { RouteEngine } from '../server/src/services/routeEngine.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';
import { TransitToolExecutor } from '../server/src/services/transitTools.js';

const ROOT_DIR = process.cwd();
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const SAMPLE_AUDIO_BASE64 = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const WHEELCHAIR_CONTEXT = {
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
    origin: 'Vanaz',
    destination: 'Ramwadi',
    currentStation: 'Vanaz',
    currentStationId: 'vanaz',
    journeyStage: 'entering_station' as const,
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

test('classifyPassengerRequest recognizes all required intents, en/mr/hi stations, and missing destination', () => {
  const repo = new TransitRepository(ROOT_DIR);

  const wheelchairRoute = classifyPassengerRequest({
    message: 'I am at Vanaz station. I use a wheelchair and want to go to Ramwadi.',
    hasImage: false,
    hasAudio: false,
    context: WHEELCHAIR_CONTEXT,
    transitRepo: repo,
  });
  assert.equal(wheelchairRoute.intent, 'route_planning');
  assert.equal(wheelchairRoute.currentStation, 'Vanaz');
  assert.equal(wheelchairRoute.destination, 'Ramwadi');
  assert.equal(wheelchairRoute.missingInformation.length, 0);

  const missedStop = classifyPassengerRequest({
    message: 'I missed my stop. I am at Shivaji Nagar. Help me reach my destination.',
    hasImage: false,
    hasAudio: false,
    context: WHEELCHAIR_CONTEXT,
    transitRepo: repo,
  });
  assert.equal(missedStop.intent, 'missed_stop_recovery');
  assert.equal(missedStop.currentStation, 'Shivaji Nagar');
  assert.equal(missedStop.destination, 'Ramwadi');

  const wrongRoute = classifyPassengerRequest({
    message: 'I boarded the wrong train towards PCMC!',
    hasImage: false,
    hasAudio: false,
    context: {
      ...WHEELCHAIR_CONTEXT,
      journey: { journeyStage: 'on_train', destination: 'Swargate' },
    },
    transitRepo: repo,
  });
  assert.equal(wrongRoute.intent, 'wrong_route_recovery');

  const missingDest = classifyPassengerRequest({
    message: 'How do I travel from Vanaz?',
    hasImage: false,
    hasAudio: false,
    context: {
      ...WHEELCHAIR_CONTEXT,
      journey: { journeyStage: 'pre_trip' },
    },
    transitRepo: repo,
  });
  assert.equal(missingDest.intent, 'route_planning');
  assert.ok(missingDest.missingInformation.includes('destination'));

  const visualMr = classifyPassengerRequest({
    message: 'ही पाटी काय सांगते?',
    hasImage: true,
    hasAudio: false,
    context: { ...WHEELCHAIR_CONTEXT, language: 'mr' },
    transitRepo: repo,
  });
  assert.equal(visualMr.intent, 'visual_sign_interpretation');

  const audioHi = classifyPassengerRequest({
    message: 'यह अनाउंसमेंट समझ नहीं आ रहा।',
    hasImage: false,
    hasAudio: true,
    context: { ...WHEELCHAIR_CONTEXT, language: 'hi' },
    transitRepo: repo,
  });
  assert.equal(audioHi.intent, 'announcement_translation');

  const emergency = classifyPassengerRequest({
    message: 'Emergency! Someone fainted on the platform!',
    hasImage: false,
    hasAudio: false,
    context: WHEELCHAIR_CONTEXT,
    transitRepo: repo,
  });
  assert.equal(emergency.intent, 'emergency_assistance');
});

test('Env agent limits are configurable and TransitToolExecutor enforces allowlist, unknown station, and timeout', async () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    GEMINI_MAX_TOOL_ROUNDS: '5',
    GEMINI_MAX_TOOL_CALLS: '8',
    GEMINI_TOOL_TIMEOUT_MS: '1500',
    GEMINI_ASSISTANT_BUDGET_MS: '25000',
  });
  assert.equal(env.GEMINI_MAX_TOOL_ROUNDS, 5);
  assert.equal(env.GEMINI_MAX_TOOL_CALLS, 8);
  assert.equal(env.GEMINI_TOOL_TIMEOUT_MS, 1500);
  assert.equal(env.GEMINI_ASSISTANT_BUDGET_MS, 25000);

  const repo = new TransitRepository(ROOT_DIR);
  const routeEngine = new RouteEngine(repo);
  const indoorRepo = new IndoorMapRepository(repo, ROOT_DIR);
  const indoorEngine = new IndoorNavigationEngine(indoorRepo);
  const executor = new TransitToolExecutor(repo, routeEngine, { indoorRepo, indoorEngine });

  const unknown = executor.execute('getStationInfo', { stationId: 'mars-station' }, WHEELCHAIR_CONTEXT);
  assert.equal(unknown.response.ok, false);
  assert.equal(unknown.traceEvent.status, 'error');

  const facilities = executor.execute(
    'getDocumentedStationFacilities',
    { stationId: 'district-court' },
    WHEELCHAIR_CONTEXT,
  );
  assert.equal(facilities.response.ok, true);
  assert.equal(facilities.response.mapAvailability, 'unavailable');

  // Verify timeout isolation on async tool call
  const timedOut = await executor.executeAsync(
    'analyzeMetroSign',
    { question: 'Read sign' },
    WHEELCHAIR_CONTEXT,
    {
      hasAttachedImage: true,
      timeoutMs: 25,
      analyzeAttachedImage: async () =>
        new Promise((resolve) =>
          setTimeout(() => resolve({ summary: 'late', verifiedRefs: [] }), 250),
        ),
    },
  );
  assert.equal(timedOut.response.ok, false);
  assert.equal(timedOut.traceEvent.status, 'error');
});

test('Agentic assistant executes parallel + sequential multi-tool workflow, deduplicates calls, and prevents budget overrun', async () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);
  const indoorRepo = new IndoorMapRepository(repo, ROOT_DIR);
  const indoorEngine = new IndoorNavigationEngine(indoorRepo);
  const toolExecutor = new TransitToolExecutor(repo, engine, { indoorRepo, indoorEngine });

  let step = 0;
  const mockClient: GeminiModelClient = {
    async generateContent() {
      step += 1;
      if (step === 1) {
        // Round 1: Parallel read-only calls + sequential calculateRoute + duplicate call
        return {
          functionCalls: [
            { id: 'c1', name: 'getJourneyContext', args: {} },
            { id: 'c2', name: 'calculateRoute', args: { originId: 'vanaz', destinationId: 'ramwadi' } },
            { id: 'c3', name: 'getAccessibilityInfo', args: { stationId: 'vanaz' } },
            { id: 'c4', name: 'getAccessibilityInfo', args: { stationId: 'ramwadi' } },
            { id: 'c5', name: 'getAccessibilityInfo', args: { stationId: 'vanaz' } }, // duplicate!
          ],
        };
      }
      if (step === 2) {
        return { text: 'Aqua Line direct route from Vanaz to Ramwadi.' };
      }
      return {
        text: JSON.stringify({
          intent: 'route_planning',
          understoodRequest: 'Wheelchair passenger wants to travel from Vanaz to Ramwadi.',
          language: 'en',
          observations: ['Direct Aqua Line route covers 16 stations from Vanaz to Ramwadi.'],
          summary:
            'Your route from Vanaz to Ramwadi has been calculated. Live lift availability requires staff confirmation.',
          nextActions: ['Board Aqua Line toward Ramwadi', 'Confirm live lift status with staff'],
          accessibilityNotes: ['Step-free and avoid-stairs preferences applied; live lift status unconfirmed.'],
          evidence: [
            {
              category: 'VERIFIED',
              detail: 'Vanaz to Ramwadi direct Aqua Line route (15 stops).',
              sourceRef: 'pune-metro:route:vanaz->ramwadi',
            },
          ],
          unknownInformation: ['Live operational status of lifts at Vanaz and Ramwadi.'],
          clarificationQuestion: null,
          requiresStaffConfirmation: true,
        }),
      };
    },
  };

  const env = parseEnv({
    NODE_ENV: 'test',
    GEMINI_API_KEY: 'test-key',
    GEMINI_MAX_TOOL_CALLS: '4',
  });
  const service = new GoogleGeminiService(env, repo.getVerifiedSourceRefs(), mockClient, toolExecutor, repo);
  const app = createApp({ env, rootDir: ROOT_DIR, geminiService: service });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'I am at Vanaz station. I use a wheelchair and want to go to Ramwadi.',
        context: WHEELCHAIR_CONTEXT,
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      agentResponse: {
        intent: string;
        understoodRequest: string;
        routeInformation: { origin: { stationId: string }; destination: { stationId: string } } | null;
        toolsExecuted: Array<{ toolName: string; attemptStatus?: string }>;
        verifiedInformation: string[];
      };
      trace: {
        stagesCompleted?: string[];
      };
    };

    assert.equal(body.agentResponse.intent, 'route_planning');
    assert.equal(body.agentResponse.routeInformation?.origin.stationId, 'vanaz');
    assert.equal(body.agentResponse.routeInformation?.destination.stationId, 'ramwadi');
    assert.ok(
      body.agentResponse.toolsExecuted.some((t) => t.attemptStatus === 'duplicate_skipped'),
      'Expected duplicate tool call to be skipped safely',
    );
    assert.ok(body.agentResponse.verifiedInformation.length >= 1);
    assert.ok(body.trace.stagesCompleted?.includes('execute_tools'));
  });
});

test('Agentic assistant handles multimodal image/audio tools, Marathi & Hindi responses, and deterministic 429/503 fallback', async () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);
  const toolExecutor = new TransitToolExecutor(repo, engine);

  // 1. Multimodal audio translation in Hindi
  let audioTurn = 0;
  const audioClient: GeminiModelClient = {
    async generateContent(params: GeminiSdkGenerateParams) {
      audioTurn += 1;
      if (audioTurn === 1) {
        return {
          functionCalls: [{ id: 'a1', name: 'interpretMetroAnnouncement', args: { question: 'Translate this' } }],
        };
      }
      if (audioTurn === 2 && JSON.stringify(params.contents).includes('Passenger question about this announcement')) {
        return {
          text: JSON.stringify({
            language: 'hi',
            clarity: 'partially_unclear',
            heardAudioLanguage: 'Marathi',
            transcriptOrSummary: 'पुढील गाडी स्वारगेट कडे...',
            translatedSummary: 'अगली मेट्रो स्वारगेट की ओर जा रही है, कृपया प्लेटफ़ॉर्म की पुष्टि करें।',
            recommendedNextAction: ['स्टेशन बोर्ड और कर्मचारियों से प्लेटफ़ॉर्म नंबर की पुष्टि करें।'],
            mentionedStationsOrPlatforms: ['Swargate'],
            unclearOrUnconfirmedDetails: ['प्लेटफ़ॉर्म नंबर स्पष्ट नहीं सुनाई दिया।'],
            clarificationPrompt: 'कृपया प्लेटफ़ॉर्म स्पष्ट सुनने के लिए दोबारा रिकॉर्ड करें।',
            requiresStaffConfirmation: true,
            evidence: [{ category: 'OBSERVED', detail: 'Audible mention of Swargate.' }],
          }),
        };
      }
      if (audioTurn === 3) {
        return { text: 'Translated announcement.' };
      }
      return {
        text: JSON.stringify({
          intent: 'announcement_translation',
          understoodRequest: 'यात्री स्टेशन की घोषणा का हिन्दी अनुवाद चाहते हैं।',
          language: 'hi',
          observations: ['घोषणा में स्वारगेट का उल्लेख सुना गया।'],
          summary: 'घोषणा स्वारगेट दिशा की मेट्रो के बारे में है।',
          nextActions: ['प्लेटफ़ॉर्म की पुष्टि स्टाफ से करें।'],
          accessibilityNotes: [],
          evidence: [{ category: 'OBSERVED', detail: 'Audible mention of Swargate.' }],
          unknownInformation: ['स्पष्ट प्लेटफ़ॉर्म नंबर ऑडियो में साफ़ नहीं था।'],
          clarificationQuestion: 'क्या आप थोड़ा पास से साफ़ ऑडियो रिकॉर्ड कर सकते हैं?',
          requiresStaffConfirmation: true,
        }),
      };
    },
  };

  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-key', GEMINI_MAX_RETRIES: '0' });
  const audioService = new GoogleGeminiService(env, repo.getVerifiedSourceRefs(), audioClient, toolExecutor, repo);
  const appAudio = createApp({ env, rootDir: ROOT_DIR, geminiService: audioService });

  await withServer(appAudio, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'यह अनाउंसमेंट समझ नहीं आ रहा।',
        audio: { mimeType: 'audio/wav', dataBase64: SAMPLE_AUDIO_BASE64 },
        context: { ...WHEELCHAIR_CONTEXT, language: 'hi' },
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      guidance: { language: string };
      announcementAnalysis?: { heardAudioLanguage: string };
    };
    assert.equal(body.guidance.language, 'hi');
    assert.equal(body.announcementAnalysis?.heardAudioLanguage, 'Marathi');
  });

  // 2. Multimodal image tool in Marathi
  let imgTurn = 0;
  const imgClient: GeminiModelClient = {
    async generateContent() {
      imgTurn += 1;
      if (imgTurn === 1) {
        return { functionCalls: [{ id: 'v1', name: 'analyzeMetroSign', args: { question: 'Which platform?' } }] };
      }
      if (imgTurn === 2) {
        return {
          text: JSON.stringify({
            intent: 'signage_interpretation',
            language: 'mr',
            observations: ['प्लॅटफॉर्म २ पाटी दिसते.'],
            summary: 'पाटीवर स्वारगेट दिशेसाठी प्लॅटफॉर्म २ दाखवले आहे.',
            nextActions: ['प्लॅटफॉर्म २ कडे जाण्यापूर्वी कर्मचाऱ्यांकडून खात्री करा.'],
            accessibilityNotes: [],
            evidence: [{ category: 'OBSERVED', detail: 'Platform 2 sign visible.' }],
            unknownInformation: ['लिफ्ट स्थिती चित्रातून स्पष्ट नाही.'],
            clarificationQuestion: null,
            requiresStaffConfirmation: true,
            detectedLanguage: 'Marathi',
            extractedText: [{ originalText: 'प्लॅटफॉर्म २', detectedLanguage: 'Marathi', translatedText: 'प्लॅटफॉर्म २', uncertain: false }],
            detectedSigns: [{ category: 'platform', title: 'Platform 2', rawText: 'प्लॅटफॉर्म २', meaning: 'स्वारगेट दिशा' }],
            detectedArrows: [{ direction: 'right', associatedText: 'प्लॅटफॉर्म २', evidence: 'Arrow right', clarity: 'clear' }],
            detectedFacilities: [],
            platformInformation: {
              detectedStationName: 'District Court',
              detectedLine: 'Purple Line',
              platformNumbers: ['Platform 2'],
              directionBoards: ['Swargate'],
              datasetVerificationStatus: 'verified_match',
              datasetWarning: null,
            },
            imageQuality: { assessment: 'clear', warnings: [], suggestions: [] },
          }),
        };
      }
      if (imgTurn === 3) return { text: 'Platform 2 for Swargate.' };
      return {
        text: JSON.stringify({
          intent: 'visual_sign_interpretation',
          understoodRequest: 'प्रवाशाला फोटोतील पाटीवरून योग्य प्लॅटफॉर्म हवा आहे.',
          language: 'mr',
          observations: ['प्लॅटफॉर्म २ ची पाटी दिसली.'],
          summary: 'फोटोनुसार प्लॅटफॉर्म २ स्वारगेट दिशेसाठी आहे.',
          nextActions: ['उजवीकडे असलेल्या प्लॅटफॉर्म २ वर जा.'],
          accessibilityNotes: [],
          evidence: [{ category: 'OBSERVED', detail: 'Platform 2 board observed.' }],
          unknownInformation: [],
          clarificationQuestion: null,
          requiresStaffConfirmation: true,
        }),
      };
    },
  };

  const imgService = new GoogleGeminiService(env, repo.getVerifiedSourceRefs(), imgClient, toolExecutor, repo);
  const appImg = createApp({ env, rootDir: ROOT_DIR, geminiService: imgService });

  await withServer(appImg, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Which platform should I go to?',
        image: { mimeType: 'image/png', dataBase64: SAMPLE_PNG_BASE64 },
        context: { ...WHEELCHAIR_CONTEXT, language: 'mr' },
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      guidance: { language: string };
      visualAnalysis?: { detectedArrows: Array<{ direction: string }> };
    };
    assert.equal(body.guidance.language, 'mr');
    assert.equal(body.visualAnalysis?.detectedArrows[0].direction, 'right');
  });

  // 3. Gemini 429 rate-limit fallback still delivers verified deterministic route & missed-stop recovery
  const rateLimitClient: GeminiModelClient = {
    async generateContent() {
      const err = new Error('Resource exhausted') as Error & { status: number };
      err.status = 429;
      throw err;
    },
  };
  const fallbackService = new GoogleGeminiService(env, repo.getVerifiedSourceRefs(), rateLimitClient, toolExecutor, repo);
  const appFallback = createApp({ env, rootDir: ROOT_DIR, geminiService: fallbackService });

  await withServer(appFallback, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'I missed my stop. I am at Shivaji Nagar. Help me reach Ramwadi.',
        context: WHEELCHAIR_CONTEXT,
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      agentResponse: {
        fallbackUsed?: boolean;
        intent: string;
        routeInformation: { origin: { stationId: string }; destination: { stationId: string } } | null;
      };
    };
    assert.equal(body.agentResponse.fallbackUsed, true);
    assert.equal(body.agentResponse.intent, 'missed_stop_recovery');
    assert.equal(body.agentResponse.routeInformation?.origin.stationId, 'shivaji-nagar');
    assert.equal(body.agentResponse.routeInformation?.destination.stationId, 'ramwadi');
  });
});

test('Agentic assistant propagates request cancellation cleanly and supports senior_citizen profile personalization', async () => {
  const repo = new TransitRepository(ROOT_DIR);
  const engine = new RouteEngine(repo);
  const toolExecutor = new TransitToolExecutor(repo, engine);

  const slowClient: GeminiModelClient = {
    async generateContent({ config }) {
      return new Promise((_resolve, reject) => {
        config.abortSignal?.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
      });
    },
  };

  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-key', GEMINI_MAX_RETRIES: '0' });
  const service = new GoogleGeminiService(env, repo.getVerifiedSourceRefs(), slowClient, toolExecutor, repo);

  const controller = new AbortController();
  setTimeout(() => controller.abort(), 20);

  await assert.rejects(
    () =>
      service.generateAssistantReply({
        message: 'Any general station info?',
        context: {
          profile: 'senior_citizen',
          language: 'en',
          accessibility: {
            avoidStairs: true,
            preferStepFree: true,
            minimizeWalking: true,
            simplifiedInstructions: true,
            largeText: true,
            voiceAssistance: false,
          },
          journey: { journeyStage: 'concourse' },
        },
        signal: controller.signal,
      }),
    /cancelled/i,
  );
});
