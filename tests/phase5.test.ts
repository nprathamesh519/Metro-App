import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import { loadVerifiedSourceRefs } from '../server/src/services/evidenceValidator.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';
import {
  findMatchingStationFromSpeech,
  parseTripFromSpeech,
  stationMatchesQuery,
} from '../client/src/utils/stationVoiceMatcher.js';
import {
  GoogleGeminiService,
  type GeminiModelClient,
  type GeminiSdkGenerateParams,
} from '../server/src/services/geminiService.js';

const SAMPLE_TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const SAMPLE_AUDIO_BASE64 = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const SAMPLE_CONTEXT = {
  profile: 'senior_citizen' as const,
  language: 'mr' as const,
  accessibility: {
    avoidStairs: true,
    preferStepFree: true,
    minimizeWalking: true,
    simplifiedInstructions: true,
    largeText: true,
    voiceAssistance: false,
  },
  journey: {
    origin: 'Vanaz',
    originId: 'vanaz',
    destination: 'Swargate',
    destinationId: 'swargate',
    currentStation: 'District Court',
    currentStationId: 'district-court',
    journeyStage: 'platform' as const,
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

test('POST /api/ai/audio, /api/ai/assistance-card, and /api/reports/generate return 503 when unconfigured', async () => {
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: '' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const audioRes = await fetch(`${baseUrl}/api/ai/audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audio: { mimeType: 'audio/wav', dataBase64: SAMPLE_AUDIO_BASE64 },
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(audioRes.status, 503);

    const cardRes = await fetch(`${baseUrl}/api/ai/assistance-card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedNeeds: ['finding_lift'],
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(cardRes.status, 503);

    const reportRes = await fetch(`${baseUrl}/api/reports/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        category: 'blocked_ramp',
        stationId: 'district-court',
        language: 'en',
      }),
    });
    assert.equal(reportRes.status, 503);
  });
});

test('Phase 5 endpoints validate invalid MIME types, empty inputs, and unknown stations with 400', async () => {
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-placeholder' });
  const app = createApp({ env });

  await withServer(app, async (baseUrl) => {
    const badAudio = await fetch(`${baseUrl}/api/ai/audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audio: { mimeType: 'text/plain', dataBase64: SAMPLE_AUDIO_BASE64 },
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(badAudio.status, 400);

    const emptyCard = await fetch(`${baseUrl}/api/ai/assistance-card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedNeeds: [],
        customNote: '   ',
        context: SAMPLE_CONTEXT,
      }),
    });
    assert.equal(emptyCard.status, 400);

    const unknownStationReport = await fetch(`${baseUrl}/api/reports/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        category: 'blocked_ramp',
        stationId: 'nonexistent-station-xyz',
        language: 'en',
      }),
    });
    assert.equal(unknownStationReport.status, 400);
    const reportErr = (await unknownStationReport.json()) as { error: { code: string } };
    assert.equal(reportErr.error.code, 'INVALID_STATION');
  });
});

test('POST /api/ai/audio normalizes codecs MIME and downgrades unverified schedule claims', async () => {
  let capturedMime = '';
  const fakeClient: GeminiModelClient = {
    async generateContent(params: GeminiSdkGenerateParams) {
      const contents = params.contents as Array<{ parts: Array<{ inlineData?: { mimeType?: string } }> }>;
      capturedMime = contents[0]?.parts[0]?.inlineData?.mimeType ?? '';
      return {
        text: JSON.stringify({
          language: 'mr',
          clarity: 'partially_unclear',
          heardAudioLanguage: 'Marathi',
          transcriptOrSummary: 'पुढील स्थानक डिस्ट्रिक्ट कोर्ट.',
          translatedSummary: 'पुढचे स्थानक डिस्ट्रिक्ट कोर्ट आहे. प्लॅटफॉर्म क्रमांक अस्पष्ट आहे.',
          recommendedNextAction: ['स्टेशन कर्मचाऱ्यांकडून प्लॅटफॉर्म तपासा.'],
          mentionedStationsOrPlatforms: ['District Court'],
          unclearOrUnconfirmedDetails: ['प्लॅटफॉर्म क्रमांक स्पष्ट ऐकू आला नाही.'],
          clarificationPrompt: 'आवाज स्पष्ट नसल्यास पुन्हा रेकॉर्ड करा किंवा कर्मचाऱ्यांना विचारा.',
          requiresStaffConfirmation: true,
          evidence: [
            { category: 'OBSERVED', detail: 'Audio mentions District Court.' },
            { category: 'VERIFIED', detail: 'Train departs at 12:15 PM', sourceRef: 'fake-timetable' },
          ],
        }),
        usageMetadata: { promptTokenCount: 150, candidatesTokenCount: 90, totalTokenCount: 240 },
      };
    },
  };

  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-placeholder' });
  const verifiedRefs = loadVerifiedSourceRefs(process.cwd());
  const service = new GoogleGeminiService(env, verifiedRefs, fakeClient);
  const app = createApp({ env, geminiService: service });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audio: { mimeType: 'audio/webm;codecs=opus', dataBase64: SAMPLE_AUDIO_BASE64 },
        context: SAMPLE_CONTEXT,
      }),
    });

    assert.equal(res.status, 200);
    assert.equal(capturedMime, 'audio/webm');
    const body = (await res.json()) as {
      announcement: {
        language: string;
        clarity: string;
        requiresStaffConfirmation: boolean;
        evidence: Array<{ category: string; sourceRef?: string }>;
      };
      meta: { downgradedVerifiedClaims: number };
    };

    assert.equal(body.announcement.language, 'mr');
    assert.equal(body.announcement.clarity, 'partially_unclear');
    assert.equal(body.announcement.requiresStaffConfirmation, true);
    assert.equal(body.meta.downgradedVerifiedClaims, 1);
    assert.equal(body.announcement.evidence[1].category, 'UNCONFIRMED');
  });
});

