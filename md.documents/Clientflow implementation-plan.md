# 09 — ClientFlow Implementation Plan

## 1. Purpose

This document defines the development sequence for ClientFlow.

It provides Google Antigravity with a structured, stage-by-stage approach to building the **frontend-only V1** application using Vite, React, TypeScript, Tailwind CSS, React Router, Vitest, and Playwright, with `localStorage` persistence and locally simulated authentication and invitation flows (no live Supabase setup, database migrations, Edge Functions, or real email delivery).

Development must happen incrementally. Each stage should be implemented, reviewed, tested and approved before proceeding to the next stage.

The goal is to produce a functional SaaS prototype with a consistent interface, working authentication, project management, team management and secure role-based invitations.

## 2. Project documentation

Before starting implementation, inspect and follow the project documentation.

| Document | File in `md.documents/` | Purpose |
|---|---|---|
| `01-product-brief.md` | `Clientflow designbrief.md` | Product vision, users and scope |
| `02-requirements.md` | `Clientflow productrequirements.md` | Functional requirements |
| `03-user-flows.md` | `Clientflow user-flow.md` | User journeys and interactions |
| `04-permission-matrix.md` | `Clientflow permission-matrix.md` | User roles and permissions |
| `05-information-architecture.md` | `Clientflow information-architecture.md` | Pages, navigation and routes |
| `06-acceptance-criteria.md` | `Clientflow acceptance-criteria.md` | Expected behaviour and success criteria |
| `07-technical-architecture.md` | `Clientflow technical architecture.md` | Technical implementation decisions |
| `08-design-system.md` | `Clientflow design-system.md` | Visual identity and interface specifications |

Also inspect:

`Images/` (containing `Images/Moodboard (1).png`)

Use the mood board as a visual reference alongside the design system.

If a document is missing, do not silently invent its contents. Report the missing document and request clarification where necessary.

## 3. Development principles

Follow these principles throughout implementation:

1. Build one stage at a time.
2. Do not implement the entire application in a single operation.
3. Follow the approved requirements and technical architecture.
4. Use reusable components instead of duplicating interface code.
5. Keep the codebase organised and maintainable.
6. Use TypeScript consistently.
7. Implement both light and dark themes from the beginning.
8. Make layouts responsive across desktop, tablet and mobile.
9. Validate functionality against the acceptance criteria.
10. Do not mark a feature complete simply because its interface has been created.
11. Never expose Supabase service-role credentials or other private secrets in frontend code.
12. Do not introduce additional product features without approval.

For every stage, Antigravity should:
- Explain briefly what it intends to implement.
- Implement only the agreed scope.
- Report files created or modified.
- Identify any assumptions or blockers.
- Run relevant checks and report their results.
- Wait for review before starting the next stage.

---

# 4. Implementation stages

## Stage 0 — Project inspection and preparation

**Objective:** Prepare the local frontend development environment before writing application features.

### Tasks

- Inspect the existing project directory.
- Initialize Git (`.gitignore`) and scaffold the Vite + React + TypeScript + Tailwind CSS project.
- Install core frontend dependencies (`react-router-dom`, `lucide-react`, `@supabase/supabase-js`) and testing tools (`vitest`, `playwright`).
- Inspect the mood board folder (`Images/`).
- Document Supabase environment variable placeholders (`.env.example`) without attempting live Supabase backend provisioning or configuration until a Supabase account/project is ready.

### Expected outcome

A clean, runnable local Vite + React + TypeScript project shell ready for Stage 1.

### Verification

- Dependencies install cleanly and Vite dev server starts locally.
- Vitest and TypeScript checks run without errors.
- No live Supabase credentials or backend provisioning are attempted prematurely.

Do not begin feature development during this stage.

## Stage 1 — Application foundation and design system

**Objective:** Establish the visual and technical foundation for ClientFlow.

### Tasks

**A. Project structure**

Create or organise a maintainable structure for:

- Application routes and pages.
- Shared components.
- Layouts.
- Hooks.
- Utilities.
- Services.
- Types.
- Styles and design tokens.
- Supabase integration.

**B. Design tokens**

Implement the approved design system:

- Brand colours.
- Light-theme tokens.
- Dark-theme tokens.
- Typography.
- Spacing.
- Corner radii.
- Shadows.
- Borders.
- Component dimensions.

Use centralised CSS variables or an equivalent token system.

**C. Typography**

