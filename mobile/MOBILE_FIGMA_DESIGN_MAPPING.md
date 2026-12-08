# MOBILE FIGMA DESIGN MAPPING — TENANTHRX CRM

**Figma Source**: `https://www.figma.com/design/SHTiQOmP0gxxbCFtnFZgc6/Untitled?node-id=0-1&t=X7LKHF7cr2PsbMMT-1`  
**Inspected Via**: `figma_figma` MCP (`get_metadata` on `0:1` returning 365 top-level nodes; `get_design_context` + visual inspection on representative auth, light/dark dashboards, navigation drawers, role workspaces, app catalog, Customer 360, BANT, checkout, search, 403, provisioning, employee creation, profile, and settings screens).

---

## 1. Extracted Design System Tokens

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| Canvas Background | `#F5F7FA` | `#07111F` | Screen scaffold background |
| Surface / Nav / Drawer | `#FFFFFF` | `#0B1628` | Top bar, bottom nav, drawer |
| Card Surface | `#FFFFFF` | `#0F1C2E` | KPI cards, list cards, panels |
| Elevated / Input Fill | `#F2F0F3` | `#14243A` | Form fields, inner metric wells |
| Hairline Border (1px) | `#C4C6CE` | `#364764` | Cards, inputs, dividers, nav edges |
| Primary Text | `#1B1B1E` | `#E4E2E5` | Headings, values, primary copy |
| Secondary Text | `#44474D` | `#C4C6CE` | Subtitles, labels, metadata |
| Primary Brand Navy | `#0B1F3A` | `#0B1F3A` | Primary CTA buttons, avatar circle, hero |
| Teal / Mint Accent | `#006B5D` | `#65DAC4` | Active tab, section eyebrows, links |
| Live Status Pill | `#B6FFEF` / `#003730` | `#B6FFEF` / `#003730` | Header Live indicator, positive tags |
| Gold / Amber Accent | `#775A00` (text) / `#D4A72C` | `#F0C044` | Uptime/Quota metrics, warning badges |
| Error / Urgent Badge | `#BA1A1A` | `#BA1A1A` / `#93000A` | Notification count, 403 badge, signout |

- **Typography**: `Manrope` Bold (`28px` / `24px`, `-0.2px` tracking) for page headings & KPI numerals; `Instrument Sans` (Regular/SemiBold `11px`–`14px`, `0.1px`–`0.55px` tracking) for eyebrows, body, inputs, and bottom nav labels.
- **Viewport & Layout**: `390x884` mobile baseline, `16px` horizontal page padding, `8px` KPI grid spacing, `16px` card radius, `12px` form card radius, `8px` input radius, `56px` top bar, `64px` 5-tab bottom navigation bar, minimum `44px` touch targets.

---

## 2. Figma Frame-to-Screen Mapping

| Figma Node IDs | Figma Frame Group | Mobile Screen / Component |
|---|---|---|
| `71:2`, `71:66`, `73:174`, `73:240`, `73:300`, `96:2415`, `96:2426`, `96:2438` | Auth & Public Flows (Login, Signup, 2FA OTP, Verified, Forgot/Reset Password) | `lib/features/authentication/*` & `lib/features/public/*` |
| `75:382`, `75:640` | Public Landing & Info Pages (About, Careers, Privacy, Support Desk) | `lib/features/public/landing_screen.dart` & `public_info_screen.dart` |
| `82:724`–`82:2250`, `82:5644`–`82:7269` | Platform Admin (16 Dark + 16 Light screens + Nav Bar) | `lib/features/roles/platform_admin/*` & `PlatformWorkspace` |
| `83:7387`–`83:8721`, `85:8813`–`85:10056` | Organization Admin (15 Dark + 15 Light screens + Nav Bar) | `lib/features/roles/org_admin/*` & `OrgWorkspace` |
| `85:12889`–`85:14184`, `86:14260`–`86:15435` | Regional Manager (15 Dark + 15 Light screens + Nav Bar) | `lib/features/roles/regional/*` |
| `86:15530`–`86:16831`, `86:18215`–`86:19414` | Department Head (15 Dark + 15 Light screens + Nav Bar) | `lib/features/roles/department/*` |
| `89:19513`–`89:22795` | Sales Manager (20 Dark + 20 Light screens + Nav Bar) | `lib/features/roles/sales_manager/*` |
| `90:22872`–`90:25147` | Team Lead (14 Dark + 14 Light screens + Nav Bar) | `lib/features/roles/team_lead/*` |
| `90:25225`–`91:28160` | Sales Executive (19 Dark + 19 Light screens + Nav Bar) | `lib/features/roles/executive/*` |
| `91:28235`–`93:31389` | Business Development Executive (20 Dark + 20 Light screens + Nav Bar) | `lib/features/roles/bde/*` + BANT Qualification |
| `93:31464`–`93:32551` | Customer / Client Portal (7 Dark + 7 Light screens + Nav Bar) | `lib/features/roles/customer/*` |
| `93:32635`–`94:34796`, `96:51` | App Catalog & 29 App Modules (`* App (Mobile)`) | `lib/features/apps/app_catalog_screen.dart` + 29 module views |
| `94:34880`–`94:35483` | Settings, Profile, Edit Profile (Dark & Light) | `lib/features/profile/profile_screen.dart`, `edit_profile_screen.dart`, `settings_screen.dart` |
| `95:35565` | BDE — BANT Lead Qualification | `lib/features/leads/bant_qualification_screen.dart` |
| `95:35650` | SHARED — Global Search | `lib/features/search/global_search_screen.dart` |
| `95:35720` | SHARED — Unauthorized Access 403 | `lib/shared/widgets/access_restricted_screen.dart` |
| `95:35749` | PLATFORM — Tenant Provisioning | `lib/features/admin/tenant_provisioning_screen.dart` |
| `95:35826` | ORG ADMIN — Employee Creation | `lib/features/employees/employee_create_screen.dart` |
| `95:35895`, `95:35974`, `96:2445` | CUSTOMER — SecurePay Checkout, Invoice Details, Payment Result | `lib/features/customer_portal/secure_pay_screen.dart`, `invoice_detail_screen.dart` |
| `95:36028` | CUSTOMER — Create Support Ticket | `lib/features/tickets/create_ticket_sheet.dart` |
| `81:523` | Customer 360 Workspace (Overview, Quotes, Tickets, Chatter) | `lib/features/customers/customer_360_screen.dart` |
| `81:412` | Deal Pipeline (Weighted Forecast, Stage Chips, Action Cards) | `lib/features/pipeline/pipeline_screen.dart` |
| `81:628` | Attendance & Leave (Check-in/out, Timesheets, Time Off) | `lib/features/hr/hr_screen.dart` |
| `96:2` | Role Workspaces Explorer | `lib/features/apps/role_workspaces_screen.dart` |
