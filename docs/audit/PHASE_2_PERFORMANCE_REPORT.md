# TENANTHRX CRM — Phase 2 Performance Report

**Date:** 2026-12-01  
**Target:** `GET /api/v1/leads?limit=20` (`http://127.0.0.1:5000`), PostgreSQL (`arsp_crm`), Vite 8.3.1  

## 1. Concurrent Load Benchmark (Measured)
| Concurrency | Requests | P50 (ms) | P95 (ms) | P99 (ms) | Throughput (RPS) | Error Rate |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1 user** | 5 | 23.1 ms | 246.3 ms | 246.3 ms | 15.7 | 0% |
| **10 users** | 50 | 34.3 ms | 597.2 ms | 616.7 ms | 66.4 | 0% |
| **25 users** | 125 | 63.0 ms | 435.4 ms | 474.1 ms | 221.8 | 0% |
| **50 users** | 250 | 256.3 ms | 328.6 ms | 359.7 ms | 192.8 | 0% |

## 2. Database & Wire Optimizations (Measured)
- **PostgreSQL `customers` (`EXPLAIN ANALYZE`)**: `Seq Scan` (`0.774 ms`) → `Index Scan using idx_customers_tenant_created_at` (`0.288 ms`, **-62.8%**).
- **Wire-Level Gzip (`curl.exe`)**: `/api/v1/leads` `19,346 B` → `1,752 B` (**-90.9%**); `/api/v1/deals` `28,496 B` → `2,817 B` (**-90.1%**).
- **Frontend Production Build (`vite build`)**: `17.87 s` → `4.04 s`; entry JS gzip `14.55 kB` → `12.05 kB` (`React.lazy` across 90+ routes).
