-- 006_create_rls_policies.sql
-- Enforces workspace isolation, role protection, and Owner-only invitation security.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Trusted helper functions checking authenticated user's membership & role in a workspace
CREATE OR REPLACE FUNCTION public.is_workspace_member(target_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = target_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.role = 'Owner'
  );
$$;

-- PROFILES
CREATE POLICY "profiles_select_same_workspace"
  ON public.profiles FOR SELECT
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.workspace_members wm_self
      JOIN public.workspace_members wm_other
        ON wm_self.workspace_id = wm_other.workspace_id
      WHERE wm_self.user_id = auth.uid()
        AND wm_other.user_id = profiles.id
    )
  );

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- WORKSPACES
CREATE POLICY "workspaces_select_member"
  ON public.workspaces FOR SELECT
  USING (public.is_workspace_member(id));

-- WORKSPACE MEMBERS
CREATE POLICY "workspace_members_select_member"
  ON public.workspace_members FOR SELECT
  USING (public.is_workspace_member(workspace_id));

-- Only Owners can add Team Members (role cannot be escalated to Owner)
CREATE POLICY "workspace_members_insert_owner_only"
  ON public.workspace_members FOR INSERT
  WITH CHECK (
    public.is_workspace_owner(workspace_id)
    AND role = 'Member'
  );

-- Prevent any client-side role changes / self-escalation (AC-20)
CREATE POLICY "workspace_members_no_role_update"
  ON public.workspace_members FOR UPDATE
  USING (FALSE);

CREATE POLICY "workspace_members_delete_owner_only"
  ON public.workspace_members FOR DELETE
  USING (
    public.is_workspace_owner(workspace_id)
    AND role = 'Member'
    AND user_id <> auth.uid()
  );

-- PROJECTS
CREATE POLICY "projects_select_member"
  ON public.projects FOR SELECT
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "projects_insert_owner_only"
  ON public.projects FOR INSERT
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY "projects_update_owner_or_assigned_member"
  ON public.projects FOR UPDATE
  USING (
    public.is_workspace_owner(workspace_id)
    OR (
      public.is_workspace_member(workspace_id)
      AND assigned_to = auth.uid()
    )
  )
  WITH CHECK (
    public.is_workspace_owner(workspace_id)
    OR (
      public.is_workspace_member(workspace_id)
      AND assigned_to = auth.uid()
    )
  );

CREATE POLICY "projects_delete_owner_only"
  ON public.projects FOR DELETE
  USING (public.is_workspace_owner(workspace_id));

-- Enforce column-level restriction when an assigned Team Member updates a project (AC-08)
CREATE OR REPLACE FUNCTION public.enforce_member_project_update_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_workspace_owner(OLD.workspace_id) THEN
    IF NEW.id <> OLD.id
       OR NEW.workspace_id <> OLD.workspace_id
       OR NEW.name <> OLD.name
       OR NEW.client_name <> OLD.client_name
       OR NEW.due_date <> OLD.due_date
       OR NEW.created_at <> OLD.created_at
       OR NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
      RAISE EXCEPTION 'Team Members can only update status, progress, and description on assigned projects';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_member_project_update ON public.projects;
CREATE TRIGGER trg_enforce_member_project_update
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_member_project_update_columns();

-- INVITATIONS (Owner-only across SELECT, INSERT, UPDATE; Team Members denied at DB layer)
CREATE POLICY "invitations_select_owner_only"
  ON public.invitations FOR SELECT
  USING (public.is_workspace_owner(workspace_id));

CREATE POLICY "invitations_insert_owner_only"
  ON public.invitations FOR INSERT
  WITH CHECK (
    public.is_workspace_owner(workspace_id)
    AND role = 'Member'
    AND invited_by = auth.uid()
  );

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
