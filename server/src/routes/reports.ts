import { Router } from 'express';
import { issueReportRequestSchema } from '../../../shared/aiSchemas.js';
import { AppError } from '../middleware/errorHandler.js';
import type { GeminiService } from '../services/geminiService.js';
import type { TransitRepository } from '../services/transitRepository.js';

export function createReportsRouter(
  geminiService: GeminiService,
  transitRepo: TransitRepository,
): Router {
  const router = Router();

  router.post('/generate', async (req, res, next) => {
    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        controller.abort('client_disconnected');
      }
    };
    res.on('close', onClose);

    try {
      const validated = issueReportRequestSchema.parse(req.body);

      let confirmedStation = validated.confirmedStationName?.trim() ?? '';
      let stationSourceRef: string | undefined;

      if (validated.stationId?.trim()) {
        const station = transitRepo.resolveStation(validated.stationId);
        if (!station) {
          throw new AppError(
            `Unknown station "${validated.stationId}". Select a verified Pune Metro station.`,
            400,
            'INVALID_STATION',
          );
        }
        confirmedStation = station.name;
        stationSourceRef = `pune-metro:station:${station.stationId}`;
      } else if (confirmedStation) {
        const matched = transitRepo.resolveStation(confirmedStation);
        if (matched) {
          confirmedStation = matched.name;
          stationSourceRef = `pune-metro:station:${matched.stationId}`;
        }
      }

      if (!confirmedStation) {
        throw new AppError(
          'Confirm the station name before generating an accessibility report.',
          400,
          'STATION_REQUIRED',
        );
      }

      const result = await geminiService.generateAccessibilityReport({
        image: validated.image,
        category: validated.category,
        confirmedStation,
        stationSourceRef,
        description: validated.description,
        language: validated.language,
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
