import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import type { AiProviderManager } from '../services/ai/aiProviderManager.js';

function constantTimeTokenMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function createAdminAuthMiddleware(adminToken?: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!adminToken || !adminToken.trim()) {
      next(
        new AppError(
          'Admin endpoints are disabled because ADMIN_API_TOKEN is not configured.',
          403,
          'ADMIN_ENDPOINT_DISABLED',
        ),
      );
      return;
    }

    const authHeader = req.header('authorization') ?? '';
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const headerToken = req.header('x-admin-token')?.trim() ?? '';
    const supplied = bearerToken || headerToken;

    if (!supplied || !constantTimeTokenMatch(supplied, adminToken.trim())) {
      next(new AppError('Admin authentication required.', 401, 'ADMIN_UNAUTHORIZED'));
      return;
    }

    next();
  };
}

export function createAdminRouter(params: {
  providerManager: AiProviderManager;
  adminToken?: string;
}): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(params.adminToken);

  router.get('/ai/providers/status', requireAdmin, (_req, res) => {
    res.json(params.providerManager.getAdminStatusReport());
  });

  return router;
}
