# ARSP CRM — Enterprise Design System

The ARSP CRM Design System is the single source of truth for the visual language and frontend architecture of the platform. It ensures consistency, accessibility, and developmental velocity across the entire React/Tailwind codebase.

---

## 1. Core Principles

1.  **Data Clarity:** As a CRM, data density is high. Interfaces must prioritize legibility and visual hierarchy over decoration.
2.  **Predictability:** A button should look like a button; a destructive action must always warn the user visually.
3.  **Accessibility (a11y):** All components must be usable via keyboard navigation and screen readers (WCAG 2.1 AA compliant).
4.  **Utility-First:** Built entirely on **Tailwind CSS**. Avoid custom CSS files. Use Tailwind utility classes directly in React components.

---

## 2. Design Tokens (Foundations)

### A. Color Palette
Our color system uses a strict semantic approach. All colors map to Tailwind default palettes unless overridden in `tailwind.config.js`.

| Category | Role | Tailwind Classes | Hex / Note |
| :--- | :--- | :--- | :--- |
| **Primary** | Brand identity, primary actions, active states. | `bg-blue-600`, `text-blue-600` | Used for main CTA buttons and active links. |
| **Secondary** | Secondary actions, subtle backgrounds. | `bg-slate-100`, `text-slate-700` | Used for standard backgrounds, secondary buttons. |
| **Success** | Positive trends, completed tasks, active status. | `bg-green-500`, `text-green-700` | Won deals, completed tasks. |
| **Warning** | Pending actions, warnings, paused statuses. | `bg-amber-500`, `text-amber-700` | At-risk deals, pending tickets. |
| **Danger** | Destructive actions, errors, lost statuses. | `bg-red-600`, `text-red-600` | Delete buttons, validation errors. |
| **Neutral** | Text, borders, panels, empty states. | `slate-50` to `slate-900` | `slate-900` (headings), `slate-500` (subtext). |

### B. Typography
We utilize modern, highly legible sans-serif typography optimized for data-heavy applications.
*   **Font Family:** `Inter`, `system-ui`, `sans-serif` (Tailwind default `font-sans`).

| Hierarchy | Tailwind Utility | Weight | Usage |
| :--- | :--- | :--- | :--- |
| **Display / Page Title** | `text-3xl font-bold` | 700 | Main dashboard headers, major module titles. |
| **Section Header** | `text-xl font-semibold` | 600 | Card titles, modal headers, section dividers. |
| **Body (Default)** | `text-sm text-slate-700`| 400 | Standard paragraph text, table data. |
| **Body (Subdued)** | `text-sm text-slate-500`| 400 | Helper text, timestamps, secondary information. |
| **Tiny / Label** | `text-xs font-medium` | 500 | Badges, tags, form input labels. |

### C. Spacing & Grid System
We adhere strictly to the 4px/8px baseline grid established by Tailwind.

*   **Micro-spacing (Icons/Tags):** `gap-1`, `p-1` (4px)
*   **Component internal padding (Buttons/Inputs):** `px-4 py-2` (16px / 8px)
*   **Card / Panel padding:** `p-6` (24px)
*   **Section layout gaps:** `gap-6` or `gap-8` (24px - 32px)

### D. Elevation & Shadows
Depth is used to convey interactivity and hierarchy.

*   **Flat (`shadow-none`):** Standard page backgrounds.
*   **Subtle (`shadow-sm`):** Standard cards, form inputs.
*   **Medium (`shadow-md`):** Hover states on clickable cards, dropdown menus.
*   **High (`shadow-lg` / `shadow-xl`):** Modals, dialogs, floating action buttons.

---

## 3. UI Component Architecture

### A. Buttons
Buttons must always clearly indicate their action and state (hover, focus, disabled).

```tsx
// Primary Action
<button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
  Save Record
</button>

// Secondary / Outline Action
<button className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-md font-medium transition-colors">
  Cancel
</button>

// Destructive Action
<button className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
  Delete Lead
</button>
```
*Rule:* **Never** use a Primary button more than once per view/form. 

### B. Forms & Inputs
Forms are the core of a CRM. Inputs must be clear, accessible, and handle validation errors elegantly.

```tsx
// Standard Input Layout
<div className="flex flex-col space-y-1">
  <label className="text-sm font-medium text-slate-700">Email Address</label>
  <input 
    type="email" 
    className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
    placeholder="john@example.com"
  />
</div>

// Error State Input
<div className="flex flex-col space-y-1">
  <label className="text-sm font-medium text-red-600">Email Address</label>
  <input 
    type="email" 
    className="border border-red-500 bg-red-50 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
  />
  <span className="text-xs text-red-600">Invalid email format.</span>
</div>
```

### C. Cards & Panels
Cards are used to group related information (e.g., Lead Details, Dashboard Metrics).

```tsx
<div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
  <h3 className="text-lg font-semibold text-slate-900 mb-4">Card Title</h3>
  <div className="text-sm text-slate-600">
    Card content goes here. Use standard spacing.
  </div>
</div>
```

### D. Badges & Status Indicators
Used to visually communicate the status of Deals, Tasks, or Tickets at a glance.

```tsx
// Success Badge (Won)
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
  Closed Won
</span>

// Warning Badge (Pending)
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
  In Progress
</span>
```

---

## 4. Iconography (Lucide React)

We exclusively use **Lucide React** for icons to maintain a cohesive, clean stroke-based visual style.

**Icon Rules:**
*   **Standard Size:** `size={20}` or `size={16}` for dense tables.
*   **Standard Stroke:** `strokeWidth={2}` (default).
*   **Usage:** Always pair icons with text unless the icon's meaning is universally understood (e.g., an 'X' to close a modal).

```tsx
import { User, Mail } from 'lucide-react';

// Icon inside a button
<button className="flex items-center gap-2 text-slate-600 hover:text-blue-600">
  <User size={16} />
  <span className="text-sm">View Profile</span>
</button>
```

---

## 5. Accessibility & Interaction (a11y)

1.  **Focus Rings:** Every interactive element MUST have a visible focus state for keyboard navigation. We standardize on `focus:ring-2 focus:ring-blue-500 focus:ring-offset-2`.
2.  **Contrast:** Text colors must meet the 4.5:1 contrast ratio against their backgrounds. Avoid using light gray text (`text-slate-300`) on white backgrounds.
3.  **Loading States:** Buttons triggering async operations must show a visual loading spinner and utilize the `disabled` HTML attribute to prevent double-submissions.
4.  **Disabled States:** Apply `opacity-50 cursor-not-allowed` to explicitly communicate inactivity.

---

## 6. Code Style & Tailwind Conventions

To maintain a clean React component structure, Tailwind classes should be ordered logically:
1.  **Layout/Display** (`flex`, `grid`, `block`, `hidden`)
2.  **Positioning** (`absolute`, `relative`, `top-0`)
3.  **Box Model** (`w-full`, `h-10`, `p-4`, `m-2`)
4.  **Typography** (`text-sm`, `font-bold`, `text-slate-900`)
5.  **Visuals/Backgrounds** (`bg-white`, `border`, `rounded-md`, `shadow`)
6.  **Interactions/States** (`hover:bg-gray-50`, `focus:ring`, `transition-all`)

*Example:*
```tsx
<div className="flex absolute top-0 w-full p-4 text-sm bg-white shadow-md hover:bg-slate-50 transition-colors" />
```
