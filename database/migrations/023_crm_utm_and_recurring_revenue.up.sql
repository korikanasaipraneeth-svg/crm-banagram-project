-- Migration 023: Add UTM Campaign Attribution & Recurring Revenue (MRR/ARR) fields to leads and deals

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS utm_source VARCHAR(120),
  ADD COLUMN IF NOT EXISTS utm_medium VARCHAR(120),
  ADD COLUMN IF NOT EXISTS utm_campaign VARCHAR(160),
  ADD COLUMN IF NOT EXISTS recurring_revenue NUMERIC(15, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS recurring_plan_months INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_leads_recurring_revenue_nonneg') THEN
    ALTER TABLE leads ADD CONSTRAINT chk_leads_recurring_revenue_nonneg CHECK (recurring_revenue >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_leads_recurring_plan_months_nonneg') THEN
    ALTER TABLE leads ADD CONSTRAINT chk_leads_recurring_plan_months_nonneg CHECK (recurring_plan_months >= 0);
  END IF;
END $$;

ALTER TABLE deals
  ADD COLUMN IF NOT EXISTS utm_source VARCHAR(120),
  ADD COLUMN IF NOT EXISTS utm_medium VARCHAR(120),
  ADD COLUMN IF NOT EXISTS utm_campaign VARCHAR(160),
  ADD COLUMN IF NOT EXISTS recurring_revenue NUMERIC(15, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS recurring_plan_months INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_deals_recurring_revenue_nonneg') THEN
    ALTER TABLE deals ADD CONSTRAINT chk_deals_recurring_revenue_nonneg CHECK (recurring_revenue >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_deals_recurring_plan_months_nonneg') THEN
    ALTER TABLE deals ADD CONSTRAINT chk_deals_recurring_plan_months_nonneg CHECK (recurring_plan_months >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_leads_utm_campaign ON leads (tenant_id, utm_campaign) WHERE utm_campaign IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_deals_utm_campaign ON deals (tenant_id, utm_campaign) WHERE utm_campaign IS NOT NULL;
