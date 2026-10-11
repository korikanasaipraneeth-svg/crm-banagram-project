# ARSP CRM — Enterprise Architecture Architecture & Topology 

This document provides a pin-to-pin, highly detailed architectural breakdown of the ARSP CRM platform. It serves as the master blueprint for system design, data flow, security enforcement, and structural layout.

---

## 1. High-Level System Topology

The platform operates on a robust 3-tier architecture, containerized via Docker and securely routed through a reverse proxy.

```mermaid
flowchart TD
    Client[Web Browser / Client] -->|HTTPS| Proxy[NGINX Reverse Proxy & TLS Termination]
    Proxy -->|HTTP / API Requests| Backend[Node.js / Express Backend API]
    Proxy -->|Static Assets| Frontend[React / Vite Static Build]
    
    subgraph Application Layer
        Backend -->|Zod Validation| Controllers
        Controllers -->|Business Logic| Services
        Services -->|SQL Bindings| Repositories
    end
    
    subgraph Persistence Layer
        Repositories -->|PostgreSQL Protocol| DB[(PostgreSQL Database)]
        DB --> RLS[Row-Level Security / Tenant Isolation]
    end
    
    Backend -.->|Server-Sent Events| Client
```

---

## 2. Monorepo Structural Architecture

The codebase leverages NPM Workspaces to maintain a clean physical and logical boundary between the client, server, and infrastructure configuration.

| Layer | Directory | Responsibility | Technology Stack |
| :--- | :--- | :--- | :--- |
| **Presentation** | `/frontend` | UI Rendering, Client State, API Consumption | React 18, TypeScript, Vite, Tailwind CSS |
| **Application** | `/backend` | Routing, Security, Business Logic, Data Access | Node.js, Express, TypeScript, Zod |
| **Infrastructure**| `/docker` & `/database` | Containerization, Web Serving, SQL Initialization | Docker, NGINX, HAProxy, PostgreSQL SQL |
| **Operations** | `/scripts` & `/audits`| Automation, Deployment patching, Compliance tracking | Node.js/Bash/Powershell, Markdown/CSV |

---

## 3. Frontend Architecture (Presentation Layer)

The frontend is a Single Page Application (SPA) prioritizing rendering speed and strict typing.

### Core Paradigms:
*   **Component Composition:** UI is built using small, highly reusable, stateless components (Buttons, Inputs, Badges) orchestrated by larger Stateful Views (Dashboards, Tables).
*   **State Management:** Local state (`useState`, `useReducer`) is preferred. Global state (User Session, active Tenant) is managed via React Context APIs.
*   **API Hydration:** Axios is configured with base URLs and interceptors to automatically attach JWT Bearer tokens to every outbound HTTP request.
*   **Styling:** Exclusively Tailwind CSS utility classes. Custom CSS is strictly avoided to prevent bundle bloat and class collision.

---

## 4. Backend Architecture (Application Layer)

The backend follows a strict **Domain-Driven layered architecture** ensuring separation of concerns and testability.

### The Request Lifecycle Pipeline (Pin-to-Pin Data Flow)

Every incoming API request must survive this exact gauntlet before touching the database:

1.  **Rate Limiter (`rateLimiter.ts`):** Immediately blocks DDoS and brute-force attempts (Auth: 10/15m, API: 200/1m).
2.  **Authentication (`authMiddleware.ts`):** Validates the JWT signature, checking for token expiration and session tampering.
3.  **Tenant Context Extraction:** Identifies `tenant_id` from the decoded token to restrict all downstream logic.
4.  **Schema Validation (`zod`):** Parses `req.body` and `req.query`. Malformed inputs, missing fields, and Mass Assignment payloads are rejected with HTTP 400.
5.  **RBAC Authorization (`requireRoles`):** Checks if the authenticated user's role exists in the endpoint's allowed matrix (e.g., `['Sales Executive', 'Admin']`).
6.  **Controller Layer:** Orchestrates the HTTP response, managing status codes (200, 201, 404, 500).
7.  **Service Layer:** Executes domain-specific business workflows (e.g., checking if a lead can be converted to an opportunity).
8.  **Repository Layer:** The ONLY layer permitted to speak to the database. Constructs parameterized SQL queries.

---

## 5. Database Architecture (Persistence Layer)

The system is backed by a relational PostgreSQL database engineered explicitly for secure multi-tenancy.

### The Multi-Tenant Security Model (Row-Level Security)
We do **not** rely solely on the Node.js application to filter data (`WHERE tenant_id = X`). Instead, PostgreSQL Row-Level Security (RLS) is forcefully enabled at the schema level.

**How it works:**
1. The Node Repository executes a transaction: `BEGIN`.
2. It injects a local configuration variable: `SELECT set_config('app.tenant_id', $1, true)`.
3. It queries the table: `SELECT * FROM leads`.
4. **The Database Engine** automatically applies the policy: `CREATE POLICY tenant_isolation ON leads USING (tenant_id = current_setting('app.tenant_id'));`
5. If a bug occurs in the Node layer and it queries without a tenant context, the database returns `0` rows (Fail-Closed Architecture).

### Resource Ownership (BOLA/IDOR Protection)
Beyond Tenant isolation, records are strictly bound to `owner_id`. A Sales Executive in "Tenant A" can only view/mutate records where `owner_id = their_user_id`, enforced explicitly inside the Repository layer SQL definitions.

---

## 6. Real-Time Architecture (SSE)

For live notifications (Dashboard updates, chat, alerts), the system utilizes **Server-Sent Events (SSE)** rather than WebSockets to minimize overhead and firewall issues.

*   **EventBus Protocol:** The backend holds a persistent `text/event-stream` HTTP connection open.
*   **Tenant Broadcasting:** When a mutation occurs (e.g., Lead Created), the backend `crmEventBus` iterates over active connections. It strictly matches the connection's attached `tenantId` to the event's `tenantId` before transmitting the payload to the frontend.

---

## 7. Security Footprint (Fail-Closed Design)

*   **No Mocks:** Production endpoints do not fall back to `crmDataCore.ts` or in-memory arrays if the DB fails. They yield HTTP 500.
*   **Secrets:** JWT Keys, Database URIs, and Hashing salts are kept strictly out of source control (`.env`).
*   **Cryptography:** Passwords are mathematically hashed using `bcrypt` (Salt Rounds: 10/12). Plaintext passwords are never logged, stored, or transmitted in backend responses.
