# ADR 0003: Server-Sent Events (SSE) with Outbox Replay for Real-Time Notification Stream

## Status
**Accepted** (2026-10-14)

## Context & Problem Statement
Modern enterprise CRM operators expect immediate UI reactivity: deal stage transitions, high-risk approval requests, document uploads, and customer activity logs must synchronize across distributed dashboards in sub-second time without requiring manual browser refreshes.

However, bidirectional WebSockets introduce substantial operational complexity:
1. Load balancers and enterprise firewalls frequently terminate or block idle WebSocket connections.
2. WebSockets bypass standard HTTP authorization middlewares, header inspections, and CORS protections.
3. Client reconnections on unstable networks cause silent dropouts and missed events unless an outbox replay mechanism is maintained.

## Decision Drivers
1. **Firewall & Proxy Compatibility**: Must traverse corporate proxy servers and NGINX reverse proxies seamlessly without WebSocket upgrade friction.
2. **Replayability & Monotonic Ordering**: Clients must be able to reconnect with `Last-Event-ID` and automatically receive missed notifications.
3. **HTTP Infrastructure Leverage**: Reuse standard HTTP authentication, TLS termination, compression, and request ID tracking.
4. **Low Server Resource Overhead**: Server-to-client streaming without unnecessary bidirectional socket framing.

## Considered Options
- **Option 1: Short Polling (Client polling every 3-5 seconds)**: Simple, but causes high idle database load, excessive HTTP request churn, and higher latency.
- **Option 2: WebSockets (Socket.IO / ws)**: Full duplex communication, but requires specialized sticky sessions, custom authentication handshakes, and complicated reverse proxy proxy_upgrade configurations.
- **Option 3: Server-Sent Events (SSE) + Outbox Catch-Up Protocol (Chosen)**: Native browser `EventSource` over HTTP/1.1 or HTTP/2, streaming unidirectional text/event-stream chunks with automatic browser reconnection.

## Decision Outcome
We adopted **Server-Sent Events (SSE)** with a centralized **Monotonic Event Bus, Outbox Persistence (`events_outbox`), and In-Memory Replay** engine in `backend/src/core/crmEventBus.ts` and `backend/src/realtime/realtimeManager.ts`.

### Architecture & Protocols:
1. **Single-Use Ticket Authentication (`createSseTicket`)**:
   Because browser native `EventSource` cannot set custom `Authorization: Bearer` headers, clients make a secure POST request to `/api/v1/realtime/ticket` to obtain a cryptographically signed, short-lived (60s), single-use connection ticket.
2. **Monotonic Event Sequencing (`sequenceId`)**:
   Every broadcast event receives a strictly incrementing 64-bit integer ID (`eventCounter++`).
3. **Catch-up via `Last-Event-ID`**:
   When client reconnects, it supplies header `Last-Event-ID: 104`. The server queries the outbox buffer (`getEventsSince(104)`) and immediately replays missed events before streaming live events.
4. **Role Emitter Multiplexing**:
   Events are filtered by role clearance and tenant isolation (`registerRoleEmitter`) so notifications are dispatched only to authorized connected clients.

## Consequences
### Positive:
- **Zero Protocol Friction**: Works out-of-the-box through standard NGINX, HAProxy, and Cloudflare reverse proxies with standard `proxy_buffering off;` configuration.
- **Guaranteed At-Least-Once Delivery**: The outbox replay prevents dropped notifications during network switching or brief Wi-Fi interruptions.
- **Native Browser Resiliency**: Browsers natively handle exponential backoff and reconnect attempts without third-party client libraries.

### Trade-offs:
- SSE is unidirectional (server -> client). Client-to-server operations (e.g. Submitting a ticket or creating a deal) continue to use standard REST POST/PUT endpoints, which is architecturally cleaner and easier to audit.
