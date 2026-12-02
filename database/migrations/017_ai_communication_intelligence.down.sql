-- Rollback Migration 017: AI Communication Intelligence

DROP TABLE IF EXISTS comm_audit_logs;
DROP TABLE IF EXISTS comm_followup_recommendations;
DROP TABLE IF EXISTS comm_reply_drafts;
DROP TABLE IF EXISTS comm_conversation_insights;
