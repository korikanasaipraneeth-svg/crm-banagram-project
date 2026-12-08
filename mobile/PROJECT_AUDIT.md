# Project Audit — HRX Tech Solutions CRM

## 1. Existing Architecture & Tech Stack
- **Frontend**: React 19.3 + TypeScript + Vite 8.3 + Tailwind CSS 3.4 (`CRM/frontend/`).
- **Backend**: Node.js 22 + Express 4.21 + TypeScript 5.9 (`CRM/backend/`), port `5000`.
- **Database**: PostgreSQL 16 + `pgvector` (`CRM/database/migrations/001..032`, `CRM/database/init.sql`), accessed via `pg.Pool` (no ORM) with `AsyncLocalStorage` tenant isolation & RLS.
- **Deployment**: Vercel (`frontend/vercel.json`) + Render (`render.yaml`, `https://crm-banagram-backend.onrender.com`).

## 2. Role Inventory (9 Canonical Roles)
1. `Platform Admin` (rank 9)
2. `Organization Admin` (rank 8)
3. `Regional Manager` (rank 7)
4. `Department Head` (rank 6)
5. `Sales Manager` (rank 5)
6. `Team Lead` (rank 4)
7. `Sales Executive` (rank 3)
8. `Business Development Executive` (rank 2)
9. `Customer` (rank 1)

## 3. Mobile Compatibility Assessment
- Backend supports stateless Bearer JWTs (7-day TTL, tracked in `sessions` table, revocable via `/api/v1/auth/logout`).
- Requests without an `Origin` header (mobile native clients) are permitted by CORS/CSRF middleware in `CRM/backend/src/index.ts`.
- **No backend modifications were required.**
