# ClientFlow — User Flows

**Document:** 03-user-flows.md  
**Project:** ClientFlow  
**Version:** 1.0  
**Status:** Initial draft

## 1. Purpose

This document defines the primary user journeys within ClientFlow. It describes how workspace owners and team members interact with the application, including the invitation process and role-based access restrictions.

## 2. Authentication flow

**Actors:** Pre-created Workspace Owner and Team Member accounts (public registration and workspace onboarding are excluded from V1).

### 2.1 Login flow

1. User opens ClientFlow.
2. System displays `/login`.
3. User enters email and password.
4. User submits login credentials.
5. System authenticates the user against pre-created mock accounts (`authService`).
6. System identifies the user's workspace and role.
7. User is redirected to `/dashboard`.

**Error scenarios:**
- Invalid credentials: Display an error message.
- Unauthenticated user attempts to access a protected page: Redirect to `/login`.
- User has no active workspace membership: Deny workspace access.

### 2.2 Forgot password and password reset flow

1. User selects "Forgot password" on `/login` and navigates to `/forgot-password`.
2. User enters their email address and submits the recovery request.
3. System simulates sending a password recovery email locally and displays confirmation feedback.
4. User opens the recovery link, which navigates to `/reset-password`.
5. User enters and confirms a new password.
6. System updates the password and redirects the user to `/login`.

## 3. Workspace Owner journey

### 3.1 Dashboard access

1. Owner logs in.
2. System authenticates the owner.
3. Owner is redirected to `/dashboard`.
4. Dashboard displays project summaries (total, active, completed, upcoming deadlines), recent projects, and upcoming deadlines.
5. Owner can navigate to Projects, Team, or Account.

### 3.2 Project management

1. Owner opens `/projects`.
2. System displays workspace projects in List or Board view (with view switching).
3. Owner selects Create Project.
4. Owner enters project information (project name, client name, description, status, due date, and assigned team members).
5. Owner submits the form.
6. System validates and creates the project.
7. Project appears in the List and Board views and can be opened at `/projects/:projectId` to view or update details.

### 3.3 Project Progress workflow (Owner)

1. Owner opens a project at `/projects/:projectId` and selects the **Progress** tab.
2. System displays milestones, deliverables, overall project progress, individual member progress, project health, and recent progress activity.
3. Owner creates a milestone (name, description, target date).
4. Owner creates a lightweight deliverable under a milestone, assigns it to one Team Member, and sets an optional due date.
5. Assigned Team Member updates/submits the deliverable (see Team Member journey).
6. Owner reviews a submitted deliverable.
7. Owner either approves the deliverable or requests revision with a required comment.
8. System recalculates overall project progress and the assignee's individual progress from approved deliverables, updates project health, and records activity history entries (actor + timestamp).

### 3.4 Team management and invitations

1. Owner opens `/team`.
2. System displays existing workspace members, their roles, and workspace invitations with their statuses (`Pending`, `Accepted`, `Expired`, `Revoked`).
3. Owner sees the Invite Member action.
4. Owner selects Invite Member and navigates to the dedicated `/team/invitations/new` page.
5. Owner enters the invitee's email address (role is fixed to Team Member in V1).
6. Owner submits the invitation.
7. Local `invitationService` verifies the owner's workspace role.
8. System stores a `Pending` invitation in `localStorage` with a SHA-256 hashed token and expiry.
9. A local preview link to `/invitations/accept?token=...` is generated in the UI (no real email is sent in frontend-only V1).
10. System displays a success message.
11. Owner can also revoke a `Pending` invitation (changing its status to `Revoked`).

**Possible error states:**
- Invalid email address: Display validation feedback.
- Existing workspace member: Prevent duplicate invitation.
- Existing pending invitation: Inform the owner.
- Unauthorized request: Reject the operation (`403 Forbidden`).
- Email delivery failure: Preserve or cleanly report the invitation state and provide appropriate feedback.

## 4. Team Member journey

### 4.1 Dashboard access

1. Team member logs in.
2. System authenticates the user.
3. System identifies the team member role.
4. User is redirected to `/dashboard`.
5. Dashboard displays project summaries, workspace projects, and upcoming deadlines.

### 4.2 Project access

1. Team member opens `/projects` and views workspace projects in List or Board view.
2. Team member selects an assigned project to open `/projects/:projectId`.
3. System displays project details (project name, client name, description, status, overall progress, project health, due date, assigned team members).
4. Team member can view the **Progress** tab for milestones, deliverables, and activity history.

### 4.3 Deliverable progress and submission (Team Member)

