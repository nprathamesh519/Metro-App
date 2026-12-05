import { Router } from 'express';
import { assistantRequestSchema, visionRequestSchema } from '../../../shared/aiSchemas.js';
import type { PassengerMobilityContext } from '../../../shared/types.js';
import type { GeminiService } from '../services/geminiService.js';

export function createAiRouter(geminiService: GeminiService): Router {
  const router = Router();

  router.post('/vision', async (req, res, next) => {
    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        controller.abort('client_disconnected');
      }
    };
    res.on('close', onClose);

    try {
      const validated = visionRequestSchema.parse(req.body);
      const result = await geminiService.analyzeVisualScene({
        image: validated.image,
        question: validated.question,
        context: validated.context as PassengerMobilityContext,
        history: validated.history,
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      next(err);
    } finally {
      res.off('close', onClose);
    }
  });

  router.post('/assistant', async (req, res, next) => {
    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        controller.abort('client_disconnected');
      }
    };
    res.on('close', onClose);

    try {
      const validated = assistantRequestSchema.parse(req.body);
      const result = await geminiService.generateAssistantReply({
        message: validated.message,
        image: validated.image,
        context: validated.context as PassengerMobilityContext,
        history: validated.history,
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      next(err);
    } finally {
      res.off('close', onClose);
    }
  });

  return router;
}
