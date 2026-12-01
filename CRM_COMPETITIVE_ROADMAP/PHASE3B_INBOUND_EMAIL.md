# Phase 3B — Inbound Email Integration

## 1. Architecture & Database (`database/migrations/007_inbound_email.up.sql`)

Three tenant-isolated tables with `ENABLE` and `FORCE ROW LEVEL SECURITY`:
- `inbound_email_accounts` — Stores configured mailboxes (`webhook`, `sendgrid`, `mailgun`, `postmark`, `imap_relay`), server-side `webhook_secret`, `auto_create_lead`, `default_lead_source`, and `is_active`. Secrets are masked (`webhookSecretMasked`) on all `GET` responses.
- `inbound_emails` — Persists `provider_message_id`, `in_reply_to`, `references_headers`, `thread_id`, sender/recipients, subject, body, linked `entity_type`/`entity_id`, `chatter_message_id`, and `attachment_ids`, with `UNIQUE (tenant_id, provider_message_id)` for idempotency.
- `inbound_email_failures` — Dead-letter queue for failed ingestions (`PENDING_REVIEW`, `RETRYING`, `RESOLVED`, `IGNORED`) with `raw_payload`, `error_message`, and `retry_count`.

## 2. Backend & Security (`backend/src/email/`)

- **Webhook Signature Verification:** `POST /api/v1/email/inbound/webhook/:tenantId/:accountId` verifies `X-ARSP-Signature` / `X-Hub-Signature-256` using HMAC-SHA256 over the raw request body (`crypto.timingSafeEqual`), rejecting invalid/missing signatures with `401 INVALID_WEBHOOK_SIGNATURE`.
- **Threading & Lead Auto-Creation:** Matches replies via `In-Reply-To` and `References` headers first, then matches existing `leads`, `customers`, or `contacts` by email, and otherwise auto-creates a `leads` record when `auto_create_lead` is enabled.
- **Attachments & Chatter:** Email attachments are validated with `validateMagicBytes` & `getMaxAttachmentBytes()` and stored via `LocalDiskStorageProvider` (`chatter_attachments`), and inbound messages are preserved in `chatter_messages` (`message_type: 'email'`).
- **Status:** Complete for signed provider webhooks and failure review/retry. Direct IMAP polling daemon is **deferred** (IMAP connection metadata fields are supported in `inbound_email_accounts` for relay/webhook forwarding).

## 3. Frontend (`frontend/src/components/email/InboundEmailPanel.tsx`)

Integrated into [CommunicationsPage.tsx](file:///d:/Customer-Relationship-Management/frontend/src/pages/modules/CommunicationsPage.tsx) under the **Inbound Email & Ingestion** tab.
