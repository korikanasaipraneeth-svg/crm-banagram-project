# 08 — Accessibility Audit (WCAG 2.2 AA)

**Methodology:** `accessibility-testing` skill — DOM landmark, heading hierarchy, skip-link, form label, image `alt`, and button accessible-name inspection via Playwright `browser_evaluate` and accessibility tree snapshots.

---

## 1. Automated DOM & ARIA Snapshot Findings

| Page | `html[lang]` | `<main>` Landmark | `<nav>` Landmark | Skip Link (WCAG 2.4.1) | `<h1>` Count | Unlabeled Inputs | Unnamed Buttons | `<img>` Missing `alt` |
|---|---|---|---|---|---|---|---|---|
| `/` (Landing Page) | `"en"` | **`0` (FAIL)** | `1` | **`false` (FAIL)** | `1` | `0` | `0` | `0` |
| `/login` (Login Page) | `"en"` | **`0` (FAIL)** | `0` | **`false` (FAIL)** | `1` | `0` | `0` | `0` |
| `/app/dashboard` (Admin) | `"en"` | `1` | **`0` (FAIL)** | **`false` (FAIL)** | `1` | `0` | `0` | `0` |

---

## 2. Confirmed Accessibility Defects

1. **Missing `<main>` Landmark on Public & Auth Pages (`DEF-011` — WCAG 1.3.1 Info and Relationships / Landmark Best Practice):**
   - `/` and `/login` have `0` `<main>` or `role="main"` landmarks, preventing screen-reader users from jumping directly to primary content.
2. **Missing `<nav>` Landmark on Authenticated Dashboard (`DEF-011` — WCAG 1.3.1):**
   - `/app/dashboard` reports `navs: 0`, indicating the sidebar/navigation menu uses generic `<div>` containers rather than `<nav>` or `role="navigation"`.
3. **Missing Skip-to-Main-Content Link (`DEF-012` — WCAG 2.4.1 Bypass Blocks, Level A):**
   - No skip link was found on `/`, `/login`, or `/app/dashboard`, forcing keyboard-only users to tab through the entire header/sidebar on every page load.

---

## 3. Untested Accessibility Areas
- `@axe-core/playwright` color-contrast & ARIA rule scan was not executed (not installed per Audit Rule 14).
- Full keyboard-only Tab/Escape traversal of modals, dropdowns, and data tables and screen-reader (NVDA/VoiceOver) testing remain to be executed in the remediation verification phase.
