# ClientFlow — Product Requirements Document

**Document:** 02-requirements.md  
**Project:** ClientFlow  
**Version:** 1.0  
**Status:** Initial draft

## 1. Product overview

ClientFlow is a lightweight SaaS platform that helps small creative agencies manage client projects, track progress and collaborate with their teams from a central workspace.

The first version will focus on essential workspace activities, with particular attention to role-based permissions for member invitations.

## 2. Product objectives

The application should allow users to:

- Authenticate and access their workspace.
- View a workspace dashboard.
- View and manage relevant projects.
- View workspace members and their roles.
- Invite new members, provided they have the required permission.

The primary objective of this experiment is to demonstrate how a specific product requirement can be translated into working functionality and verified through testing.

## 3. User roles

### Workspace Owner

The workspace owner is the person responsible for managing the workspace.

Permissions:
- Access the dashboard.
- Create, view, and manage projects (including client name, description, status, progress, due date, and assigned team member).
- View all workspace members.
- Invite new Team Members via the dedicated invitation page (`/team/invitations/new`).
- View invitation statuses (`Pending`, `Accepted`, `Expired`, `Revoked`) and revoke pending invitations.
- Remove Team Members from the workspace.

### Team Member

A team member participates in workspace activities but does not have administrative control.

Permissions:
- Access the dashboard.
- View workspace projects.
- Update assigned projects.
- View workspace members.
- Cannot invite new members.
- Cannot manage workspace roles.

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | Users can log in using pre-created credentials, request a password reset, and reset their password. |
| FR-02 | Authenticated users can access their workspace dashboard showing project summaries and upcoming deadlines. |
| FR-03 | Users can view workspace projects in List and Board views and inspect project details. |
| FR-04 | Workspace owners can create and manage projects (name, client name, description, status, progress, due date, and assigned team member). |
| FR-05 | Team members can update permitted fields on projects assigned to them. |
| FR-06 | Users can view workspace members and their roles. |
| FR-07 | Workspace owners can invite new Team Members via `/team/invitations/new`, view/revoke invitations, and invitees can accept valid invitations at `/invitations/accept`. |
| FR-08 | Team members cannot access member invitation functionality or invite users. |
| FR-09 | Unauthorized users cannot bypass invitation restrictions through direct URLs, Edge Function requests, or database operations. |

## 5. Primary requirement: Member invitations

**Requirement: Only a workspace owner can invite members to a workspace.**

### Expected behaviour

**For a workspace owner:**
- The Invite Member action is visible on the Team page.
- The owner can navigate to the dedicated protected invitation page (`/team/invitations/new`).
- The owner can enter an email address to invite a new Team Member (invitations are restricted to the Team Member role in V1).
- The owner can submit an invitation.
- The system validates the request, enforces owner permissions, creates a `Pending` invitation, and sends the invitation email via Resend.
- The owner can view invitation statuses (`Pending`, `Accepted`, `Expired`, `Revoked`) and revoke pending invitations.
- The system provides appropriate success or error feedback.

**For a team member:**
- The Invite Member action is not visible.
- The dedicated invitation page (`/team/invitations/new`) cannot be accessed directly.
- An unauthorized invitation request is rejected.
- The system does not create an invitation for an unauthorized request.

### Authorization requirements (Frontend-Only V1)

In the frontend-only V1 build, permission restrictions are enforced and demonstrated at:

1. **Interface:** Hide or disable invitation controls for team members (`usePermissions`).
2. **Page access:** Prevent team members from accessing `/team/invitations/new` directly (`ProtectedRoute`).
3. **Local service simulation:** `invitationService` verifies the caller's role before creating or revoking an invitation in `localStorage`.

> **Simulation Boundary:** Real server-side Edge Function enforcement, Resend email delivery, and PostgreSQL Row Level Security (RLS) are **simulated locally in V1** and are **not production-verified** against a live backend.

## 6. Acceptance criteria

The requirement is considered satisfied only when the following conditions are met.

