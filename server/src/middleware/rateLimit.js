import { AppError } from '../utils/errors.js';

/**
 * Lightweight sliding-window in-memory rate limiter (no external dependency).
 */
export function createRateLimiter({ windowMs = 60_000, max = 30 } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      return next(
        new AppError(
          429,
          'Too many requests. Please wait a moment and try again.',
          'RATE_LIMIT_EXCEEDED'
        )
      );
    }

    record.count += 1;
    next();
  };
}
