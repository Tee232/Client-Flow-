# ClientFlow — Information Architecture

**Document:** 05-information-architecture.md  
**Project:** ClientFlow  
**Version:** 1.0  
**Status:** Initial draft

## 1. Purpose

This document defines the structural organisation of ClientFlow, including its sitemap, navigation hierarchy, page content and access levels.

It provides the structural reference for interface design and frontend implementation.

## 2. Application structure

ClientFlow consists of the following primary sections:

1. Authentication
2. Dashboard
3. Projects
4. Team
5. Account

## 3. Sitemap

```text
ClientFlow
│
├── Authentication
│   ├── Login (/login)
│   ├── Forgot Password (/forgot-password)
│   └── Password Reset (/reset-password)
│
├── Public / Token-Gated
│   └── Invitation Acceptance (/invitations/accept)
│
└── Workspace (Protected)
    │
    ├── Dashboard (/dashboard)
    │
    ├── My Deliverables (Team Member only, /my-deliverables)
    │
    ├── Projects (/projects)
    │   ├── List & Board Views (/projects)
    │   └── Project Details (/projects/:projectId)
    │
    ├── Team (/team)
    │   ├── Members List (/team)
    │   └── Invitations (Owner only)
    │       └── Invite Member (/team/invitations/new)
    │
    └── Account (/account)
        └── Profile & Theme Settings
```

## 4. Navigation hierarchy

### Primary navigation

The authenticated application uses a sidebar navigation.

| Navigation item | Destination | Owner | Team Member |
|---|---|---|---|
| Dashboard | `/dashboard` | Visible | Visible |
| Projects | `/projects` | Visible | — |
| My Projects | `/projects` | — | Visible |
| My Deliverables | `/my-deliverables` | — | Visible |
| Team | `/team` | Visible | — |
| Account / Profile settings | `/account` | Visible | Visible |

### Secondary actions

**Workspace Owner:**
- Create Project
- Edit / Delete Projects
- Invite Member (`/team/invitations/new`)
- Revoke / View Invitations
- Remove Team Members

**Team Member:**
- View only assigned projects (List & Board, search, filters)
- View, update, and submit only their own assigned deliverables from My Deliverables
- View project details, team titles, shared deliverables, resources, progress, and activity
- Update status and submit/resubmit own deliverables only
- Report blockers against the project or own deliverables
- View blocker status; resolution is Workspace Owner-only

Team members do not receive invitation or member-management actions. Public registration and workspace onboarding routes are excluded from V1.

## 5. Page structure

### 5.1 Login page

**Route:** `/login`

Purpose: Authenticate pre-created users before granting workspace access.

Content:
- ClientFlow logo
- Welcome message
- Email input
- Password input (with visibility toggle)
- Forgot password link (`/forgot-password`)
- Login button
- Authentication error feedback

*(Public registration is excluded from V1.)*

### 5.1b Forgot password page

**Route:** `/forgot-password`

Purpose: Allow existing users to request a password recovery email.

Content:
- Email input
- Submit recovery request button
- Back to login link (`/login`)
- Validation and confirmation feedback

### 5.1c Password reset page

**Route:** `/reset-password`

Purpose: Allow users arriving via a recovery link to set a new password.

Content:
- New password input
- Confirm password input
- Update password button
- Validation, error, and success feedback

### 5.2 Dashboard

**Route:** `/dashboard`

Purpose: Provide a summary of workspace projects and upcoming deadlines.

Content:
- Workspace name
- Welcome message
- Project summary cards (Total projects, Active projects, Completed projects, Upcoming deadlines)
- Recent projects (name, client name, status, progress, due date, assigned member)
- Upcoming deadlines list

### 5.2b My Deliverables

**Route:** `/my-deliverables` (Team Member only)

Purpose: Provide a focused, cross-project view of the signed-in member's assigned deliverables.

Content:
- Personal counts by deliverable status.
- Search and project, status, and deadline filters.
- Deliverable details, milestone, owner instructions, submissions, feedback, and blockers for the member's assigned work.
- Status updates, file-reference/link submissions, and blocker reports for the member's own deliverables.

Members cannot assign deliverables, approve work, request revisions, or resolve blockers from this page.

### 5.3 Projects page

**Route:** `/projects`

Purpose: Display workspace projects with List and Board views.

Content:
- Page title
- View switcher (`List` and `Board` views)
- Search and status filters
- Project summary items (project name, client name, status, progress, due date, assigned team member)
- Create Project action (Owner only)

*(Individual task management, subtasks, and task-level assignments are excluded from V1.)*

### 5.4 Project details page

**Route:** `/projects/:projectId`

Purpose: Display and update information about an individual project and track delivery progress.

