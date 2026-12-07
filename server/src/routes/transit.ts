import { Router } from 'express';
import {
  journeyPlanRequestSchema,
  journeyRecoverRequestSchema,
} from '../../../shared/aiSchemas.js';
import type {
  JourneyPlanResponse,
  JourneyRecoveryResponse,
  PassengerMobilityContext,
  TransitLineId,
} from '../../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import type { GeminiService } from '../services/geminiService.js';
import { RecoveryEngine } from '../services/recoveryEngine.js';
import type { RouteEngine } from '../services/routeEngine.js';
import type { TransitRepository } from '../services/transitRepository.js';

export interface TransitRouterDeps {
  repo: TransitRepository;
  routeEngine: RouteEngine;
  recoveryEngine?: RecoveryEngine;
  geminiService: GeminiService;
}

export function createTransitRouter(deps: TransitRouterDeps): Router {
  const router = Router();

  router.get('/stations', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const rawLine = typeof req.query.line === 'string' ? req.query.line.toLowerCase() : undefined;
    const line: TransitLineId | undefined =
      rawLine === 'purple' || rawLine === 'aqua' ? rawLine : undefined;
    const includeNonOperational =
      typeof req.query.includeNonOperational === 'string'
        ? req.query.includeNonOperational !== 'false'
        : true;

    const stations = deps.repo.listStations({ q, line, includeNonOperational });
    const meta = deps.repo.getDatasetMetadata();
    res.json({
      dataset: meta,
      lines: deps.repo.getLines(),
      count: stations.length,
      stations,
    });
  });

  router.get('/stations/:id', (req, res, next) => {
    const station = deps.repo.getStationById(req.params.id);
    if (!station) {
      next(new AppError(`Station "${req.params.id}" not found.`, 404, 'STATION_NOT_FOUND'));
      return;
    }

    res.json({
      station,
      operationalNeighbors: deps.repo.getOperationalNeighbors(station.stationId),
      sourceRef: `pune-metro:station:${station.stationId}`,
    });
  });

  router.post('/journey/plan', (req, res, next) => {
    try {
      const validated = journeyPlanRequestSchema.parse(req.body);
      const route = deps.routeEngine.calculateRoute(
        validated.originId,
        validated.destinationId,
        validated.preferences ?? {},
      );
      const payload: JourneyPlanResponse = { route };
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  router.post('/journey/recover', async (req, res, next) => {
    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        controller.abort('client_disconnected');
      }
    };
    res.on('close', onClose);

    try {
      const validated = journeyRecoverRequestSchema.parse(req.body);
      const context: PassengerMobilityContext = (validated.context as PassengerMobilityContext) ?? {
        profile: 'regular_commuter',
        language: 'en',
        accessibility: {
          avoidStairs: false,
          preferStepFree: false,
          minimizeWalking: false,
          simplifiedInstructions: false,
          largeText: false,
          voiceAssistance: false,
        },
        journey: {
          currentStationId: validated.currentStationId,
          destinationId: validated.destinationId,
          journeyStage: 'disruption',
        },
      };

      const engine = deps.recoveryEngine ?? new RecoveryEngine(deps.repo, deps.routeEngine);
      const recoveryPlan = engine.buildRecoveryPlan({
        currentStationId: validated.currentStationId,
        destinationId: validated.destinationId,
        originalOriginId: validated.originalOriginId,
        originalDestinationId: validated.originalDestinationId,
        currentLineId: validated.currentLineId,
        travelDirection: validated.travelDirection,
        lastKnownStationId: validated.lastKnownStationId,
        customNote: validated.customNote,
        scenario: validated.scenario,
        context,
      });

      let explanation = null;
      let explanationUnavailableReason: string | undefined;

      if (recoveryPlan.route && deps.geminiService.isConfigured()) {
        try {
          explanation = await deps.geminiService.explainJourneyRecovery({
            scenario: validated.scenario,
            route: recoveryPlan.route,
            recovery: recoveryPlan.recovery,
            context,
            signal: controller.signal,
          });
        } catch (aiErr) {
          explanationUnavailableReason =
            aiErr instanceof Error
              ? aiErr.message
              : 'Gemini recovery explanation is temporarily unavailable.';
        }
      } else if (!recoveryPlan.route) {
        explanationUnavailableReason = undefined;
      } else {
        explanationUnavailableReason =
          'Gemini AI credentials are not configured; deterministic recovery route is shown.';
      }

      const payload: JourneyRecoveryResponse = {
        scenario: validated.scenario,
        route: recoveryPlan.route,
        recovery: recoveryPlan.recovery,
        stationInfo: recoveryPlan.stationInfo,
        explanation,
        ...(explanationUnavailableReason ? { explanationUnavailableReason } : {}),
      };
      res.json(payload);
    } catch (err) {
      next(err);
    } finally {
      res.off('close', onClose);
    }
  });

  return router;
}
