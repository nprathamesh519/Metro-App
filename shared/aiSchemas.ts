import { z } from 'zod';
import {
  ACCESSIBILITY_ISSUE_CATEGORY_IDS,
  ASSISTANCE_NEED_IDS,
  JOURNEY_STAGES,
  PASSENGER_PROFILES,
  SUPPORTED_LANGUAGES,
} from './preferences.js';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB decoded limit

export const ALLOWED_AUDIO_MIME_TYPES = [
  'audio/webm',
  'audio/ogg',
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
] as const;
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB decoded limit

export function normalizeAudioMimeType(rawMime: string): string {
  return rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
}

export const audioPayloadSchema = z
  .object({
    mimeType: z
      .string()
      .trim()
      .transform(normalizeAudioMimeType)
      .refine(
        (val): val is (typeof ALLOWED_AUDIO_MIME_TYPES)[number] =>
          (ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(val),
        {
          message:
            'Unsupported audio format. Use WEBM, OGG, MP3, WAV, M4A, AAC, MP4 audio, or FLAC.',
        },
      ),
    dataBase64: z
      .string()
      .trim()
      .min(16, 'Audio recording is empty or invalid.')
      .max(6_000_000, 'Encoded audio exceeds maximum allowed size.'),
  })
  .superRefine((val, ctx) => {
    const cleaned = val.dataBase64.replace(/^data:audio\/[a-zA-Z0-9.+-]+(?:;[^;,]+)*;base64,/, '');
    if (!/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dataBase64'],
        message: 'Audio payload must be valid base64-encoded data.',
      });
      return;
    }
    const approxBytes = Math.floor((cleaned.length * 3) / 4);
    if (approxBytes > MAX_AUDIO_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dataBase64'],
        message: 'Decoded audio size exceeds the 4 MB limit.',
      });
    }
  });

export const imagePayloadSchema = z
  .object({
    mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
    dataBase64: z
      .string()
      .trim()
      .min(16, 'Image payload is empty or invalid.')
      .max(6_000_000, 'Encoded image exceeds maximum allowed size.'),
  })
  .superRefine((val, ctx) => {
    const cleaned = val.dataBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    if (!/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dataBase64'],
        message: 'Image must be valid base64-encoded data.',
      });
      return;
    }
    const approxBytes = Math.floor((cleaned.length * 3) / 4);
    if (approxBytes > MAX_IMAGE_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dataBase64'],
        message: 'Decoded image size exceeds the 4 MB limit.',
      });
    }
  });

export const passengerMobilityContextSchema = z.object({
  profile: z.enum(PASSENGER_PROFILES as [string, ...string[]]),
  language: z.enum(SUPPORTED_LANGUAGES as [string, ...string[]]),
  accessibility: z.object({
    avoidStairs: z.boolean(),
    preferStepFree: z.boolean(),
    minimizeWalking: z.boolean(),
    simplifiedInstructions: z.boolean(),
    largeText: z.boolean(),
    voiceAssistance: z.boolean(),
  }),
  journey: z.object({
    originId: z.string().trim().max(80).optional(),
    origin: z.string().trim().max(120).optional(),
    destinationId: z.string().trim().max(80).optional(),
    destination: z.string().trim().max(120).optional(),
    currentStationId: z.string().trim().max(80).optional(),
    currentStation: z.string().trim().max(120).optional(),
    journeyStage: z.enum(JOURNEY_STAGES as [string, ...string[]]).default('pre_trip'),
    selectedRouteSummary: z.string().trim().max(600).optional(),
  }),
});

export const journeyPlanRequestSchema = z.object({
  originId: z.string().trim().min(1, 'Origin station ID is required.').max(80),
  destinationId: z.string().trim().min(1, 'Destination station ID is required.').max(80),
  preferences: z
    .object({
      avoidStairs: z.boolean().optional(),
      preferStepFree: z.boolean().optional(),
      minimizeWalking: z.boolean().optional(),
    })
    .optional(),
});

