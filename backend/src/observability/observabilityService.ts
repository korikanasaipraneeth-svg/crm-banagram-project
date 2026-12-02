/**
 * ARSP CRM — ENTERPRISE OBSERVABILITY & TELEMETRY GATEWAY (O2, O3, O7)
 * P50/P95/P99 Latency Monitoring, Prometheus / OpenMetrics Exporter,
 * Database Connection Pool Gauges, Slow Query Tracking & System Health
 */

import { Request, Response, NextFunction } from 'express';
import { isDbOnline, pool } from '../db/client.js';

export interface TelemetryMetrics {
  uptimeSeconds: number;
  totalRequests: number;
  activeConnections: number;
  statusCodes: {
    '2xx': number;
    '3xx': number;
    '4xx': number;
    '5xx': number;
  };
  latencyMs: {
    p50: number;
    p95: number;
    p99: number;
    avg: number;
    min: number;
    max: number;
  };
  database: {
    status: 'ONLINE_POSTGRESQL' | 'RESILIENT_IN_MEMORY_FALLBACK';
    slowQueriesTotal: number;
    pool: {
      totalCount: number;
      idleCount: number;
      waitingCount: number;
    };
    queryLatencyMs: {
      p50: number;
      p95: number;
      p99: number;
      avg: number;
    };
  };
  realtime: {
    activeSseClients: number;
  };
  memoryUsageMb: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
  };
  eventLoopLagMs: number;
}

const latencySamples: number[] = [];
const dbLatencySamples: number[] = [];
const MAX_SAMPLES = 2000;

let totalRequests = 0;
let activeConnections = 0;
let activeSseClients = 0;
let slowQueriesTotal = 0;

const statusCounts = {
  '2xx': 0,
  '3xx': 0,
  '4xx': 0,
  '5xx': 0,
};

// Route-level request counter map
const routeCounters = new Map<string, number>();

export interface HttpErrorLogEntry {
  id: string;
  timestamp: string;
  statusCode: number;
  method: string;
  endpoint: string;
  ipAddress: string;
  latencyMs: number;
  userEmail: string;
  orgName: string;
  errorMsg: string;
}

const recentErrorLogs: HttpErrorLogEntry[] = [];
const MAX_ERROR_LOGS = 50;

// Event loop lag monitoring
let lastEventLoopCheck = Date.now();
let currentEventLoopLagMs = 0;
setInterval(() => {
  const now = Date.now();
  currentEventLoopLagMs = Math.max(0, now - lastEventLoopCheck - 500);
  lastEventLoopCheck = now;
}, 500).unref();

export class ObservabilityService {
  /**
   * Express Middleware: Measures request latency and increments HTTP telemetry counters.
   */
  static telemetryMiddleware(req: Request, res: Response, next: NextFunction): void {
    const start = process.hrtime();
    activeConnections++;
    totalRequests++;

    const routeKey = `${req.method} ${req.baseUrl || req.path}`;
    routeCounters.set(routeKey, (routeCounters.get(routeKey) || 0) + 1);

    res.on('finish', () => {
      activeConnections = Math.max(0, activeConnections - 1);
      const diff = process.hrtime(start);
      const latencyMs = Number((diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2));

      latencySamples.push(latencyMs);
      if (latencySamples.length > MAX_SAMPLES) {
        latencySamples.shift();
      }

      const code = res.statusCode;
      if (code >= 200 && code < 300) statusCounts['2xx']++;
      else if (code >= 300 && code < 400) statusCounts['3xx']++;
      else if (code >= 400 && code < 500) statusCounts['4xx']++;
      else if (code >= 500) statusCounts['5xx']++;

      if (code >= 400) {
        const sanitizedEndpoint = (req.originalUrl || req.url || req.path || '')
          .replace(/(password|token|secret|key|access_token|refresh_token|apiKey)=([^&]+)/gi, '$1=[REDACTED]');
        const userObj = (req as any).user;
        recentErrorLogs.unshift({
          id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          statusCode: code,
          method: req.method,
          endpoint: sanitizedEndpoint,
          ipAddress: req.ip || req.socket?.remoteAddress || '127.0.0.1',
          latencyMs,
          userEmail: userObj?.email || 'unauthenticated',
          orgName: userObj?.tenantId || userObj?.organizationId || 'N/A',
          errorMsg: res.statusMessage || `HTTP ${code}`,
        });
        if (recentErrorLogs.length > MAX_ERROR_LOGS) {
          recentErrorLogs.pop();
        }
      }
    });

    next();
  }

