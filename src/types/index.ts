export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export type WorkspaceRole = 'Owner' | 'Member';
export type MemberStatus = 'Active' | 'Deactivated';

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
  phone?: string;
  department?: string;
  job_title?: string;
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
  status?: MemberStatus;
  job_title?: string;
  invited_by?: string;
  created_at: string;
  profile?: Profile;
}

export interface ProjectAssignedMember {
  user_id: string;
  full_name: string;
  email: string;
  role: WorkspaceRole;
  assigned_at: string;
}

export interface ProjectFile {
  id: string;
  name: string;
  file_type: string;
  size_label?: string;
  url?: string;
  uploaded_at: string;
  uploaded_by: string;
}

export interface ProjectLink {
  id: string;
  title: string;
  url: string;
  category?: string;
  added_at: string;
  added_by: string;
}

export type ProjectActivityType =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'progress_updated'
  | 'team_updated'
  | 'resource_updated'
  | 'deactivated'
  | 'reactivated';

export interface ProjectActivityItem {
  id: string;
  type: ProjectActivityType;
  message: string;
  actor_name: string;
  created_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  start_date: string;
  due_date: string;
  assigned_to: string | null;
  assignee_name?: string | null;
  assigned_members: ProjectAssignedMember[];
  files: ProjectFile[];
  links: ProjectLink[];
  activity: ProjectActivityItem[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Invitation {
  id: string;
  workspace_id: string;
  email: string;
  role: 'Member';
  job_title?: string;
  invited_by: string;
  status: InvitationStatus;
  expires_at: string;
  created_at: string;
}
