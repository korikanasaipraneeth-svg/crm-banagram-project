/**
 * ARSP CRM — ENTERPRISE STRUCTURED LOGGER (ISS-30)
 * Structured logging with ISO timestamping and automatic sensitive data redaction.
 */

import { redactSensitiveData } from '../security/redactor.js';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  context?: string;
  message: string;
  metadata?: any;
}

export class Logger {
  private context: string;

  constructor(context: string = 'App') {
    this.context = context;
  }

  private formatEntry(level: LogLevel, message: string, metadata?: any): string {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      context: this.context,
      message,
    };

    if (metadata !== undefined) {
      entry.metadata = redactSensitiveData(metadata);
    }

    // In production or structured environments, return single-line JSON
    if (process.env.NODE_ENV === 'production') {
      return JSON.stringify(entry);
    }

    // Human-readable dev output
    const metaStr = entry.metadata ? ` | meta: ${JSON.stringify(entry.metadata)}` : '';
    return `[${entry.timestamp}] [${entry.level}] [${entry.context}] ${entry.message}${metaStr}`;
  }

  debug(message: string, metadata?: any): void {
    if (process.env.DEBUG || process.env.NODE_ENV !== 'production') {
      console.debug(this.formatEntry('DEBUG', message, metadata));
    }
  }

  info(message: string, metadata?: any): void {
    console.info(this.formatEntry('INFO', message, metadata));
  }

  warn(message: string, metadata?: any): void {
    console.warn(this.formatEntry('WARN', message, metadata));
  }

  error(message: string, metadata?: any): void {
    console.error(this.formatEntry('ERROR', message, metadata));
  }
}

export const logger = new Logger('Server');
