import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import type { AppEnv } from './config/env.js';
import { apiNotFoundHandler, createErrorHandler } from './middleware/errorHandler.js';
import { safeRequestLogger } from './middleware/logger.js';
import { createAiRouter } from './routes/ai.js';
import { createApiRouter } from './routes/api.js';
import { createReportsRouter } from './routes/reports.js';
import { createTransitRouter } from './routes/transit.js';
import { loadVerifiedSourceRefs } from './services/evidenceValidator.js';
import { GoogleGeminiService, type GeminiService } from './services/geminiService.js';
import { RouteEngine } from './services/routeEngine.js';
import { TransitRepository } from './services/transitRepository.js';
import { TransitToolExecutor } from './services/transitTools.js';

export interface CreateAppOptions {
  env: AppEnv;
  rootDir?: string;
  geminiService?: GeminiService;
  serviceVersion?: string;
}

export function createApp(options: CreateAppOptions): express.Express {
  const { env } = options;
  const rootDir = options.rootDir ?? process.cwd();
  const serviceVersion = options.serviceVersion ?? '0.5.0';

  const transitRepo = new TransitRepository(rootDir);
  const routeEngine = new RouteEngine(transitRepo);
  const toolExecutor = new TransitToolExecutor(transitRepo, routeEngine);

  const verifiedSourceRefs = new Set<string>([
    ...loadVerifiedSourceRefs(rootDir),
    ...transitRepo.getVerifiedSourceRefs(),
  ]);

  const geminiService =
    options.geminiService ??
    new GoogleGeminiService(env, verifiedSourceRefs, undefined, toolExecutor);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          mediaSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
        },
      },
    }),
  );

  app.use(safeRequestLogger);

  const generalApiLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many API requests. Please wait briefly and try again.',
      },
    },
  });

  const aiApiLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.AI_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: {
        code: 'AI_RATE_LIMIT_EXCEEDED',
        message: 'Too many AI requests. Please wait briefly before sending another query.',
      },
    },
  });

  // Allow up to 8 MB JSON payloads specifically on /api/ai and /api/reports for compressed images & audio
  app.use('/api/ai', aiApiLimiter, express.json({ limit: '8mb' }), createAiRouter(geminiService));
  app.use(
    '/api/reports',
    aiApiLimiter,
    express.json({ limit: '8mb' }),
    createReportsRouter(geminiService, transitRepo),
  );

  // Standard 100kb payload limit for health, capabilities, stations, and journey routes
  app.use(
    '/api',
    generalApiLimiter,
    express.json({ limit: '100kb' }),
    express.urlencoded({ extended: false, limit: '100kb' }),
    createApiRouter({
      env,
      geminiService,
      transitRepo,
      serviceVersion,
    }),
    createTransitRouter({
      repo: transitRepo,
      routeEngine,
      geminiService,
    }),
  );
  app.use('/api', apiNotFoundHandler);

  if (env.NODE_ENV === 'production') {
    const clientDistDir = path.join(rootDir, 'dist', 'client');
    const indexHtmlPath = path.join(clientDistDir, 'index.html');

    if (fs.existsSync(clientDistDir)) {
      app.use(express.static(clientDistDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          return next();
        }
        if (fs.existsSync(indexHtmlPath)) {
          res.sendFile(indexHtmlPath);
          return;
        }
        next();
      });
    }
  }

  app.use(createErrorHandler(env.NODE_ENV === 'production'));

  return app;
}
