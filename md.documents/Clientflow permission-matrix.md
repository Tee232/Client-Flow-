# ClientFlow — Permission Matrix

**Document:** 04-permission-matrix.md  
**Project:** ClientFlow  
**Version:** 1.0  
**Status:** Initial draft

## 1. Purpose

This document defines the permissions available to each user role within ClientFlow.

It serves as the reference for implementing role-based access control (RBAC) across the frontend, backend and database.

## 2. User roles

### Workspace Owner

The primary administrator of a workspace. Has permission to manage projects, members and workspace invitations.

### Team Member

A regular workspace participant. Can view workspace information, update assigned deliverables, and submit work for review but cannot perform administrative actions.

## 3. Permission matrix

| Feature / Action | Owner | Team Member |
|---|---|---|
| Log in / Reset password | Allowed | Allowed |
| View dashboard (summaries & deadlines) | Allowed | Allowed |
| Access My Deliverables page (`/my-deliverables`) | Denied | Allowed |
| View projects (List & Board views) | Allowed | Allowed |
| View project details | Allowed | Allowed (assigned projects only) |
| Create projects | Allowed | Denied |
| Edit all projects | Allowed | Denied |
| Update project-level fields | Allowed | Denied (V1 project details are Owner-managed except deliverable workflow) |
| Create/edit/delete milestones | Allowed | Denied |
| Create/edit/delete deliverables | Allowed | Denied |
| Assign deliverables to a Team Member | Allowed | Denied |
| View milestones/deliverables/progress | Allowed | Allowed |
| Update own assigned deliverable status | Allowed (if assigned) | Allowed (own assigned deliverables only) |
| Submit/resubmit own deliverable work (file/link) | Allowed (if assigned) | Allowed (own assigned deliverables only) |
| Review submitted deliverables (approve/request revision) | Allowed | Denied |
| Add revision comment when requesting changes | Allowed (required) | Denied |
| View project health and member progress | Allowed | Allowed |
| View project activity history | Allowed | Denied (Owner-facing audit trail) |
| Delete projects | Allowed | Denied |
| View team members | Allowed | Allowed |
| Invite Team Members | Allowed | Denied |
| View invitation list & statuses | Allowed | Denied |
| Revoke pending invitations | Allowed | Denied |
| Manage member roles (not in V1; single-owner model) | Denied (V1) | Denied |
| Remove Team Members | Allowed | Denied |

## 4. Invitation-specific permissions

The invitation functionality requires explicit authorization. Owners can invite **Team Members only** in V1.

| Action | Owner | Team Member |
|---|---|---|
| See Invite Member button | Allowed | Denied |
| Access `/team/invitations/new` directly | Allowed | Denied |
| Submit Team Member invitation request | Allowed | Denied |
| Invite another Workspace Owner | Denied (V1) | Denied |
| Create invitation record | Allowed (local service simulation in V1) | Denied |
| View invitations (`Pending`, `Accepted`, `Expired`, `Revoked`) | Allowed | Denied |
| Revoke pending invitation | Allowed | Denied |
| Resend invitation | Allowed | Denied |

## 4A. Project Progress permissions

Project Progress is a lightweight workflow (milestones + deliverables + review). It does not include subtasks, dependencies, or task boards.

| Action | Owner | Team Member |
|---|---|---|
| View Progress tab on project details | Allowed | Allowed |
| Create milestone | Allowed | Denied |
| Edit/remove milestone | Allowed | Denied |
| Create deliverable | Allowed | Denied |
| Assign/reassign deliverable to one member | Allowed | Denied |
| Edit/remove deliverable | Allowed | Denied |
| Update status of own assigned deliverable | Allowed (if assigned) | Allowed (own only) |
| Submit/resubmit own deliverable work (file/link) | Allowed (if assigned) | Allowed (own only) |
| Approve submitted deliverable | Allowed | Denied |
| Request revision with comment | Allowed | Denied |
| View revision comments and submission history | Allowed | Allowed |
| View overall project progress / project health | Allowed | Allowed |
| View individual member progress | Allowed | Allowed |
| Report a project blocker | Allowed | Allowed (assigned projects only) |
| Link blocker to a deliverable | Allowed | Allowed (own assigned deliverables only) |
| View blocker status | Allowed | Allowed |
| Resolve a project blocker | Allowed | Denied |
| Manually override auto-calculated overall progress | Denied (calculated) | Denied |

## 5. Authorization enforcement

Permissions must be enforced at three levels.

### 5.1 Frontend

The frontend should:

- Display navigation and actions based on the authenticated user's role.
- Hide invitation controls from team members.
- Prevent team members from accessing restricted pages.
- Display appropriate access-denied feedback.

Frontend restrictions are for user experience and must not be treated as security enforcement.

### 5.2 Simulated Backend / Service Layer (Local V1)

Because V1 is **frontend-only** (no live Supabase Edge Functions or Resend email delivery), the local frontend service layer (`projectService`, `teamService`, `invitationService`) enforces role checks during normal application execution:

- Checks the caller's role (`Owner` vs. `Member`) and `workspaceId`.
- Rejects unauthorized Team Member mutations (`createProject`, `deleteProject`, `createInvitation`, `revokeInvitation`, `removeWorkspaceMember`).

### 5.3 Database & Server Boundary (Simulated / Deferred)

Live PostgreSQL Row Level Security (RLS) and server-side Edge Function enforcement are **not executed** in this frontend-only V1 build. Because data resides in browser `localStorage`, true tamper-proof database/server security requires connecting a live backend in a future phase.

## 6. Authorization rules

**Rule 1: Workspace membership**

A user must belong to the workspace before accessing its protected resources.

**Rule 2: Role verification**

Permissions must be checked against the user's actual workspace membership, not a role value supplied by the frontend.

**Rule 3: Invitation authorization**

Only a workspace owner can create, resend, revoke, or view invitations, and V1 invitations are restricted to the Team Member role.

**Rule 4: Direct access protection**

Restricted actions must remain protected even when a user bypasses the interface.

**Rule 5: Workspace isolation**

Users must not access or modify data belonging to workspaces they do not belong to.

## 7. Permission-related error responses

| Situation | Expected response |
|---|---|
| User is not authenticated | 401 Unauthorized |
| User is not a workspace member | 403 Forbidden |
| Team member attempts invitation | 403 Forbidden |
| Team member accesses restricted route | Access denied |
| Invitation email is invalid | 400 Bad Request |
| Invitation already exists | 409 Conflict |

## 8. Testing requirements (Frontend-Only V1)

The following frontend and local-service scenarios must be verified via Vitest and Playwright:

1. Owner can create a Team Member invitation at `/team/invitations/new` and revoke pending invitations on `/team`.
2. Team member cannot see the invitation action or invitations list.
3. Team member cannot access `/team/invitations/new` directly (redirected to `/team` with access-denied feedback).
4. Team member calls to `invitationService`, `projectService` (Owner actions), and `teamService` (Member removal) are rejected locally.
5. Token validation on `/invitations/accept` rejects invalid, `Expired`, and `Revoked` tokens.

*(Live Edge Function HTTP enforcement and PostgreSQL RLS database tests are deferred and not verified in this frontend-only build.)*

## 9. Implementation reference (Frontend-Only V1)

The V1 permission system uses:

- Local mock authentication (`authService`) and `localStorage` session/data persistence.
- Frontend role checks (`usePermissions`) and React Router route guards (`ProtectedRoute`).
- Local service-layer role and workspace checks (simulating backend authorization).

**Document status:** Updated permission specification (Frontend-Only V1).  
**Next document:** `05-information-architecture.md`