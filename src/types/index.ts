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

export type ProjectHealth = 'On Track' | 'At Risk' | 'Delayed';

export type MilestoneStatus = 'Not started' | 'In progress' | 'Completed';

export type DeliverableStatus =
  | 'Not started'
  | 'In progress'
  | 'Submitted'
  | 'Approved'
  | 'Revision requested';

export type DeliverableSubmissionType = 'file' | 'link';

export type DeliverableReviewDecision = 'Approved' | 'Revision requested';

export type InvitationStatus = 'Pending' | 'Accepted' | 'Expired' | 'Revoked';
export type DatabaseRole = 'owner' | 'member';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role?: DatabaseRole;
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
  | 'reactivated'
  | 'milestone_created'
  | 'milestone_updated'
  | 'milestone_deleted'
  | 'deliverable_created'
  | 'deliverable_updated'
  | 'deliverable_assigned'
  | 'deliverable_status_updated'
  | 'deliverable_submitted'
  | 'deliverable_approved'
  | 'deliverable_revision_requested'
  | 'review_comment'
  | 'blocker_reported'
  | 'blocker_resolved';

export interface ProjectActivityItem {
  id: string;
  type: ProjectActivityType;
  message: string;
  actor_name: string;
  created_at: string;
}

export interface ProjectMilestone {
  id: string;
  project_id: string;
  name: string;
  description: string;
  target_date: string;
  status: MilestoneStatus;
  created_at: string;
  updated_at: string;
}

export interface DeliverableSubmission {
  id: string;
  deliverable_id: string;
  type: DeliverableSubmissionType;
  name: string;
  url?: string;
  note?: string;
  submitted_by_user_id: string;
  submitted_by_name: string;
  submitted_at: string;
}

export interface DeliverableReviewRecord {
  id: string;
  deliverable_id: string;
  decision: DeliverableReviewDecision;
  comment: string;
  reviewer_user_id: string;
  reviewer_name: string;
  created_at: string;
}

export interface ProjectDeliverable {
  id: string;
  project_id: string;
  milestone_id: string;
  title: string;
  description: string;
  assignee_user_id: string;
  assignee_name: string;
  due_date?: string;
  status: DeliverableStatus;
  submissions: DeliverableSubmission[];
  review_history: DeliverableReviewRecord[];
  latest_submission?: DeliverableSubmission | null;
  latest_review?: DeliverableReviewRecord | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectMemberProgress {
  user_id: string;
  full_name: string;
  assigned_deliverables: number;
  approved_deliverables: number;
  progress: number;
}

export type ProjectBlockerStatus = 'Open' | 'Resolved';

export interface ProjectBlocker {
  id: string;
  project_id: string;
  deliverable_id?: string;
  title: string;
  description: string;
  reported_by_user_id: string;
  reported_by_name: string;
  status: ProjectBlockerStatus;
  created_at: string;
  resolved_at?: string;
  resolved_by_name?: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number; // auto-calculated from approved deliverables (overall)
  health: ProjectHealth;
  start_date: string;
  due_date: string;
  assigned_to: string | null;
  assignee_name?: string | null;
  assigned_members: ProjectAssignedMember[];
  milestones: ProjectMilestone[];
  deliverables: ProjectDeliverable[];
  member_progress: ProjectMemberProgress[];
  blockers: ProjectBlocker[];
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
