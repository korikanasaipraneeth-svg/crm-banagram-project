# Phase 3A — Real Chatter Attachment Storage

## 1. Architecture & Storage Abstraction

Chatter attachments now use a binary storage abstraction instead of metadata-only records or storing binary blobs inside PostgreSQL:

- **Storage Interface & Local Provider** (`backend/src/storage/storageProvider.ts`):
  - `StorageProvider` interface (`save`, `read`, `delete`) supporting future S3-compatible backends without changing Chatter routes or services.
  - `LocalDiskStorageProvider` storing files under `backend/storage/chatter/<tenantId>/<uuid>_<sanitizedName>` with path-traversal canonicalization (`path.resolve` containment check).
  - `getMaxAttachmentBytes()` configurable via `CHATTER_MAX_FILE_BYTES` (default: `10485760` bytes / 10 MB).
- **Zero-Dependency Multipart Parser** (`backend/src/storage/multipartParser.ts`):
  - `parseMultipartFormData(req, maxTotalBytes)` parses RFC 7578 `multipart/form-data` payloads in-memory with bounded size enforcement (returning HTTP `413 FILE_TOO_LARGE` when `Content-Length` or streamed bytes exceed `maxTotalBytes + 64 KiB`, without destroying the socket prematurely).

## 2. Security Controls

- **Magic-Byte MIME Validation** (`validateMagicBytes` in `storageProvider.ts`):
  - Validates actual file signatures for PDF (`%PDF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), JPEG (`FF D8 FF`), GIF (`GIF87a`/`GIF89a`), WEBP (`RIFF...WEBP`), ZIP/DOCX/XLSX (`PK\x03\x04`), and plain text/CSV (`text/plain`, `text/csv`, `application/json` rejecting NUL/binary bytes and PE/ELF headers).
  - Rejects spoofed executables (e.g., `MZ` header disguised as `application/pdf`) with HTTP `400 MIME_SPOOFING_DETECTED`.
- **Filename Sanitization** (`sanitizeFileName`):
  - Strips directory prefixes (`path.basename`), replaces unsafe characters, and blocks `..` traversal segments.
- **Download & Authorization**:
  - `GET /api/v1/chatter/attachments/:attachmentId/download` requires JWT authentication (`401` unauthenticated), enforces tenant isolation (`tenant_id` + PostgreSQL RLS) and record visibility (`403` for Customer role on internal `lead` attachments), and sets `X-Content-Type-Options: nosniff` + `Content-Disposition: attachment`.
  - `DELETE /api/v1/chatter/attachments/:attachmentId` deletes both the PostgreSQL metadata row and the stored binary file on disk (`404` on subsequent download).

## 3. API Endpoints & Frontend Integration

- `POST /api/v1/chatter/:entityType/:entityId/attachments` — Multipart file upload returning persisted attachment metadata (`id`, `fileName`, `mimeType`, `sizeBytes`).
- `POST /api/v1/chatter/:entityType/:entityId/messages` — Accepts `attachmentIds` to atomically link uploaded files to a Chatter message.
- `GET /api/v1/chatter/attachments/:attachmentId/download` — Authenticated binary download.
- `DELETE /api/v1/chatter/attachments/:attachmentId` — Authorized attachment deletion.
- **Frontend** (`frontend/src/services/phase2Api.ts`, `frontend/src/components/chatter/RecordChatter.tsx`):
  - Updated `chatterApi.uploadAttachments`, `downloadAttachment`, and `deleteAttachment`.
  - `RecordChatter.tsx` now uploads selected files via `FormData` before posting messages and renders Download and Delete actions on attachments.
