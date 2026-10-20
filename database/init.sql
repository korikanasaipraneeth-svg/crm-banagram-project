-- ==============================================================================
-- ARSP CRM — PostgreSQL Database Initialization Schema & Complete Seed Data
-- Unified Multi-Tenant Architecture with 9-Tier RBAC & Enterprise Domain Data
-- ==============================================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS vector;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Vector extension not installed, skipping pgvector initialization.';
END $$;

-- 0. Clean migration if legacy schema had conflicting UUID primary keys
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'organizations' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        DROP TABLE IF EXISTS timeline_events CASCADE;
        DROP TABLE IF EXISTS system_actions CASCADE;
        DROP TABLE IF EXISTS invoices CASCADE;
        DROP TABLE IF EXISTS orders CASCADE;
        DROP TABLE IF EXISTS quotations CASCADE;
        DROP TABLE IF EXISTS tickets CASCADE;
        DROP TABLE IF EXISTS tasks CASCADE;
        DROP TABLE IF EXISTS opportunities CASCADE;
        DROP TABLE IF EXISTS leads CASCADE;
        DROP TABLE IF EXISTS customers CASCADE;
        DROP TABLE IF EXISTS users CASCADE;
        DROP TABLE IF EXISTS tenants CASCADE;
        DROP TABLE IF EXISTS organizations CASCADE;
    END IF;
END $$;

-- ==============================================================================
-- 1. ORGANIZATIONS & TENANTS (Multi-Tenant Isolation)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS organizations (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255),
    plan VARCHAR(64) DEFAULT 'Enterprise Plus',
    tier VARCHAR(64) DEFAULT 'ENTERPRISE',
    status VARCHAR(32) DEFAULT 'ACTIVE',
    max_users INT DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenants (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    domain VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 2. USERS & AUTHENTICATION (9-Tier RBAC Hierarchy)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64),
    name VARCHAR(255) NOT NULL,
    first_name VARCHAR(128),
    last_name VARCHAR(128),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255),
    role VARCHAR(64) NOT NULL,
    department VARCHAR(128),
    region VARCHAR(128),
    status VARCHAR(32) DEFAULT 'Active',
    is_active BOOLEAN DEFAULT TRUE,
    profile_picture TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Active User Sessions & Token Revocation Tracking
