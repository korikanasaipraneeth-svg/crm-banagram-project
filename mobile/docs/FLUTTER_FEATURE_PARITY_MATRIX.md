# Flutter Feature Parity Matrix

| Web Route | Page / Module | Authorized Roles | API Dependencies | Flutter Screen | Status |
|---|---|---|---|---|---|
| `/login`, `/signup` | Auth & 2FA | Public | `/api/v1/auth/login`, `/otp/verify`, `/forgot-password` | `LoginScreen`, `OtpVerificationScreen`, `ForgotPasswordScreen` | Implemented |
| `/app/profile` | Profile | All Authenticated | `/api/v1/auth/me`, `/api/v1/auth/profile` | `ProfileScreen` | Implemented |
| `/app/dashboard` | Role Dashboard | All Authenticated | `/api/v1/analytics/summary` | `RoleDashboardScreen` | Implemented |
| `/app/leads` | Leads | Internal Staff | `/api/v1/leads` | `LeadsScreen` | Implemented |
| `/app/customers` | Customers / 360 | Internal Staff | `/api/v1/customers/accounts` | `CustomersScreen` | Implemented |
| `/app/pipeline` | Pipeline / Deals | Internal Staff | `/api/v1/deals`, `/api/v1/pipeline/*` | `PipelineScreen` | Implemented |
| `/app/tasks`, `/app/todo` | Tasks & Todo | Internal Staff | `/api/v1/tasks` | `TasksScreen` | Implemented |
| `/app/support` | Support Tickets | All Authenticated | `/api/v1/tickets` | `TicketsScreen` | Implemented |
| `/app/timesheets`, `/app/time-off` | HR Workspace | Internal Staff | `/api/v1/hr/timesheets`, `/api/v1/hr/time-off` | `HrScreen` | Implemented |
| `/app/products` | Products | Internal Staff | `/api/v1/products` | `ProductsScreen` | In Progress |
| `/app/quotations` | Quotations | Internal Staff | `/api/v1/quotations` | `QuotationsScreen` | In Progress |
| `/app/orders` | Orders & Invoices | All Authenticated | `/api/v1/orders`, `/api/v1/invoices` | `OrdersInvoicesScreen` | In Progress |
| `/app/projects` | Projects | Internal Staff | `/api/v1/operations/planning` | `ProjectsScreen` | In Progress |
| `/app/documents` | Documents | All Authenticated | `/api/v1/documents` | `DocumentsScreen` | In Progress |
| `/app/workflows` | Workflows & Approvals | Platform/Org Admin, Dept Head, Sales Mgr | `/api/v1/automation/rules`, `/api/v1/approvals` | `WorkflowsScreen` | In Progress |
| `/app/employees` | Employees | Platform Admin, Org Admin | `/api/v1/org/workforce` | `EmployeesScreen` | In Progress |
| `/app/ai-command-center` | AI Copilot | Internal Staff | `/api/v1/ai/copilot/query` | `AiCopilotScreen` | In Progress |
| `/app/reports`, `/app/analytics` | Reports & Analytics | Internal Staff | `/api/v1/analytics/summary`, `/api/v1/reports/saved` | `ReportsScreen` | In Progress |
| `/app/audit-logs` | Audit Logs | Admin / Manager | `/api/v1/ai/audit-logs` | `AuditLogsScreen` | In Progress |
| `/app/whatsapp`, `/app/email-marketing` | Marketing | Internal Staff | `/api/v1/marketing/whatsapp`, `/api/v1/marketing/campaigns` | `MarketingScreen` | In Progress |
| `/app/platform-admin` | Platform Admin | Platform Admin | `/api/v1/platform-admin/*` | `PlatformAdminScreen` | In Progress |
