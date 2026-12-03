-- Rollback Migration 023: Remove UTM Campaign Attribution & Recurring Revenue fields

DROP INDEX IF EXISTS idx_deals_utm_campaign;
DROP INDEX IF EXISTS idx_leads_utm_campaign;

ALTER TABLE deals
  DROP CONSTRAINT IF EXISTS chk_deals_recurring_plan_months_nonneg,
  DROP CONSTRAINT IF EXISTS chk_deals_recurring_revenue_nonneg,
  DROP COLUMN IF EXISTS recurring_plan_months,
  DROP COLUMN IF EXISTS recurring_revenue,
  DROP COLUMN IF EXISTS utm_campaign,
  DROP COLUMN IF EXISTS utm_medium,
  DROP COLUMN IF EXISTS utm_source;

ALTER TABLE leads
  DROP CONSTRAINT IF EXISTS chk_leads_recurring_plan_months_nonneg,
  DROP CONSTRAINT IF EXISTS chk_leads_recurring_revenue_nonneg,
  DROP COLUMN IF EXISTS recurring_plan_months,
  DROP COLUMN IF EXISTS recurring_revenue,
  DROP COLUMN IF EXISTS utm_campaign,
  DROP COLUMN IF EXISTS utm_medium,
  DROP COLUMN IF EXISTS utm_source;
