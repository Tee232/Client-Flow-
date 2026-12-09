# ClientFlow — Technical Architecture

**Document:** 07-technical-architecture.md  
**Project:** ClientFlow  
**Version:** 1.0  
**Status:** Initial draft

## 1. Purpose

This document defines the technical structure of ClientFlow for the **frontend-only V1 implementation**, including the client application architecture, `localStorage` persistence layer, mock authentication, role-based access control, and locally simulated invitation flows.

> **Scope Notice (Frontend-Only V1):** No live Supabase project setup, database migrations, Edge Functions, PostgreSQL RLS execution, or real Resend email delivery are part of this V1 build. All backend, database, and email behaviours are **simulated locally in the browser** via typed frontend services and `localStorage`, and are **not production-verified**.

## 2. Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Build tool | Vite | Frontend bundling and development server |
| Frontend | React | User interface |
| Language | TypeScript | Application logic and type safety |
| Styling | Tailwind CSS | Interface styling |
| Routing | React Router | Client-side routing and route protection |
| Client state & persistence | `localStorage` + typed services | Local workspace, project, team, session, and invitation storage |
| Authentication (simulated) | Local mock auth service | Pre-created Owner/Member login, validation, error states, and password recovery simulation |
| Email & invitation flow (simulated) | Local invitation service | Simulated invitation creation, SHA-256 token hashing, revocation, and `/invitations/accept` flow |
| Unit & integration testing | Vitest | Component, hook, route guard, and service-layer testing |
| End-to-end testing | Playwright | Browser, role, route, responsive, and visual testing |
| Development | Google Antigravity | AI-assisted development |

## 3. Application architecture

ClientFlow V1 runs as a **frontend-only React + TypeScript application**.

### Frontend

The React application is responsible for:

- Rendering all application pages and Light/Dark themes.
- Handling user interactions, form validation, and error/empty/loading states.
- Managing navigation and role-based route protection via React Router.
- Displaying workspace information and role-appropriate UI controls.
- Persisting workspace data in `localStorage` through typed service modules (`authService`, `projectService`, `teamService`, `invitationService`).

### Local simulation boundary (No live backend)

- **No Supabase setup, database migrations, Edge Functions, or real email delivery** are executed in V1.
- Pre-created Owner and Team Member accounts, workspace membership lookups, project CRUD, team member removal, and invitation tokens/acceptance are simulated locally in the browser (`localStorage`).
- Any `supabase/` migration or Edge Function reference files are unexecuted design/reference artifacts only and are not verified against a live database.

### Architecture overview

```text
                       CLIENTFLOW (Frontend-Only V1)
                                    |
                     Vite + React + TypeScript + Router
                                    |
                     Mock Authentication (authService)
                                    |
                     Role & Workspace Context (useAuth)
                                    |
                      ------------------------------
                      |                            |
                  Owner Role                  Member Role
                      |                            |
               Owner Features               Member Features
           (/team/invitations/new)       (Blocked from Invite)
                      |                            |
                      ------------------------------
                                    |
                 Local Service Layer + localStorage Persistence
            (projectService, teamService, invitationService - Simulated)
```

## 4. Database structure

The initial database will contain five primary tables.

### 4.1 profiles

Stores basic user information.

| Field | Type | Description |
|---|---|---|
| id | UUID | References authenticated user |
| full_name | TEXT | User's name |
| email | TEXT | User's email |
| created_at | TIMESTAMPTZ | Account creation date |

The profile ID will reference the corresponding Supabase Auth user.

### 4.2 workspaces

Stores workspace information.

| Field | Type | Description |
|---|---|---|
| id | UUID | Unique workspace identifier |
| name | TEXT | Workspace name |
| created_at | TIMESTAMPTZ | Creation date |

### 4.3 workspace_members

Connects users to workspaces and defines their roles.

| Field | Type | Description |
|---|---|---|
| id | UUID | Unique membership identifier |
| workspace_id | UUID | References workspace |
| user_id | UUID | References profile |
| role | TEXT | Owner or Member |
| created_at | TIMESTAMPTZ | Membership creation date |

A user must have a valid membership record before accessing workspace resources.

The role must be validated against permitted values.

### 4.4 projects

Stores workspace project information. Complex task management, subtasks, and task boards are excluded from V1; a lightweight milestone/deliverable progress workflow is included.

| Field | Type | Description |
|---|---|---|
| id | UUID | Unique project identifier |
| workspace_id | UUID | References workspace |
| name | TEXT | Project name |
| client_name | TEXT | Client name |
| description | TEXT | Project description |
| status | TEXT | Project status (`Not started`, `In progress`, `In review`, `Completed`, `On hold`) |
| progress | INTEGER | Overall completion percentage (0–100), auto-calculated from approved deliverables |
| health | TEXT | Project health (`On Track`, `At Risk`, `Delayed`) derived from milestone dates/progress |
| start_date | DATE | Project start date |
| due_date | DATE | Project due date |
| assigned_members | JSON/relation | Assigned workspace members (lightweight assignment list) |
| created_at | TIMESTAMPTZ | Creation date |
| updated_at | TIMESTAMPTZ | Last update |

