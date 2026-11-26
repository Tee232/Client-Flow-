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