CREATE TABLE IF NOT EXISTS sessions (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_revoked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Secure Password Reset Requests
CREATE TABLE IF NOT EXISTS password_resets (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Roles and Granular RBAC Permissions
CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(128) NOT NULL,
    description TEXT,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS permissions (
    code VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    module VARCHAR(64) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS role_permissions (
    id VARCHAR(64) PRIMARY KEY,
    role_id VARCHAR(64) REFERENCES roles(id) ON DELETE CASCADE,
    permission_code VARCHAR(64) REFERENCES permissions(code) ON DELETE CASCADE,
    UNIQUE (role_id, permission_code)
);

-- ==============================================================================
-- 3. CUSTOMERS & CONTACTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64),
    name VARCHAR(255) NOT NULL,
    company VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(64),
    status VARCHAR(64) DEFAULT 'Active',
    tier VARCHAR(64) DEFAULT 'Enterprise',
    industry VARCHAR(128) DEFAULT 'Technology',
    health_score INT DEFAULT 95,
    arr NUMERIC(15, 2) DEFAULT 0,
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    owner_name VARCHAR(255),
    website VARCHAR(255),
    address JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contacts (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64),
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    first_name VARCHAR(128),
    last_name VARCHAR(128),
    email VARCHAR(255),
    phone VARCHAR(64),
    role VARCHAR(128),
    department VARCHAR(128),
    status VARCHAR(32) DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 4. LEADS & FORWARDING AUDIT
-- ==============================================================================
CREATE TABLE IF NOT EXISTS leads (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64),
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(64),
    company VARCHAR(255),
    source VARCHAR(128) DEFAULT 'Direct',
    status VARCHAR(64) DEFAULT 'New',
    score INT DEFAULT 0,
    budget_factor INT DEFAULT 0,
    need_factor INT DEFAULT 0,
    timeline_factor INT DEFAULT 0,
    engagement_factor INT DEFAULT 0,
    authority_factor INT DEFAULT 0,
    assigned_to VARCHAR(255),
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS forwarding_records (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    lead_id VARCHAR(64) REFERENCES leads(id) ON DELETE CASCADE,
    previous_owner VARCHAR(255),
    new_owner VARCHAR(255),
    forwarded_by VARCHAR(255),
    notes TEXT,
    forwarded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 5. DEALS & OPPORTUNITIES (Canonical Pipeline)
-- Canonical Stages: Discovery, Qualification, Proposal, Negotiation, Contract, Closed Won, Closed Lost
-- ==============================================================================
CREATE TABLE IF NOT EXISTS deals (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64),
    deal_number VARCHAR(64),
    title VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    value NUMERIC(15, 2) NOT NULL DEFAULT 0,
    stage VARCHAR(64) DEFAULT 'Discovery',
    status VARCHAR(32) DEFAULT 'ACTIVE',
    risk_score INT DEFAULT 0,
    risk_factors JSONB,
    win_probability INT DEFAULT 50,
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    owner_name VARCHAR(255),
    expected_close DATE,
    products JSONB,
    discount_pct NUMERIC(5, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS opportunities (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64),
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    value NUMERIC(15, 2) DEFAULT 0,
    stage VARCHAR(128) DEFAULT 'qualification',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 6. TASKS & ACTIVITIES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS tasks (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    due_date TIMESTAMP WITH TIME ZONE,
    priority VARCHAR(32) DEFAULT 'Medium',
    status VARCHAR(32) DEFAULT 'TODO',
    assignee_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    assignee_name VARCHAR(255),
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    related_entity VARCHAR(255),
    related_entity_type VARCHAR(64),
    department VARCHAR(128),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activities (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    type VARCHAR(64) DEFAULT 'Call',
    description TEXT,
    entity_type VARCHAR(64),
    entity_id VARCHAR(64),
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    user_name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS calendar_events (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    attendees JSONB,
    event_type VARCHAR(64) DEFAULT 'Meeting',
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS communications (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    type VARCHAR(32) DEFAULT 'EMAIL',
    direction VARCHAR(32) DEFAULT 'OUTBOUND',
    sender VARCHAR(255) NOT NULL,
    recipient VARCHAR(255) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    entity_type VARCHAR(64),
    entity_id VARCHAR(64),
    status VARCHAR(32) DEFAULT 'SENT',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 7. TICKETS & SUPPORT
-- ==============================================================================
CREATE TABLE IF NOT EXISTS tickets (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64),
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    subject VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(64) DEFAULT 'Open',
    priority VARCHAR(32) DEFAULT 'Medium',
    assigned_to VARCHAR(255),
    assigned_to_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 8. DOCUMENTS & REPOSITORY
-- ==============================================================================
CREATE TABLE IF NOT EXISTS documents (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    department VARCHAR(128),
    title VARCHAR(255) NOT NULL,
    category VARCHAR(128) DEFAULT 'General',
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(128) DEFAULT 'application/pdf',
    file_size INT DEFAULT 0,
    file_data TEXT,
    uploaded_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 9. DEPARTMENT & TEAM OPERATIONS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS department_tasks (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    department VARCHAR(128) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    assignee_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    assignee_name VARCHAR(255),
    priority VARCHAR(32) DEFAULT 'MEDIUM',
    status VARCHAR(32) DEFAULT 'TODO',
    due_date TIMESTAMP WITH TIME ZONE,
    related_entity VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS department_attendance (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    department VARCHAR(128) NOT NULL,
    employee_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    employee_name VARCHAR(255),
    date DATE NOT NULL,
    check_in_time TIME,
    check_out_time TIME,
    break_minutes INT DEFAULT 0,
    status VARCHAR(32) DEFAULT 'Present',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (organization_id, employee_id, date)
);

CREATE TABLE IF NOT EXISTS department_documents (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    department VARCHAR(128) NOT NULL,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(128),
    file_name VARCHAR(255) NOT NULL,
    file_data TEXT,
    size_bytes INT DEFAULT 0,
    uploaded_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS department_orders (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    department VARCHAR(128) NOT NULL,
    customer_id VARCHAR(64),
    product_name VARCHAR(255) NOT NULL,
    quantity INT DEFAULT 1,
    price DECIMAL(12,2) DEFAULT 0,
    discount_pct DECIMAL(5,2) DEFAULT 0,
    tax_pct DECIMAL(5,2) DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL,
    status VARCHAR(32) DEFAULT 'PENDING',
    created_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS team_notifications (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    team_name VARCHAR(128) NOT NULL,
    user_id VARCHAR(64),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(32) DEFAULT 'info',
    read BOOLEAN DEFAULT FALSE,
    action_url VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 10. INVOICES, ORDERS, QUOTATIONS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS invoices (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64),
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    order_id VARCHAR(64),
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    amount NUMERIC(15, 2),
    status VARCHAR(64) DEFAULT 'Issued',
    due_date TIMESTAMP WITH TIME ZONE,
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64),
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    deal_id VARCHAR(64),
    total_amount NUMERIC(15, 2),
    status VARCHAR(64) DEFAULT 'Processing',
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) DEFAULT 'tenant-acme',
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(64),
    sku VARCHAR(64),
    category VARCHAR(128) DEFAULT 'Enterprise',
    price NUMERIC(15, 2) DEFAULT 0,
    billing_frequency VARCHAR(64) DEFAULT 'Annual',
    billing_period VARCHAR(64) DEFAULT 'Monthly',
    status VARCHAR(32) DEFAULT 'ACTIVE',
    features JSONB,
    stock VARCHAR(64) DEFAULT 'Unlimited',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quotations (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64),
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    title VARCHAR(255),
    total_amount NUMERIC(15, 2),
    discount_pct NUMERIC(5, 2) DEFAULT 0,
    status VARCHAR(64) DEFAULT 'DRAFT',
    valid_until TIMESTAMP WITH TIME ZONE,
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 11. AUDIT, SECURITY, AI & SYSTEM TABLES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS platform_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    actor_id VARCHAR(64),
    actor_name VARCHAR(255),
    actor_role VARCHAR(64),
    organization_id VARCHAR(64),
    action VARCHAR(128) NOT NULL,
    resource VARCHAR(128) NOT NULL,
    resource_id VARCHAR(64),
    result VARCHAR(32) DEFAULT 'SUCCESS',
    ip_address VARCHAR(64),
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_security_events (
    id VARCHAR(64) PRIMARY KEY,
    event_type VARCHAR(128) NOT NULL,
    severity VARCHAR(32) DEFAULT 'LOW',
    actor_email VARCHAR(255),
    organization_id VARCHAR(64),
    details TEXT,
    ip_address VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_configurations (
    id VARCHAR(64) PRIMARY KEY,
    category VARCHAR(64) NOT NULL,
    config_key VARCHAR(128) NOT NULL UNIQUE,
    config_value TEXT NOT NULL,
    is_secret BOOLEAN DEFAULT FALSE,
    description TEXT,
    updated_by VARCHAR(255),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hitl_tasks (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    agent_name VARCHAR(128) NOT NULL,
    action_type VARCHAR(128) NOT NULL,
    confidence_score NUMERIC(4, 2),
    status VARCHAR(64) DEFAULT 'Pending',
    recommendation TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    agent_name VARCHAR(128) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    prompt_tokens INT,
    latency_ms INT,
    actor VARCHAR(128),
    action_taken TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action_name VARCHAR(128) NOT NULL,
    module VARCHAR(128) NOT NULL,
    payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS timeline_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(128) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(128) NOT NULL,
    data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 12. SYNCHRONIZATION TRIGGER (Keeps tenant_id & organization_id in sync)
-- ==============================================================================
CREATE OR REPLACE FUNCTION sync_tenant_and_org_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.organization_id IS NULL AND NEW.tenant_id IS NOT NULL THEN
        NEW.organization_id := NEW.tenant_id;
    END IF;
    IF NEW.tenant_id IS NULL AND NEW.organization_id IS NOT NULL THEN
        NEW.tenant_id := NEW.organization_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    tbl text;
BEGIN
    FOR tbl IN VALUES ('users'), ('customers'), ('contacts'), ('leads'), ('deals'), ('tasks'), ('tickets'), ('invoices'), ('orders'), ('quotations')
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_sync_tenant_%I ON %I', tbl, tbl);
        EXECUTE format('CREATE TRIGGER trg_sync_tenant_%I BEFORE INSERT OR UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION sync_tenant_and_org_id()', tbl, tbl);
    END LOOP;
END $$;

-- ==============================================================================
-- 13. SEED DATA (Complete Enterprise Roles, Users, Orgs & CRM Data)
-- Password hash corresponds to 'Password123!' (scrypt salt:key)
-- ==============================================================================

-- Organizations
INSERT INTO organizations (id, name, domain, plan, tier, status, max_users)
VALUES 
    ('tenant-acme', 'Acme Global Enterprises', 'acmeglobal.com', 'Enterprise Plus', 'ENTERPRISE', 'ACTIVE', 250),
    ('tenant-globex', 'Globex Corporation', 'globex.io', 'Enterprise Pro', 'ENTERPRISE', 'ACTIVE', 100)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    domain = EXCLUDED.domain,
    plan = EXCLUDED.plan,
    tier = EXCLUDED.tier,
    status = EXCLUDED.status;

-- Tenants
INSERT INTO tenants (id, organization_id, domain)
VALUES
    ('tenant-acme', 'tenant-acme', 'acmeglobal.com'),
    ('tenant-globex', 'tenant-globex', 'globex.io')
ON CONFLICT (id) DO NOTHING;

-- System Roles
INSERT INTO roles (id, organization_id, name, description, is_system)
VALUES
    ('role-plat-admin', 'tenant-acme', 'Platform Admin', 'Full control over multi-tenant infrastructure', TRUE),
    ('role-org-admin', 'tenant-acme', 'Organization Admin', 'Full control over company domain and workforce', TRUE),
    ('role-regional-mgr', 'tenant-acme', 'Regional Manager', 'Manages cross-department regional commercial strategy', TRUE),
    ('role-dept-head', 'tenant-acme', 'Department Head', 'Manages operational departments and approvals', TRUE),
    ('role-sales-mgr', 'tenant-acme', 'Sales Manager', 'Manages pipeline targets, quotas, and sales performance', TRUE),
    ('role-team-lead', 'tenant-acme', 'Team Lead', 'Coordinates squads, tasks, and sprint delivery', TRUE),
    ('role-sales-exec', 'tenant-acme', 'Sales Executive', 'Direct deal closing, proposals, and pipeline execution', TRUE),
    ('role-bde', 'tenant-acme', 'Business Development Executive', 'Inbound lead qualification and prospecting', TRUE),
    ('role-customer', 'tenant-acme', 'Customer / Client', 'Client procurement and ticket self-service', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Standard Enterprise Users
INSERT INTO users (id, organization_id, tenant_id, name, first_name, last_name, email, password_hash, role, department, region, status, is_active)
VALUES
    ('u-1', 'tenant-acme', 'tenant-acme', 'Diana Vance', 'Diana', 'Vance', 'diana.vance@arsp.internal', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Platform Admin', 'Executive Infrastructure', 'Global', 'Active', TRUE),
    ('user-lokesh-gsi', 'tenant-acme', 'tenant-acme', 'Ashapu Lokesh', 'Ashapu', 'Lokesh', 'lokeshashapu@gmail.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Organization Admin', 'Enterprise Revenue & Strategy', 'North America', 'Active', TRUE),
    ('u-2', 'tenant-acme', 'tenant-acme', 'Arthur Pendelton', 'Arthur', 'Pendelton', 'arthur.p@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Organization Admin', 'Executive Governance', 'North America', 'Active', TRUE),
    ('user-dept-head', 'tenant-acme', 'tenant-acme', 'Marcus Sterling', 'Marcus', 'Sterling', 'dept.head@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Department Head', 'Enterprise Sales & Revenue', 'North America', 'Active', TRUE),
    ('user-regional-mgr', 'tenant-acme', 'tenant-acme', 'Sophia Chen', 'Sophia', 'Chen', 'regional.mgr@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Regional Manager', 'Commercial Regional Operations', 'North America', 'Active', TRUE),
    ('user-sales-mgr', 'tenant-acme', 'tenant-acme', 'David Kim', 'David', 'Kim', 'sales.mgr@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Sales Manager', 'Enterprise Sales', 'North America', 'Active', TRUE),
    ('u-liam', 'tenant-acme', 'tenant-acme', 'Liam Cooper', 'Liam', 'Cooper', 'liam.c@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Sales Executive', 'Enterprise Sales', 'North America', 'Active', TRUE),
    ('u-sales-exec', 'tenant-acme', 'tenant-acme', 'Liam Cooper', 'Liam', 'Cooper', 'sales.exec@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Sales Executive', 'Enterprise Sales', 'North America', 'Active', TRUE),
    ('u-sarah', 'tenant-acme', 'tenant-acme', 'Sarah Jenkins', 'Sarah', 'Jenkins', 'sarah.j@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Team Lead', 'Enterprise Sales', 'North America', 'Active', TRUE),
    ('u-team-lead', 'tenant-acme', 'tenant-acme', 'Sarah Jenkins', 'Sarah', 'Jenkins', 'team.lead@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Team Lead', 'Enterprise Sales', 'North America', 'Active', TRUE),
    ('u-7', 'tenant-acme', 'tenant-acme', 'Alex Vance', 'Alex', 'Vance', 'alex.v@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Sales Executive', 'Direct Commercial Sales', 'North America', 'Active', TRUE),
    ('u-8', 'tenant-acme', 'tenant-acme', 'Nisha Patel', 'Nisha', 'Patel', 'nisha.p@acme.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Business Development Executive', 'Inbound Lead Generation', 'North America', 'Active', TRUE),
    ('u-cust-1', 'tenant-acme', 'tenant-acme', 'Rachel Green', 'Rachel', 'Green', 'rachel.green@vertextech.com', '5ff1f9b45129adb7605ef39830479d30:f95541755401e4a5699a5533c26fe2007767e4f9a1c635a501c8d1cf1892071d3edfa69e603c13be1f4bb869f01844f930355de6bb804959b19af4b67a7c3041', 'Customer / Client', 'Client Procurement', 'North America', 'Active', TRUE)
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    department = EXCLUDED.department,
    region = EXCLUDED.region,
    password_hash = EXCLUDED.password_hash;

-- Enterprise Customers
INSERT INTO customers (id, organization_id, tenant_id, name, company, email, phone, status, tier, industry, health_score, arr, owner_id, owner_name)
VALUES
    ('cust-001', 'tenant-acme', 'tenant-acme', 'Apex Cloud Systems', 'Apex Cloud Systems', 'contact@apexcloud.io', '+1 (555) 234-8901', 'Active', 'Enterprise', 'Cloud Infrastructure', 96, 240000.00, 'u-liam', 'Liam Cooper'),
    ('cust-002', 'tenant-acme', 'tenant-acme', 'FinTech Velocity Inc.', 'FinTech Velocity Inc.', 'ops@fintechvel.com', '+1 (555) 902-3341', 'Active', 'Enterprise', 'Financial Services', 88, 180000.00, 'u-liam', 'Liam Cooper'),
    ('cust-003', 'tenant-acme', 'tenant-acme', 'Nova BioHealth', 'Nova BioHealth', 'procurement@novabio.org', '+1 (555) 412-8822', 'Active', 'Growth', 'Biotechnology', 92, 95000.00, 'u-7', 'Alex Vance')
ON CONFLICT (id) DO NOTHING;

-- Enterprise Contacts
INSERT INTO contacts (id, organization_id, tenant_id, customer_id, name, first_name, last_name, email, phone, role, department, status)
VALUES
    ('cnt-001', 'tenant-acme', 'tenant-acme', 'cust-001', 'David Chen', 'David', 'Chen', 'dchen@apexcloud.io', '+1 (555) 234-8901', 'VP Infrastructure', 'Engineering', 'Active'),
    ('cnt-002', 'tenant-acme', 'tenant-acme', 'cust-002', 'Elena Rostova', 'Elena', 'Rostova', 'erostova@fintechvel.com', '+1 (555) 902-3341', 'Director of Technology', 'Executive', 'Active'),
    ('cnt-003', 'tenant-acme', 'tenant-acme', 'cust-003', 'Dr. Marcus Webb', 'Marcus', 'Webb', 'mwebb@novabio.org', '+1 (555) 412-8822', 'Chief Medical Officer', 'R&D', 'Active')
ON CONFLICT (id) DO NOTHING;

-- Enterprise Leads
INSERT INTO leads (id, organization_id, tenant_id, name, contact_person, email, phone, company, source, status, score, budget_factor, need_factor, timeline_factor, engagement_factor, authority_factor, assigned_to, owner_id)
VALUES
    ('lead-001', 'tenant-acme', 'tenant-acme', 'Apex Cloud Systems', 'David Chen', 'dchen@apexcloud.io', '+1 (555) 234-8901', 'Apex Cloud Systems', 'Website Demo Request', 'Qualified', 92, 28, 24, 18, 14, 8, 'Liam Cooper', 'u-liam'),
    ('lead-002', 'tenant-acme', 'tenant-acme', 'FinTech Velocity Inc.', 'Elena Rostova', 'erostova@fintechvel.com', '+1 (555) 902-3341', 'FinTech Velocity Inc.', 'Inbound Webform', 'Contacted', 84, 25, 22, 16, 12, 9, 'Liam Cooper', 'u-liam'),
    ('lead-003', 'tenant-acme', 'tenant-acme', 'Global Logistics Partner', 'John Miller', 'jmiller@globallog.com', '+1 (555) 789-0123', 'Global Logistics Corp', 'Conference Partner', 'New', 76, 20, 20, 15, 12, 9, 'Nisha Patel', 'u-8'),
    ('lead-004', 'tenant-acme', 'tenant-acme', 'Quantum Robotics AI', 'Dr. Aris Thorne', 'athorne@quantumrob.io', '+1 (555) 834-5511', 'Quantum Robotics Inc', 'Executive Referral', 'Contacted', 89, 27, 22, 18, 13, 9, 'Nisha Patel', 'u-8')
ON CONFLICT (id) DO NOTHING;

-- Enterprise Deals (Canonical Pipeline)
INSERT INTO deals (id, organization_id, tenant_id, deal_number, title, customer_name, customer_id, value, stage, status, risk_score, win_probability, owner_id, owner_name, expected_close)
VALUES
    ('deal-001', 'tenant-acme', 'tenant-acme', 'D-2026-001', 'Enterprise CRM Migration & AI Rollout', 'FinTech Velocity Inc.', 'cust-002', 148000.00, 'Negotiation', 'ACTIVE', 8, 85, 'u-liam', 'Liam Cooper', '2026-11-30'),
    ('deal-002', 'tenant-acme', 'tenant-acme', 'D-2026-002', 'Global Omnichannel Support & RAG License', 'Apex Cloud Systems', 'cust-001', 86000.00, 'Proposal', 'ACTIVE', 18, 65, 'u-liam', 'Liam Cooper', '2026-12-15'),
    ('deal-003', 'tenant-acme', 'tenant-acme', 'D-2026-003', 'Multi-Region Compliance Suite Integration', 'Nova BioHealth', 'cust-003', 125000.00, 'Discovery', 'ACTIVE', 22, 40, 'u-7', 'Alex Vance', '2026-12-31'),
    ('deal-004', 'tenant-acme', 'tenant-acme', 'D-2026-004', 'Annual Enterprise Cloud Service Expansion', 'Apex Cloud Systems', 'cust-001', 95000.00, 'Contract', 'ACTIVE', 5, 95, 'u-liam', 'Liam Cooper', '2026-11-15')
ON CONFLICT (id) DO NOTHING;

-- Opportunities
INSERT INTO opportunities (id, tenant_id, organization_id, customer_id, title, value, stage)
VALUES
    ('opp-001', 'tenant-acme', 'tenant-acme', 'cust-002', 'Enterprise CRM Migration & AI Rollout', 148000.00, 'negotiation'),
    ('opp-002', 'tenant-acme', 'tenant-acme', 'cust-001', 'Global Omnichannel Support & RAG License', 86000.00, 'proposal')
ON CONFLICT (id) DO NOTHING;

-- Enterprise Tasks
INSERT INTO tasks (id, organization_id, tenant_id, title, description, due_date, priority, status, assignee_id, assignee_name, owner_id, related_entity, related_entity_type, department)
VALUES
    ('task-001', 'tenant-acme', 'tenant-acme', 'Prepare Q4 Commercial Proposal for FinTech Velocity', 'Finalize terms, SLA provisions, and pricing schedule.', CURRENT_TIMESTAMP + INTERVAL '3 days', 'High', 'TODO', 'u-liam', 'Liam Cooper', 'u-liam', 'FinTech Velocity Inc.', 'Deal', 'Enterprise Sales'),
    ('task-002', 'tenant-acme', 'tenant-acme', 'Lead Discovery Call with David Chen (Apex Cloud)', 'Walk through technical architecture and security whitepaper.', CURRENT_TIMESTAMP + INTERVAL '1 day', 'Critical', 'IN_PROGRESS', 'u-liam', 'Liam Cooper', 'u-liam', 'Apex Cloud Systems', 'Lead', 'Enterprise Sales'),
    ('task-003', 'tenant-acme', 'tenant-acme', 'Follow up on Inbound Inquiries from Tech Summit', 'Review 14 leads collected during partner summit.', CURRENT_TIMESTAMP + INTERVAL '2 days', 'Medium', 'TODO', 'u-8', 'Nisha Patel', 'u-8', 'Tech Summit Leads', 'Lead', 'Inbound Lead Generation')
ON CONFLICT (id) DO NOTHING;

-- Support Tickets
INSERT INTO tickets (id, organization_id, tenant_id, customer_id, subject, description, status, priority, assigned_to, assigned_to_id)
VALUES
    ('tkt-001', 'tenant-acme', 'tenant-acme', 'cust-001', 'API Webhook Timeout during Bulk Sync', 'Intermittent HTTP 504 on endpoint /api/v1/sync/events under high load.', 'Open', 'High', 'Liam Cooper', 'u-liam'),
    ('tkt-002', 'tenant-acme', 'tenant-acme', 'cust-002', 'Single Sign-On SAML Certificate Renewal', 'Updated x509 cert ready to install for Okta SSO.', 'In Progress', 'Medium', 'Liam Cooper', 'u-liam')
ON CONFLICT (id) DO NOTHING;

-- Calendar Events
INSERT INTO calendar_events (id, organization_id, title, description, start_time, end_time, attendees, event_type, user_id)
VALUES
    ('cal-001', 'tenant-acme', 'Executive Review with Apex Cloud', 'Quarterly roadmap sync and feature discussion', CURRENT_TIMESTAMP + INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '1 day 1 hour', '["dchen@apexcloud.io", "liam.c@acme.com"]', 'Demo', 'u-liam'),
    ('cal-002', 'tenant-acme', 'Pricing Strategy Sync with Sales Manager', 'Final sign-off on 12% multi-year discount', CURRENT_TIMESTAMP + INTERVAL '2 days', CURRENT_TIMESTAMP + INTERVAL '2 days 30 minutes', '["sales.mgr@acme.com", "liam.c@acme.com"]', 'Meeting', 'u-liam')
ON CONFLICT (id) DO NOTHING;

-- Enterprise Documents
INSERT INTO documents (id, organization_id, department, title, category, file_name, file_type, file_size, file_data, uploaded_by)
VALUES
    ('doc-001', 'tenant-acme', 'Enterprise Sales', 'Master Services Agreement Template 2026', 'Legal Contracts', 'MSA_Acme_Enterprise_2026.pdf', 'application/pdf', 245000, 'JVBERi0xLjQKJcTl8uXrCjEgMCBvYmoKPDwgL1R5cGUgL0NhdGFsb2cgL1BhZ2VzIDIgMCBSID4+CmVuZG9iag==', 'Arthur Pendelton'),
    ('doc-002', 'tenant-acme', 'Enterprise Sales', 'SOC2 Type II Compliance Report', 'Security', 'Acme_SOC2_Compliance_2026.pdf', 'application/pdf', 512000, 'JVBERi0xLjQKJcTl8uXrCjEgMCBvYmoKPDwgL1R5cGUgL0NhdGFsb2cgL1BhZ2VzIDIgMCBSID4+CmVuZG9iag==', 'Diana Vance'),
    ('doc-003', 'tenant-acme', 'Enterprise Sales', 'AI Lead Scoring & Explainability Technical Spec', 'Technical', 'AI_Lead_Scoring_Spec.pdf', 'application/pdf', 189000, 'JVBERi0xLjQKJcTl8uXrCjEgMCBvYmoKPDwgL1R5cGUgL0NhdGFsb2cgL1BhZ2VzIDIgMCBSID4+CmVuZG9iag==', 'Marcus Sterling')
ON CONFLICT (id) DO NOTHING;

-- Department Tasks
INSERT INTO department_tasks (id, organization_id, department, title, description, assignee_id, assignee_name, priority, status, due_date)
VALUES
    ('dtsk-001', 'tenant-acme', 'Enterprise Sales & Revenue', 'Q4 Quota & Commission Model Approval', 'Review and finalize executive compensation schedules.', 'user-dept-head', 'Marcus Sterling', 'HIGH', 'IN_PROGRESS', CURRENT_TIMESTAMP + INTERVAL '5 days'),
    ('dtsk-002', 'tenant-acme', 'Commercial Regional Operations', 'APAC Expansion Strategy Alignment', 'Prepare market entry analysis for Tokyo and Singapore offices.', 'user-regional-mgr', 'Sophia Chen', 'MEDIUM', 'TODO', CURRENT_TIMESTAMP + INTERVAL '10 days')
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 14. ENTERPRISE PERFORMANCE INDEXES (O7)
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON customers (tenant_id);
CREATE INDEX IF NOT EXISTS idx_leads_tenant_id ON leads (tenant_id);
CREATE INDEX IF NOT EXISTS idx_deals_tenant_id ON deals (tenant_id);
CREATE INDEX IF NOT EXISTS idx_contacts_tenant_id ON contacts (tenant_id);
CREATE INDEX IF NOT EXISTS idx_tasks_tenant_id ON tasks (tenant_id);
CREATE INDEX IF NOT EXISTS idx_tickets_tenant_id ON tickets (tenant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_id ON invoices (tenant_id);
CREATE INDEX IF NOT EXISTS idx_orders_tenant_id ON orders (tenant_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads (status);
CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals (stage);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_deals_created_at ON deals (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_timeline_events_entity ON timeline_events (tenant_id, entity_type, entity_id);

-- ==============================================================================
-- 15. ROW-LEVEL SECURITY POLICIES (TENANT ISOLATION)
-- ==============================================================================
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_customers ON customers;
CREATE POLICY tenant_isolation_customers ON customers FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_leads ON leads;
CREATE POLICY tenant_isolation_leads ON leads FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_deals ON deals;
CREATE POLICY tenant_isolation_deals ON deals FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_contacts ON contacts;
CREATE POLICY tenant_isolation_contacts ON contacts FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_tasks ON tasks;
CREATE POLICY tenant_isolation_tasks ON tasks FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_tickets ON tickets;
CREATE POLICY tenant_isolation_tickets ON tickets FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_invoices ON invoices;
CREATE POLICY tenant_isolation_invoices ON invoices FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_orders ON orders;
CREATE POLICY tenant_isolation_orders ON orders FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_timeline_events ON timeline_events;
CREATE POLICY tenant_isolation_timeline_events ON timeline_events FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_products ON products;
CREATE POLICY tenant_isolation_products ON products FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_quotations ON quotations;
CREATE POLICY tenant_isolation_quotations ON quotations FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_opportunities ON opportunities;
CREATE POLICY tenant_isolation_opportunities ON opportunities FOR ALL USING (
    tenant_id = current_setting('app.tenant_id', true)
    OR current_setting('app.tenant_id', true) IS NULL
    OR current_setting('app.tenant_id', true) = ''
    OR current_setting('app.tenant_id', true) = 'platform'
);

