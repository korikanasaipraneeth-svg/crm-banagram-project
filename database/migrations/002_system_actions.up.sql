-- Migration 002: Ensure system_actions schema is managed via migrations
CREATE TABLE IF NOT EXISTS system_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action_name VARCHAR(128) NOT NULL,
    module VARCHAR(128) NOT NULL,
    payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