export const journeyRecoverRequestSchema = z.object({
  currentStationId: z.string().trim().min(1, 'Current station ID is required.').max(80),
  destinationId: z.string().trim().min(1, 'Destination station ID is required.').max(80),
  scenario: z.enum(['missed_stop', 'wrong_route', 'disruption']).default('missed_stop'),
  context: passengerMobilityContextSchema.optional(),
});

export const conversationTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().trim().min(1).max(2000),
});

export const visionRequestSchema = z.object({
  image: imagePayloadSchema,
  question: z.string().trim().max(1000).optional(),
  context: passengerMobilityContextSchema,
  history: z.array(conversationTurnSchema).max(6).optional().default([]),
});

export const assistantRequestSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a question or message.').max(1500),
  image: imagePayloadSchema.optional(),
  context: passengerMobilityContextSchema,
  history: z.array(conversationTurnSchema).max(8).optional().default([]),
});

export const evidenceItemSchema = z.object({
  category: z.enum(['VERIFIED', 'OBSERVED', 'UNCONFIRMED']),
  detail: z.string().trim().min(1).max(500),
  sourceRef: z.string().trim().max(200).optional(),
});

export const structuredMobilityGuidanceSchema = z.object({
  intent: z.string().trim().min(1).max(100),
  language: z.enum(['en', 'mr', 'hi']),
  observations: z.array(z.string().trim().min(1).max(400)).max(12),
  summary: z.string().trim().min(1).max(1200),
  nextActions: z.array(z.string().trim().min(1).max(400)).max(8),
  accessibilityNotes: z.array(z.string().trim().min(1).max(400)).max(8),
  evidence: z.array(evidenceItemSchema).min(1).max(12),
  unknownInformation: z.array(z.string().trim().min(1).max(400)).max(10),
  clarificationQuestion: z.string().trim().min(1).max(400).nullable(),
  requiresStaffConfirmation: z.boolean(),
});

/**
 * JSON Schema passed to Gemini structured output (responseJsonSchema).
 */
export const STRUCTURED_MOBILITY_GUIDANCE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'intent',
    'language',
    'observations',
    'summary',
    'nextActions',
    'accessibilityNotes',
    'evidence',
    'unknownInformation',
    'clarificationQuestion',
    'requiresStaffConfirmation',
  ],
  properties: {
    intent: {
      type: 'string',
      description:
        'Short mobility intent slug such as signage_interpretation, route_planning, journey_recovery, station_info, accessibility_guidance, clarification_needed, or off_topic_redirect.',
    },
    language: {
      type: 'string',
      enum: ['en', 'mr', 'hi'],
      description: 'Must match the requested passenger language.',
    },
    observations: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Only clearly visible facts from the uploaded image or explicit facts stated by the user/tool outputs.',
    },
    summary: {
      type: 'string',
      description: 'Plain-language explanation of what the observed or verified transit data means for the passenger.',
    },
    nextActions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Concrete, safe, step-by-step actions tailored to the passenger context.',
    },
    accessibilityNotes: {
      type: 'array',
      items: { type: 'string' },
      description: 'Notes reflecting the passenger profile, documented station facilities, and live-confirmation reminders.',
    },
    evidence: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['category', 'detail'],
        properties: {
          category: {
            type: 'string',
            enum: ['VERIFIED', 'OBSERVED', 'UNCONFIRMED'],
          },
          detail: { type: 'string' },
          sourceRef: { type: 'string' },
        },
      },
      description:
        'Evidence supporting the guidance. Use VERIFIED ONLY with an exact sourceRef returned by an executed transit tool or dataset record. Use OBSERVED for media/user facts and UNCONFIRMED for uncertain or live operational claims.',
    },
    unknownInformation: {
      type: 'array',
      items: { type: 'string' },
      description: 'Missing, illegible, or live operational details (schedules, live lift status, fares) that require confirmation.',
    },
    clarificationQuestion: {
      type: ['string', 'null'],
      description:
        'A concise question asking for a clearer image or missing detail if needed; null when information is sufficient.',
    },
    requiresStaffConfirmation: {
      type: 'boolean',
      description: 'True when signage is unclear or when live station conditions/accessibility paths require staff confirmation.',
    },
  },
} as const;

