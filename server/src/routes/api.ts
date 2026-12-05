import { Router } from 'express';
import { FEATURE_CATALOG, SUPPORTED_LANGUAGES } from '../../../shared/preferences.js';
import type { CapabilitiesResponse, HealthResponse } from '../../../shared/types.js';
import type { AppEnv } from '../config/env.js';
import type { GeminiService } from '../services/geminiService.js';
import type { TransitRepository } from '../services/transitRepository.js';

export interface ApiRouterDeps {
  env: AppEnv;
  geminiService: GeminiService;
  transitRepo: TransitRepository;
  serviceVersion: string;
}

export function createApiRouter(deps: ApiRouterDeps): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const payload: HealthResponse = {
      status: 'ok',
      service: 'metromitra-api',
      version: deps.serviceVersion,
      environment: deps.env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
    res.json(payload);
  });

  router.get('/capabilities', (_req, res) => {
    const transitLoaded = deps.transitRepo.isLoaded();
    const payload: CapabilitiesResponse = {
      service: 'metromitra-api',
      version: deps.serviceVersion,
      phase: 'phase-5',
      gemini: deps.geminiService.getStatus(),
      storage: {
        clientPersistence: 'localStorage',
        transitDatasetLoaded: transitLoaded,
        transitDatasetStatus: transitLoaded ? 'loaded' : 'unpopulated',
        stationCount: deps.transitRepo.getTotalStationCount(),
        operationalStationCount: deps.transitRepo.getOperationalStationCount(),
      },
      languages: SUPPORTED_LANGUAGES,
      features: FEATURE_CATALOG,
      timestamp: new Date().toISOString(),
    };
    res.json(payload);
  });

  return router;
}