### 4.5 project_milestones (local simulated record)

Stores major project phases for the Progress tab.

| Field | Type | Description |
|---|---|---|
| id | UUID | Unique milestone identifier |
| project_id | UUID | References project |
| name | TEXT | Milestone name |
| description | TEXT | Milestone description |
| target_date | DATE | Milestone target date |
| created_at | TIMESTAMPTZ | Creation date |
| updated_at | TIMESTAMPTZ | Last update |

### 4.6 project_deliverables (local simulated record)

Stores lightweight deliverables assigned to one Team Member.

| Field | Type | Description |
|---|---|---|
| id | UUID | Unique deliverable identifier |
| project_id | UUID | References project |
| milestone_id | UUID | References milestone |
| title | TEXT | Deliverable title |
| description | TEXT | Deliverable description |
| assignee_user_id | UUID | Assigned Team Member (single assignee) |
| due_date | DATE | Optional deliverable due date |
| status | TEXT | `Not started`, `In progress`, `Submitted`, `Approved`, `Revision requested` |
| submission_type | TEXT | `file` or `link` (V1 reference only) |
| submission_value | TEXT | File name/reference or URL |
| submitted_at | TIMESTAMPTZ | Latest submission timestamp |
| review_comment | TEXT | Owner revision/approval comment |
| reviewed_by | UUID | Owner who reviewed |
| reviewed_at | TIMESTAMPTZ | Review timestamp |
| created_at | TIMESTAMPTZ | Creation date |
| updated_at | TIMESTAMPTZ | Last update |

### 4.7 project_activity (local simulated record)

Stores progress/activity audit entries.

| Field | Type | Description |
|---|---|---|
| id | UUID | Unique activity identifier |
| project_id | UUID | References project |
| actor_user_id | UUID | Responsible member |
| actor_name | TEXT | Display name snapshot |
| type | TEXT | Event type (milestone/deliverable/submission/revision/approval/status) |
| message | TEXT | Human-readable activity message |
| created_at | TIMESTAMPTZ | Event timestamp |

### 4.8 invitations

Stores workspace invitations. In V1, owners can invite Team Members only (`role` fixed to `Member`).

| Field | Type | Description |
|---|---|---|
| id | UUID | Unique invitation identifier |
| workspace_id | UUID | Target workspace |
| email | TEXT | Invitee email |
| role | TEXT | Invited role (`Member` only in V1) |
| invited_by | UUID | User who created invitation |
| token_hash | TEXT | Secure invitation token hash |
| status | TEXT | `Pending`, `Accepted`, `Expired`, or `Revoked` |
| expires_at | TIMESTAMPTZ | Invitation expiry |
| created_at | TIMESTAMPTZ | Creation date |

The raw invitation token must not be stored in the database.

## 5. Authentication architecture (Simulated locally)

Authentication in V1 is **mocked locally** in `src/services/authService.ts` with `localStorage` session persistence (`clientflow-preview-auth`).

### Pre-created mock accounts

- **Workspace Owner:** `owner@clientflow.studio` (password: `Password123!`)
- **Team Member:** `member@clientflow.studio` (password: `Password123!`)
- **No-membership test account:** `nomember@clientflow.studio` (password: `Password123!`)

### Login and recovery process

1. User enters email and password on `/login`.
2. Form validates required fields and email format before submission.
3. `authService` checks credentials against pre-created mock accounts and returns validation/error feedback on invalid credentials.
4. On success, the session and workspace membership are persisted in `localStorage`, and the user is redirected to `/dashboard`.
5. `/forgot-password` and `/reset-password` simulate password recovery validation and password updates locally without sending real emails.

## 6. Role-based access control (Frontend & local simulation)

ClientFlow enforces role rules in the frontend UI, React Router guards, and local service methods:

### Implemented and verified in V1 (Frontend)

- **UI conditional rendering:** `usePermissions` hides Owner-only controls (`Create project`, `Delete project`, `Invite member`, `Remove member`, invitations table) from Team Members.
- **Route guards:** `ProtectedRoute` redirects unauthenticated users to `/login`, blocks accounts without active workspace membership, and redirects Team Members away from `/team/invitations/new` to `/team` with an access-denied alert.
- **Local service-layer checks:** `projectService`, `teamService`, and `invitationService` check `actorRole` and `workspaceId` and reject unauthorized calls.

### Simulated rather than production-verified

- Session tokens, credential verification, server-side JWT authorization, and PostgreSQL Row Level Security (RLS) are **not** running against a real backend. Because all state lives in browser `localStorage`, client-side storage manipulation is not prevented by a server boundary in V1.

## 7. Invitation architecture (Simulated locally)

Invitation creation, status transitions, and acceptance are **simulated locally** in `src/services/invitationService.ts` without Supabase Edge Functions or Resend email delivery.

### Local invitation process

