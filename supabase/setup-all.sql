-- Paste-ready ClientFlow schema and RLS setup, migrations 001 through 007.
-- Safe to run repeatedly on a new Supabase project after the Auth demo users exist.
-- This script does not modify Auth records or define triggers on auth.users.
-- public.profiles.id references auth.users(id); seed.sql looks up existing Auth users by email.

-- 001_create_profiles.sql
-- Stores public profile metadata linked 1:1 to Supabase Auth users.

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (LOWER(email));

-- 002_create_workspaces.sql
-- Stores agency workspaces.

CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 003_create_workspace_members.sql
-- Connects users to workspaces and defines their role (Owner or Member).

CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_workspace_member UNIQUE (workspace_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON public.workspace_members (workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members (user_id);

-- 004_create_projects.sql
-- Stores V1 workspace project records (no tasks/subtasks in V1).

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  client_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Not started'
    CHECK (status IN ('Not started', 'In progress', 'In review', 'Completed', 'On hold')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  due_date DATE NOT NULL,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_workspace ON public.projects (workspace_id);
CREATE INDEX IF NOT EXISTS idx_projects_assigned_to ON public.projects (assigned_to);
CREATE INDEX IF NOT EXISTS idx_projects_due_date ON public.projects (due_date);

-- 005_create_invitations.sql
-- Stores workspace invitations. V1 restricts invitations to the Member role.

CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Member' CHECK (role = 'Member'),
  invited_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Accepted', 'Expired', 'Revoked')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invitations_workspace ON public.invitations (workspace_id);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON public.invitations (LOWER(email));
CREATE UNIQUE INDEX IF NOT EXISTS uq_pending_invitation_per_workspace
  ON public.invitations (workspace_id, LOWER(email))
  WHERE status = 'Pending';

-- Invitation immutability safeguard retained from migration 006.

CREATE OR REPLACE FUNCTION public.enforce_invitation_immutable_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NEW.id <> OLD.id
       OR NEW.workspace_id <> OLD.workspace_id
       OR NEW.email <> OLD.email
       OR NEW.role <> OLD.role
       OR NEW.invited_by <> OLD.invited_by
       OR NEW.token_hash <> OLD.token_hash
       OR NEW.created_at <> OLD.created_at THEN
      RAISE EXCEPTION 'Invitation identity and token hash fields are immutable';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_invitation_immutable ON public.invitations;
CREATE TRIGGER trg_enforce_invitation_immutable
  BEFORE UPDATE ON public.invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_invitation_immutable_columns();

-- Supabase Auth roles and assigned-project progress data.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'member',
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS job_title TEXT;

UPDATE public.profiles p
SET role = CASE
  WHEN EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.user_id = p.id AND wm.role = 'Owner'
  ) THEN 'owner'
  ELSE 'member'
END;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_role_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check CHECK (role IN ('owner', 'member'));
  END IF;
END;
$$;

ALTER TABLE public.workspace_members
  ADD COLUMN IF NOT EXISTS job_title TEXT;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS public.project_assignments (
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (project_id, user_id)
);

INSERT INTO public.project_assignments (project_id, user_id)
SELECT p.id, p.assigned_to
FROM public.projects p
WHERE p.assigned_to IS NOT NULL
ON CONFLICT (project_id, user_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  target_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Not started'
    CHECK (status IN ('Not started', 'In progress', 'Completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.project_deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id UUID NOT NULL REFERENCES public.project_milestones(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  assignee_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'Not started'
    CHECK (status IN ('Not started', 'In progress', 'Submitted', 'Approved', 'Revision requested')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.deliverable_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id UUID NOT NULL REFERENCES public.project_deliverables(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('file', 'link')),
  name TEXT NOT NULL,
  url TEXT,
  note TEXT,
  submitted_by_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  submitted_by_name TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.deliverable_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id UUID NOT NULL REFERENCES public.project_deliverables(id) ON DELETE CASCADE,
  decision TEXT NOT NULL CHECK (decision IN ('Approved', 'Revision requested')),
  comment TEXT NOT NULL DEFAULT '',
  reviewer_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reviewer_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.project_blockers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  deliverable_id UUID REFERENCES public.project_deliverables(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  reported_by_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reported_by_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by_name TEXT
);

CREATE TABLE IF NOT EXISTS public.project_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'File',
  size_label TEXT,
  url TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  uploaded_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.project_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  added_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.project_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_assignments_user
  ON public.project_assignments (user_id, project_id);
CREATE INDEX IF NOT EXISTS idx_project_milestones_project
  ON public.project_milestones (project_id, target_date);
CREATE INDEX IF NOT EXISTS idx_project_deliverables_project
  ON public.project_deliverables (project_id, due_date);
CREATE INDEX IF NOT EXISTS idx_project_deliverables_assignee
  ON public.project_deliverables (assignee_user_id, project_id);
CREATE INDEX IF NOT EXISTS idx_deliverable_submissions_deliverable
  ON public.deliverable_submissions (deliverable_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_deliverable_reviews_deliverable
  ON public.deliverable_reviews (deliverable_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_blockers_project
  ON public.project_blockers (project_id, status);
CREATE INDEX IF NOT EXISTS idx_project_files_project
  ON public.project_files (project_id);
CREATE INDEX IF NOT EXISTS idx_project_links_project
  ON public.project_links (project_id);
CREATE INDEX IF NOT EXISTS idx_project_activity_project
  ON public.project_activity (project_id, created_at DESC);



CREATE OR REPLACE FUNCTION public.prevent_profile_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Profile role can only be changed by trusted administration';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_change ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_change();

CREATE OR REPLACE FUNCTION public.is_workspace_member(target_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = target_workspace_id
      AND wm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_owner(target_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    JOIN public.profiles p ON p.id = wm.user_id
    WHERE wm.workspace_id = target_workspace_id
      AND wm.user_id = auth.uid()
      AND p.role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_project(target_project_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects p
    JOIN public.workspace_members wm
      ON wm.workspace_id = p.workspace_id
     AND wm.user_id = auth.uid()
    JOIN public.profiles profile ON profile.id = wm.user_id
    WHERE p.id = target_project_id
      AND (
        profile.role = 'owner'
        OR (
          profile.role = 'member'
          AND (
            p.assigned_to = auth.uid()
            OR EXISTS (
              SELECT 1
              FROM public.project_assignments pa
              WHERE pa.project_id = p.id AND pa.user_id = auth.uid()
            )
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_owner(target_project_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.id = target_project_id
      AND public.is_workspace_owner(p.workspace_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_assignee(target_project_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects p
    JOIN public.workspace_members wm
      ON wm.workspace_id = p.workspace_id
     AND wm.user_id = auth.uid()
    JOIN public.profiles profile ON profile.id = wm.user_id
    WHERE p.id = target_project_id
      AND profile.role = 'member'
      AND (
        p.assigned_to = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.project_assignments pa
          WHERE pa.project_id = p.id AND pa.user_id = auth.uid()
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.prevent_member_project_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_workspace_owner(OLD.workspace_id) THEN
    RAISE EXCEPTION 'Only Workspace Owners can edit projects';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_member_project_update ON public.projects;
CREATE TRIGGER trg_prevent_member_project_update
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.prevent_member_project_update();

CREATE OR REPLACE FUNCTION public.prevent_member_deliverable_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_project_owner(OLD.project_id) THEN
    IF OLD.assignee_user_id <> auth.uid()
       OR NEW.id IS DISTINCT FROM OLD.id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.milestone_id IS DISTINCT FROM OLD.milestone_id
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.description IS DISTINCT FROM OLD.description
       OR NEW.assignee_user_id IS DISTINCT FROM OLD.assignee_user_id
       OR NEW.due_date IS DISTINCT FROM OLD.due_date
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Team Members can only update their own deliverable status';
    END IF;

    IF OLD.status IN ('Submitted', 'Approved')
       AND NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Submitted or approved work cannot be changed by a Team Member';
    END IF;

    IF NEW.status NOT IN ('Not started', 'In progress', 'Submitted') THEN
      RAISE EXCEPTION 'Team Members must submit work for owner review';
    END IF;

    IF NEW.status = 'Submitted' AND NOT EXISTS (
      SELECT 1
      FROM public.deliverable_submissions ds
      WHERE ds.deliverable_id = OLD.id
        AND ds.submitted_by_user_id = auth.uid()
        AND ds.submitted_at >= OLD.updated_at
    ) THEN
      RAISE EXCEPTION 'A submission is required before submitting this deliverable';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_member_deliverable_changes ON public.project_deliverables;
CREATE TRIGGER trg_prevent_member_deliverable_changes
  BEFORE UPDATE ON public.project_deliverables
  FOR EACH ROW EXECUTE FUNCTION public.prevent_member_deliverable_changes();

CREATE OR REPLACE FUNCTION public.enforce_deliverable_review_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND public.is_project_owner(OLD.project_id)
     AND NEW.status IN ('Approved', 'Revision requested')
     AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status <> 'Submitted' OR NOT EXISTS (
      SELECT 1
      FROM public.deliverable_reviews review
      WHERE review.deliverable_id = OLD.id
        AND review.reviewer_user_id = auth.uid()
        AND review.decision = NEW.status
        AND review.created_at >= OLD.updated_at
    ) THEN
      RAISE EXCEPTION 'A submitted deliverable review is required for this status change';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_deliverable_review_status ON public.project_deliverables;
CREATE TRIGGER trg_enforce_deliverable_review_status
  BEFORE UPDATE OF status ON public.project_deliverables
  FOR EACH ROW EXECUTE FUNCTION public.enforce_deliverable_review_status();

CREATE OR REPLACE FUNCTION public.require_submitted_deliverable_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_status TEXT;
BEGIN
  SELECT status INTO current_status
  FROM public.project_deliverables
  WHERE id = NEW.deliverable_id;

  IF current_status IS DISTINCT FROM 'Submitted' THEN
    RAISE EXCEPTION 'Only submitted deliverables can be reviewed';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_require_submitted_deliverable_review ON public.deliverable_reviews;
CREATE TRIGGER trg_require_submitted_deliverable_review
  BEFORE INSERT ON public.deliverable_reviews
  FOR EACH ROW EXECUTE FUNCTION public.require_submitted_deliverable_review();

CREATE OR REPLACE FUNCTION public.refresh_project_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_project_id UUID;
  total_count INTEGER;
  approved_count INTEGER;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_project_id := OLD.project_id;
  ELSE
    target_project_id := NEW.project_id;
  END IF;

  SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'Approved')
    INTO total_count, approved_count
  FROM public.project_deliverables
  WHERE project_id = target_project_id;

  UPDATE public.projects
  SET progress = CASE
      WHEN total_count = 0 THEN 0
      ELSE ROUND((approved_count::NUMERIC / total_count) * 100)::INTEGER
    END,
    updated_at = NOW()
  WHERE id = target_project_id;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_refresh_project_progress ON public.project_deliverables;
CREATE TRIGGER trg_refresh_project_progress
  AFTER INSERT OR UPDATE OF status OR DELETE ON public.project_deliverables
  FOR EACH ROW EXECUTE FUNCTION public.refresh_project_progress();

CREATE OR REPLACE FUNCTION public.derive_project_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  total_count INTEGER;
  approved_count INTEGER;
BEGIN
  SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'Approved')
    INTO total_count, approved_count
  FROM public.project_deliverables
  WHERE project_id = NEW.id;

  NEW.progress := CASE
    WHEN total_count = 0 THEN 0
    ELSE ROUND((approved_count::NUMERIC / total_count) * 100)::INTEGER
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_derive_project_progress ON public.projects;
CREATE TRIGGER trg_derive_project_progress
  BEFORE INSERT OR UPDATE OF progress ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.derive_project_progress();

UPDATE public.projects p
SET progress = CASE
  WHEN counts.total_count = 0 THEN 0
  ELSE ROUND((counts.approved_count::NUMERIC / counts.total_count) * 100)::INTEGER
END
FROM (
  SELECT project_id,
         COUNT(*) AS total_count,
         COUNT(*) FILTER (WHERE status = 'Approved') AS approved_count
  FROM public.project_deliverables
  GROUP BY project_id
) counts
WHERE counts.project_id = p.id;

UPDATE public.projects p
SET progress = 0
WHERE NOT EXISTS (
  SELECT 1 FROM public.project_deliverables d WHERE d.project_id = p.id
)
AND p.progress <> 0;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverable_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverable_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_select_same_workspace ON public.profiles;
CREATE POLICY profiles_select_same_workspace
  ON public.profiles FOR SELECT
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.workspace_members own_member
      JOIN public.workspace_members target_member
        ON target_member.workspace_id = own_member.workspace_id
      WHERE own_member.user_id = auth.uid()
        AND target_member.user_id = profiles.id
    )
  );
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS workspaces_select_member ON public.workspaces;
CREATE POLICY workspaces_select_member
  ON public.workspaces FOR SELECT
  USING (public.is_workspace_member(id));

DROP POLICY IF EXISTS workspace_members_select_member ON public.workspace_members;
CREATE POLICY workspace_members_select_member
  ON public.workspace_members FOR SELECT
  USING (public.is_workspace_member(workspace_id));
DROP POLICY IF EXISTS workspace_members_insert_owner_only ON public.workspace_members;
CREATE POLICY workspace_members_insert_owner_only
  ON public.workspace_members FOR INSERT
  WITH CHECK (public.is_workspace_owner(workspace_id) AND role = 'Member');
DROP POLICY IF EXISTS workspace_members_no_role_update ON public.workspace_members;
CREATE POLICY workspace_members_no_role_update
  ON public.workspace_members FOR UPDATE USING (FALSE);
DROP POLICY IF EXISTS workspace_members_delete_owner_only ON public.workspace_members;
CREATE POLICY workspace_members_delete_owner_only
  ON public.workspace_members FOR DELETE
  USING (
    public.is_workspace_owner(workspace_id)
    AND role = 'Member'
    AND user_id <> auth.uid()
  );

DROP POLICY IF EXISTS projects_select_assigned ON public.projects;
CREATE POLICY projects_select_assigned
  ON public.projects FOR SELECT
  USING (public.can_access_project(id));
DROP POLICY IF EXISTS projects_insert_owner_only ON public.projects;
CREATE POLICY projects_insert_owner_only
  ON public.projects FOR INSERT
  WITH CHECK (public.is_workspace_owner(workspace_id));
DROP POLICY IF EXISTS projects_update_owner_only ON public.projects;
CREATE POLICY projects_update_owner_only
  ON public.projects FOR UPDATE
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));
DROP POLICY IF EXISTS projects_delete_owner_only ON public.projects;
CREATE POLICY projects_delete_owner_only
  ON public.projects FOR DELETE
  USING (public.is_workspace_owner(workspace_id));

DROP POLICY IF EXISTS project_assignments_select_project_team ON public.project_assignments;
CREATE POLICY project_assignments_select_project_team
  ON public.project_assignments FOR SELECT
  USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS project_assignments_insert_owner ON public.project_assignments;
CREATE POLICY project_assignments_insert_owner
  ON public.project_assignments FOR INSERT
  WITH CHECK (
    public.is_project_owner(project_id)
    AND EXISTS (
      SELECT 1
      FROM public.projects p
      JOIN public.workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE p.id = project_id AND wm.user_id = project_assignments.user_id
    )
  );
DROP POLICY IF EXISTS project_assignments_update_owner ON public.project_assignments;
CREATE POLICY project_assignments_update_owner
  ON public.project_assignments FOR UPDATE
  USING (public.is_project_owner(project_id))
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_assignments_delete_owner ON public.project_assignments;
CREATE POLICY project_assignments_delete_owner
  ON public.project_assignments FOR DELETE
  USING (public.is_project_owner(project_id));

DROP POLICY IF EXISTS project_milestones_select_project_team ON public.project_milestones;
CREATE POLICY project_milestones_select_project_team
  ON public.project_milestones FOR SELECT
  USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS project_milestones_insert_owner ON public.project_milestones;
CREATE POLICY project_milestones_insert_owner
  ON public.project_milestones FOR INSERT
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_milestones_update_owner ON public.project_milestones;
CREATE POLICY project_milestones_update_owner
  ON public.project_milestones FOR UPDATE
  USING (public.is_project_owner(project_id))
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_milestones_delete_owner ON public.project_milestones;
CREATE POLICY project_milestones_delete_owner
  ON public.project_milestones FOR DELETE
  USING (public.is_project_owner(project_id));

DROP POLICY IF EXISTS project_deliverables_select_project_team ON public.project_deliverables;
CREATE POLICY project_deliverables_select_project_team
  ON public.project_deliverables FOR SELECT
  USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS project_deliverables_insert_owner ON public.project_deliverables;
CREATE POLICY project_deliverables_insert_owner
  ON public.project_deliverables FOR INSERT
  WITH CHECK (
    public.is_project_owner(project_id)
    AND EXISTS (
      SELECT 1
      FROM public.project_milestones pm
      WHERE pm.id = milestone_id AND pm.project_id = project_id
    )
    AND EXISTS (
      SELECT 1
      FROM public.workspace_members wm
      JOIN public.projects p ON p.workspace_id = wm.workspace_id
      WHERE p.id = project_id AND wm.user_id = assignee_user_id
    )
  );
DROP POLICY IF EXISTS project_deliverables_update_owner_or_assignee ON public.project_deliverables;
CREATE POLICY project_deliverables_update_owner_or_assignee
  ON public.project_deliverables FOR UPDATE
  USING (
    public.is_project_owner(project_id)
    OR (assignee_user_id = auth.uid() AND public.is_project_assignee(project_id))
  )
  WITH CHECK (
    public.is_project_owner(project_id)
    OR (assignee_user_id = auth.uid() AND public.is_project_assignee(project_id))
  );
DROP POLICY IF EXISTS project_deliverables_delete_owner ON public.project_deliverables;
CREATE POLICY project_deliverables_delete_owner
  ON public.project_deliverables FOR DELETE
  USING (public.is_project_owner(project_id));

DROP POLICY IF EXISTS deliverable_submissions_select_project_team ON public.deliverable_submissions;
CREATE POLICY deliverable_submissions_select_project_team
  ON public.deliverable_submissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.project_deliverables d
      WHERE d.id = deliverable_id AND public.can_access_project(d.project_id)
    )
  );
DROP POLICY IF EXISTS deliverable_submissions_insert_submitter ON public.deliverable_submissions;
CREATE POLICY deliverable_submissions_insert_submitter
  ON public.deliverable_submissions FOR INSERT
  WITH CHECK (
    submitted_by_user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.project_deliverables d
      WHERE d.id = deliverable_id
        AND (
          public.is_project_owner(d.project_id)
          OR (d.assignee_user_id = auth.uid() AND public.is_project_assignee(d.project_id))
        )
    )
  );
DROP POLICY IF EXISTS deliverable_submissions_delete_owner ON public.deliverable_submissions;
CREATE POLICY deliverable_submissions_delete_owner
  ON public.deliverable_submissions FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.project_deliverables d
      WHERE d.id = deliverable_id AND public.is_project_owner(d.project_id)
    )
  );

DROP POLICY IF EXISTS deliverable_reviews_select_project_team ON public.deliverable_reviews;
CREATE POLICY deliverable_reviews_select_project_team
  ON public.deliverable_reviews FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.project_deliverables d
      WHERE d.id = deliverable_id AND public.can_access_project(d.project_id)
    )
  );
DROP POLICY IF EXISTS deliverable_reviews_insert_owner ON public.deliverable_reviews;
CREATE POLICY deliverable_reviews_insert_owner
  ON public.deliverable_reviews FOR INSERT
  WITH CHECK (
    reviewer_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.project_deliverables d
      WHERE d.id = deliverable_id AND public.is_project_owner(d.project_id)
    )
  );
DROP POLICY IF EXISTS project_blockers_select_project_team ON public.project_blockers;
CREATE POLICY project_blockers_select_project_team
  ON public.project_blockers FOR SELECT
  USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS project_blockers_insert_assigned_or_owner ON public.project_blockers;
CREATE POLICY project_blockers_insert_assigned_or_owner
  ON public.project_blockers FOR INSERT
  WITH CHECK (
    (
      public.is_project_owner(project_id)
      OR (
        public.is_project_assignee(project_id)
        AND reported_by_user_id = auth.uid()
        AND status = 'Open'
      )
    )
    AND (
      deliverable_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.project_deliverables d
        WHERE d.id = deliverable_id
          AND d.project_id = project_id
          AND (
            public.is_project_owner(project_id)
            OR d.assignee_user_id = auth.uid()
          )
      )
    )
  );
DROP POLICY IF EXISTS project_blockers_update_owner ON public.project_blockers;
CREATE POLICY project_blockers_update_owner
  ON public.project_blockers FOR UPDATE
  USING (public.is_project_owner(project_id))
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_blockers_delete_owner ON public.project_blockers;
CREATE POLICY project_blockers_delete_owner
  ON public.project_blockers FOR DELETE
  USING (public.is_project_owner(project_id));

DROP POLICY IF EXISTS project_files_select_project_team ON public.project_files;
CREATE POLICY project_files_select_project_team
  ON public.project_files FOR SELECT
  USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS project_files_insert_owner ON public.project_files;
CREATE POLICY project_files_insert_owner
  ON public.project_files FOR INSERT
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_files_update_owner ON public.project_files;
CREATE POLICY project_files_update_owner
  ON public.project_files FOR UPDATE
  USING (public.is_project_owner(project_id))
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_files_delete_owner ON public.project_files;
CREATE POLICY project_files_delete_owner
  ON public.project_files FOR DELETE
  USING (public.is_project_owner(project_id));

DROP POLICY IF EXISTS project_links_select_project_team ON public.project_links;
CREATE POLICY project_links_select_project_team
  ON public.project_links FOR SELECT
  USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS project_links_insert_owner ON public.project_links;
CREATE POLICY project_links_insert_owner
  ON public.project_links FOR INSERT
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_links_update_owner ON public.project_links;
CREATE POLICY project_links_update_owner
  ON public.project_links FOR UPDATE
  USING (public.is_project_owner(project_id))
  WITH CHECK (public.is_project_owner(project_id));
DROP POLICY IF EXISTS project_links_delete_owner ON public.project_links;
CREATE POLICY project_links_delete_owner
  ON public.project_links FOR DELETE
  USING (public.is_project_owner(project_id));

DROP POLICY IF EXISTS project_activity_select_owner ON public.project_activity;
CREATE POLICY project_activity_select_owner
  ON public.project_activity FOR SELECT
  USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS project_activity_insert_owner_or_assigned ON public.project_activity;
CREATE POLICY project_activity_insert_owner_or_assigned
  ON public.project_activity FOR INSERT
  WITH CHECK (
    public.is_project_owner(project_id)
    OR (
      public.is_project_assignee(project_id)
      AND actor_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "invitations_select_owner_only" ON public.invitations;
CREATE POLICY "invitations_select_owner_only"
  ON public.invitations FOR SELECT
  USING (public.is_workspace_owner(workspace_id));

DROP POLICY IF EXISTS "invitations_insert_owner_only" ON public.invitations;
CREATE POLICY "invitations_insert_owner_only"
  ON public.invitations FOR INSERT
  WITH CHECK (
    public.is_workspace_owner(workspace_id)
    AND role = 'Member'
    AND invited_by = auth.uid()
  );

DROP POLICY IF EXISTS "invitations_update_owner_only" ON public.invitations;
CREATE POLICY "invitations_update_owner_only"
  ON public.invitations FOR UPDATE
  USING (
    public.is_workspace_owner(workspace_id)
    AND status = 'Pending'
  )
  WITH CHECK (
    public.is_workspace_owner(workspace_id)
    AND status IN ('Pending', 'Revoked', 'Expired')
  );