  /**
   * Records execution of a database query for performance and slow-query tracking (O7).
   */
  static recordDbQuery(latencyMs: number, querySnippet?: string): void {
    dbLatencySamples.push(latencyMs);
    if (dbLatencySamples.length > MAX_SAMPLES) {
      dbLatencySamples.shift();
    }

    if (latencyMs > 100) {
      slowQueriesTotal++;
      if (process.env.NODE_ENV !== 'test') {
        const snippet = (querySnippet || '').replace(/\s+/g, ' ').substring(0, 80);
        console.warn(`[SLOW QUERY] ${latencyMs.toFixed(2)}ms > 100ms: "${snippet}..."`);
      }
    }
  }

  /**
   * Tracks active real-time SSE stream connections.
   */
  static recordSseConnection(delta: number): void {
    activeSseClients = Math.max(0, activeSseClients + delta);
  }

  /**
   * Calculates percentile latency from collected samples.
   */
  private static calculatePercentile(samples: number[], percentile: number): number {
    if (samples.length === 0) return 0;
    const sorted = [...samples].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return Number(sorted[Math.max(0, Math.min(index, sorted.length - 1))].toFixed(2));
  }

  static getRecentErrorLogs(limit = 20): HttpErrorLogEntry[] {
    return recentErrorLogs.slice(0, limit);
  }

  /**
   * Generates real-time telemetry metrics JSON report.
   */
  static getMetrics(): TelemetryMetrics {
    const p50 = this.calculatePercentile(latencySamples, 50);
    const p95 = this.calculatePercentile(latencySamples, 95);
    const p99 = this.calculatePercentile(latencySamples, 99);

    const sum = latencySamples.reduce((a, b) => a + b, 0);
    const avg = latencySamples.length > 0 ? Number((sum / latencySamples.length).toFixed(2)) : 0;
    const min = latencySamples.length > 0 ? Math.min(...latencySamples) : 0;
    const max = latencySamples.length > 0 ? Math.max(...latencySamples) : 0;

    const dbP50 = this.calculatePercentile(dbLatencySamples, 50);
    const dbP95 = this.calculatePercentile(dbLatencySamples, 95);
    const dbP99 = this.calculatePercentile(dbLatencySamples, 99);
    const dbSum = dbLatencySamples.reduce((a, b) => a + b, 0);
    const dbAvg = dbLatencySamples.length > 0 ? Number((dbSum / dbLatencySamples.length).toFixed(2)) : 0;

    const mem = process.memoryUsage();

    return {
      uptimeSeconds: Math.floor(process.uptime()),
      totalRequests,
      activeConnections,
      statusCodes: { ...statusCounts },
      latencyMs: {
        p50,
        p95,
        p99,
        avg,
        min,
        max,
      },
      database: {
        status: isDbOnline() ? 'ONLINE_POSTGRESQL' : 'RESILIENT_IN_MEMORY_FALLBACK',
        slowQueriesTotal,
        pool: {
          totalCount: pool.totalCount,
          idleCount: pool.idleCount,
          waitingCount: pool.waitingCount,
        },
        queryLatencyMs: {
          p50: dbP50,
          p95: dbP95,
          p99: dbP99,
          avg: dbAvg,
        },
      },
      realtime: {
        activeSseClients,
      },
      memoryUsageMb: {
        rss: Number((mem.rss / 1024 / 1024).toFixed(1)),
        heapTotal: Number((mem.heapTotal / 1024 / 1024).toFixed(1)),
        heapUsed: Number((mem.heapUsed / 1024 / 1024).toFixed(1)),
        external: Number((mem.external / 1024 / 1024).toFixed(1)),
      },
      eventLoopLagMs: currentEventLoopLagMs,
    };
  }