1. Workspace owner navigates to `/team/invitations/new`.
2. Owner enters an email address (role is fixed to `Team Member`).
3. `invitationService.createInvitation` validates the email, checks `actorRole === 'Owner'`, and rejects duplicate active members or pending invitations.
4. A random token is generated, hashed with SHA-256 (`token_hash`) before storing in `localStorage` (`clientflow-preview-invitations`), assigned a 7-day expiry, and marked `Pending`.
5. No real email is sent; instead, the UI provides a local preview link to `/invitations/accept?token=...` so the full acceptance journey can be tested in-browser.
6. Owners can view all invitations (`Pending`, `Accepted`, `Expired`, `Revoked`) on `/team` and revoke `Pending` invitations.
7. `/invitations/accept` validates the token hash, status, and expiry, rejects invalid/revoked/expired/accepted tokens, and adds the accepted Team Member to `localStorage` (`clientflow-preview-members`).

## 8. Database security & backend status

- **No live PostgreSQL database, Supabase Edge Functions, or Resend integration are active in V1.**
- All project, team member, session, and invitation records are stored in browser `localStorage`.
- Any database RLS policies or Edge Function code are **not executed or verified** in this frontend-only V1 scope.

## 9. Security considerations

The implementation must follow these rules:

1. Never expose Supabase service-role keys in frontend code.
2. Never trust role information supplied by the browser.
3. Validate authenticated users on protected backend operations.
4. Apply RLS to all workspace-sensitive tables.
5. Scope membership checks to the requested workspace.
6. Prevent unauthorized invitation creation.
7. Store invitation tokens securely as hashes.
8. Set an expiry period for invitations.
9. Validate and sanitize user input.
10. Avoid exposing sensitive information in error responses.

## 10. Suggested frontend structure

```text
src/
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── dashboard/
│   ├── projects/
│   └── team/
│
├── pages/
│   ├── Login.tsx
│   ├── ForgotPassword.tsx
│   ├── ResetPassword.tsx
│   ├── Dashboard.tsx
│   ├── Projects.tsx
│   ├── ProjectDetails.tsx
│   ├── Team.tsx
│   ├── InviteMember.tsx
│   ├── AcceptInvitation.tsx
│   └── Account.tsx
│
├── hooks/
│   ├── useAuth.ts
│   ├── useWorkspace.ts
│   └── usePermissions.ts
│
├── lib/
│   └── supabase.ts
│
├── services/
│   ├── projectService.ts
│   ├── teamService.ts
│   └── invitationService.ts
│
├── styles/
│   └── tokens.css
│
├── types/
│   └── index.ts
│
└── App.tsx
```

## 11. Backend & Supabase status

No live Supabase setup, database migrations, Edge Functions, or Resend integration are configured or executed in V1. Any `supabase/` schema/function files in the repository are reference drafts only and are excluded from runtime execution and Stage 8 verification.

## 12. Testing architecture

Testing in Stage 8 validates the **actual frontend implementation** using **Vitest** (unit/component/integration) and **Playwright** (end-to-end browser, responsive, and visual checks):

### Verified in V1 (Frontend & Local Simulation)

- Role-based navigation, UI conditional rendering, and React Router route guards (`/team/invitations/new` denial for Team Members).
- Mock login validation, invalid credential errors, forgot/reset password flow, session persistence in `localStorage`, and logout.
- Dashboard summaries & deadlines, Project List/Board views, Create/Update/Delete projects, and Team member listing/removal.
- Project Progress workflow: milestones, deliverable assignment, member status/submission (file/link), owner review/revision/approval, auto-calculated overall/member progress, project health, and activity history.
- Locally simulated invitation creation, duplicate/invalid email checks, revocation, and `/invitations/accept` token validation.
- Service-layer permission and workspace-isolation checks.
- Light/Dark/System themes and Desktop/Tablet/Mobile responsive layouts.

### Not verified in V1 (Simulated only — requires future backend)

- Live Supabase Auth token signing/expiry.
- Live Supabase Edge Function HTTP enforcement (`401`/`403`/`409`).
- Live PostgreSQL Row Level Security (RLS) policies and database triggers.
- Live Resend email delivery.

## 13. Implementation boundaries

The first version will not include:

- Live Supabase provisioning, database migrations, Edge Functions, or real email delivery.
- Public user registration or self-serve workspace onboarding.
- Complex task management (subtasks, dependencies, recurring tasks, time tracking, task boards, multi-assignee deliverables).
- Inviting additional Workspace Owners (Team Members only).
- Multiple workspaces per user.
- Advanced administrative permissions.
- Subscription and billing infrastructure.
- Complex notification systems.
- External cloud file storage (file submissions are references/links in frontend-only V1).
- Third-party project integrations.
- Advanced analytics.

The architecture should remain focused on the features defined in the product requirements.

## 14. Definition of done

The V1 frontend-only architecture is considered implemented when:

- Mock authentication (Login, Forgot Password, Password Reset, Logout) works with validation and error states.
- Role-based UI rendering and React Router route guards enforce Owner vs. Team Member access.
- Workspace projects, team members, and invitations persist reliably in `localStorage`.
- Local invitation creation, revocation, and `/invitations/accept` token validation work end-to-end in the browser.
- Vitest and Playwright tests validate the actual frontend implementation without claiming live Supabase or RLS verification.

---

**Document status:** Initial technical architecture specification.

**Next document:** `08-design-system.md`