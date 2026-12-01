# Phase 3C — Sales Forecasting

## 1. Deduplicated Forecasting Engine (`backend/src/forecasting/forecastingService.ts`)

- **Deduplication:** Evaluates `DISTINCT ON (d.id)` on the authoritative `deals` table so converted leads/opportunities are never double-counted.
- **Formulas:**
  - `wonRevenue`: Sum of `deals.value` where stage `is_won = true` or status/stage is `Won`/`Closed Won`.
  - `lostRevenue`: Sum of `deals.value` where stage `is_lost = true` or status/stage is `Lost`/`Closed Lost` (excluded from open pipeline).
  - `expectedRevenue`: Sum of `deals.value` across open (non-Won, non-Lost) deals.
  - `weightedPipelineRevenue`: Sum of `deal.value * effective_probability / 100` across open deals (`probability_override -> stage.default_probability -> deal.win_probability`).
  - `totalForecast`: `wonRevenue + weightedPipelineRevenue`.
- **Breakdowns:** Monthly (`YYYY-MM`), Quarterly (`YYYY-QN`), Salesperson, Team, and 5 Confidence Categories (`Closed Won`, `Commit (75%+)`, `Best Case (40-74%)`, `Pipeline (<40%)`, `Closed Lost`).

## 2. Targets vs Actual (`database/migrations/011_sales_forecasting.up.sql`)

- `sales_targets` table protected by `ENABLE` and `FORCE ROW LEVEL SECURITY`.
- `PUT /api/v1/forecasting/targets` restricted to `Team Lead+` (`403 FORBIDDEN` for `Sales Executive` and `Customer`).

## 3. Frontend (`frontend/src/components/analytics/LiveForecastingPanel.tsx`)

Integrated into [SalesForecastingPage.tsx](file:///d:/Customer-Relationship-Management/frontend/src/pages/sales/SalesForecastingPage.tsx) under the **Live Revenue Forecast** tab.
