# Complete CRM Audit — TENANTHRX CRM / HRX Tech Solutions

## 1. Repository & Stack
- **Web Frontend (`CRM/frontend/`)**: React 19.3, TypeScript, Vite 8.3, Tailwind CSS 3.4, `react-router-dom` 7.18.4, `recharts` 3.10.1, `lucide-react`.
- **Backend (`CRM/backend/`)**: Node.js 22, Express 4.21, TypeScript 5.9, Zod 4.6, `pg` 8.13 (no ORM), Nodemailer, Twilio.
- **Database (`CRM/database/`)**: PostgreSQL 16 + `pgvector`, migrations `001`–`032`, `AsyncLocalStorage` tenant context + PostgreSQL RLS.
- **Mobile (`CRM/mobile/`)**: Flutter 3.44.4, Dart 3.12.2, Material 3, zero external runtime dependencies.

## 2. Discovered Modules (18 Core + Role Workspaces)
1. **Authentication & Profile**: Login, 2FA Email OTP, Forgot/Reset Password, Profile View/Edit, Logout.
2. **Dashboards**: Role-dispatched KPIs & quick actions for all 9 canonical roles.
3. **CRM Core**: Leads, Customers / Customer 360, Pipeline / Deals, Contacts, Activities.
4. **Sales & Accounting**: Products, Quotations & Proposals, Orders & Invoices, Subscriptions, Purchase, Inventory.
5. **Marketing & Communications**: WhatsApp (Meta Cloud API), Email Marketing, Communications.
6. **Operations & Projects**: Projects, Todo, Planning, Calendar, Support Tickets, Documents, Doc Signs.
7. **Workspace & HR**: Employees (Admin-only), Timesheets & Attendance, Time Off, Analytics.
8. **AI & Automation**: AI Command Center / Copilot, AI Agents, RAG Knowledge, Workflows, Approvals, Audit Logs.
9. **Administration**: Platform Admin (Orgs, Users, Health, Monitoring, Security), Organization Admin (Workforce, Departments, Roles, Finance, Governance).
