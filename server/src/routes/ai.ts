import { Router, type Response } from 'express';
import {
  assistanceCardRequestSchema,
  assistantRequestSchema,
  audioAnnouncementRequestSchema,
  visionRequestSchema,
} from '../../../shared/aiSchemas.js';
import type { PassengerMobilityContext } from '../../../shared/types.js';
import type { GeminiService } from '../services/geminiService.js';

async function withAbortSignal<T>(
  res: Response,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) {
      controller.abort('client_disconnected');
    }
  };
  res.on('close', onClose);
  try {
    return await run(controller.signal);
  } finally {
    res.off('close', onClose);
  }
}

export function createAiRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post('/vision', async (req, res, next) => {
    try {
      const validated = visionRequestSchema.parse(req.body);
      const result = await withAbortSignal(res, (signal) =>
        geminiService.analyzeVisualScene({
          image: validated.image,
          question: validated.question,
          context: validated.context as PassengerMobilityContext,
          history: validated.history,
          signal,
        }),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/assistant', async (req, res, next) => {
    try {
      const validated = assistantRequestSchema.parse(req.body);
      const result = await withAbortSignal(res, (signal) =>
        geminiService.generateAssistantReply({
          message: validated.message,
          image: validated.image,
          audio: validated.audio,
          context: validated.context as PassengerMobilityContext,
          history: validated.history,
          signal,
        }),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/audio', async (req, res, next) => {
    try {
      const validated = audioAnnouncementRequestSchema.parse(req.body);
      const result = await withAbortSignal(res, (signal) =>
        geminiService.interpretAnnouncement({
          audio: validated.audio,
          question: validated.question,
          context: validated.context as PassengerMobilityContext,
          signal,
        }),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/assistance-card', async (req, res, next) => {
    try {
      const validated = assistanceCardRequestSchema.parse(req.body);
      const result = await withAbortSignal(res, (signal) =>
        geminiService.generateAssistanceCard({
          selectedNeeds: validated.selectedNeeds,
          customNote: validated.customNote,
          context: validated.context as PassengerMobilityContext,
          signal,
        }),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