export const audioAnnouncementRequestSchema = z.object({
  audio: audioPayloadSchema,
  question: z.string().trim().max(500).optional(),
  context: passengerMobilityContextSchema,
});

export const announcementGuidanceSchema = z.object({
  language: z.enum(['en', 'mr', 'hi']),
  clarity: z.enum(['clear', 'partially_unclear', 'unclear']),
  heardAudioLanguage: z.string().trim().min(1).max(80),
  transcriptOrSummary: z.string().trim().min(1).max(1600),
  translatedSummary: z.string().trim().min(1).max(1600),
  recommendedNextAction: z.array(z.string().trim().min(1).max(400)).min(1).max(8),
  mentionedStationsOrPlatforms: z.array(z.string().trim().min(1).max(120)).max(10),
  unclearOrUnconfirmedDetails: z.array(z.string().trim().min(1).max(400)).max(10),
  clarificationPrompt: z.string().trim().min(1).max(400).nullable(),
  requiresStaffConfirmation: z.boolean(),
  evidence: z.array(evidenceItemSchema).min(1).max(12),
});

export const ANNOUNCEMENT_GUIDANCE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'language',
    'clarity',
    'heardAudioLanguage',
    'transcriptOrSummary',
    'translatedSummary',
    'recommendedNextAction',
    'mentionedStationsOrPlatforms',
    'unclearOrUnconfirmedDetails',
    'clarificationPrompt',
    'requiresStaffConfirmation',
    'evidence',
  ],
  properties: {
    language: { type: 'string', enum: ['en', 'mr', 'hi'] },
    clarity: { type: 'string', enum: ['clear', 'partially_unclear', 'unclear'] },
    heardAudioLanguage: {
      type: 'string',
      description: 'Spoken language detected in the announcement clip (or "Unclear").',
    },
    transcriptOrSummary: {
      type: 'string',
      description: 'Faithful transcript or close summary ONLY of clearly heard audio words. Never guess unclear platform numbers or delays.',
    },
    translatedSummary: {
      type: 'string',
      description: 'Meaningful translation/explanation in the requested passenger language.',
    },
    recommendedNextAction: {
      type: 'array',
      items: { type: 'string' },
      minItems: 1,
      description: 'Safe, actionable steps tailored to the passenger context and what was actually heard.',
    },
    mentionedStationsOrPlatforms: {
      type: 'array',
      items: { type: 'string' },
      description: 'Stations, lines, or platform numbers explicitly audible in the recording; empty if not clearly heard.',
    },
    unclearOrUnconfirmedDetails: {
      type: 'array',
      items: { type: 'string' },
      description: 'Parts obscured by background noise or requiring station staff verification.',
    },
    clarificationPrompt: {
      type: ['string', 'null'],
      description: 'Explicit request for a clearer recording or staff confirmation when audio is unclear or noisy; null if clear.',
    },
    requiresStaffConfirmation: { type: 'boolean' },
    evidence: STRUCTURED_MOBILITY_GUIDANCE_JSON_SCHEMA.properties.evidence,
  },
} as const;

export const assistanceCardRequestSchema = z
  .object({
    selectedNeeds: z.array(z.enum(ASSISTANCE_NEED_IDS)).max(7).default([]),
    customNote: z.string().trim().max(400).optional(),
    context: passengerMobilityContextSchema,
  })
  .superRefine((val, ctx) => {
    const hasNeeds = val.selectedNeeds.length > 0;
    const hasNote = Boolean(val.customNote && val.customNote.trim().length > 0);
    if (!hasNeeds && !hasNote) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['selectedNeeds'],
        message: 'Select at least one assistance requirement or describe your need.',
      });
    }
  });

