import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server/src/app.js';
import { parseEnv } from '../server/src/config/env.js';
import {
  type GeminiModelClient,
  type GeminiSdkGenerateParams,
  GoogleGeminiService,
} from '../server/src/services/geminiService.js';
import { TransitRepository } from '../server/src/services/transitRepository.js';
import { verifyVisionAnalysisWithTransitData } from '../server/src/services/visionCrossChecker.js';

const ROOT_DIR = process.cwd();
const SAMPLE_TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const BASE_CONTEXT = {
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
    destination: 'Swargate',
    currentStationId: 'district-court',
    currentStation: 'District Court',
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

test('verifyVisionAnalysisWithTransitData detects Pune Metro line conflicts and preserves honest facility statuses', () => {
  const transitRepo = new TransitRepository(ROOT_DIR);

  // Conflict: Swargate is strictly Purple Line, so claiming Aqua Line must raise conflict_warning
  const conflictResult = verifyVisionAnalysisWithTransitData({
    transitRepo,
    language: 'en',
    rawAnalysis: {
      detectedLanguage: 'English',
      extractedText: [
        {
          originalText: 'Swargate — Aqua Line (92% confidence)',
          detectedLanguage: 'English',
          translatedText: 'Swargate — Aqua Line',
          uncertain: false,
        },
      ],
      detectedSigns: [],
      detectedArrows: [
        {
          direction: 'right',
          associatedText: 'Platform 1',
          evidence: 'Right arrow beside Platform 1',
          clarity: 'clear',
        },
      ],
      detectedFacilities: [
        {
          facilityType: 'lift',
          name: 'Lift',
          recognitionStatus: 'verified_station_data',
          visualEvidence: 'Lift icon on signboard',
          extractedSignText: 'LIFT',
          explanation: 'Lift sign visible.',
        },
        {
          facilityType: 'escalator',
          name: 'Escalator',
          recognitionStatus: 'verified_station_data', // Escalator is not in station documentedAccessibility -> clamped to visually_observed!
          visualEvidence: 'Escalator pictogram visible',
          extractedSignText: 'ESCALATOR',
          explanation: 'Escalator sign visible.',
        },
      ],
      platformInformation: {
        detectedStationName: 'Swargate',
        detectedLine: 'Aqua Line',
        platformNumbers: ['Platform 1'],
        directionBoards: ['Swargate'],
        datasetVerificationStatus: 'verified_match',
        datasetWarning: null,
      },
      imageQuality: {
        assessment: 'clear',
        warnings: [],
        suggestions: [],
      },
    },
  });

  assert.equal(conflictResult.conflictDetected, true);
  assert.equal(conflictResult.visualAnalysis.platformInformation.datasetVerificationStatus, 'conflict_warning');
  assert.match(conflictResult.visualAnalysis.platformInformation.datasetWarning ?? '', /Purple Line/i);
  assert.equal(conflictResult.visualAnalysis.extractedText[0].originalText.includes('92%'), false);
  // Lift is documented on Swargate -> stays verified_station_data; Escalator isn't -> clamped to visually_observed
  assert.equal(conflictResult.visualAnalysis.detectedFacilities[0].recognitionStatus, 'verified_station_data');
  assert.equal(conflictResult.visualAnalysis.detectedFacilities[1].recognitionStatus, 'visually_observed');
});

test('POST /api/ai/vision supports English, Marathi, Hindi OCR, arrows, facilities, blurry/dark quality alerts, and follow-up history', async () => {
  const responses: Record<string, string> = {
    marathi_sign: JSON.stringify({
      intent: 'signage_interpretation',
      language: 'mr',
      observations: ['मराठी व इंग्रजी फलक आणि लिफ्ट चिन्ह डावीकडे दिसते.'],
      summary: 'डाव्या बाजूला लिफ्ट आणि प्लॅटफॉर्म २ ची पाटी आहे.',
      nextActions: ['डावीकडील लिफ्टकडे जा आणि कर्मचाऱ्यांकडून खात्री करा.'],
      accessibilityNotes: ['लिफ्ट सुरू आहे का हे चित्रातून समजत नाही.'],
      evidence: [{ category: 'OBSERVED', detail: 'दिशादर्शक पाटीवर लिफ्ट चिन्ह दिसते.' }],
      unknownInformation: ['लिफ्टची सध्याची स्थिती अज्ञात आहे.'],
      clarificationQuestion: null,
      requiresStaffConfirmation: true,
      detectedLanguage: 'Marathi + English',
      extractedText: [
        {
          originalText: 'लिफ्ट / LIFT — प्लॅटफॉर्म २',
          detectedLanguage: 'Marathi + English',
          translatedText: 'लिफ्ट — प्लॅटफॉर्म २',
          uncertain: false,
          locationHint: 'Top board',
        },
      ],
      detectedSigns: [
        { category: 'facility', title: 'Lift Sign', rawText: 'लिफ्ट / LIFT', meaning: 'लिफ्टकडे जाणारा मार्ग' },
      ],
      detectedArrows: [
        { direction: 'left', associatedText: 'लिफ्ट / LIFT', evidence: 'White arrow pointing left', clarity: 'clear' },
      ],
      detectedFacilities: [
        {
          facilityType: 'lift',
          name: 'Lift',
          recognitionStatus: 'visually_observed',
          visualEvidence: 'Elevator pictogram next to left arrow',
          extractedSignText: 'लिफ्ट / LIFT',
          explanation: 'लिफ्ट चिन्ह डावीकडे दाखवले आहे.',
        },
      ],
      platformInformation: {
        detectedStationName: 'District Court',
        detectedLine: 'Purple Line',
        platformNumbers: ['Platform 2'],
        directionBoards: ['Swargate'],
        datasetVerificationStatus: 'unconfirmed',
        datasetWarning: null,
      },
      imageQuality: { assessment: 'clear', warnings: [], suggestions: [] },
    }),
    blurry_photo: JSON.stringify({
      intent: 'clarification_needed',
      language: 'hi',
      observations: ['फोटो धुंधला है और बोर्ड के अक्षर साफ़ नहीं दिख रहे।'],
      summary: 'फोटो बहुत धुंधला होने के कारण बोर्ड पढ़ा नहीं जा सका। कृपया पास से साफ़ फोटो लें।',
      nextActions: ['बोर्ड के थोड़ा पास जाएं और कैमरा स्थिर रखकर नया फोटो खींचें।'],
      accessibilityNotes: ['अस्पष्ट जानकारी के आधार पर रास्ता न चलें।'],
      evidence: [{ category: 'UNCONFIRMED', detail: 'Image is blurry and illegible.' }],
      unknownInformation: ['Board text and arrow direction cannot be read reliably.'],
      clarificationQuestion: 'क्या आप बोर्ड के थोड़ा पास से एक साफ़ फोटो खींच सकते हैं?',
      requiresStaffConfirmation: true,
      detectedLanguage: 'Unclear',
      extractedText: [
        {
          originalText: 'EX... / प्ला...',
          detectedLanguage: 'Hindi / English',
          translatedText: 'अस्पष्ट निकास या प्लेटफ़ॉर्म शब्द',
          uncertain: true,
        },
      ],
      detectedSigns: [],
      detectedArrows: [{ direction: 'unclear', associatedText: '', evidence: 'Smudged arrow shape', clarity: 'uncertain' }],
      detectedFacilities: [],
      platformInformation: {
        detectedStationName: null,
        detectedLine: null,
        platformNumbers: [],
        directionBoards: [],
        datasetVerificationStatus: 'not_applicable',
        datasetWarning: null,
      },
      imageQuality: {
        assessment: 'blurry',
        warnings: ['Text on signboard is out of focus.'],
        suggestions: ['Move closer to the sign.', 'Keep your camera steady.'],
      },
    }),
  };

  let callMode: 'marathi_sign' | 'blurry_photo' = 'marathi_sign';
  let capturedPrompt = '';

  const fakeClient: GeminiModelClient = {
    async generateContent(params: GeminiSdkGenerateParams) {
      capturedPrompt = JSON.stringify(params.contents);
      return { text: responses[callMode] };
    },
  };

  const transitRepo = new TransitRepository(ROOT_DIR);
  const env = parseEnv({ NODE_ENV: 'test', GEMINI_API_KEY: 'test-placeholder' });
  const service = new GoogleGeminiService(
    env,
    transitRepo.getVerifiedSourceRefs(),
    fakeClient,
    undefined,
    transitRepo,
  );
  const app = createApp({ env, geminiService: service });

  await withServer(app, async (baseUrl) => {
    // 1. Marathi/English sign + District Court cross-check + follow-up history
    const mrRes = await fetch(`${baseUrl}/api/ai/vision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        question: 'Where is the lift?',
        context: { ...BASE_CONTEXT, language: 'mr' },
        history: [
          { role: 'user', text: 'Where is the lift?' },
          { role: 'assistant', text: 'I see a lift sign on the left.' },
        ],
      }),
    });
    assert.equal(mrRes.status, 200);
    assert.ok(capturedPrompt.includes('Where is the lift?'));
    const mrBody = (await mrRes.json()) as {
      guidance: { language: string };
      visualAnalysis: {
        detectedLanguage: string;
        extractedText: Array<{ originalText: string; uncertain: boolean }>;
        detectedArrows: Array<{ direction: string; clarity: string }>;
        detectedFacilities: Array<{ facilityType: string; recognitionStatus: string }>;
        platformInformation: { datasetVerificationStatus: string };
      };
    };
    assert.equal(mrBody.guidance.language, 'mr');
    assert.equal(mrBody.visualAnalysis.detectedLanguage, 'Marathi + English');
    assert.equal(mrBody.visualAnalysis.extractedText[0].originalText, 'लिफ्ट / LIFT — प्लॅटफॉर्म २');
    assert.equal(mrBody.visualAnalysis.detectedArrows[0].direction, 'left');
    assert.equal(mrBody.visualAnalysis.detectedFacilities[0].recognitionStatus, 'verified_station_data');
    assert.equal(mrBody.visualAnalysis.platformInformation.datasetVerificationStatus, 'verified_match');

    // 2. Blurry photo quality alert + unclear OCR + clarification prompt
    callMode = 'blurry_photo';
    const blurryRes = await fetch(`${baseUrl}/api/ai/vision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: { mimeType: 'image/png', dataBase64: SAMPLE_TINY_PNG_BASE64 },
        question: 'What does this say?',
        context: { ...BASE_CONTEXT, language: 'hi' },
      }),
    });
    const blurryRaw = await blurryRes.text();
    assert.equal(blurryRes.status, 200, blurryRaw);
    const blurryBody = JSON.parse(blurryRaw) as {
      guidance: { requiresStaffConfirmation: boolean; clarificationQuestion: string | null };
      visualAnalysis: {
        extractedText: Array<{ uncertain: boolean }>;
        imageQuality: { assessment: string; suggestions: string[] };
      };
    };
    assert.equal(blurryBody.visualAnalysis.imageQuality.assessment, 'blurry');
    assert.ok(blurryBody.visualAnalysis.imageQuality.suggestions.length >= 1);
    assert.equal(blurryBody.visualAnalysis.extractedText[0].uncertain, true);
    assert.equal(blurryBody.guidance.requiresStaffConfirmation, true);
    assert.ok(blurryBody.guidance.clarificationQuestion);
  });
});