1. Team member opens the **Progress** tab on an assigned project.
2. System shows deliverables assigned to the member (and project-level progress context).
3. Team member updates an assigned deliverable status to `In progress` when work starts.
4. Team member submits completed work by attaching/providing a file or link and marking the deliverable as `Submitted`.
5. System stores the submission, timestamps it, and records an activity entry.
6. If the Owner requests revision, the Team Member sees the owner comment and deliverable status `Revision requested`.
7. Team member updates the work and resubmits; system records a new submission/update activity entry.

### 4.4 Team access

1. Team member opens `/team`.
2. System displays workspace members and their roles.
3. The Invite Member action and invitation management controls are not displayed.
4. Team member can view existing members but cannot manage invitations or workspace roles.

## 5. Permission restriction flow

**Primary requirement:** Only a workspace owner can invite members to a workspace.

This flow demonstrates how the restriction works across the interface, routing and backend.

### Scenario A: Owner accesses invitation functionality

1. Owner logs in.
2. Owner navigates to `/team`.
3. Invite Member action is displayed.
4. Owner selects the action and navigates to `/team/invitations/new`.
5. Owner enters a valid email address (Team Member role only).
6. Owner submits the invitation.
7. Local `invitationService` verifies the authenticated user's workspace role.
8. System stores the `Pending` invitation in `localStorage` and generates a local preview link to `/invitations/accept`.
9. Success feedback is displayed.

**Expected outcome:** Invitation succeeds.

### Scenario B: Team member attempts to use invitation functionality

1. Team member logs in.
2. Team member navigates to `/team`.
3. Invite Member action is not displayed.
4. Team member cannot initiate an invitation through the interface.

**Expected outcome:** Invitation functionality is unavailable.

### Scenario C: Team member attempts direct route access

1. Team member logs in.
2. Team member manually enters `/team/invitations/new`.
3. System checks the user's authenticated session and workspace role.
4. System identifies the user as a team member.
5. Access to `/team/invitations/new` is denied.
6. User is redirected to `/team` or shown an access-denied message.

**Expected outcome:** Invitation page remains inaccessible.

### Scenario D: Team member attempts a direct service/backend request (Simulated)

1. Team member logs in.
2. Team member attempts to invoke `invitationService` directly.
3. Local service checks the user's role within the target workspace.
4. System identifies insufficient permission.
5. Request is rejected (`403` / `InvitationError`).
6. No invitation record is created in `localStorage`.

**Expected outcome:** Unauthorized request is rejected locally. *(Live server/RLS enforcement is simulated in V1 and not production-verified.)*

## 6. Invitation status and acceptance flow

An invitation can have the following states:

- **Pending:** Invitation has been created and is awaiting acceptance before expiry.
- **Accepted:** Invitee has validated the token at `/invitations/accept` and joined the workspace as a Team Member.
- **Expired:** Invitation has passed its expiry timestamp (`expires_at`) and can no longer be accepted.
- **Revoked:** Invitation was cancelled by the Workspace Owner before acceptance and can no longer be accepted.

### Invitation acceptance flow (`/invitations/accept`)

1. Invitee opens `/invitations/accept?token=...` from the invitation email.
2. System validates the token hash, confirms status is `Pending`, and checks that `expires_at` has not passed.
3. If the token is invalid, `Accepted`, `Expired`, or `Revoked`, the system displays a clear error state and denies workspace access.
4. If valid, the invitee completes acceptance (authenticates or sets a password for their invited account).
5. Backend creates the `workspace_members` record with role `Member`, updates the invitation status to `Accepted`, and redirects the user to `/dashboard`.

## 7. Navigation structure

### Workspace Owner

- Dashboard (`/dashboard`)
- Projects (`/projects`)
- Team (`/team`)
- Invite Member (`/team/invitations/new`, accessible from Team)
- Account/Profile (`/account`)

### Team Member

- Dashboard (`/dashboard`)
- Projects (`/projects`)
- Team (`/team`)
- Account/Profile (`/account`)

The Team Member navigation does not include invitation or workspace role-management functionality.

## 8. Flow completion criteria

The user flows are considered implemented correctly when:

- Both roles can authenticate.
- Both roles are directed to the correct workspace dashboard.
- Users can access the pages permitted for their roles.
- Owners can complete the invitation process.
- Team members cannot access invitation functionality through the interface.
- Direct URL access is restricted.
- Unauthorized backend requests are rejected.
- Invitation statuses are correctly represented.

---

**Document status:** Initial user-flow draft.  
**Next document:** `04-permission-matrix.md`