# ClientFlow

**ClientFlow** is a modern, responsive Client Project Management & Portal web application built with React 19, TypeScript, Tailwind CSS v4, and React Router v7.

Designed for digital agencies, design studios, and freelance teams, ClientFlow streamlines client onboarding, project tracking, role-based collaboration, and team management.

---

## Features

- **Role-Based Workspace Access:**
  - **Workspace Owner:** Full administrative control. Create, edit, and delete projects; manage team members; generate, copy, and revoke member invitation links; view pending invitations.
  - **Team Member:** Scoped access. View assigned projects, update status/progress/notes; read-only access to unassigned projects; restricted from member invitations and workspace administration.
- **Dynamic Dashboard:**
  - Live metric cards (Total Projects, In Progress, Review, Completed, Active Members).
  - Chronologically sorted Recent Projects and Upcoming Deadlines with real-time status indicators.
- **Project Management:**
  - **Dual View Modes:** Seamlessly switch between a dense, structured **List View** and a visual **Kanban Board** grouped by workflow stage (`Planning`, `In Progress`, `In Review`, `Completed`, `On Hold`).
  - Search filtering by title and client name.
  - Filter pills by status.
  - Interactive project detail modal and editor with immediate persistence.
- **Team Management & Invitations:**
  - Active member roster with roles and join dates.
  - Member invitation system with unique single-use token generation and 7-day expiration simulation.
  - Invitation acceptance and onboarding flow at `/invitations/accept?token=...`.
- **Light & Dark Theme Support:**
  - Built on a semantic token design system (`#315EFB` primary, `#18A999` accent).
  - Head-level anti-flash script ensuring zero layout shift or theme flashing on page load.
  - Theme toggle controls available in both the sidebar and user account settings.
- **Accessibility & Design Standards:**
  - Fully compliant with WCAG 2.1 AA standards (minimum 44px touch targets, explicit labels, `aria-invalid` bindings, semantic icons, high-contrast states).
  - Responsive layout verified across Desktop (1280px+), Tablet (768px–1023px), and Mobile (390px).

---

## Demo Credentials (V1 Frontend-Only Mode)

ClientFlow V1 operates in **frontend-only preview mode** using browser `localStorage` for immediate, zero-friction demonstration without requiring a live cloud database.

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Workspace Owner** | `owner@clientflow.studio` | `Password123!` | Full admin access, project creation/deletion, invitations |
| **Team Member** | `member@clientflow.studio` | `Password123!` | Scoped access, update assigned projects, read-only unassigned |

*Note: You can also generate an invitation from the Owner account, copy the link, and complete onboarding with a custom name and password.*

---

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Routing:** React Router v7 (SPA with protected & public route guards)
- **Styling:** Tailwind CSS v4 + custom CSS design tokens
- **Icons:** Lucide React
- **Unit & Integration Testing:** Vitest 5 + Testing Library + jsdom
- **End-to-End Testing:** Playwright (Chromium across Desktop, Tablet, Mobile)
- **Build Tool:** Vite 8

---

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd "Client Flow"

# Install dependencies
npm install
```

### Local Development

```bash
# Start local development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## Quality Assurance & Testing

```bash
# Typecheck TypeScript files
npm run typecheck

# Run unit & integration tests (Vitest)
npm run test:run

# Run full end-to-end tests across viewports and themes (Playwright)
npm run test:e2e

# Build for production
npm run build
```

---

## Deployment Guide (Static Web Hosting)

ClientFlow builds into static HTML, JavaScript, and CSS assets inside the `dist/` directory, ready to be hosted on any static hosting platform.

### Vercel
ClientFlow includes a `vercel.json` file with SPA rewrite rules:
1. Connect your repository to [Vercel](https://vercel.com).
2. Framework Preset: **Vite**.
3. Build Command: `npm run build`.
4. Output Directory: `dist`.
5. Deploy.

### Netlify
ClientFlow includes `public/_redirects` which copies automatically to `dist/_redirects`:
1. Connect your repository to [Netlify](https://netlify.com).
2. Build Command: `npm run build`.
3. Publish Directory: `dist`.
4. Deploy.

### Cloudflare Pages
1. Connect your repository to Cloudflare Pages.
2. Build Command: `npm run build`.
3. Output Directory: `dist`.
4. Deploy.

---

## Architecture & Future Backend Roadmap

In this V1 release, backend services (`authService.ts`, `projectService.ts`, `teamService.ts`, `invitationService.ts`) are implemented with an asynchronous service contract backed by `localStorage`.

Reference production artifacts for Phase 2 Supabase backend integration are included in:
- `supabase/migrations/`: PostgreSQL schema with Row-Level Security (RLS) policies.
- `supabase/functions/`: Deno Edge Functions for secure server-side email dispatch via Resend.
