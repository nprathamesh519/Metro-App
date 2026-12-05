import type { NextFunction, Request, Response } from 'express';

/**
 * Safe structured HTTP request logger.
 * Deliberately omits headers, query parameters, request bodies, and credentials.
 */
export function safeRequestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const entry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs,
    };
    console.info(JSON.stringify(entry));
  });

  next();
}