test('POST /api/ai/assistance-card generates concise English, Marathi, Hindi staff card', async () => {
  const fakeClient: GeminiModelClient = {
    async generateContent() {
      return {
        text: JSON.stringify({
          titleEn: 'Lift Assistance Needed',
          titleMr: 'लिफ्टची मदत हवी आहे',
          titleHi: 'लिफ़्ट की मदद चाहिए',
          messageEn: 'Could you please show me the way to the lift?',
          messageMr: 'कृपया मला लिफ्टकडे जाण्याचा रस्ता दाखवाल का?',
          messageHi: 'कृपया मुझे लिफ़्ट तक जाने का रास्ता दिखाएं।',
          stationContextLabel: 'Current station: District Court • Destination: Swargate',
          disclaimerNote: 'Shows only passenger-selected assistance options.',
        }),
      };
    },
  };

  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-placeholder' });
  const service = new GoogleGeminiService(env, new Set(), fakeClient);
  const app = createApp({ env, geminiService: service });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai/assistance-card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedNeeds: ['finding_lift', 'avoid_stairs'],
        context: SAMPLE_CONTEXT,
      }),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      card: {
        titleEn: string;
        titleMr: string;
        titleHi: string;
        messageMr: string;
        messageHi: string;
        stationContextLabel: string;
      };
    };
    assert.equal(body.card.titleEn, 'Lift Assistance Needed');
    assert.match(body.card.messageMr, /[\u0900-\u097F]/);
    assert.match(body.card.messageHi, /[\u0900-\u097F]/);
    assert.equal(body.card.stationContextLabel, 'Current station: District Court • Destination: Swargate');
  });
});

test('POST /api/reports/generate produces passenger-review report with verified station name', async () => {
  const fakeClient: GeminiModelClient = {
    async generateContent() {
      return {
        text: JSON.stringify({
          issueCategoryLabel: 'Blocked Ramp',
          observedInformation: ['Barricade placed across the access ramp entrance.'],
          passengerImpact: 'Blocks step-free wheelchair and senior access to the entrance.',
          description: 'A temporary barricade is obstructing the station ramp at District Court.',
          suggestedCorrectiveAction: ['Inspect entrance ramp and clear obstruction or guide passengers to an open accessible entry.'],
          unconfirmedInformation: ['Duration of barrier placement and alternate open ramp location are unknown.'],
        }),
      };
    },
  };

  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-placeholder' });
  const verifiedRefs = loadVerifiedSourceRefs(process.cwd());
  const service = new GoogleGeminiService(env, verifiedRefs, fakeClient);
  const app = createApp({ env, geminiService: service });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/reports/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        category: 'blocked_ramp',
        stationId: 'district-court',
        description: 'Ramp blocked near entrance',
        language: 'en',
      }),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      report: {
        issueCategory: string;
        confirmedStation: string;
        requiresPassengerReview: boolean;
        timestamp: string;
        observedInformation: string[];
      };
    };

    assert.equal(body.report.issueCategory, 'blocked_ramp');
    assert.equal(body.report.confirmedStation, 'District Court');
    assert.equal(body.report.requiresPassengerReview, true);
    assert.ok(Date.parse(body.report.timestamp) > 0);
    assert.equal(body.report.observedInformation.length, 1);
  });
});

test('Voice station matcher parses English, Marathi, and Hindi station and trip utterances accurately', () => {
  const repo = new TransitRepository(process.cwd());
  const operational = repo.listStations({ includeNonOperational: false });

  const enTrip = parseTripFromSpeech('Vanaz to Swargate', operational);
  assert.equal(enTrip.origin?.stationId, 'vanaz');
  assert.equal(enTrip.destination?.stationId, 'swargate');

  const mrTrip = parseTripFromSpeech('वनाझ ते स्वारगेट', operational);
  assert.equal(mrTrip.origin?.stationId, 'vanaz');
  assert.equal(mrTrip.destination?.stationId, 'swargate');

  const hiTrip = parseTripFromSpeech('पिंपरी से शिवाजीनगर तक जाना है', operational);
  assert.equal(hiTrip.origin?.stationId, 'pcmc-bhavan');
  assert.equal(hiTrip.destination?.stationId, 'shivaji-nagar');

  const singleMr = findMatchingStationFromSpeech('जिल्हा न्यायालय', operational);
  assert.equal(singleMr?.stationId, 'district-court');

  const unknown = findMatchingStationFromSpeech('random nonexistent place', operational);
  assert.equal(unknown, null);

  const swargateStation = repo.getStationById('swargate');
  assert.ok(swargateStation);
  assert.equal(stationMatchesQuery(swargateStation, 'स्वार'), true);
  assert.equal(stationMatchesQuery(swargateStation, 'vanaz'), false);
});