Content:
- Project name
- Client name
- Description
- Status
- Overall progress (auto-calculated from approved deliverables)
- Project health (`On Track`, `At Risk`, `Delayed`)
- Start/Due date
- Assigned team members
- Owner tabs: `Overview`, `Progress`, `Files & Links`, `Team`, `Activity`
- Team Member tabs: `Overview`, `Progress`, `Files & Links`, `Team`
- The Activity tab is an Owner-facing audit trail and is not available to Team Members.

**Progress tab (new, lightweight V1 workflow):**
- Milestones list (Owner can create/edit/remove): name, description, target date.
- Deliverables list grouped by milestone: title, assignee, due date, status, submission (file/link), review state/comment.
- Individual member progress summary (approved/total assigned deliverables).
- Owner review actions for submitted deliverables: Approve / Request revision (comment required).
- Team Member actions for own deliverables: update status and submit/resubmit work (file/link).
- Team Members can report blockers; Workspace Owners can mark blockers resolved.

Editable project fields/actions follow role permissions (Owner: full project + milestone/deliverable/review control; assigned Team Member: own deliverable status/submission and blocker reporting only).

### 5.5 Team page

**Route:** `/team`

Purpose: Display workspace members and their roles.

Content:
- Page title
- Total member count
- Members list (names, email addresses, assigned workspace roles)

**Owner-specific content:**
- Invite Member button (navigates to `/team/invitations/new`)
- Invitations list showing status (`Pending`, `Accepted`, `Expired`, `Revoked`)
- Revoke action for pending invitations
- Remove member action for Team Members

**Team Member content:**
- Read-only member information
- No invitation controls or invitation list
- No member-management controls

### 5.6 Invite Member page

**Route:** `/team/invitations/new`

Purpose: Dedicated protected page allowing workspace owners to invite new Team Members.

Content:
- Page header with back link to `/team`
- Invitation form
- Email address field
- Role indicator fixed to `Team Member` (V1 restricts invitations to Team Members only)
- Send Invitation button
- Validation feedback
- Success and error states

Access: Workspace Owner only.

Team members attempting direct access must receive an authorization denial or be redirected to `/team`.

### 5.6b Invitation acceptance page

**Route:** `/invitations/accept`

Purpose: Validate an invitation token from an email link and grant Team Member workspace membership.

Content:
- Token validation state (loading, valid, invalid/expired/revoked error)
- Workspace name and invited role (`Team Member`)
- Acceptance / account password setup or confirmation action
- Redirect to `/dashboard` upon completion (or link to `/login`)

### 5.7 Account page

**Route:** `/account`

Purpose: Display basic user account information.

Content:
- User name
- Email address
- Workspace role
- Logout action

## 6. Navigation behaviour

- Unauthenticated users attempting to access protected routes are redirected to `/login`.
- Authenticated users are redirected to `/dashboard` after successful login.
- Selecting a primary navigation item opens its corresponding page.
- Restricted navigation actions are hidden from users without permission.
- Direct access to restricted routes requires authorization checks.
- Logging out terminates the authenticated session and returns the user to `/login`.

## 7. Access hierarchy

| Page | Workspace Owner | Team Member |
|---|---|---|
| Login (`/login`) | Public | Public |
| Forgot Password (`/forgot-password`) | Public | Public |
| Password Reset (`/reset-password`) | Recovery session | Recovery session |
| Invitation Acceptance (`/invitations/accept`) | Token-gated | Token-gated |
| Dashboard (`/dashboard`) | Allowed | Allowed |
| My Deliverables (`/my-deliverables`) | Denied | Allowed |
| Projects (`/projects`) | Allowed | Allowed |
| Project Details (`/projects/:projectId`) | Allowed | Allowed |
| Team (`/team`) | Allowed | Allowed |
| Invite Member (`/team/invitations/new`) | Allowed | Denied |
| Account (`/account`) | Allowed | Allowed |

Access to individual project editing actions must follow the permission matrix.

## 8. Global interface elements

Authenticated pages share the following structural elements:

- Sidebar navigation
- Workspace identity
- Main content area
- Page header
- User account menu
- Notifications or feedback area where required

The interface should remain consistent across all authenticated pages.

## 9. Responsive structure

The application should support desktop, tablet and mobile layouts.

- Desktop: Persistent sidebar navigation.
- Tablet: Compact or collapsible sidebar.
- Mobile: Collapsible navigation or mobile navigation menu.

Page content should adapt to available screen space without losing essential functionality.

## 10. Implementation considerations

- Routes should be organised around the application structure.
- Protected pages should require an authenticated session.
- Restricted pages should perform role verification.
- Navigation visibility should reflect user permissions.
- Frontend navigation restrictions must be backed by server-side and database authorization.

**Document status:** Initial information architecture specification.

**Next document:** `06-acceptance-criteria.md`