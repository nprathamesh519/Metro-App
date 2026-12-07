import { Router, type RequestHandler } from 'express';
import {
  EMERGENCY_CATEGORY_IDS,
  EMERGENCY_SERVICE_DISCLAIMER,
  EMERGENCY_SITUATION_IDS,
  classifyEmergencyMessage,
  type EmergencyCategoryId,
  type EmergencySituationId,
} from '../../../shared/emergency.js';
import {
  emergencyAssistRequestSchema,
  emergencyReportRequestSchema,
} from '../../../shared/aiSchemas.js';
import { SUPPORTED_LANGUAGES } from '../../../shared/preferences.js';
import type { EmergencyAssistResponse, SupportedLanguage } from '../../../shared/types.js';
import type { EmergencyService } from '../services/emergencyService.js';
import type { GeminiService } from '../services/geminiService.js';

export interface EmergencyRouterDeps {
  emergencyService: EmergencyService;
  geminiService: GeminiService;
  reportRateLimiter?: RequestHandler;
  aiRateLimiter?: RequestHandler;
}

export function createEmergencyRouter(deps: EmergencyRouterDeps): Router {
  const router = Router();

  router.get('/info', (req, res, next) => {
    try {
      const rawLang = typeof req.query.lang === 'string' ? req.query.lang : 'en';
      const language: SupportedLanguage = (SUPPORTED_LANGUAGES as readonly string[]).includes(rawLang)
        ? (rawLang as SupportedLanguage)
        : 'en';

      const rawCat = typeof req.query.category === 'string' ? req.query.category : undefined;
      const category =
        rawCat && (EMERGENCY_CATEGORY_IDS as readonly string[]).includes(rawCat)
          ? (rawCat as EmergencyCategoryId)
          : undefined;

      const rawSit = typeof req.query.situation === 'string' ? req.query.situation : undefined;
      const situation =
        rawSit && (EMERGENCY_SITUATION_IDS as readonly string[]).includes(rawSit)
          ? (rawSit as EmergencySituationId)
          : undefined;

      const stationId = typeof req.query.stationId === 'string' ? req.query.stationId : undefined;
      const unknownStation = req.query.unknownStation === 'true';

      const info = deps.emergencyService.getEmergencyInfo({
        category,
        situation,
        stationId,
        unknownStation,
        language,
      });

      res.json(info);
    } catch (err) {
      next(err);
    }
  });

  const assistMiddlewares: RequestHandler[] = [];
  if (deps.aiRateLimiter) {
    assistMiddlewares.push(deps.aiRateLimiter);
  }

  router.post('/assist', ...assistMiddlewares, async (req, res, next) => {
    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        controller.abort('client_disconnected');
      }
    };
    res.on('close', onClose);

    try {
      const validated = emergencyAssistRequestSchema.parse(req.body);
      const ctxLang = validated.context?.language;
      const language: SupportedLanguage =
        ctxLang && (SUPPORTED_LANGUAGES as readonly string[]).includes(ctxLang)
          ? (ctxLang as SupportedLanguage)
          : validated.language;
      const deterministic = classifyEmergencyMessage(validated.message);
      const resolved = deps.emergencyService.resolveCategoryAndSituation(
        validated.categoryHint && deterministic.categoryId === 'other_emergency'
          ? validated.categoryHint
          : deterministic.categoryId,
        deterministic.situationId,
      );

      let stationInfo = null;
      try {
        stationInfo = deps.emergencyService.getStationDetails(
          validated.stationId,
          Boolean(validated.unknownStation),
          language,
        );
      } catch {
        // Never delay or block emergency help if station input could not be resolved
        stationInfo = null;
      }

      let finalSituation = resolved.situation;
      let guidance = deps.emergencyService.getGuidance(finalSituation);
      let aiNote: string | null = null;
      let aiUsed = false;
      let clarificationQuestion: string | null = null;

      if (deps.geminiService.isConfigured() && deps.geminiService.assistEmergencyGuidance) {
        try {
          const aiRes = await deps.geminiService.assistEmergencyGuidance({
            message: validated.message,
            detectedSituation: finalSituation,
            stationName: stationInfo?.stationName ?? null,
            language,
            signal: controller.signal,
          });
          if (aiRes) {
            finalSituation = aiRes.situationId;
            guidance = deps.emergencyService.getGuidance(finalSituation);
            aiNote = aiRes.briefCalmSummary;
            clarificationQuestion = aiRes.clarificationQuestion;
            aiUsed = true;
          }
        } catch {
          // Always fall back cleanly to approved deterministic safety guidance
          aiUsed = false;
        }
      }

      const response: EmergencyAssistResponse = {
        category: guidance.categoryId,
        situation: finalSituation,
        guidance,
        contacts: deps.emergencyService.getContacts(),
        stationInfo,
        aiNote,
        aiUsed,
        clarificationQuestion,
        serviceDisclaimer: EMERGENCY_SERVICE_DISCLAIMER[language],
      };

      res.json(response);
    } catch (err) {
      next(err);
    } finally {
      res.off('close', onClose);
    }
  });

  const reportMiddlewares: RequestHandler[] = [];
  if (deps.reportRateLimiter) {
    reportMiddlewares.push(deps.reportRateLimiter);
  }

  router.post('/report', ...reportMiddlewares, (req, res, next) => {
    try {
      const validated = emergencyReportRequestSchema.parse(req.body);
      const senderKey = req.ip || 'local-client';
      const result = deps.emergencyService.submitReport(validated, senderKey);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