- Load Manrope for headings.
- Load Source Sans 3 for body text and interface elements.
- Apply the documented typography scale.

**D. Reusable components**

Build the initial reusable components:

- Buttons.
- Text inputs.
- Password inputs.
- Select controls.
- Checkboxes.
- Toggle controls.
- Cards.
- Badges.
- Modals.
- Dropdown menus.
- Toast notifications.
- Loading indicators.
- Empty states.

**E. Theme switching**

Implement:
- Light theme.
- Dark theme.
- System preference.
- Theme persistence.
- Consistent theme application across components.

**F. Application layout**

Build the shared application shell:

- Sidebar.
- Workspace identity.
- Navigation groups.
- Main content area.
- User account area.
- Theme control.

### Expected outcome

A functional visual foundation that can be reused across all application screens.

### Verification

- Components follow the design system.
- Light and dark themes work.
- Theme preference persists after refreshing.
- Layout responds appropriately to different screen sizes.
- No major visual inconsistencies exist.

Do not build the full dashboard or business features yet.

## Stage 2 — Authentication

**Objective:** Build the V1 frontend authentication experience using pre-created mock Workspace Owner and Team Member accounts with `localStorage` session persistence. *(Public registration, workspace onboarding, and live Supabase Auth provisioning are excluded from V1.)*

### Screens

1. Login (`/login`).
2. Forgot password (`/forgot-password`).
3. Password reset (`/reset-password`).

### Login implementation

Include:

- Email input.
- Password input.
- Password visibility control.
- Forgot password link (`/forgot-password`).
- Login button.
- Validation messages.
- Loading state.
- Authentication error state.

### Password recovery implementation

Include:

- Forgot password form validating email and simulating recovery link dispatch.
- Password reset form at `/reset-password` allowing new password entry and confirmation.
- Form validation, loading, error, and success feedback.

### Local auth & route protection

- Maintain mock session state in `localStorage`.
- Protect application routes with React Router guards (`ProtectedRoute`, `PublicOnlyRoute`).
- Enforce Workspace Owner vs. Team Member route access.
- Support logout clearing the session.

### Expected outcome

Pre-created mock Owner and Team Member users can log in, test invalid credentials, simulate password recovery/reset, and access role-permitted pages.

### Verification

- Valid credentials allow access.
- Invalid credentials display appropriate feedback.
- Unauthenticated users cannot access protected pages.
- Refreshing the browser does not unnecessarily terminate a valid session.
- Logout terminates the session.
- Password recovery behaves correctly.

## Stage 3 — Dashboard

**Objective:** Build the main workspace dashboard.

### Screen: Dashboard (`/dashboard`)

Implement:

**A. Page header**
- Welcome message.
- Workspace context.
- Relevant primary action (e.g., Create Project for Owners).

**B. Summary cards**
- Total projects.
- Active projects.
- Completed projects.
- Upcoming deadlines.

Use real workspace data where available. Do not use hardcoded figures as though they were live data.

**C. Recent projects**
- Project name.
- Client name.
- Project status.
- Progress indicator.
- Due date.
- Assigned team member.

**D. Upcoming deadlines**
- Relevant project.
- Client name.
- Due date.
- Status.

### Role-based presentation

The dashboard should respect the signed-in user's role.

Workspace owners and team members should only see actions permitted by their roles.

### Expected outcome

A working dashboard that presents project summaries and upcoming deadlines.

### Verification

- Dashboard data comes from the appropriate workspace.
- Empty states appear when there is no project data.
- Loading and error states are handled.
- Dashboard information respects role permissions.
- Both themes are supported.

## Stage 4 — Project management

**Objective:** Implement the V1 project management functionality. *(Individual task management, subtasks, and task-level assignments are excluded from V1.)*

### Screen 1: Projects overview (`/projects`)

Include:
- Page title.
- Create project action where permitted (Owner only).
- Search.
- Filters (e.g., by status).
- Project view controls (List view and Board view).
- Project listing displaying name, client name, status, progress, due date, and assigned team member.

### Screen 2: Create project

Include the agreed project fields (`name`, `client_name`, `description`, `status`, `progress`, `due_date`, `assigned_to`), validation, and submission behaviour.

Only Workspace Owners should be able to create projects.

### Screen 3: Project details (`/projects/:projectId`)

