ClientFlow — Design Brief
Product overview
ClientFlow is a simple SaaS platform that helps small creative agencies manage client projects, track progress, and collaborate with their team from one workspace.
The problem
Small creative teams often manage client projects across different tools, making it difficult to keep track of project information, team responsibilities, and progress.

ClientFlow provides a central workspace for managing these activities.
Target users
- Agency owners
- Project team members
Core features
1. Authentication: Pre-created Workspace Owner and Team Member accounts can log in, request a password reset, and reset their password.
2. Dashboard: View project summaries (total, active, completed) and upcoming deadlines.
3. Project management: Create projects (with client name, description, status, progress, due date, and assigned team member), switch between List and Board views, view project details, and update project information.
4. Team management: View workspace members and their roles.
5. Member invitations: Workspace owners can invite new Team Members from a dedicated invitation page and manage invitation statuses; invitees can accept invitations via an acceptance page.
Roles and permissions
Workspace Owner
- Has access to all workspace features.
- Can create and manage projects.
- Can invite new members.
- Can view and manage team members.
Team Member
- Can view workspace projects.
- Can update assigned projects.
- Can view other team members.
- Cannot invite new members or manage workspace roles.
The main requirement to demonstrate
Only a workspace owner can invite members to a workspace.

A team member should not be able to:
- See or access the invitation functionality.
- Open the invitation page directly through its URL.
- Send invitations through an unauthorized action.
Scope for this build
Keep the first version deliberately small:
- Login, Forgot Password, and Password Reset screens (using pre-created accounts; no public registration)
- Dashboard (project summaries and upcoming deadlines)
- Projects page (List and Board views) and Project details page (no individual tasks or subtasks)
- Team members page
- Dedicated Invite Member page (`/team/invitations/new`, Team Member role only)
- Invitation Acceptance page (`/invitations/accept`)
- Role-based access for the invitation functionality (Frontend UI, route guards, and local service-layer simulation; no live backend/Supabase in V1)
Do not build a complete project management platform. The objective is to demonstrate how one product requirement moves from documentation to implementation and testing.