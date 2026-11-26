export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export type WorkspaceRole = 'Owner' | 'Member';

export type ProjectStatus =
  | 'Not started'
  | 'In progress'
  | 'In review'
  | 'Completed'
  | 'On hold';

export type InvitationStatus = 'Pending' | 'Accepted' | 'Expired' | 'Revoked';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  created_at: string;
  profile?: Profile;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  due_date: string;
  assigned_to: string | null;
  assignee_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Invitation {
  id: string;
  workspace_id: string;
  email: string;
  role: 'Member';
  invited_by: string;
  status: InvitationStatus;
  expires_at: string;
  created_at: string;
}