export const assistanceCardContentSchema = z.object({
  titleEn: z.string().trim().min(1).max(120),
  titleMr: z.string().trim().min(1).max(160),
  titleHi: z.string().trim().min(1).max(160),
  messageEn: z.string().trim().min(1).max(500),
  messageMr: z.string().trim().min(1).max(600),
  messageHi: z.string().trim().min(1).max(600),
  stationContextLabel: z.string().trim().min(1).max(160).nullable(),
  disclaimerNote: z.string().trim().min(1).max(300),
});

export const ASSISTANCE_CARD_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'titleEn',
    'titleMr',
    'titleHi',
    'messageEn',
    'messageMr',
    'messageHi',
    'stationContextLabel',
    'disclaimerNote',
  ],
  properties: {
    titleEn: { type: 'string', description: 'Short high-contrast heading in English.' },
    titleMr: { type: 'string', description: 'Short high-contrast heading in Marathi (Devanagari).' },
    titleHi: { type: 'string', description: 'Short high-contrast heading in Hindi (Devanagari).' },
    messageEn: { type: 'string', description: 'Concise, polite request for metro staff in English.' },
    messageMr: { type: 'string', description: 'Concise, polite request for metro staff in Marathi (Devanagari).' },
    messageHi: { type: 'string', description: 'Concise, polite request for metro staff in Hindi (Devanagari).' },
    stationContextLabel: {
      type: ['string', 'null'],
      description: 'Confirmed station / destination label if provided in context, otherwise null.',
    },
    disclaimerNote: {
      type: 'string',
      description: 'Brief neutral note stating only passenger-selected assistance items are shown.',
    },
  },
} as const;

export const issueReportRequestSchema = z
  .object({
    image: imagePayloadSchema,
    category: z.enum(ACCESSIBILITY_ISSUE_CATEGORY_IDS),
    stationId: z.string().trim().max(80).optional(),
    confirmedStationName: z.string().trim().max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    language: z.enum(['en', 'mr', 'hi']).default('en'),
  })
  .superRefine((val, ctx) => {
    const hasId = Boolean(val.stationId && val.stationId.trim().length > 0);
    const hasName = Boolean(val.confirmedStationName && val.confirmedStationName.trim().length > 0);
    if (!hasId && !hasName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['stationId'],
        message: 'Confirm the station where this issue was observed before generating a report.',
      });
    }
  });

export const issueReportModelOutputSchema = z.object({
  issueCategoryLabel: z.string().trim().min(1).max(120),
  observedInformation: z.array(z.string().trim().min(1).max(400)).min(1).max(10),
  passengerImpact: z.string().trim().min(1).max(600),
  description: z.string().trim().min(1).max(1000),
  suggestedCorrectiveAction: z.array(z.string().trim().min(1).max(400)).min(1).max(8),
  unconfirmedInformation: z.array(z.string().trim().min(1).max(400)).min(1).max(10),
});

export const ISSUE_REPORT_MODEL_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'issueCategoryLabel',
    'observedInformation',
    'passengerImpact',
    'description',
    'suggestedCorrectiveAction',
    'unconfirmedInformation',
  ],
  properties: {
    issueCategoryLabel: { type: 'string' },
    observedInformation: {
      type: 'array',
      items: { type: 'string' },
      minItems: 1,
      description: 'Only concrete physical facts visibly seen in the uploaded image.',
    },
    passengerImpact: {
      type: 'string',
      description: 'How the visible issue could affect commuters or step-free access.',
    },
    description: {
      type: 'string',
      description: 'Clear, factual summary for station staff combining visible facts and optional passenger note.',
    },
    suggestedCorrectiveAction: {
      type: 'array',
      items: { type: 'string' },
      minItems: 1,
      description: 'Constructive inspection or maintenance steps for station staff.',
    },
    unconfirmedInformation: {
      type: 'array',
      items: { type: 'string' },
      minItems: 1,
      description: 'Details not visible in the photo (cause, duration, alternate pathway availability, official ticket IDs).',
    },
  },
} as const;
