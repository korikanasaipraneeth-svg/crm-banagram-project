-- Migration 014: Enable pgvector Extension & Tenant-Isolated Vector Embeddings Table
-- Uses pgvector + HNSW when available (e.g. Supabase), and falls back to TEXT storage
-- on local PostgreSQL instances without the pgvector extension installed.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
        CREATE EXTENSION IF NOT EXISTS vector;
        CREATE TABLE IF NOT EXISTS crm_vector_embeddings (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id VARCHAR(64) NOT NULL,
            document_id VARCHAR(128) NOT NULL,
            chunk_index INT NOT NULL DEFAULT 0,
            content TEXT NOT NULL,
            embedding vector(3) NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_crm_vector_embeddings_hnsw
            ON crm_vector_embeddings USING hnsw (embedding vector_cosine_ops);
    ELSE
        CREATE TABLE IF NOT EXISTS crm_vector_embeddings (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id VARCHAR(64) NOT NULL,
            document_id VARCHAR(128) NOT NULL,
            chunk_index INT NOT NULL DEFAULT 0,
            content TEXT NOT NULL,
            embedding TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    END IF;
END $$;

ALTER TABLE crm_vector_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_vector_embeddings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_crm_vector_embeddings ON crm_vector_embeddings;
CREATE POLICY tenant_isolation_crm_vector_embeddings ON crm_vector_embeddings
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
