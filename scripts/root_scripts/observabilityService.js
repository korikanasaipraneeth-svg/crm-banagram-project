/**
 * ARSP CRM — ENTERPRISE OBSERVABILITY & TELEMETRY GATEWAY
 * P50/P95/P99 Latency Monitoring, HTTP Error Rates, System Health & Standardized Pagination
 */
import { isDbOnline } from '../db/client.js';
const latencySamples = [];
const MAX_SAMPLES = 2000;
let totalRequests = 0;
let activeConnections = 0;
const statusCounts = {
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0,
};
export class ObservabilityService {
    /**
     * Express Middleware: Measures request latency and increments HTTP telemetry counters.
     */
    static telemetryMiddleware(req, res, next) {
        const start = process.hrtime();
        activeConnections++;
        totalRequests++;
        res.on('finish', () => {
            activeConnections = Math.max(0, activeConnections - 1);
            const diff = process.hrtime(start);
            const latencyMs = Number((diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2));
            latencySamples.push(latencyMs);
            if (latencySamples.length > MAX_SAMPLES) {
                latencySamples.shift();
            }
            const code = res.statusCode;
            if (code >= 200 && code < 300)
                statusCounts['2xx']++;
            else if (code >= 300 && code < 400)
                statusCounts['3xx']++;
            else if (code >= 400 && code < 500)
                statusCounts['4xx']++;
            else if (code >= 500)
                statusCounts['5xx']++;
        });
        next();
    }
    /**
     * Calculates percentile latency from collected samples.
     */
    static calculatePercentile(percentile) {
        if (latencySamples.length === 0)
            return 0;
        const sorted = [...latencySamples].sort((a, b) => a - b);
        const index = Math.ceil((percentile / 100) * sorted.length) - 1;
        return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
    }
    /**
     * Generates real-time telemetry metrics report.
     */
    static getMetrics() {
        const p50 = this.calculatePercentile(50);
        const p95 = this.calculatePercentile(95);
        const p99 = this.calculatePercentile(99);
        const sum = latencySamples.reduce((a, b) => a + b, 0);
        const avg = latencySamples.length > 0 ? Number((sum / latencySamples.length).toFixed(2)) : 0;
        const min = latencySamples.length > 0 ? Math.min(...latencySamples) : 0;
        const max = latencySamples.length > 0 ? Math.max(...latencySamples) : 0;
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
            memoryUsageMb: {
                rss: Number((mem.rss / 1024 / 1024).toFixed(1)),
                heapTotal: Number((mem.heapTotal / 1024 / 1024).toFixed(1)),
                heapUsed: Number((mem.heapUsed / 1024 / 1024).toFixed(1)),
                external: Number((mem.external / 1024 / 1024).toFixed(1)),
            },
            databaseStatus: isDbOnline() ? 'ONLINE_POSTGRESQL' : 'RESILIENT_IN_MEMORY_FALLBACK',
        };
    }
    /**
     * Standardized pagination wrapper for collections.
     */
    static paginate(items, page = 1, limit = 20) {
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
