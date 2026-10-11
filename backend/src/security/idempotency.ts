import { Request, Response, NextFunction } from 'express';

interface IdempotentRecord {
  statusCode: number;
  body: any;
  timestamp: number;
}

const idempotencyCache = new Map<string, IdempotentRecord>();
const inFlightKeys = new Set<string>();

const CLEANUP_INTERVAL_MS = 60000;
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

setInterval(() => {
  const now = Date.now();
  for (const [key, record] of idempotencyCache.entries()) {
    if (now - record.timestamp > DEFAULT_TTL_MS) {
      idempotencyCache.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS);

export function checkIdempotency(req: Request, res: Response, next: NextFunction) {
  const key = (req.headers['idempotency-key'] || req.headers['x-idempotency-key']) as string;
  if (!key || typeof key !== 'string' || !key.trim()) {
    return next();
  }

  const tenantId = (req as any).user?.tenantId || (req as any).tenantId || (req as any).authorizationContext?.tenantId || 'global';
  const cacheKey = `${tenantId}:${key.trim()}`;

  const cached = idempotencyCache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache-Lookup', 'HIT');
    res.setHeader('X-Idempotent-Replay', 'true');
    return res.status(cached.statusCode).json(cached.body);
  }

  if (inFlightKeys.has(cacheKey)) {
    return res.status(409).json({
      success: false,
      code: 'IDEMPOTENT_OPERATION_IN_FLIGHT',
      message: 'A request with this idempotency key is already currently being processed.',
      timestamp: new Date().toISOString(),
    });
  }

  inFlightKeys.add(cacheKey);

  const originalJson = res.json.bind(res);
  res.json = (body: any) => {
    inFlightKeys.delete(cacheKey);
    if (res.statusCode >= 200 && res.statusCode < 300) {
      idempotencyCache.set(cacheKey, {
        statusCode: res.statusCode,
        body,
        timestamp: Date.now(),
      });
    }
    return originalJson(body);
  };

  const originalSend = res.send.bind(res);
  res.send = (body: any) => {
    inFlightKeys.delete(cacheKey);
    return originalSend(body);
  };

  req.on('close', () => {
    inFlightKeys.delete(cacheKey);
  });

  next();
}

export const IdempotencyService = {
  checkIdempotency,
  hasKey: (cacheKey: string) => idempotencyCache.has(cacheKey),
  clear: () => {
    idempotencyCache.clear();
    inFlightKeys.clear();
  }
};
