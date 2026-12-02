-- Rollback Migration 015: Custom Fields, Permissions, Form Layouts, Saved Views & Audit Logs

DROP TABLE IF EXISTS custom_field_audit_logs;
DROP TABLE IF EXISTS saved_views;
DROP TABLE IF EXISTS custom_field_form_layouts;
DROP TABLE IF EXISTS custom_field_values;
DROP TABLE IF EXISTS custom_field_permissions;
DROP TABLE IF EXISTS custom_field_definitions;