Include:
- Project name and client name.
- Project description.
- Project status.
- Progress indicator / percentage.
- Due date.
- Assigned team member.
- Role-appropriate update controls (Owner: full edit/delete; Assigned Team Member: update permitted fields).

### Project views

Implement the agreed presentation options:

- List view.
- Board view.

Use consistent project information across views.

### Local persistence integration

Store and retrieve project records in `localStorage` via `projectService`.

Ensure:
- Projects belong to the active workspace.
- Project data persists across browser reloads.
- Updates are persisted.
- Role permissions are enforced in UI controls and service methods.

### Expected outcome

Users can view and interact with projects according to their assigned permissions.

### Verification

- Projects can be created by authorised users.
- Project data persists after refresh.
- Project views display consistent information.
- Users cannot access projects belonging to another workspace.
- Unauthorised operations are rejected.

## Stage 5 — Team management

**Objective:** Build the workspace team management experience.

### Screen: Team members

Include:
- Team page heading.
- Member list.
- Member name.
- Email address.
- Workspace role.
- Membership status.
- Relevant member actions.

### Role presentation

Support the two defined roles:

**Workspace Owner**
- Full workspace access.
- Project management permissions.
- Team management permissions.
- Invitation permissions.

**Team Member**
- Access to permitted workspace projects.
- Ability to update assigned projects.
- Ability to view team members.
- No invitation or workspace-role management permissions.

### Expected outcome

Users can view workspace members and their roles.

### Verification

- Team members are retrieved from the correct workspace.
- Roles are displayed correctly.
- Restricted actions are not presented to unauthorised users.
- Users cannot modify roles without permission.

## Stage 6 — Member invitations

**Objective:** Implement the central functionality being examined in this project.

The primary business rule is:

**Only a workspace owner can invite members to a workspace.**

### Screen: Invite member (`/team/invitations/new`)

Implement the dedicated, protected invitation page (Workspace Owner only) with:

- Email address input.
- Fixed role display (`Team Member` — Owners can invite Team Members only in V1).
- Invite button.
- Form validation.
- Submission loading state.
- Success feedback.
- Error feedback.

### Invitation management

Implement the agreed invitation statuses:

- `Pending`
- `Accepted`
- `Expired`
- `Revoked`

Allow Workspace Owners to view invitation statuses on `/team` and revoke `Pending` invitations.

### Invitation process (Simulated locally)

1. Workspace owner navigates to `/team/invitations/new`.
2. Owner enters the invitee's email address.
3. Frontend submits the request to the local `invitationService`.
4. Service checks that the active session belongs to a Workspace Owner, validates the email, and enforces the `Member`-only role constraint.
5. A `Pending` invitation record is stored in `localStorage` with a SHA-256 hashed token and 7-day expiry (no real email is sent).
6. The UI displays a local preview acceptance link to `/invitations/accept?token=...`.
7. The recipient opens `/invitations/accept?token=...`.
8. The acceptance screen validates the token hash, `Pending` status, and expiry, then adds the `Member` record to `localStorage` and marks the invitation `Accepted`.

### Simulation boundary (No live Edge Functions or Resend)

- Live Supabase Edge Functions, PostgreSQL triggers/RLS, and real Resend email delivery are **not** executed in this frontend-only V1 scope.
- Service-layer checks simulate `400`/`403`/`409` permission and validation responses locally.

### Expected outcome

A functioning frontend invitation workflow with UI, route-guard, and local service-layer role enforcement.

### Verification

Test these scenarios against the frontend & local simulation:

1. Workspace owner sends a valid invitation at `/team/invitations/new`.
2. Team member cannot see the invitation action on `/team`.
3. Team member cannot open `/team/invitations/new` directly.
4. Local `invitationService` rejects Team Member invitation calls.
5. Invalid and duplicate invitation data are rejected.
6. Revoked, expired, and invalid tokens are rejected on `/invitations/accept`.
7. Valid invitation is accepted on `/invitations/accept`.

*(Live backend Edge Function and PostgreSQL RLS execution are excluded from frontend-only V1 verification.)*

## Stage 7 — Security and permission enforcement (Frontend & Simulation Audit)

**Objective:** Confirm frontend route protection, role-based rendering, and local service-layer checks, while clearly documenting which backend/database protections are simulated rather than production-verified.

### Tasks

