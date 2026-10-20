/**
 * ARSP CRM Enterprise Alerting Rules Definition (O8)
 */

export interface AlertRule {
  alert: string;
  expr: string;
  forDuration: string;
  severity: 'critical' | 'warning' | 'info';
  tier: string;
  summary: string;
  description: string;
  runbookUrl: string;
}

export const ALERT_RULES: AlertRule[] = [
  {
    alert: 'HighHttp5xxErrorRate',
    expr: '(sum(rate(http_requests_total{status_class="5xx"}[5m])) / sum(rate(http_requests_total[5m]))) > 0.01',
    forDuration: '2m',
    severity: 'critical',
    tier: 'api-gateway',
    summary: 'Production HTTP 5xx error rate exceeds 1% of total traffic',
    description: 'Over the last 5 minutes, elevated HTTP 5xx server errors detected.',
    runbookUrl: 'docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md',
  },
  {
    alert: 'HighHttpLatencyP95',
    expr: 'http_request_duration_ms{quantile="0.95"} > 500',
    forDuration: '3m',
    severity: 'warning',
    tier: 'api-gateway',
    summary: '95th percentile HTTP request latency exceeds 500ms',
    description: 'p95 request duration exceeds SLA threshold of 500ms.',
    runbookUrl: 'docs/DISASTER_RECOVERY_AND_HA.md',
  },
  {
    alert: 'DatabaseConnectionPoolExhausted',
    expr: 'pg_pool_connections{state="waiting"} > 0',
    forDuration: '1m',
    severity: 'critical',
    tier: 'persistence',
    summary: 'PostgreSQL connection pool exhausted with client queries queuing',
    description: 'Active requests are waiting on free database connections from pg.Pool.',
    runbookUrl: 'docs/DATABASE_OPERATIONS_AND_BACKUP.md',
  },
  {
    alert: 'DatabaseSlowQuerySpike',
    expr: 'rate(pg_slow_queries_total[5m]) > 2',
    forDuration: '2m',
    severity: 'warning',
    tier: 'persistence',
    summary: 'Database query performance degradation (>100ms query spike)',
    description: 'Queries exceeding 100ms threshold are executing at elevated rate.',
    runbookUrl: 'docs/DATABASE_OPERATIONS_AND_BACKUP.md',
  },
  {
    alert: 'NodeMemorySaturationRisk',
    expr: 'process_resident_memory_bytes > 1073741824',
    forDuration: '5m',
    severity: 'warning',
    tier: 'compute',
    summary: 'Node.js resident set size memory exceeded 1 GB',
    description: 'Process resident memory is high, risking OOM container restart.',
    runbookUrl: 'docs/DISASTER_RECOVERY_AND_HA.md',
  },
  {
    alert: 'NodeEventLoopLagHigh',
    expr: 'nodejs_eventloop_lag_ms > 100',
    forDuration: '2m',
    severity: 'warning',
    tier: 'compute',
    summary: 'Node.js event loop lag exceeds 100ms',
    description: 'Event loop blocking detected above 100ms.',
    runbookUrl: 'docs/DISASTER_RECOVERY_AND_HA.md',
  },
];
