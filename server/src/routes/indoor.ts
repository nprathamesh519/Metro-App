import { Router, type RequestHandler } from 'express';
import {
  indoorAssistRequestSchema,
  indoorQrResolveRequestSchema,
  indoorRouteRequestSchema,
} from '../../../shared/indoorSchemas.js';
import type { PassengerMobilityContext, SupportedLanguage } from '../../../shared/types.js';
import type { GeminiService } from '../services/geminiService.js';
import type { IndoorMapRepository } from '../services/indoorMapRepository.js';
import type { IndoorNavigationEngine } from '../services/indoorNavigationEngine.js';

export interface IndoorRouterDeps {
  repo: IndoorMapRepository;
  engine: IndoorNavigationEngine;
  geminiService: GeminiService;
  aiRateLimiter?: RequestHandler;
}

export function createIndoorRouter(deps: IndoorRouterDeps): Router {
  const router = Router();

  router.get('/stations', (_req, res) => {
    const stations = deps.repo.listIndoorStations();
    res.json({
      count: stations.length,
      availableMapCount: stations.filter((s) => s.mapAvailability === 'available').length,
      stations,
    });
  });

  router.get('/stations/:stationId/map', (req, res, next) => {
    try {
      const mapData = deps.repo.getStationMap(req.params.stationId);
      res.json({ map: mapData });
    } catch (err) {
      next(err);
    }
  });

  router.get('/facilities/:stationId', (req, res, next) => {
    try {
      const facilities = deps.repo.getStationFacilities(req.params.stationId);
      res.json(facilities);
    } catch (err) {
      next(err);
    }
  });

  router.post('/route', (req, res, next) => {
    try {
      const validated = indoorRouteRequestSchema.parse(req.body);
      const route = deps.engine.calculateIndoorRoute({
        stationId: validated.stationId,
        startLocationId: validated.startLocationId,
        destinationLocationId: validated.destinationLocationId,
        language: validated.language as SupportedLanguage,
        preferences: validated.preferences ?? {},
      });
      res.json({ route });
    } catch (err) {
      next(err);
    }
  });

  router.post('/qr/resolve', (req, res, next) => {
    try {
      const validated = indoorQrResolveRequestSchema.parse(req.body);
      const resolved = deps.repo.resolveQrStart(validated.qrPayload);
      res.json(resolved);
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
      const validated = indoorAssistRequestSchema.parse(req.body);
      const context = validated.context as PassengerMobilityContext;
      const route = deps.engine.calculateIndoorRoute({
        stationId: validated.stationId,
        startLocationId: validated.startLocationId,
        destinationLocationId: validated.destinationLocationId,
        language: context.language,
        preferences: {
          avoidStairs: context.accessibility.avoidStairs,
          preferStepFree: context.accessibility.preferStepFree,
          minimizeWalking: context.accessibility.minimizeWalking,
        },
      });
      const result = await deps.geminiService.assistIndoorNavigation({
        route,
        question: validated.question,
        context,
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
