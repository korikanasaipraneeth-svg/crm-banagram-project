# SSE EVENT INVENTORY
- **Event Bus:** `crmEventBus.ts`
- **Endpoint:** `GET /api/v1/realtime/stream`
- **Security Boundary:** Final transmission filter inside `index.ts`
- **Payload Authorization:** Enforced. `organizationId` is strictly evaluated against `req.user.tenantId`.
- **Publisher:** `publishCrmEvent()`
- **Subscribers:** Any authenticated HTTP client holding a valid JWT.
