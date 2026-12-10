# ClientFlow Authentication Test Checklist

## Login acceptance cases

Run with:

```text
npm run test:run -- src/pages/LoginPage.test.tsx src/services/authService.test.ts
```

| Case | Expected result | Result |
| --- | --- | --- |
| Creative Owner account selects Creative Owner | Sign in and navigate to the dashboard | PASS |
| Team Member account selects Team Member | Sign in and navigate to the dashboard | PASS |
| Team Member account selects Creative Owner | Sign out and show the Team Member correction message | PASS |
| Creative Owner account selects Team Member | Sign out and show the Creative Owner correction message | PASS |
| No role card selected | Show “Please choose how you are logging in.” without calling sign-in | PASS |
| Incorrect password | Show only “Invalid email or password.” | PASS |
| Role card changes after a selection error | Clear the error | PASS |
| Database role differs from user metadata/local storage | Use the `profiles.role` value | PASS |

**Run result:** 2 test files passed; 9 tests passed. These tests mock the Supabase transport and verify the login decision flow; they do not prove a live Supabase account can authenticate.

`npm run typecheck` still reports two existing `Project` fixture errors in `src/pages/DashboardPage.test.tsx`; those unrelated fixtures were left unchanged.

## Supabase setup and RLS verification

Run these checks against a local Supabase instance after applying migrations and seed data:

| Check | Expected result | Result |
| --- | --- | --- |
| Sign in as `creativeowner@clientflow.com` and `teammember@clientflow.com` | Both accounts authenticate without email confirmation | NOT RUN — local Supabase CLI and project credentials are unavailable |
| Member selects a project assigned through `project_assignments` | Project and shared progress data are readable | NOT RUN |
| Member selects an unassigned project or workspace invitation | No rows are returned / writes are denied by RLS | NOT RUN |
| Member updates an assigned deliverable and reports a blocker | Own progress and blocker persist; other deliverables and project administration remain denied | NOT RUN |
| Owner creates, edits, and deletes projects and invitations | Allowed by database policies | NOT RUN |
| Authenticated user updates `profiles.role` | Database trigger rejects the role change | NOT RUN |
| Owner reviews an unsubmitted deliverable | Review and status mutation are denied | NOT RUN |

The local demo password in `supabase/seed.sql` is `Password123!`. Use a disposable local Supabase database for the backend checks.
