/**
 * ARSP CRM Enterprise Structured Logging Subsystem (O1)
 * 
 * Provides production-grade JSON structured logging, trace ID correlation,
 * log level filtering, and automatic sensitive data redaction.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'secret',
  'jwt',
  'authorization',
  'apikey',
  'api_key',
  'key',
  'access_token',
  'refresh_token',
  'creditcard',
  'credit_card',
  'ssn',
  'salt',
]);

/**
 * Recursively redacts sensitive keys from an object or array.
 */
export function sanitizeLogData(data: any): any {
  if (data === null || data === undefined) return data;
  if (typeof data !== 'object') return data;

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeLogData(item));
  }

  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeLogData(value);
    } else if (typeof value === 'string' && /bearer\s+[a-zA-Z0-9_\-\.]+/i.test(value)) {
      sanitized[key] = value.replace(/bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED]');
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export interface LogContext {
  requestId?: string;
  traceId?: string;
  tenantId?: string;
  userId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  clientIp?: string;
  [key: string]: any;
}

export class Logger {
  private isProduction: boolean;
  private isJson: boolean;

  constructor() {
    this.isProduction = process.env.NODE_ENV === 'production';
    this.isJson = this.isProduction || process.env.LOG_FORMAT === 'json';
  }

  private write(level: LogLevel, message: string, context?: LogContext, error?: Error): void {
    const timestamp = new Date().toISOString();
    const cleanContext = context ? sanitizeLogData(context) : undefined;

    if (this.isJson) {
      const entry: Record<string, any> = {
        timestamp,
        level,
        service: 'arsp-crm-backend',
        message,
        ...cleanContext,
      };

      if (error) {
        entry.error = {
          name: error.name,
          message: error.message,
          stack: error.stack,
        };
      }

      const out = JSON.stringify(entry);
      if (level === 'error') {
        console.error(out);
      } else if (level === 'warn') {
        console.warn(out);
      } else {
        console.log(out);
      }
    } else {
      // Human-readable dev output
      const reqIdStr = cleanContext?.requestId ? ` [ReqID: ${cleanContext.requestId}]` : '';
      const prefix = `[${timestamp}] [${level.toUpperCase()}]${reqIdStr}: ${message}`;

      if (level === 'error') {
        console.error(prefix, cleanContext || '', error || '');
      } else if (level === 'warn') {
        console.warn(prefix, cleanContext || '');
      } else {
        console.log(prefix, cleanContext || '');
      }
    }
  }

  info(message: string, context?: LogContext): void {
    this.write('info', message, context);
  }

  warn(message: string, context?: LogContext, error?: Error): void {
    this.write('warn', message, context, error);
  }

  error(message: string, context?: LogContext, error?: Error): void {
    this.write('error', message, context, error);
  }

  debug(message: string, context?: LogContext): void {
    if (!this.isProduction || process.env.DEBUG === 'true') {
      this.write('debug', message, context);
    }
  }
}

export const logger = new Logger();
