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
- Track project delivery through a lightweight milestone and deliverable progress workflow.
- View workspace members and their roles.
- Invite new members, provided they have the required permission.

The primary objectives of this experiment are to demonstrate how a specific product requirement can be translated into working functionality and verified through testing, and to show a simple role-based project progress workflow that remains within frontend-only V1 scope.

## 3. User roles

### Workspace Owner

The workspace owner is the person responsible for managing the workspace.

Permissions:
- Access the dashboard.
- Create, view, and manage projects (including client name, description, status, due date, and assigned team members).
- Define project milestones (name, description, target date).
- Assign lightweight deliverables to individual team members within a project.
- Review submitted deliverables, approve them, or request revisions with comments.
- View project health, overall progress, and individual member progress.
- View project activity history (submissions, updates, comments, revisions, approvals).
- View all workspace members.
- Invite new Team Members via the dedicated invitation page (`/team/invitations/new`).
- View invitation statuses (`Pending`, `Accepted`, `Expired`, `Revoked`) and revoke pending invitations.
- Remove Team Members from the workspace.

### Team Member

A team member participates in workspace activities but does not have administrative control.

Permissions:
- Access the dashboard.
- View workspace projects they can access in the workspace.
- View milestones, deliverables, and progress for assigned projects.
- Update the status of deliverables assigned to them.
- Submit completed deliverable work through a file or link.
- View owner review comments, revision requests, and approval outcomes for their deliverables.
- View workspace members.
- Cannot create milestones or assign deliverables.
- Cannot approve deliverables or request revisions on behalf of the owner.
- Cannot invite new members.
- Cannot manage workspace roles.

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | Users can log in using pre-created credentials, request a password reset, and reset their password. |
| FR-02 | Authenticated users can access their workspace dashboard showing project summaries and upcoming deadlines. |
| FR-03 | Users can view workspace projects in List and Board views and inspect project details. |
| FR-04 | Workspace owners can create and manage projects (name, client name, description, status, due date, and assigned team members). |
| FR-05 | Workspace owners can define project milestones (name, description, target date) and assign lightweight deliverables to individual team members. |
| FR-06 | Team members can update the status of deliverables assigned to them and submit completed work via a file or link. |
| FR-07 | Workspace owners can review deliverable submissions, approve deliverables, or request revisions with comments. |
| FR-08 | The system calculates overall project progress automatically from approved deliverables and displays individual member progress. |
| FR-09 | The system displays project health (`On Track`, `At Risk`, `Delayed`) based on milestone target dates and progress. |
| FR-10 | The system records project activity history for submissions, progress updates, comments, revisions, and approvals with responsible member and timestamp. |
| FR-11 | Users can view workspace members and their roles. |
| FR-12 | Workspace owners can invite new Team Members via `/team/invitations/new`, view/revoke invitations, and invitees can accept valid invitations at `/invitations/accept`. |
| FR-13 | Team members cannot access member invitation functionality or invite users. |
| FR-14 | Unauthorized users cannot bypass invitation/progress-management restrictions through direct URLs or local service calls (frontend-only V1 simulation boundary). |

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

The primary invitation requirement is considered satisfied when the following conditions are met.

| ID | Scenario | Expected result |
|---|---|---|
| AC-01 | Owner opens the team page. | Invitation action is visible. |
| AC-02 | Owner navigates to `/team/invitations/new`. | Dedicated invitation page loads successfully. |
| AC-03 | Owner submits a valid Team Member invitation. | Invitation is created with `Pending` status and a local preview acceptance link is generated (frontend-only V1 simulation). |
| AC-04 | Member opens the team page. | Invitation action is not visible. |
| AC-05 | Member navigates directly to `/team/invitations/new`. | Access is denied or the user is redirected. |
| AC-06 | Member submits an invitation request through a direct local service call. | Local service rejects the request and no invitation is created. |
| AC-07 | Non-owner attempts owner-only progress actions (create milestone/deliverable, approve/revision). | UI hides/disables actions and local service rejects mutation. |

