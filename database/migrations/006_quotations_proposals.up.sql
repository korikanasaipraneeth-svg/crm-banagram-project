-- Migration 006: Persistent Quotations, Line Items, Proposals, and Audit History with Tenant FORCE RLS

CREATE TABLE IF NOT EXISTS crm_quotations (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    quote_number VARCHAR(64) NOT NULL,
    opportunity_id VARCHAR(64),
    deal_id VARCHAR(64),
    customer_id VARCHAR(64) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    contact_id VARCHAR(64),
    subtotal NUMERIC(15, 2) NOT NULL DEFAULT 0,
    discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (discount_pct >= 0 AND discount_pct <= 100),
    discount_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    tax_pct NUMERIC(5, 2) NOT NULL DEFAULT 18 CHECK (tax_pct >= 0),
    tax_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    final_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    validity_date DATE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED')),
    terms TEXT,
    owner_id VARCHAR(64) NOT NULL,
    owner_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS crm_quotation_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quotation_id VARCHAR(64) NOT NULL REFERENCES crm_quotations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64) NOT NULL,
    product_id VARCHAR(64),
    product_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(15, 2) NOT NULL CHECK (unit_price >= 0),
    discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (discount_pct >= 0 AND discount_pct <= 100),
    tax_pct NUMERIC(5, 2) NOT NULL DEFAULT 18 CHECK (tax_pct >= 0),
    line_total NUMERIC(15, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_proposals (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    proposal_number VARCHAR(64) NOT NULL,
    quotation_id VARCHAR(64) REFERENCES crm_quotations(id) ON DELETE SET NULL,
    customer_id VARCHAR(64),
    customer_name VARCHAR(255) NOT NULL,
    proposed_solution TEXT NOT NULL,
    delivery_timeline VARCHAR(128) NOT NULL,
    pricing_total NUMERIC(15, 2) NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'DECLINED')),
    owner_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS crm_quotation_audit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quotation_id VARCHAR(64) NOT NULL REFERENCES crm_quotations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64) NOT NULL,
    action VARCHAR(32) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(255) NOT NULL,
    changes JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_crm_quotations_tenant ON crm_quotations(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crm_quotation_items_quote ON crm_quotation_items(quotation_id);
CREATE INDEX IF NOT EXISTS idx_crm_proposals_tenant ON crm_proposals(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crm_quote_audit_quote ON crm_quotation_audit_history(quotation_id, created_at ASC);

-- Tenant RLS
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['crm_quotations', 'crm_quotation_items', 'crm_proposals', 'crm_quotation_audit_history']
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
        EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY tenant_isolation_%I ON %I FOR ALL USING (
                current_setting(''app.current_tenant_id'', true) IS NULL
                OR current_setting(''app.current_tenant_id'', true) = ''''
                OR tenant_id = current_setting(''app.current_tenant_id'', true)
            ) WITH CHECK (
                current_setting(''app.current_tenant_id'', true) IS NULL
                OR current_setting(''app.current_tenant_id'', true) = ''''
                OR tenant_id = current_setting(''app.current_tenant_id'', true)
            )',
            tbl, tbl
        );
    END LOOP;
END $$;