  /**
   * Generates Prometheus / OpenMetrics compliant text format output (O2).
   */
  static getPrometheusMetrics(): string {
    const metrics = this.getMetrics();
    const lines: string[] = [];

    lines.push('# HELP arsp_uptime_seconds Total application uptime in seconds.');
    lines.push('# TYPE arsp_uptime_seconds gauge');
    lines.push(`arsp_uptime_seconds ${metrics.uptimeSeconds}`);

    lines.push('# HELP http_requests_total Total HTTP requests processed by status class.');
    lines.push('# TYPE http_requests_total counter');
    lines.push(`http_requests_total{status_class="2xx"} ${metrics.statusCodes['2xx']}`);
    lines.push(`http_requests_total{status_class="3xx"} ${metrics.statusCodes['3xx']}`);
    lines.push(`http_requests_total{status_class="4xx"} ${metrics.statusCodes['4xx']}`);
    lines.push(`http_requests_total{status_class="5xx"} ${metrics.statusCodes['5xx']}`);

    lines.push('# HELP http_active_connections Current active in-flight HTTP connections.');
    lines.push('# TYPE http_active_connections gauge');
    lines.push(`http_active_connections ${metrics.activeConnections}`);

    lines.push('# HELP http_request_duration_ms HTTP request latency percentiles.');
    lines.push('# TYPE http_request_duration_ms gauge');
    lines.push(`http_request_duration_ms{quantile="0.5"} ${metrics.latencyMs.p50}`);
    lines.push(`http_request_duration_ms{quantile="0.95"} ${metrics.latencyMs.p95}`);
    lines.push(`http_request_duration_ms{quantile="0.99"} ${metrics.latencyMs.p99}`);
    lines.push(`http_request_duration_ms{quantile="avg"} ${metrics.latencyMs.avg}`);

    lines.push('# HELP pg_pool_connections PostgreSQL connection pool state.');
    lines.push('# TYPE pg_pool_connections gauge');
    lines.push(`pg_pool_connections{state="total"} ${metrics.database.pool.totalCount}`);
    lines.push(`pg_pool_connections{state="idle"} ${metrics.database.pool.idleCount}`);
    lines.push(`pg_pool_connections{state="waiting"} ${metrics.database.pool.waitingCount}`);

    lines.push('# HELP pg_slow_queries_total Total database queries exceeding 100ms.');
    lines.push('# TYPE pg_slow_queries_total counter');
    lines.push(`pg_slow_queries_total ${metrics.database.slowQueriesTotal}`);

    lines.push('# HELP pg_query_duration_ms PostgreSQL query execution latency percentiles.');
    lines.push('# TYPE pg_query_duration_ms gauge');
    lines.push(`pg_query_duration_ms{quantile="0.5"} ${metrics.database.queryLatencyMs.p50}`);
    lines.push(`pg_query_duration_ms{quantile="0.95"} ${metrics.database.queryLatencyMs.p95}`);
    lines.push(`pg_query_duration_ms{quantile="0.99"} ${metrics.database.queryLatencyMs.p99}`);

    lines.push('# HELP sse_active_clients Active Server-Sent Events subscribers.');
    lines.push('# TYPE sse_active_clients gauge');
    lines.push(`sse_active_clients ${metrics.realtime.activeSseClients}`);

    lines.push('# HELP process_resident_memory_bytes Resident set memory size in bytes.');
    lines.push('# TYPE process_resident_memory_bytes gauge');
    lines.push(`process_resident_memory_bytes ${Math.round(metrics.memoryUsageMb.rss * 1024 * 1024)}`);

    lines.push('# HELP nodejs_heap_size_used_bytes Node.js heap memory used in bytes.');
    lines.push('# TYPE nodejs_heap_size_used_bytes gauge');
    lines.push(`nodejs_heap_size_used_bytes ${Math.round(metrics.memoryUsageMb.heapUsed * 1024 * 1024)}`);

    lines.push('# HELP nodejs_eventloop_lag_ms Event loop latency lag in milliseconds.');
    lines.push('# TYPE nodejs_eventloop_lag_ms gauge');
    lines.push(`nodejs_eventloop_lag_ms ${metrics.eventLoopLagMs}`);

    return lines.join('\n') + '\n';
  }

  /**
   * Standardized pagination wrapper for collections.
   */
  static paginate<T>(items: T[], page: number = 1, limit: number = 20): {
    items: T[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  } {
    const validPage = Math.max(1, page);
    const validLimit = Math.max(1, Math.min(100, limit));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / validLimit));
    const startIndex = (validPage - 1) * validLimit;
    const paginatedItems = items.slice(startIndex, startIndex + validLimit);

    return {
      items: paginatedItems,
      pagination: {
        page: validPage,
        limit: validLimit,
        total,
        totalPages,
        hasNext: validPage < totalPages,
        hasPrev: validPage > 1,
      },
    };
  }
}