Detailed feature-level acceptance criteria, including the Project Progress workflow, are defined in `06-acceptance-criteria.md`.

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

## 5A. Project Progress workflow (V1)

Project Progress is a lightweight delivery workflow on the Project Details page (**Progress** tab). It is intentionally simple and does not become task/subtask management.

### Milestones (Owner-managed)
- A milestone represents a major project phase/checkpoint.
- Fields: `name` (required), `description` (optional), `target date` (required), optional status (`Not started`, `In progress`, `Completed`) derived/display support.
- Owners can create, edit, and remove milestones for a project.

### Deliverables (Owner-assigned, lightweight)
- A deliverable is a specific outcome assigned to **one** team member (single assignee) and linked to one milestone (or project-level if needed by UI, but preferred linked to milestone).
- Fields: `title` (required), `description` (optional), `assignee` (required Team Member), `due date` (optional, must not exceed project context without warning), `status`, `submission` (file/link), `review comment`.
- No subtasks, checklists, dependencies, time tracking, or kanban task boards.

### Deliverable statuses
- `Not started` — assigned but no member work submitted.
- `In progress` — assignee is working on it.
- `Submitted` — assignee submitted work (file/link) and it awaits owner review.
- `Approved` — owner approved the submission (counts toward progress).
- `Revision requested` — owner requested changes with a comment; assignee must update/resubmit.

### Individual progress (Team Member)
- Team Members can view deliverables assigned to them.
- Team Members can update status (`Not started` / `In progress`) and submit completed work via a file name/link reference (frontend-only simulation).
- Resubmission is allowed after `Revision requested`.

### Review and approval (Owner)
- Owners review submitted deliverables.
- Owner actions: `Approve` or `Request revision` (comment required for revision).
- Owners can see submission details, reviewer comment history, and current status.

### Progress calculation (automatic)
- **Overall project progress** = `(approved deliverables / total deliverables) * 100`, rounded to nearest whole number.
- If there are no deliverables, overall progress shows `0%` (or "No deliverables yet") and does not fabricate completion.
- **Individual member progress** = `(approved deliverables assigned to member / total deliverables assigned to member) * 100` for that project.
- Manual project progress editing is replaced/limited by this calculated value in Progress workflow contexts (existing project status field remains).

### Project health (automatic)
Project health is calculated from milestone target dates and deliverable completion:
- `On Track` — no overdue incomplete milestones/deliverables and progress is consistent with schedule (or work completed early).
- `At Risk` — a milestone target date is approaching (within configured warning window, e.g. 3 days) with incomplete deliverables, or submissions are pending review past due.
- `Delayed` — a milestone target date has passed with unapproved/incomplete deliverables, or required deliverables are overdue.
Health is visible to both Owner and Team Members on the project Progress tab.

### Activity history
- Record project progress events in Activity history with actor, timestamp, and event details.
- Required event types: milestone created/updated, deliverable assigned/updated, deliverable submitted (file/link), revision requested (comment), deliverable approved, status/progress updates.
- Entries are newest-first and readable by users who can access the project.

## 8. Product scope

### Included in the first version (Frontend-Only)

- Login, Forgot Password, and Password Reset screens (using pre-created mock Owner and Team Member accounts with validation and error states).
- Workspace dashboard (project summaries and upcoming deadlines from `localStorage`).
- Projects page (List and Board views) and Project details page (name, client name, description, status, due date, assigned team members).
- Lightweight Project Progress workflow: Owner-defined milestones, Owner-assigned deliverables (single assignee), member deliverable status updates/submissions (file/link), Owner review/approval/revision comments, automatic overall/member progress, project health, and activity history.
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
- Complex task management, subtasks, task dependencies, time tracking, or task kanban boards.
- Multi-assignee deliverables or workload/capacity planning.
- Inviting additional Workspace Owners (owners invite Team Members only).
- Real-time messaging.
- External file storage/uploads to cloud (V1 uses local file/link references only).
- Advanced project analytics.
- Billing and subscriptions.
- Multiple workspace switching.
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