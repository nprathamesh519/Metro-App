import { z } from 'zod';
import { JOURNEY_STAGES, PASSENGER_PROFILES, SUPPORTED_LANGUAGES } from './preferences.js';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB decoded limit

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