- Review route protection (`ProtectedRoute`, `PublicOnlyRoute`).
- Review frontend role-based rendering (`usePermissions`).
- Review local service-layer role and workspace-isolation checks.
- Review invitation token hashing (`token_hash`) and state transitions.
- Check that no private secrets or credentials exist in frontend code.
- Clearly separate verified frontend enforcement from simulated backend/RLS behaviours.

### Verification

Test the permission matrix against the frontend UI, React Router guards, and local service layer, and explicitly note that real backend/RLS security is simulated only in V1.

## Stage 8 — Testing and refinement

**Objective:** Validate the actual **frontend-only V1 implementation** against the updated acceptance criteria without claiming live Supabase or RLS verification.

### Functional testing (Vitest & Playwright)

Test:
- Mock login validation, invalid credentials, and successful Owner/Member login.
- Logout.
- Simulated forgot password and password reset flows.
- Dashboard project summaries and upcoming deadlines (`localStorage` data).
- Project creation and updates (`name`, `client_name`, `description`, `status`, `progress`, `due_date`, `assigned_to`).
- List and Board project views.
- Team member listing and Owner-only removal.
- Owner and member permissions across UI and routes.
- Dedicated invitation creation (`/team/invitations/new`, Team Member role only).
- Locally simulated invitation revocation (`Revoked`), expiry (`Expired`), and acceptance (`/invitations/accept`).

### Visual testing

Review:
- Light theme.
- Dark theme.
- Typography (`Manrope` & `Source Sans 3`).
- Spacing.
- Component consistency.
- Navigation.
- Empty states.
- Loading states.
- Error states.

### Responsive testing

Test:
- Desktop.
- Tablet.
- Mobile.

### Security testing (Frontend scope)

Test:
- Unauthenticated route redirects.
- Direct Team Member access to `/team/invitations/new`.
- Local service-layer rejections for unauthorized Member/cross-workspace actions.
- Invitation token validation (valid, invalid, revoked, expired).
- Explicit documentation of simulated vs. unverified backend/database controls.

### Refinement

Fix identified issues and retest affected functionality.

### Expected outcome

A working application that meets the documented acceptance criteria.

---

# 5. Evidence collection

Because this project will also serve as the basis for a Medium article, collect evidence throughout development.

Do not wait until the application is finished.

Capture:

| Stage | Evidence to collect |
|---|---|
| Stage 0 | Initial project structure and environment |
| Stage 1 | Design tokens, components and theme switching |
| Stage 2 | Login, password recovery and authentication behaviour |
| Stage 3 | Dashboard implementation |
| Stage 4 | Project creation and project views |
| Stage 5 | Team management interface |
| Stage 6 | Invitation interface and invitation process |
| Stage 7 | Owner and member permission tests |
| Stage 8 | Final application and test results |

For the main requirement, preserve evidence of both successful and blocked operations.

Record:
- What Antigravity generated.
- What required correction.
- What was tested.
- What actually passed.
- What still required human review.

Never present an untested result as verified.

# 6. Definition of implementation completion (Frontend-Only V1)

ClientFlow V1 is considered implemented when:

- Mock authentication (Login, Forgot Password, Password Reset, Logout) works with validation and error states.
- Users can access their workspace according to their role (`Owner` or `Member`).
- Dashboard summaries and deadlines reflect `localStorage` workspace project data.
- Project management features (List, Board, Create, Details, Update, Delete) work per role.
- Team members and roles are displayed correctly, with Owner-only member removal.
- Only Workspace Owners can access `/team/invitations/new` and create/revoke invitations in the frontend and local service layer.
- Invitation acceptance (`/invitations/accept`) validates tokens locally.
- Both Light and Dark themes and responsive layouts work across Desktop, Tablet, and Mobile.
- Stage 8 Vitest and Playwright tests pass against the frontend implementation, and simulated backend/RLS behaviours are explicitly documented as not production-verified.

# 7. Instructions for working with Antigravity

Use this document as the development roadmap.

Do not execute every stage at once.

For each stage:

1. Read the relevant project documents.
2. Explain the intended implementation briefly.
3. Work only on the current stage.
4. Inspect and test the implementation.
5. Report what was completed and what was not.
6. Identify any issues or assumptions.
7. Wait for approval before proceeding.

If a requirement conflicts with the technical architecture, permission matrix or acceptance criteria, stop and report the conflict rather than silently choosing an interpretation.

**The objective is not simply to generate code quickly. It is to build a working application whose behaviour can be inspected, tested and independently verified.**

**End of implementation plan.**