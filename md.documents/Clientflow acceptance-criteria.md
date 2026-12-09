# ClientFlow — Acceptance Criteria

**Document:** 06-acceptance-criteria.md  
**Project:** ClientFlow  
**Version:** 1.0  
**Status:** Initial draft

## 1. Purpose

This document defines the conditions that must be satisfied for ClientFlow features to be considered correctly implemented.

Each criterion should be specific, observable and testable.

The acceptance criteria will serve as the reference for implementation validation and automated testing.

## 2. Authentication

*(V1 uses pre-created Workspace Owner and Team Member accounts; public registration is excluded.)*

### AC-01: Successful login

**Given:** A pre-created user with valid credentials.

**When:** The user submits the login form at `/login`.

**Then:**
- The system authenticates the user.
- The user is redirected to `/dashboard`.
- The authenticated session is maintained.

### AC-02: Invalid login

**Given:** A user with invalid credentials.

**When:** The user submits the login form.

**Then:**
- Authentication fails.
- An appropriate error message is displayed.
- The user remains on `/login`.

### AC-03: Protected page access

**Given:** A user without an authenticated session.

**When:** The user attempts to access a protected page.

**Then:** The system redirects the user to `/login`.

### AC-03b: Forgot password and password reset

**Given:** A pre-created user who requests password recovery.

**When:** The user submits their email on `/forgot-password` and sets a new password via `/reset-password`.

**Then:**
- Recovery email feedback is displayed on `/forgot-password`.
- Password update succeeds on `/reset-password` and the user can log in with the new password.

## 3. Dashboard

### AC-04: Dashboard access

**Given:** An authenticated workspace owner or team member.

**When:** The user opens `/dashboard`.

**Then:**
- The workspace name is displayed.
- Project summary cards (total, active, completed, upcoming deadlines) are displayed from live workspace data.
- Upcoming deadlines and recent projects are displayed where available.

## 4. Project management

*(Complex task management, subtasks, dependencies, and task boards are excluded from V1. A lightweight milestone/deliverable Project Progress workflow is included.)*

### AC-05: View projects (List and Board views)

**Given:** An authenticated workspace user.

**When:** The user opens `/projects` and switches between List and Board views.

**Then:** The system displays projects belonging to the user's workspace consistently across both views.

### AC-06: Create project

**Given:** An authenticated workspace owner.

**When:** The owner submits valid project information (project name, client name, description, status, due date, and assigned team members).

**Then:** The system creates the project and displays it in both List and Board views and at `/projects/:projectId`.

### AC-07: Owner manages project details

**Given:** An authenticated workspace owner.

**When:** The owner opens `/projects/:projectId` and updates project details.

**Then:** The system saves the change and persists it across views.

### AC-08: Unauthorized project management

**Given:** An authenticated team member.

**When:** The member attempts an action reserved for workspace owners (creating, deleting, editing project core details, or managing milestones/deliverables/reviews).

**Then:** The system rejects the unauthorized action.

## 4A. Project Progress workflow

### AC-P01: Owner creates milestone

**Given:** An authenticated workspace owner on `/projects/:projectId` Progress tab.

**When:** The owner creates a milestone with name, description, and target date.

**Then:** The milestone is saved, displayed in the Progress tab, and an activity entry is recorded.

### AC-P02: Owner assigns deliverable

**Given:** An authenticated workspace owner and an existing milestone.

**When:** The owner creates a deliverable with title and assigns it to one Team Member.

**Then:** The deliverable appears under the milestone with assignee, status (`Not started`), and an activity entry is recorded.

### AC-P03: Member updates deliverable status

**Given:** An authenticated Team Member assigned to a deliverable.

**When:** The member changes the deliverable status to `In progress`.

**Then:** The status is saved, visible to Owner and assignee, and an activity entry is recorded.

### AC-P04: Member submits deliverable work

**Given:** An authenticated Team Member assigned to a deliverable.

**When:** The member submits work via file/link and marks it as `Submitted`.

**Then:** The submission details are saved, status becomes `Submitted`, and an activity entry is recorded with actor and timestamp.

### AC-P05: Owner requests revision

**Given:** An authenticated workspace owner reviewing a `Submitted` deliverable.

**When:** The owner requests revision and enters a comment.

**Then:** Status becomes `Revision requested`, the comment is visible to the assignee, and an activity entry is recorded.

### AC-P06: Owner approves deliverable

**Given:** An authenticated workspace owner reviewing a `Submitted` deliverable.

**When:** The owner approves the deliverable.

**Then:** Status becomes `Approved`, the deliverable counts toward progress, and an activity entry is recorded.

### AC-P07: Overall and member progress auto-calculation

**Given:** A project with deliverables in mixed statuses.

**When:** Deliverable statuses/submissions are updated.

**Then:** Overall project progress equals approved/total deliverables (rounded whole %) and individual member progress equals approved/assigned total for that member; values update automatically.

### AC-P08: Project health calculation

**Given:** A project with milestones and deliverables.

**When:** Target dates pass/approach or deliverables remain incomplete.

**Then:** Project health shows `On Track`, `At Risk`, or `Delayed` according to milestone target dates and completion/review state.

### AC-P09: Unauthorized progress actions

**Given:** An authenticated Team Member.

**When:** The member attempts to create/edit milestones, assign deliverables, approve a deliverable, or request revision.

**Then:** The UI hides/disables those actions and local service-layer checks reject the mutation.

## 5. Team management

### AC-09: View team members

**Given:** An authenticated workspace user.

**When:** The user opens the Team page.

**Then:** The system displays the members of their workspace and their roles.

### AC-10: Owner sees invitation action

**Given:** An authenticated workspace owner.

**When:** The owner opens the Team page.

**Then:** The Invite Member action is visible.

