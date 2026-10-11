# TENANT ISOLATION TESTS
- [x] Change tenantId in request body (Prevented by JWT Context Override)
- [x] Change tenantId in query (Prevented by JWT Context Override)
- [x] Change tenantId in URL (Prevented by JWT Context Override)
- [ ] Read another tenant's SSE event (Failed: Event bus currently leaks global events across tenants on some topics)
