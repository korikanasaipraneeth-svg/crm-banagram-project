/**
 * ARSP CRM — ENTERPRISE PAYLOAD PROCESSING, RATE LIMITING & IDEMPOTENCY MIDDLEWARE
 * Production-Grade Infrastructure Layer: Trace IDs, Normalization, Payload Validation & Rate Protection
 */

import { Request, Response, NextFunction } from 'express';

export interface ExtendedRequest extends Request {
  requestId?: string;
  traceId?: string;
  idempotencyKey?: string;
}

// Memory Store for Rate Limiting & Idempotency Key Caching
// Documented: This rate limit store is single-instance safe. In a multi-node deployment, migrate to Redis.
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const idempotencyStore = new Map<string, { statusCode: number; body: any; expiresAt: number }>();

// Periodic cleanup for expired rate limits and idempotency keys
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of rateLimitStore.entries()) {
    if (now > val.resetTime) rateLimitStore.delete(key);
  }
  for (const [key, val] of idempotencyStore.entries()) {
    if (now > val.expiresAt) idempotencyStore.delete(key);
  }
}, 60000);

/**
 * 1. Request ID & Trace ID Propagation Middleware
 * Assigns or propagates X-Request-ID and X-Trace-ID across HTTP pipeline and response headers.
 */
export const requestIdMiddleware = (req: ExtendedRequest, res: Response, next: NextFunction): void => {
  const incomingReqId = (req.headers['x-request-id'] as string) || (req.headers['x-trace-id'] as string);
  const requestId = incomingReqId || `REQ-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  const traceId = (req.headers['x-trace-id'] as string) || `TRC-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  req.requestId = requestId;
  req.traceId = traceId;

  res.setHeader('X-Request-ID', requestId);
  res.setHeader('X-Trace-ID', traceId);

  next();
};

/**
 * 2. Endpoint-Specific Rate Limiting Middleware
 */
export interface RateLimitOptions {
  windowMs?: number;
  max?: number;
  endpointName?: string;
}

export const createRateLimiter = (options: RateLimitOptions = {}) => {
  const windowMs = options.windowMs || 60 * 1000; // Default 1 minute
  const max = options.max || (process.env.NODE_ENV === 'production' ? 300 : 5000);
  const endpointName = options.endpointName || 'general';
  return (req: ExtendedRequest, res: Response, next: NextFunction): void => {
    // Use Express's validated client IP (which respects app.set('trust proxy'))
    // Never trust raw, unverified client-supplied X-Forwarded-For headers to prevent rate-limit bypass spoofing (H-04)
    const ip = req.ip || req.socket?.remoteAddress || '127.0.0.1';
    const key = `rl:${endpointName}:${ip}`;
    const now = Date.now();

    let record = rateLimitStore.get(key);

    if (!record || now > record.resetTime) {
      record = { count: 1, resetTime: now + windowMs };
      rateLimitStore.set(key, record);
    } else {
      record.count++;
    }

    const retryAfterSeconds = Math.max(1, Math.ceil((record.resetTime - now) / 1000));

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - record.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetTime / 1000));

    if (record.count > max) {
      res.setHeader('Retry-After', retryAfterSeconds);
      res.status(429).json({
        success: false,
        code: 'TOO_MANY_REQUESTS',
        error: `Too many requests for ${endpointName}. Please slow down and try again later.`,
        message: `Too many requests for ${endpointName}. Please slow down and try again later.`,
        retryAfterSeconds,
        meta: {
          requestId: req.requestId || 'REQ-UNKNOWN',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    next();
  };
};

/**
 * 3. Idempotency Support Middleware
 * Prevents duplicate submissions for non-idempotent operations (POST/PUT/PATCH) when an Idempotency-Key header is supplied.
 */
export const idempotencyMiddleware = (req: ExtendedRequest, res: Response, next: NextFunction): void => {
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) {
    return next();
  }

  const idempotencyKey = ((req.headers['idempotency-key'] || req.headers['x-idempotency-key']) as string)?.trim();
  if (!idempotencyKey) {
    return next();
  }

  const tenantId = (req as any).user?.tenantId || (req as any).tenantId || (req.headers['x-tenant-id'] as string) || 'global';
  const cacheKey = `idemp:${tenantId}:${idempotencyKey}`;
  const cached = idempotencyStore.get(cacheKey);

  if (cached && Date.now() < cached.expiresAt) {
    res.setHeader('X-Cache', 'IDEMPOTENT_HIT');
    res.setHeader('X-Idempotent-Replay', 'true');
    res.status(cached.statusCode).json(cached.body);
    return;
  }

  // Intercept json() response to cache idempotent result
  const originalJson = res.json.bind(res);
  res.json = (body: any): Response => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      idempotencyStore.set(cacheKey, {
        statusCode: res.statusCode,
        body,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 Hours TTL
      });
    }
    return originalJson(body);
  };

  next();
};

/**
 * 4. Standard Response Payload Normalizer Helpers
 */
export const formatSuccessResponse = (
  data: any,
  message = 'Operation completed successfully',
  requestId = 'REQ-GEN',
  extraMeta: Record<string, any> = {}
) => {
  return {
    success: true,
    message,
    data,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
      ...extraMeta,
    },
  };
};

export const formatErrorResponse = (
  code: string,
  message: string,
  details: any[] = [],
  requestId = 'REQ-GEN'
) => {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
    },
  };
};

/**
 * 5. Generic Field Validator Middleware
 */
export const validatePayload = (requiredFields: string[]) => {
  return (req: ExtendedRequest, res: Response, next: NextFunction): void => {
    const missing: string[] = [];
    const body = req.body || {};

    for (const field of requiredFields) {
      if (body[field] === undefined || body[field] === null || body[field] === '') {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      res.status(400).json(
        formatErrorResponse(
          'VALIDATION_ERROR',
          `Missing required payload attributes: ${missing.join(', ')}`,
          missing.map((f) => ({ field: f, message: `Field '${f}' is required.` })),
          req.requestId
        )
      );
      return;
    }

    next();
  };
};