## 6. Member invitation — Primary requirement

**Requirement:** Only a workspace owner can invite members to a workspace.

### AC-11: Owner accesses dedicated invitation page

**Given:** An authenticated workspace owner.

**When:** The owner selects Invite Member or navigates to `/team/invitations/new`.

**Then:** The dedicated invitation page loads successfully and restricts invitations to the Team Member role.

### AC-12: Owner submits a valid Team Member invitation

**Given:** An authenticated workspace owner.

**And:** The owner provides a valid email address that is not already an active member or subject to a pending invitation.

**When:** The owner submits the invitation.

**Then:**
- The local `invitationService` verifies the owner's workspace permissions.
- An invitation record is created in `localStorage` for the `Member` role.
- The invitation status is set to `Pending`.
- A local preview acceptance link to `/invitations/accept` is generated (no real email is sent in frontend-only V1).
- The system returns a successful response and displays success feedback.

### AC-13: Invalid invitation email

**Given:** An authenticated workspace owner.

**When:** The owner submits an invalid email address.

**Then:**
- The system rejects the input.
- Appropriate validation feedback is displayed.
- No invitation is created.

### AC-14: Duplicate invitation

**Given:** An authenticated workspace owner.

**And:** An active member or pending invitation already exists for the supplied email address.

**When:** The owner attempts to send another invitation.

**Then:**
- The system prevents duplicate invitation creation.
- An appropriate message is displayed.

### AC-14b: Owner revokes a pending invitation

**Given:** An authenticated workspace owner and an existing `Pending` invitation.

**When:** The owner revokes the invitation.

**Then:**
- The invitation status is updated to `Revoked`.
- The invitation can no longer be accepted.

### AC-14c: Valid invitation acceptance

**Given:** A recipient with a valid, non-expired `Pending` invitation token.

**When:** The recipient opens `/invitations/accept` and completes acceptance.

**Then:**
- The system verifies the token hash, `Pending` status, and expiry.
- A `workspace_members` record is created with the `Member` role.
- The invitation status is updated to `Accepted`.

### AC-14d: Invalid, expired, or revoked invitation acceptance

**Given:** A user opens `/invitations/accept` with an invalid, `Expired`, `Accepted`, or `Revoked` token.

**When:** The acceptance page validates the token.

**Then:**
- The system rejects the token and displays an appropriate error message.
- No workspace membership is created.

### AC-15: Team member cannot see invitation action

**Given:** An authenticated team member.

**When:** The member opens the Team page.

**Then:**
- The Invite Member action is not displayed.
- Other permitted team information remains accessible.

### AC-16: Team member cannot access invitation interface directly

**Given:** An authenticated team member.

**When:** The member manually enters `/team/invitations/new`.

**Then:**
- The system denies access.
- The user is redirected to the Team page or shown an access-denied message.
- The invitation interface is not rendered as an accessible page.

### AC-17: Team member cannot submit an unauthorized invitation request (Simulated service layer)

**Given:** An authenticated team member.

**When:** The member attempts to invoke the invitation creation service method directly.

**Then:**
- The local `invitationService` verifies the caller's role.
- The request is rejected (`403` / `InvitationError`).
- No invitation record is created in `localStorage`.

*(Note: Real server-side Edge Function enforcement is simulated locally in V1 and not production-verified.)*

### AC-18: Database-level invitation restriction (Deferred / Not verified in frontend-only V1)

**Status in V1:** **Simulated only / Not verified against a live database.** Live PostgreSQL RLS testing is deferred until a backend is provisioned.

### AC-19: Workspace isolation (Simulated service layer)

**Given:** A user belongs to Workspace A.

**When:** The user requests resources belonging to Workspace B via the frontend services.

**Then:**
- Service methods scope queries by `workspaceId` and return no cross-workspace records.

*(Note: Server-side database isolation via PostgreSQL RLS is not verified in this frontend-only V1 build.)*

### AC-20: Role protection (Frontend & Simulated service layer)

**Given:** An authenticated team member.

**When:** Viewing `/team` or interacting with the application UI.

**Then:**
- No role-management or self-escalation controls exist in the UI, and `teamService` restricts membership removal to Owners.

*(Note: Client-side `localStorage` tampering cannot be blocked without a backend; database-level role protection is not verified in V1.)*

## 7. Account management

### AC-21: View account information

**Given:** An authenticated user.

**When:** The user opens the Account page.

**Then:** Their account information and workspace role are displayed.

### AC-22: Logout

**Given:** An authenticated user.

**When:** The user selects Logout.

**Then:**
- The authenticated session is terminated.
- The user is redirected to the login page.
- Protected pages are no longer accessible without authentication.

## 8. Definition of done (Frontend-Only V1)

A feature is considered complete in V1 when:

1. Its expected frontend behaviour matches the relevant acceptance criteria.
2. The interface displays the correct states (loading, empty, error, success, light/dark, responsive).
3. React Router route guards and local service-layer methods enforce the required role checks.
4. Simulated backend/database/email behaviours are explicitly documented as simulated (not production-verified).
5. Vitest and Playwright tests pass against the frontend implementation.
6. The implementation has been reviewed.

## 9. Testing evidence

The following evidence should be collected during Stage 8 validation:

- Vitest unit and integration test results covering UI components, auth, dashboard, projects, team, invitations, and frontend permission checks.
- Playwright end-to-end test results covering Desktop, Tablet, and Mobile viewports, Light/Dark themes, role restrictions, and direct route guards (`/team/invitations/new`).
- Visual review findings separating verified frontend behaviour from locally simulated backend/database behaviour (no claims of live Supabase, RLS, or Resend verification).

Evidence should demonstrate actual application behaviour, not just the intended design.

**Document status:** Initial acceptance criteria specification.

**Next document:** `07-technical-architecture.md`