| ID | Scenario | Expected result |
|---|---|---|
| AC-01 | Owner opens the team page. | Invitation action is visible. |
| AC-02 | Owner navigates to `/team/invitations/new`. | Dedicated invitation page loads successfully. |
| AC-03 | Owner submits a valid Team Member invitation. | Invitation is created with `Pending` status and email is queued/sent. |
| AC-04 | Member opens the team page. | Invitation action is not visible. |
| AC-05 | Member navigates directly to `/team/invitations/new`. | Access is denied or the user is redirected. |
| AC-06 | Member submits an invitation request directly to the Edge Function. | Server rejects the request (`403 Forbidden`). |
| AC-07 | Member attempts to create an invitation through an unauthorized database operation. | PostgreSQL RLS prevents the operation. |

## 7. Initial test scenarios

### Test 1: Authorized invitation

**Given:** An authenticated user has the workspace owner role.

**When:** The user submits a valid invitation.

**Then:** The system creates the invitation and returns a successful response.

### Test 2: Unauthorized invitation

**Given:** An authenticated user has the team member role.

**When:** The user attempts to submit an invitation.

**Then:** The system rejects the request and does not create an invitation.

### Test 3: Direct route access

**Given:** An authenticated user has the team member role.

**When:** The user enters the invitation page URL directly.

**Then:** The system denies access to the invitation interface.

### Test 4: Direct service invocation (Simulated)

**Given:** An authenticated user has the team member role.

**When:** The user attempts to invoke the invitation creation service directly.

**Then:** The local service rejects the request, regardless of what the interface displays. *(Live server/RLS verification is excluded from frontend-only V1.)*

## 8. Product scope

### Included in the first version (Frontend-Only)

- Login, Forgot Password, and Password Reset screens (using pre-created mock Owner and Team Member accounts with validation and error states).
- Workspace dashboard (project summaries and upcoming deadlines from `localStorage`).
- Projects page (List and Board views) and Project details page (name, client name, description, status, progress, due date, assigned team member).
- Team members page.
- Dedicated Invite Member page (`/team/invitations/new`, Team Member role only).
- Invitation Acceptance page (`/invitations/accept`, simulated locally).
- Invitation status management (`Pending`, `Accepted`, `Expired`, `Revoked`).
- Workspace owner and team member roles.
- Role-based authorization across frontend UI, React Router guards, and local service-layer checks.
- Frontend permission validation and automated testing (Vitest and Playwright).

### Excluded from the first version

- Live Supabase setup, database migrations, Edge Functions, PostgreSQL RLS execution, and real email delivery.
- Public user registration and self-serve workspace onboarding.
- Individual task management, subtasks, and task-level assignments.
- Inviting additional Workspace Owners (owners invite Team Members only).
- Real-time messaging.
- File sharing.
- Advanced project analytics.
- Billing and subscriptions.
- Multiple workspace switching.
- Complex project workflows.
- Full notification management.

## 9. Success criteria

The V1 frontend-only build is successful when:

- Both mock user roles can authenticate with validation and error handling.
- Each role sees the appropriate interface.
- Workspace owners can create, revoke, and locally simulate accepting invitations.
- Team members cannot invite members through the interface, direct URL (`/team/invitations/new`), or local service methods.
- Frontend permission scenarios are verified through repeatable Vitest and Playwright tests without claiming live backend or RLS verification.

## 10. V1 baseline decisions (Frontend-Only Scope)

- ClientFlow V1 is implemented as a **frontend-only** application using `localStorage` persistence.
- No live Supabase setup, database migrations, Edge Functions, or real Resend email delivery are included in V1.
- Each user belongs to one workspace in V1; each workspace has one owner, and owners invite Team Members only.
- Pre-created mock Workspace Owner and Team Member accounts are used for authentication with login validation and error states (no public registration).
- Password recovery (`/forgot-password`, `/reset-password`) and invitation acceptance (`/invitations/accept`) are simulated locally.
- Invitations use `Pending`, `Accepted`, `Expired`, and `Revoked` statuses.

---

**Document status:** Initial requirements draft.  
**Next document:** `03-user-flows.md`