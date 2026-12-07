import { z } from 'zod';
import { passengerMobilityContextSchema } from './aiSchemas.js';
import { SUPPORTED_LANGUAGES } from './preferences.js';

export const indoorRouteRequestSchema = z.object({
  stationId: z.string().trim().min(1, 'Station ID is required.').max(80),
  startLocationId: z.string().trim().min(1, 'Starting location ID is required.').max(100),
  destinationLocationId: z.string().trim().min(1, 'Destination location ID is required.').max(100),
  language: z.enum(SUPPORTED_LANGUAGES as [string, ...string[]]).default('en'),
  preferences: z
    .object({
      avoidStairs: z.boolean().optional(),
      preferStepFree: z.boolean().optional(),
      minimizeWalking: z.boolean().optional(),
    })
    .optional(),
});

export const indoorQrResolveRequestSchema = z.object({
  qrPayload: z.string().trim().min(1, 'QR payload cannot be empty.').max(500),
});

export const indoorAssistRequestSchema = z.object({
  stationId: z.string().trim().min(1).max(80),
  startLocationId: z.string().trim().min(1).max(100),
  destinationLocationId: z.string().trim().min(1).max(100),
  question: z.string().trim().max(500).optional(),
  context: passengerMobilityContextSchema,
});
