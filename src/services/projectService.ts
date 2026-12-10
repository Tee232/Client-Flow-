import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type {
  DeliverableReviewDecision,
  DeliverableReviewRecord,
  DeliverableStatus,
  DeliverableSubmission,
  DeliverableSubmissionType,
  MilestoneStatus,
  Profile,
  Project,
  ProjectActivityItem,
  ProjectActivityType,
  ProjectAssignedMember,
  ProjectDeliverable,
  ProjectFile,
  ProjectHealth,
  ProjectLink,
  ProjectMemberProgress,
  ProjectBlocker,
  ProjectMilestone,
  ProjectStatus,
  WorkspaceMember,
  WorkspaceRole,
} from '../types';

const PREVIEW_PROJECTS_KEY = 'clientflow-preview-projects';
const PREVIEW_MEMBERS_KEY = 'clientflow-preview-members';
const UPCOMING_WINDOW_DAYS = 14;

export interface DashboardSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  upcomingDeadlinesCount: number;
  overdueCount: number;
  inProgressCount: number;
  inReviewCount: number;
  notStartedCount: number;
  onHoldCount: number;
  averageCompletion: number;
  recentProjects: Project[];
  upcomingDeadlines: Project[];
}

export interface CreateProjectInput {
  workspaceId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  start_date?: string;
  due_date: string;
  assigned_to: string | null;
  assigned_member_ids?: string[];
}

export interface UpdateProjectInput {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  name?: string;
  client_name?: string;
  description?: string;
  status?: ProjectStatus;
  progress?: number;
  start_date?: string;
  due_date?: string;
  assigned_to?: string | null;
  assigned_member_ids?: string[];
  is_active?: boolean;
}

export interface AddProjectFileInput {
  workspaceId: string;
  projectId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  name: string;
  file_type: string;
  size_label?: string;
  url?: string;
}

export interface UpdateProjectFileInput {
  workspaceId: string;
  projectId: string;
  fileId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  name: string;
  file_type: string;
  size_label?: string;
  url?: string;
}

export interface AddProjectLinkInput {
  workspaceId: string;
  projectId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  title: string;
  url: string;
  category?: string;
}

export interface UpdateProjectLinkInput {
  workspaceId: string;
  projectId: string;
  linkId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  title: string;
  url: string;
  category?: string;
}

export interface CreateMilestoneInput {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  name: string;
  description: string;
  target_date: string;
  status?: MilestoneStatus;
}

export interface UpdateMilestoneInput {
  workspaceId: string;
  projectId: string;
  milestoneId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  name?: string;
  description?: string;
  target_date?: string;
  status?: MilestoneStatus;
}

export interface DeleteMilestoneInput {
  workspaceId: string;
  projectId: string;
  milestoneId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
}

export interface CreateDeliverableInput {
  workspaceId: string;
  projectId: string;
  milestoneId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  title: string;
  description: string;
  assignee_user_id: string;
  due_date?: string;
}

export interface UpdateDeliverableInput {
  workspaceId: string;
  projectId: string;
  deliverableId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  milestoneId?: string;
  title?: string;
  description?: string;
  assignee_user_id?: string;
  due_date?: string;
}

export interface UpdateDeliverableStatusInput {
  workspaceId: string;
  projectId: string;
  deliverableId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  status: DeliverableStatus;
}

export interface SubmitDeliverableInput {
  workspaceId: string;
  projectId: string;
  deliverableId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  submissionType: DeliverableSubmissionType;
  name: string;
  url?: string;
  note?: string;
}

export interface ReviewDeliverableInput {
  workspaceId: string;
  projectId: string;
  deliverableId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  decision: DeliverableReviewDecision;
  comment: string;
}

export interface CreateProjectBlockerInput {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  title: string;
  description: string;
  deliverableId?: string;
}

export interface ResolveProjectBlockerInput {
  workspaceId: string;
  projectId: string;
  blockerId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName: string;
}

export interface WorkspaceAssignee {
  id: string;
  full_name: string;
  email: string;
  role: WorkspaceRole;
  job_title?: string;
}

export class ProjectError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProjectError';
  }
}

const PREVIEW_ASSIGNEES: WorkspaceAssignee[] = [
  {
    id: '00000000-0000-0000-0000-000000000101',
    full_name: 'Alex Morgan',
    email: 'owner@clientflow.studio',
    role: 'Owner',
    job_title: 'Creative Director',
  },
  {
    id: '00000000-0000-0000-0000-000000000102',
    full_name: 'Jordan Lee',
    email: 'member@clientflow.studio',
    role: 'Member',
    job_title: 'Brand Designer',
  },
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createActivity(
  type: ProjectActivityType,
  message: string,
  actorName: string,
  createdAt = new Date().toISOString()
): ProjectActivityItem {
  return {
    id: createId('act'),
    type,
    message,
    actor_name: actorName,
    created_at: createdAt,
  };
}

function getPreviewSeedProjects(): Project[] {
  const seed = getPreviewSeedProjectsRaw();
  return seed.map((p) => normalizeProject(p));
}

function getPreviewSeedProjectsRaw(): Array<Partial<Project> & Pick<Project, 'id' | 'workspace_id' | 'name' | 'client_name' | 'status' | 'progress' | 'due_date' | 'created_at' | 'updated_at'>> {
  const now = new Date();
  const offsetIsoDate = (daysFromNow: number): string => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysFromNow);
    return d.toISOString().slice(0, 10);
  };

  return [
    {
      id: '10000000-0000-0000-0000-000000000001',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Brand Identity Refresh',
      client_name: 'Northstar Goods',
      description: 'Complete brand guidelines, typography refresh, and packaging templates.',
      status: 'In progress',
      progress: 65,
      start_date: offsetIsoDate(-18),
      due_date: offsetIsoDate(4),
      assigned_to: '00000000-0000-0000-0000-000000000102',
      assignee_name: 'Jordan Lee',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000102',
          full_name: 'Jordan Lee',
          email: 'member@clientflow.studio',
          role: 'Member',
          assigned_at: '2026-11-01T09:05:00.000Z',
        },
        {
          user_id: '00000000-0000-0000-0000-000000000101',
          full_name: 'Alex Morgan',
          email: 'owner@clientflow.studio',
          role: 'Owner',
          assigned_at: '2026-11-02T10:15:00.000Z',
        },
      ],
      files: [
        {
          id: 'file-1',
          name: 'Northstar-Brand-Guidelines-v2.pdf',
          file_type: 'PDF',
          size_label: '4.2 MB',
          url: 'https://example.com/files/Northstar-Brand-Guidelines-v2.pdf',
          uploaded_at: '2026-11-18T11:20:00.000Z',
          uploaded_by: 'Alex Morgan',
        },
        {
          id: 'file-2',
          name: 'Packaging-Dielines-Kit.zip',
          file_type: 'ZIP',
          size_label: '12.8 MB',
          uploaded_at: '2026-11-22T15:10:00.000Z',
          uploaded_by: 'Jordan Lee',
        },
      ],
      links: [
        {
          id: 'link-1',
          title: 'Figma Brand Library',
          url: 'https://www.figma.com',
          category: 'Design',
          added_at: '2026-11-05T14:00:00.000Z',
          added_by: 'Alex Morgan',
        },
        {
          id: 'link-2',
          title: 'Client Creative Brief',
          url: 'https://docs.google.com',
          category: 'Brief',
          added_at: '2026-11-01T09:30:00.000Z',
          added_by: 'Alex Morgan',
        },
      ],
      milestones: [
        {
          id: 'ms-1001',
          project_id: '10000000-0000-0000-0000-000000000001',
          name: 'Creative direction',
          description: 'Confirm visual direction and core identity concepts.',
          target_date: offsetIsoDate(-3),
          status: 'Completed',
          created_at: '2026-11-01T09:00:00.000Z',
          updated_at: '2026-11-12T15:30:00.000Z',
        },
        {
          id: 'ms-1002',
          project_id: '10000000-0000-0000-0000-000000000001',
          name: 'Brand production',
          description: 'Finalize the identity system and packaging deliverables.',
          target_date: offsetIsoDate(3),
          status: 'In progress',
          created_at: '2026-11-13T10:00:00.000Z',
          updated_at: '2026-11-25T14:30:00.000Z',
        },
      ],
      deliverables: [
        {
          id: 'del-1001',
          project_id: '10000000-0000-0000-0000-000000000001',
          milestone_id: 'ms-1001',
          title: 'Logo concept refinements',
          description: 'Refine the approved logo direction with final spacing and color variants.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(-5),
          status: 'Approved',
          submissions: [],
          review_history: [],
          latest_submission: null,
          latest_review: null,
          created_at: '2026-11-04T09:30:00.000Z',
          updated_at: '2026-11-12T16:00:00.000Z',
        },
        {
          id: 'del-1002',
          project_id: '10000000-0000-0000-0000-000000000001',
          milestone_id: 'ms-1002',
          title: 'Brand guidelines handoff',
          description: 'Prepare the client-ready guidelines with usage examples.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(2),
          status: 'Submitted',
          submissions: [
            {
              id: 'sub-1001',
              deliverable_id: 'del-1002',
              type: 'link',
              name: 'Brand guidelines review link',
              url: 'https://www.figma.com',
              note: 'Final spacing, typography, and color rules are included.',
              submitted_by_user_id: '00000000-0000-0000-0000-000000000102',
              submitted_by_name: 'Jordan Lee',
              submitted_at: '2026-11-25T14:30:00.000Z',
            },
          ],
          review_history: [],
          latest_submission: {
            id: 'sub-1001',
            deliverable_id: 'del-1002',
            type: 'link',
            name: 'Brand guidelines review link',
            url: 'https://www.figma.com',
            note: 'Final spacing, typography, and color rules are included.',
            submitted_by_user_id: '00000000-0000-0000-0000-000000000102',
            submitted_by_name: 'Jordan Lee',
            submitted_at: '2026-11-25T14:30:00.000Z',
          },
          latest_review: null,
          created_at: '2026-11-13T10:15:00.000Z',
          updated_at: '2026-11-25T14:30:00.000Z',
        },
        {
          id: 'del-1003',
          project_id: '10000000-0000-0000-0000-000000000001',
          milestone_id: 'ms-1002',
          title: 'Packaging template kit',
          description: 'Adapt approved identity assets across primary packaging templates.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(4),
          status: 'Revision requested',
          submissions: [],
          review_history: [
            {
              id: 'rev-1001',
              deliverable_id: 'del-1003',
              decision: 'Revision requested',
              comment: 'Please swap in the approved production dimensions and confirm the label hierarchy before resubmission.',
              reviewer_user_id: '00000000-0000-0000-0000-000000000101',
              reviewer_name: 'Alex Morgan',
              created_at: '2026-11-24T10:10:00.000Z',
            },
          ],
          latest_submission: null,
          latest_review: {
            id: 'rev-1001',
            deliverable_id: 'del-1003',
            decision: 'Revision requested',
            comment: 'Please swap in the approved production dimensions and confirm the label hierarchy before resubmission.',
            reviewer_user_id: '00000000-0000-0000-0000-000000000101',
            reviewer_name: 'Alex Morgan',
            created_at: '2026-11-24T10:10:00.000Z',
          },
          created_at: '2026-11-18T11:00:00.000Z',
          updated_at: '2026-11-24T09:20:00.000Z',
        },
      ],
      activity: [
        {
          id: 'act-1',
          type: 'progress_updated',
          message: 'Updated project progress from 50% to 65%',
          actor_name: 'Jordan Lee',
          created_at: '2026-11-25T14:30:00.000Z',
        },
        {
          id: 'act-2',
          type: 'resource_updated',
          message: 'Uploaded Packaging-Dielines-Kit.zip',
          actor_name: 'Jordan Lee',
          created_at: '2026-11-22T15:10:00.000Z',
        },
        {
          id: 'act-3',
          type: 'team_updated',
          message: 'Assigned Jordan Lee and Alex Morgan to project',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-02T10:15:00.000Z',
        },
        {
          id: 'act-4',
          type: 'created',
          message: 'Created project Brand Identity Refresh for Northstar Goods',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-01T09:00:00.000Z',
        },
      ],
      blockers: [
        {
          id: 'blk-1001',
          project_id: '10000000-0000-0000-0000-000000000001',
          deliverable_id: 'del-1003',
          title: 'Packaging template content pending',
          description: 'Northstar product dimensions and final ingredient copy are still needed before the packaging template kit can be completed.',
          reported_by_user_id: '00000000-0000-0000-0000-000000000102',
          reported_by_name: 'Jordan Lee',
          status: 'Open',
          created_at: '2026-11-26T09:20:00.000Z',
        },
      ],
      is_active: true,
      created_at: '2026-11-01T09:00:00.000Z',
      updated_at: '2026-11-25T14:30:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000002',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Autumn Campaign Microsite',
      client_name: 'Verge Studio',
      description: 'Interactive seasonal landing page and responsive asset kit.',
      status: 'In review',
      progress: 90,
      start_date: offsetIsoDate(-25),
      due_date: offsetIsoDate(9),
      assigned_to: '00000000-0000-0000-0000-000000000102',
      assignee_name: 'Jordan Lee',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000102',
          full_name: 'Jordan Lee',
          email: 'member@clientflow.studio',
          role: 'Member',
          assigned_at: '2026-10-22T11:05:00.000Z',
        },
      ],
      files: [
        {
          id: 'file-3',
          name: 'QA-Checklist-Autumn-Site.pdf',
          file_type: 'PDF',
          size_label: '1.1 MB',
          uploaded_at: '2026-11-23T09:15:00.000Z',
          uploaded_by: 'Jordan Lee',
        },
      ],
      links: [
        {
          id: 'link-3',
          title: 'Staging Preview URL',
          url: 'https://vercel.com',
          category: 'Staging',
          added_at: '2026-11-24T16:00:00.000Z',
          added_by: 'Jordan Lee',
        },
      ],
      milestones: [
        {
          id: 'ms-2001',
          project_id: '10000000-0000-0000-0000-000000000002',
          name: 'Build and integration',
          description: 'Complete responsive implementation and campaign interactions.',
          target_date: offsetIsoDate(5),
          status: 'Completed',
          created_at: '2026-10-22T11:00:00.000Z',
          updated_at: '2026-11-20T10:00:00.000Z',
        },
        {
          id: 'ms-2002',
          project_id: '10000000-0000-0000-0000-000000000002',
          name: 'Final quality review',
          description: 'Complete stakeholder review, QA, and final handoff.',
          target_date: offsetIsoDate(8),
          status: 'In progress',
          created_at: '2026-11-21T09:00:00.000Z',
          updated_at: '2026-11-24T16:15:00.000Z',
        },
      ],
      deliverables: [
        {
          id: 'del-2001',
          project_id: '10000000-0000-0000-0000-000000000002',
          milestone_id: 'ms-2001',
          title: 'Responsive microsite build',
          description: 'Implement the approved desktop and mobile campaign experience.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(3),
          status: 'Approved',
          submissions: [],
          review_history: [],
          latest_submission: null,
          latest_review: null,
          created_at: '2026-10-23T09:00:00.000Z',
          updated_at: '2026-11-20T10:30:00.000Z',
        },
        {
          id: 'del-2002',
          project_id: '10000000-0000-0000-0000-000000000002',
          milestone_id: 'ms-2002',
          title: 'QA and launch checklist',
          description: 'Validate links, tracking, accessibility, and launch readiness.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(7),
          status: 'Submitted',
          submissions: [
            {
              id: 'sub-2001',
              deliverable_id: 'del-2002',
              type: 'file',
              name: 'QA-Checklist-Autumn-Site.pdf',
              note: 'Launch checklist completed across desktop and mobile.',
              submitted_by_user_id: '00000000-0000-0000-0000-000000000102',
              submitted_by_name: 'Jordan Lee',
              submitted_at: '2026-11-24T16:00:00.000Z',
            },
          ],
          review_history: [],
          latest_submission: {
            id: 'sub-2001',
            deliverable_id: 'del-2002',
            type: 'file',
            name: 'QA-Checklist-Autumn-Site.pdf',
            note: 'Launch checklist completed across desktop and mobile.',
            submitted_by_user_id: '00000000-0000-0000-0000-000000000102',
            submitted_by_name: 'Jordan Lee',
            submitted_at: '2026-11-24T16:00:00.000Z',
          },
          latest_review: null,
          created_at: '2026-11-21T09:15:00.000Z',
          updated_at: '2026-11-24T16:00:00.000Z',
        },
        {
          id: 'del-2003',
          project_id: '10000000-0000-0000-0000-000000000002',
          milestone_id: 'ms-2002',
          title: 'Campaign social asset pack',
          description: 'Prepare the final set of campaign crops and platform-ready exports.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(12),
          status: 'Not started',
          submissions: [],
          review_history: [],
          latest_submission: null,
          latest_review: null,
          created_at: '2026-11-22T09:30:00.000Z',
          updated_at: '2026-11-22T09:30:00.000Z',
        },
        {
          id: 'del-2004',
          project_id: '10000000-0000-0000-0000-000000000002',
          milestone_id: 'ms-2002',
          title: 'Analytics and accessibility checks',
          description: 'Verify campaign tracking and complete keyboard and contrast checks.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(6),
          status: 'In progress',
          submissions: [],
          review_history: [],
          latest_submission: null,
          latest_review: null,
          created_at: '2026-11-23T09:30:00.000Z',
          updated_at: '2026-11-25T13:45:00.000Z',
        },
      ],
      activity: [
        {
          id: 'act-5',
          type: 'status_changed',
          message: 'Moved status from In progress to In review',
          actor_name: 'Jordan Lee',
          created_at: '2026-11-24T16:15:00.000Z',
        },
        {
          id: 'act-6',
          type: 'created',
          message: 'Created project Autumn Campaign Microsite for Verge Studio',
          actor_name: 'Alex Morgan',
          created_at: '2026-10-22T11:00:00.000Z',
        },
      ],
      is_active: true,
      created_at: '2026-10-22T11:00:00.000Z',
      updated_at: '2026-11-24T16:15:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000003',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Packaging Design System',
      client_name: 'Kora Botanicals',
      description: 'Retail box dielines and sustainable print specification.',
      status: 'Completed',
      progress: 100,
      start_date: offsetIsoDate(-45),
      due_date: offsetIsoDate(-5),
      assigned_to: '00000000-0000-0000-0000-000000000101',
      assignee_name: 'Alex Morgan',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000101',
          full_name: 'Alex Morgan',
          email: 'owner@clientflow.studio',
          role: 'Owner',
          assigned_at: '2026-10-05T08:30:00.000Z',
        },
        {
          user_id: '00000000-0000-0000-0000-000000000102',
          full_name: 'Jordan Lee',
          email: 'member@clientflow.studio',
          role: 'Member',
          assigned_at: '2026-10-06T09:00:00.000Z',
        },
      ],
      files: [],
      links: [],
      milestones: [
        {
          id: 'ms-3001',
          project_id: '10000000-0000-0000-0000-000000000003',
          name: 'Packaging system',
          description: 'Complete validated dielines and production specifications.',
          target_date: offsetIsoDate(-8),
          status: 'Completed',
          created_at: '2026-10-05T08:30:00.000Z',
          updated_at: '2026-11-18T10:00:00.000Z',
        },
      ],
      deliverables: [
        {
          id: 'del-3001',
          project_id: '10000000-0000-0000-0000-000000000003',
          milestone_id: 'ms-3001',
          title: 'Final dielines and print specification',
          description: 'Package the approved dielines and sustainable print specifications.',
          assignee_user_id: '00000000-0000-0000-0000-000000000102',
          assignee_name: 'Jordan Lee',
          due_date: offsetIsoDate(-10),
          status: 'Approved',
          submissions: [],
          review_history: [],
          latest_submission: null,
          latest_review: null,
          created_at: '2026-10-08T09:00:00.000Z',
          updated_at: '2026-11-18T10:30:00.000Z',
        },
      ],
      activity: [
        {
          id: 'act-7',
          type: 'status_changed',
          message: 'Marked project as Completed (100%)',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-20T10:00:00.000Z',
        },
        {
          id: 'act-8',
          type: 'created',
          message: 'Created project Packaging Design System for Kora Botanicals',
          actor_name: 'Alex Morgan',
          created_at: '2026-10-05T08:30:00.000Z',
        },
      ],
      is_active: true,
      created_at: '2026-10-05T08:30:00.000Z',
      updated_at: '2026-11-20T10:00:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000004',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Q1 Product Launch Deck',
      client_name: 'Lumen Health',
      description: 'Executive pitch narrative, visual charts, and social teaser graphics.',
      status: 'Not started',
      progress: 0,
      start_date: offsetIsoDate(2),
      due_date: offsetIsoDate(21),
      assigned_to: null,
      assignee_name: null,
      assigned_members: [],
      files: [],
      links: [],
      activity: [
        {
          id: 'act-9',
          type: 'created',
          message: 'Created project Q1 Product Launch Deck for Lumen Health',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-18T12:00:00.000Z',
        },
      ],
      is_active: true,
      created_at: '2026-11-18T12:00:00.000Z',
      updated_at: '2026-11-22T09:45:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000005',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Design System Audit',
      client_name: 'Studio Meridian',
      description: 'Component accessibility review, typography tokens, and Figma library sync.',
      status: 'In progress',
      progress: 35,
      start_date: offsetIsoDate(-6),
      due_date: offsetIsoDate(11),
      assigned_to: '00000000-0000-0000-0000-000000000101',
      assignee_name: 'Alex Morgan',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000101',
          full_name: 'Alex Morgan',
          email: 'owner@clientflow.studio',
          role: 'Owner',
          assigned_at: '2026-11-10T10:00:00.000Z',
        },
      ],
      files: [],
      links: [],
      activity: [
        {
          id: 'act-10',
          type: 'created',
          message: 'Created project Design System Audit for Studio Meridian',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-10T10:00:00.000Z',
        },
      ],
      is_active: true,
      created_at: '2026-11-10T10:00:00.000Z',
      updated_at: '2026-11-23T11:20:00.000Z',
    },
  ];
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function normalizeMilestoneStatus(value: unknown): MilestoneStatus {
  return value === 'In progress' || value === 'Completed' || value === 'Not started'
    ? value
    : 'Not started';
}

function normalizeDeliverableStatus(value: unknown): DeliverableStatus {
  return value === 'In progress' ||
    value === 'Submitted' ||
    value === 'Approved' ||
    value === 'Revision requested' ||
    value === 'Not started'
    ? value
    : 'Not started';
}

function isPastDate(dateStr: string, today = new Date()): boolean {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  const t = new Date(today);
  t.setHours(0, 0, 0, 0);
  return date < t;
}

function isWithinDays(dateStr: string, days: number, today = new Date()): boolean {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + days);
  return date >= start && date <= end;
}

function computeMemberProgress(deliverables: ProjectDeliverable[], assignedMembers: ProjectAssignedMember[]): ProjectMemberProgress[] {
  const membersById = new Map<string, ProjectMemberProgress>();
  for (const member of assignedMembers) {
    membersById.set(member.user_id, {
      user_id: member.user_id,
      full_name: member.full_name,
      assigned_deliverables: 0,
      approved_deliverables: 0,
      progress: 0,
    });
  }
  for (const d of deliverables) {
    const current = membersById.get(d.assignee_user_id) ?? {
      user_id: d.assignee_user_id,
      full_name: d.assignee_name,
      assigned_deliverables: 0,
      approved_deliverables: 0,
      progress: 0,
    };
    current.assigned_deliverables += 1;
    if (d.status === 'Approved') current.approved_deliverables += 1;
    membersById.set(d.assignee_user_id, current);
  }
  return Array.from(membersById.values()).map((m) => ({
    ...m,
    progress: m.assigned_deliverables > 0 ? Math.round((m.approved_deliverables / m.assigned_deliverables) * 100) : 0,
  }));
}

function computeProjectProgress(deliverables: ProjectDeliverable[]): number {
  if (deliverables.length === 0) return 0;
  const approved = deliverables.filter((d) => d.status === 'Approved').length;
  return Math.round((approved / deliverables.length) * 100);
}

function computeProjectHealth(project: Pick<Project, 'due_date' | 'progress' | 'milestones' | 'deliverables'>): ProjectHealth {
  const overdueMilestone = project.milestones.some((m) => m.status !== 'Completed' && isPastDate(m.target_date));
  const overdueDeliverable = project.deliverables.some((d) => d.status !== 'Approved' && d.due_date && isPastDate(d.due_date));
  const projectOverdue = project.progress < 100 && isPastDate(project.due_date);
  if (projectOverdue || overdueMilestone || overdueDeliverable) return 'Delayed';

  const approachingMilestone = project.milestones.some((m) =>
    m.status !== 'Completed'
    && isWithinDays(m.target_date, 3)
  );
  const approachingDeliverable = project.deliverables.some((d) =>
    d.status !== 'Approved'
    && d.due_date
    && isWithinDays(d.due_date, 3)
  );
  const hasReviewWork = project.deliverables.some((d) =>
    d.status === 'Submitted' || d.status === 'Revision requested'
  );
  if (approachingMilestone || approachingDeliverable || hasReviewWork) return 'At Risk';
  return 'On Track';
}

function normalizeMilestone(raw: Partial<ProjectMilestone> & { id?: string; name?: string }, projectId: string, fallbackDate: string): ProjectMilestone {
  return {
    id: asString(raw.id, createId('ms')),
    project_id: projectId,
    name: asString(raw.name, 'Untitled milestone').trim() || 'Untitled milestone',
    description: asString(raw.description),
    target_date: asString(raw.target_date, fallbackDate),
    status: normalizeMilestoneStatus(raw.status),
    created_at: asString(raw.created_at, fallbackDate),
    updated_at: asString(raw.updated_at, asString(raw.created_at, fallbackDate)),
  };
}

function normalizeSubmission(raw: Partial<DeliverableSubmission> & { id?: string }, deliverableId: string, fallbackDate: string): DeliverableSubmission {
  const type: DeliverableSubmissionType = raw.type === 'file' ? 'file' : 'link';
  return {
    id: asString(raw.id, createId('sub')),
    deliverable_id: deliverableId,
    type,
    name: asString(raw.name, type === 'file' ? 'File submission' : 'Link submission'),
    url: raw.url ? asString(raw.url) : undefined,
    note: raw.note ? asString(raw.note) : undefined,
    submitted_by_user_id: asString(raw.submitted_by_user_id, ''),
    submitted_by_name: asString(raw.submitted_by_name, 'Team Member'),
    submitted_at: asString(raw.submitted_at, fallbackDate),
  };
}

function normalizeReview(raw: Partial<DeliverableReviewRecord> & { id?: string }, deliverableId: string, fallbackDate: string): DeliverableReviewRecord {
  const decision: DeliverableReviewDecision = raw.decision === 'Approved' ? 'Approved' : 'Revision requested';
  return {
    id: asString(raw.id, createId('rev')),
    deliverable_id: deliverableId,
    decision,
    comment: asString(raw.comment),
    reviewer_user_id: asString(raw.reviewer_user_id, ''),
    reviewer_name: asString(raw.reviewer_name, 'Workspace Owner'),
    created_at: asString(raw.created_at, fallbackDate),
  };
}

function normalizeDeliverable(
  raw: Partial<ProjectDeliverable> & { id?: string; title?: string },
  project: Pick<Project, 'id' | 'due_date' | 'assigned_members'>,
  milestoneIds: Set<string>,
  fallbackDate: string
): ProjectDeliverable {
  const id = asString(raw.id, createId('del'));
  const milestoneId = asString(raw.milestone_id);
  const resolvedMilestoneId = milestoneIds.has(milestoneId) ? milestoneId : (Array.from(milestoneIds)[0] ?? '');
  const assigneeFromProject = project.assigned_members.find((m) => m.user_id === raw.assignee_user_id);
  const submissions = Array.isArray(raw.submissions)
    ? (raw.submissions as Partial<DeliverableSubmission>[]).map((s) => normalizeSubmission(s, id, fallbackDate))
    : [];
  const reviewHistory = Array.isArray(raw.review_history)
    ? (raw.review_history as Partial<DeliverableReviewRecord>[]).map((r) => normalizeReview(r, id, fallbackDate))
    : [];
  const latestSubmission = raw.latest_submission
    ? normalizeSubmission(raw.latest_submission as Partial<DeliverableSubmission>, id, fallbackDate)
    : (submissions[0] ?? null);
  const latestReview = raw.latest_review
    ? normalizeReview(raw.latest_review as Partial<DeliverableReviewRecord>, id, fallbackDate)
    : (reviewHistory[0] ?? null);
  return {
    id,
    project_id: project.id,
    milestone_id: resolvedMilestoneId,
    title: asString(raw.title, 'Untitled deliverable').trim() || 'Untitled deliverable',
    description: asString(raw.description),
    assignee_user_id: asString(raw.assignee_user_id, assigneeFromProject?.user_id ?? project.assigned_members[0]?.user_id ?? ''),
    assignee_name: asString(raw.assignee_name, assigneeFromProject?.full_name ?? project.assigned_members[0]?.full_name ?? 'Unassigned'),
    due_date: raw.due_date ? asString(raw.due_date) : undefined,
    status: normalizeDeliverableStatus(raw.status),
    submissions,
    review_history: reviewHistory,
    latest_submission: latestSubmission,
    latest_review: latestReview,
    created_at: asString(raw.created_at, fallbackDate),
    updated_at: asString(raw.updated_at, asString(raw.created_at, fallbackDate)),
  };
}

function getPreviewAssigneeCatalog(): WorkspaceAssignee[] {
  try {
    const raw = localStorage.getItem(PREVIEW_MEMBERS_KEY);
    if (raw) {
      const members = JSON.parse(raw) as WorkspaceMember[];
      const mapped = members
        .filter((m) => m.profile)
        .map((m) => ({
          id: m.user_id,
          full_name: m.profile!.full_name,
          email: m.profile!.email,
          role: m.role,
          job_title: m.job_title,
        }));
      if (mapped.length > 0) return mapped;
    }
  } catch {
    // fallback to seed assignees
  }
  return PREVIEW_ASSIGNEES;
}

function normalizeProject(raw: Partial<Project> & Pick<Project, 'id' | 'workspace_id' | 'name' | 'client_name' | 'status' | 'progress' | 'due_date' | 'created_at' | 'updated_at'>): Project {
  const catalog = getPreviewAssigneeCatalog();

  let assignedMembers: ProjectAssignedMember[] = Array.isArray(raw.assigned_members)
    ? raw.assigned_members
    : [];

  if (assignedMembers.length === 0 && raw.assigned_to) {
    const match = catalog.find((a) => a.id === raw.assigned_to);
    assignedMembers = [
      {
        user_id: raw.assigned_to,
        full_name: raw.assignee_name ?? match?.full_name ?? 'Workspace Member',
        email: match?.email ?? 'member@clientflow.studio',
        role: match?.role ?? 'Member',
        assigned_at: raw.created_at,
      },
    ];
  }

  const base: Project = {
    id: raw.id,
    workspace_id: raw.workspace_id,
    name: raw.name,
    client_name: raw.client_name,
    description: raw.description ?? '',
    status: raw.status,
    progress: clampProgress(raw.progress),
    health: (raw.health === 'At Risk' || raw.health === 'Delayed' || raw.health === 'On Track') ? raw.health : 'On Track',
    start_date: raw.start_date ?? raw.created_at.slice(0, 10),
    due_date: raw.due_date,
    assigned_to: assignedMembers[0]?.user_id ?? raw.assigned_to ?? null,
    assignee_name: assignedMembers[0]?.full_name ?? raw.assignee_name ?? null,
    assigned_members: assignedMembers,
    milestones: [],
    deliverables: [],
    member_progress: [],
    blockers: Array.isArray((raw as Partial<Project>).blockers) ? ((raw as Partial<Project>).blockers as ProjectBlocker[]).map((b) => ({
      id: asString((b as any).id, createId('blk')),
      project_id: raw.id,
      deliverable_id: (b as any).deliverable_id ? asString((b as any).deliverable_id) : undefined,
      title: asString((b as any).title, 'Untitled blocker'),
      description: asString((b as any).description),
      reported_by_user_id: asString((b as any).reported_by_user_id),
      reported_by_name: asString((b as any).reported_by_name, 'Team Member'),
      status: (b as any).status === 'Resolved' ? 'Resolved' : 'Open',
      created_at: asString((b as any).created_at, raw.created_at),
      resolved_at: (b as any).resolved_at ? asString((b as any).resolved_at) : undefined,
      resolved_by_name: (b as any).resolved_by_name ? asString((b as any).resolved_by_name) : undefined,
    })) : [],
    files: Array.isArray(raw.files) ? raw.files : [],
    links: Array.isArray(raw.links) ? raw.links : [],
    activity: Array.isArray(raw.activity) ? raw.activity : [],
    is_active: raw.is_active !== false,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };

  const milestones = Array.isArray((raw as Partial<Project>).milestones)
    ? ((raw as Partial<Project>).milestones as Partial<ProjectMilestone>[])
        .map((m) => normalizeMilestone(m, base.id, raw.created_at))
    : [];
  const milestoneIds = new Set(milestones.map((m) => m.id));
  const deliverables = Array.isArray((raw as Partial<Project>).deliverables)
    ? ((raw as Partial<Project>).deliverables as Partial<ProjectDeliverable>[])
        .map((d) => normalizeDeliverable(d, base, milestoneIds, raw.created_at))
        // drop deliverables whose milestone was missing and no milestones exist at all (legacy) -> keep none
        .filter((d) => d.milestone_id || milestones.length === 0)
    : [];

  // Backward-compatible normalization for legacy localStorage projects (no milestones/deliverables)
  // Keep existing records intact; do not fabricate deliverables. Progress/health are derived only when deliverables exist.
  const normalizedDeliverables = deliverables.filter((d) => milestoneIds.has(d.milestone_id));
  const memberProgress = computeMemberProgress(normalizedDeliverables, assignedMembers);
  const progress = normalizedDeliverables.length > 0 ? computeProjectProgress(normalizedDeliverables) : 0;
  const health = computeProjectHealth({ due_date: base.due_date, progress, milestones, deliverables: normalizedDeliverables });

  return {
    ...base,
    milestones,
    deliverables: normalizedDeliverables,
    member_progress: memberProgress,
    progress,
    health,
  };
}

function readPreviewProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PREVIEW_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Project[];
      return parsed.map(normalizeProject);
    }
    const seeded = getPreviewSeedProjects();
    localStorage.setItem(PREVIEW_PROJECTS_KEY, JSON.stringify(seeded));
    return seeded;
  } catch {
    return getPreviewSeedProjects();
  }
}

function writePreviewProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PREVIEW_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage errors
  }
}

function clampProgress(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function resolveAssignedMembersFromIds(
  memberIds: string[],
  existingMembers: ProjectAssignedMember[],
  catalog: WorkspaceAssignee[]
): ProjectAssignedMember[] {
  const uniqueIds = Array.from(new Set(memberIds.filter(Boolean)));
  const nowIso = new Date().toISOString();

  return uniqueIds
    .map((id) => {
      const prev = existingMembers.find((m) => m.user_id === id);
      if (prev) return prev;
      const found = catalog.find((a) => a.id === id);
      if (!found) return null;
      return {
        user_id: found.id,
        full_name: found.full_name,
        email: found.email,
        role: found.role,
        assigned_at: nowIso,
      };
    })
    .filter((item): item is ProjectAssignedMember => Boolean(item));
}

function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function mapSupabaseProjectRow(row: {
  id: string;
  workspace_id: string;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  due_date: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'full_name'> | Array<Pick<Profile, 'full_name'>> | null;
}): Project {
  const profileField = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return normalizeProject({
    id: row.id,
    workspace_id: row.workspace_id,
    name: row.name,
    client_name: row.client_name,
    description: row.description,
    status: row.status,
    progress: row.progress,
    due_date: row.due_date,
    assigned_to: row.assigned_to,
    assignee_name: profileField?.full_name ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  });
}

async function hydrateSupabaseProjects(
  rows: Array<{
    id: string;
    workspace_id: string;
    name: string;
    client_name: string;
    description: string;
    status: ProjectStatus;
    progress: number;
    start_date?: string;
    due_date: string;
    assigned_to: string | null;
    is_active?: boolean;
    created_at: string;
    updated_at: string;
    profiles?: Pick<Profile, 'full_name'> | Array<Pick<Profile, 'full_name'>> | null;
  }>
): Promise<Project[]> {
  if (rows.length === 0) return [];

  const supabase = getSupabaseClient();
  const projectIds = rows.map((row) => row.id);
  const [
    assignmentsResult,
    milestonesResult,
    deliverablesResult,
    blockersResult,
    filesResult,
    linksResult,
    activityResult,
  ] = await Promise.all([
    supabase
      .from('project_assignments')
      .select('project_id, user_id, assigned_at, profiles(id, full_name, email, role, job_title)')
      .in('project_id', projectIds),
    supabase
      .from('project_milestones')
      .select('id, project_id, name, description, target_date, status, created_at, updated_at')
      .in('project_id', projectIds),
    supabase
      .from('project_deliverables')
      .select('id, project_id, milestone_id, title, description, assignee_user_id, due_date, status, created_at, updated_at, profiles:assignee_user_id(full_name)')
      .in('project_id', projectIds),
    supabase
      .from('project_blockers')
      .select('id, project_id, deliverable_id, title, description, reported_by_user_id, reported_by_name, status, created_at, resolved_at, resolved_by_name')
      .in('project_id', projectIds),
    supabase
      .from('project_files')
      .select('id, project_id, name, file_type, size_label, url, uploaded_at, uploaded_by')
      .in('project_id', projectIds),
    supabase
      .from('project_links')
      .select('id, project_id, title, url, category, added_at, added_by')
      .in('project_id', projectIds),
    supabase
      .from('project_activity')
      .select('id, project_id, actor_name, type, message, created_at')
      .in('project_id', projectIds)
      .order('created_at', { ascending: false }),
  ]);
  const queryError = [
    assignmentsResult.error,
    milestonesResult.error,
    deliverablesResult.error,
    blockersResult.error,
    filesResult.error,
    linksResult.error,
    activityResult.error,
  ].find(Boolean);
  if (queryError) throw new ProjectError('Unable to load project progress and shared details.');

  const deliverableIds = (deliverablesResult.data ?? []).map((deliverable) => deliverable.id);
  const [submissionsResult, reviewsResult] = deliverableIds.length
    ? await Promise.all([
        supabase
          .from('deliverable_submissions')
          .select('id, deliverable_id, type, name, url, note, submitted_by_user_id, submitted_by_name, submitted_at')
          .in('deliverable_id', deliverableIds)
          .order('submitted_at', { ascending: false }),
        supabase
          .from('deliverable_reviews')
          .select('id, deliverable_id, decision, comment, reviewer_user_id, reviewer_name, created_at')
          .in('deliverable_id', deliverableIds)
          .order('created_at', { ascending: false }),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];

  if (submissionsResult.error || reviewsResult.error) {
    throw new ProjectError('Unable to load deliverable submissions and reviews.');
  }

  return rows.map((row) => {
    const assignedMembers = (assignmentsResult.data ?? [])
      .filter((assignment) => assignment.project_id === row.id)
      .map((assignment) => {
        const profile = Array.isArray(assignment.profiles)
          ? assignment.profiles[0]
          : assignment.profiles;
        if (!profile) return null;
        return {
          user_id: assignment.user_id,
          full_name: profile.full_name,
          email: profile.email,
          role: profile.role === 'owner' ? 'Owner' as const : 'Member' as const,
          assigned_at: assignment.assigned_at,
        };
      })
      .filter((member): member is ProjectAssignedMember => Boolean(member));

    const milestones = (milestonesResult.data ?? []).filter((item) => item.project_id === row.id);
    const deliverables = (deliverablesResult.data ?? [])
      .filter((item) => item.project_id === row.id)
      .map((item) => {
        const profile = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles;
        const submissions = (submissionsResult.data ?? []).filter(
          (submission) => submission.deliverable_id === item.id
        );
        const reviews = (reviewsResult.data ?? []).filter(
          (review) => review.deliverable_id === item.id
        );
        return {
          ...item,
          assignee_name: profile?.full_name ?? 'Workspace Member',
          submissions,
          review_history: reviews,
          latest_submission: submissions[0] ?? null,
          latest_review: reviews[0] ?? null,
        };
      });

    return normalizeProject({
      ...mapSupabaseProjectRow(row),
      start_date: row.start_date ?? row.created_at.slice(0, 10),
      is_active: row.is_active !== false,
      assigned_members: assignedMembers,
      milestones,
      deliverables,
      blockers: (blockersResult.data ?? []).filter((item) => item.project_id === row.id),
      files: (filesResult.data ?? []).filter((item) => item.project_id === row.id),
      links: (linksResult.data ?? []).filter((item) => item.project_id === row.id),
      activity: (activityResult.data ?? [])
        .filter((item) => item.project_id === row.id)
        .map((item) => ({
          id: item.id,
          type: item.type as ProjectActivityType,
          message: item.message,
          actor_name: item.actor_name,
          created_at: item.created_at,
        })),
    });
  });
}

/**
 * Lists workspace members available for project assignment.
 */
export async function listWorkspaceAssignees(
  workspaceId: string
): Promise<WorkspaceAssignee[]> {
  if (!isSupabaseConfigured()) {
    return workspaceId === '00000000-0000-0000-0000-000000000001'
      ? getPreviewAssigneeCatalog()
      : [];
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('workspace_members')
    .select('user_id, profiles ( id, full_name, email, role, job_title )')
    .eq('workspace_id', workspaceId);

  if (error) {
    throw new ProjectError('Unable to load workspace members for assignment.');
  }

  return (data ?? [])
    .map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      if (!profile) return null;
      return {
        id: profile.id,
        full_name: profile.full_name,
        email: profile.email,
        role: profile.role === 'owner' ? 'Owner' : 'Member',
        job_title: profile.job_title ?? undefined,
      } as WorkspaceAssignee;
    })
    .filter((item): item is WorkspaceAssignee => Boolean(item));
}

/**
 * Retrieves all projects scoped to the active workspace.
 */
export async function listWorkspaceProjects(workspaceId: string): Promise<Project[]> {
  if (!isSupabaseConfigured()) {
    return readPreviewProjects().filter((project) => project.workspace_id === workspaceId);
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .select(
      'id, workspace_id, name, client_name, description, status, progress, start_date, due_date, assigned_to, is_active, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .eq('workspace_id', workspaceId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new ProjectError('Failed to load workspace projects.');
  }

  return hydrateSupabaseProjects(data ?? []);
}

/**
 * Retrieves a single project scoped strictly to the active workspace.
 */
export async function getProjectById(
  workspaceId: string,
  projectId: string
): Promise<Project | null> {
  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    return (
      projects.find(
        (project) => project.id === projectId && project.workspace_id === workspaceId
      ) ?? null
    );
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .select(
      'id, workspace_id, name, client_name, description, status, progress, start_date, due_date, assigned_to, is_active, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .eq('workspace_id', workspaceId)
    .eq('id', projectId)
    .maybeSingle();

  if (error) {
    throw new ProjectError('Unable to load project details.');
  }

  if (!data) return null;
  const [project] = await hydrateSupabaseProjects([data]);
  return project ?? null;
}

/**
 * Creates a new project (Workspace Owner only).
 */
export async function createProject(input: CreateProjectInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can create projects.');
  }

  const trimmedName = input.name.trim();
  const trimmedClient = input.client_name.trim();
  if (!trimmedName || !trimmedClient || !input.due_date) {
    throw new ProjectError('Project name, client name, and due date are required.');
  }

  const normalizedProgress = 0;
  const nowIso = new Date().toISOString();
  const startDate = input.start_date || nowIso.slice(0, 10);
  const memberIds =
    input.assigned_member_ids !== undefined
      ? input.assigned_member_ids
      : input.assigned_to
        ? [input.assigned_to]
        : [];

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const catalog = getPreviewAssigneeCatalog();
    const assignedMembers = resolveAssignedMembersFromIds(memberIds, [], catalog);
    const actorName = input.actorName || 'Alex Morgan';

    const created: Project = {
      id: createId('proj'),
      workspace_id: input.workspaceId,
      name: trimmedName,
      client_name: trimmedClient,
      description: input.description.trim(),
      status: input.status,
      progress: normalizedProgress,
      health: computeProjectHealth({
        due_date: input.due_date,
        progress: normalizedProgress,
        milestones: [],
        deliverables: [],
      }),
      start_date: startDate,
      due_date: input.due_date,
      assigned_to: assignedMembers[0]?.user_id ?? null,
      assignee_name: assignedMembers[0]?.full_name ?? null,
      assigned_members: assignedMembers,
      milestones: [],
      deliverables: [],
      member_progress: [],
      blockers: [],
      files: [],
      links: [],
      activity: [
        createActivity(
          'created',
          `Created project ${trimmedName} for ${trimmedClient}`,
          actorName,
          nowIso
        ),
      ],
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    writePreviewProjects([created, ...projects]);
    return created;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .insert({
      workspace_id: input.workspaceId,
      name: trimmedName,
      client_name: trimmedClient,
      description: input.description.trim(),
      status: input.status,
      progress: normalizedProgress,
      start_date: startDate,
      due_date: input.due_date,
      assigned_to: memberIds[0] ?? null,
      is_active: true,
    })
    .select(
      'id, workspace_id, name, client_name, description, status, progress, due_date, assigned_to, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .single();

  if (error || !data) {
    throw new ProjectError(error?.message || 'Unable to create project.');
  }

  if (memberIds.length > 0) {
    const { error: assignmentError } = await supabase.from('project_assignments').insert(
      memberIds.map((userId) => ({ project_id: data.id, user_id: userId }))
    );
    if (assignmentError) {
      const { error: rollbackError } = await supabase.from('projects').delete().eq('id', data.id);
      if (rollbackError) {
        throw new ProjectError('Project was created, but team assignment failed and cleanup was unsuccessful.');
      }
      throw new ProjectError('Unable to assign team members to the new project.');
    }
  }
  return getPersistedProjectOrThrow(input.workspaceId, data.id);
}

/**
 * Updates a project according to role permissions:
 * - Owners can edit all fields on any workspace project.
 * - Team Members cannot edit project-level fields.
 */
export async function updateProject(input: UpdateProjectInput): Promise<Project> {
  const isOwner = input.actorRole === 'Owner';
  if (!isOwner) {
    throw new ProjectError('Team Members can only update their own assigned deliverables.');
  }

  const existing = await getProjectById(input.workspaceId, input.projectId);
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nextStatus = input.status ?? existing.status;
  const nextProgress =
    input.progress !== undefined ? clampProgress(input.progress) : existing.progress;
  const nextDescription =
    input.description !== undefined ? input.description.trim() : existing.description;
  const updatesAssignments =
    input.assigned_member_ids !== undefined || input.assigned_to !== undefined;
  const nextAssignedIds = input.assigned_member_ids !== undefined
    ? [...new Set(input.assigned_member_ids)]
    : input.assigned_to !== undefined
      ? input.assigned_to ? [input.assigned_to] : []
      : existing.assigned_members.map((member) => member.user_id);

  const ownerPayload = isOwner
    ? {
        name: input.name !== undefined ? input.name.trim() : existing.name,
        client_name:
          input.client_name !== undefined
            ? input.client_name.trim()
            : existing.client_name,
        start_date:
          input.start_date !== undefined ? input.start_date : existing.start_date,
        due_date: input.due_date !== undefined ? input.due_date : existing.due_date,
        assigned_to:
          updatesAssignments ? nextAssignedIds[0] ?? null : existing.assigned_to,
        is_active:
          input.is_active !== undefined ? input.is_active : existing.is_active,
      }
    : {};

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const catalog = getPreviewAssigneeCatalog();
    const nowIso = new Date().toISOString();
    const actorName =
      input.actorName ||
      catalog.find((a) => a.id === input.actorUserId)?.full_name ||
      (isOwner ? 'Alex Morgan' : 'Team Member');

    let nextMembers = existing.assigned_members;
    if (isOwner) {
      if (input.assigned_member_ids !== undefined) {
        nextMembers = resolveAssignedMembersFromIds(
          input.assigned_member_ids,
          existing.assigned_members,
          catalog
        );
      } else if (input.assigned_to !== undefined) {
        nextMembers = input.assigned_to
          ? resolveAssignedMembersFromIds(
              [input.assigned_to],
              existing.assigned_members,
              catalog
            )
          : [];
      }
    }

    const newEntries: ProjectActivityItem[] = [];
    if (nextStatus !== existing.status) {
      newEntries.push(
        createActivity(
          'status_changed',
          `Changed status from ${existing.status} to ${nextStatus}`,
          actorName,
          nowIso
        )
      );
    }
    if (nextProgress !== existing.progress) {
      newEntries.push(
        createActivity(
          'progress_updated',
          `Updated progress from ${existing.progress}% to ${nextProgress}%`,
          actorName,
          nowIso
        )
      );
    }
    if (
      isOwner &&
      input.is_active !== undefined &&
      input.is_active !== existing.is_active
    ) {
      newEntries.push(
        createActivity(
          input.is_active ? 'reactivated' : 'deactivated',
          input.is_active ? 'Reactivated project' : 'Deactivated project',
          actorName,
          nowIso
        )
      );
    }

    const prevMemberIds = existing.assigned_members.map((m) => m.user_id).sort().join(',');
    const nextMemberIds = nextMembers.map((m) => m.user_id).sort().join(',');
    if (isOwner && prevMemberIds !== nextMemberIds) {
      newEntries.push(
        createActivity(
          'team_updated',
          nextMembers.length > 0
            ? `Updated assigned team (${nextMembers.map((m) => m.full_name).join(', ')})`
            : 'Cleared assigned team members',
          actorName,
          nowIso
        )
      );
    }

    const detailsChanged =
      (isOwner &&
        ((ownerPayload.name && ownerPayload.name !== existing.name) ||
          (ownerPayload.client_name && ownerPayload.client_name !== existing.client_name) ||
          (ownerPayload.start_date && ownerPayload.start_date !== existing.start_date) ||
          (ownerPayload.due_date && ownerPayload.due_date !== existing.due_date))) ||
      nextDescription !== existing.description;

    if (detailsChanged && newEntries.length === 0) {
      newEntries.push(
        createActivity('updated', 'Updated project details', actorName, nowIso)
      );
    } else if (detailsChanged) {
      newEntries.push(
        createActivity('updated', 'Updated project details', actorName, nowIso)
      );
    }

    const nextProjectBase: Project = {
      ...existing,
      ...ownerPayload,
      description: nextDescription,
      status: nextStatus,
      progress: nextProgress,
      assigned_members: nextMembers,
      assigned_to: nextMembers[0]?.user_id ?? null,
      assignee_name: nextMembers[0]?.full_name ?? null,
      activity: [...newEntries, ...existing.activity],
      updated_at: nowIso,
    };
    // keep progress/health consistent for projects that already have deliverables
    const recalcedProgress = computeProjectProgress(nextProjectBase.deliverables);
    const recalcedMemberProgress = computeMemberProgress(nextProjectBase.deliverables, nextProjectBase.assigned_members);
    const updated: Project = {
      ...nextProjectBase,
      progress: recalcedProgress,
      member_progress: recalcedMemberProgress,
      health: computeProjectHealth({
        due_date: nextProjectBase.due_date,
        progress: recalcedProgress,
        milestones: nextProjectBase.milestones,
        deliverables: nextProjectBase.deliverables,
      }),
    };

    writePreviewProjects(
      projects.map((project) => (project.id === updated.id ? updated : project))
    );
    return updated;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .update({
      ...ownerPayload,
      description: nextDescription,
      status: nextStatus,
      progress: nextProgress,
      updated_at: new Date().toISOString(),
    })
    .eq('workspace_id', input.workspaceId)
    .eq('id', input.projectId)
    .select(
      'id, workspace_id, name, client_name, description, status, progress, due_date, assigned_to, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .single();

  if (error || !data) {
    throw new ProjectError(error?.message || 'Unable to update project.');
  }

  if (updatesAssignments) {
    const currentIds = existing.assigned_members.map((member) => member.user_id);
    const idsToRemove = currentIds.filter((id) => !nextAssignedIds.includes(id));
    for (const userId of idsToRemove) {
      const { error: deleteError } = await supabase
        .from('project_assignments')
        .delete()
        .eq('project_id', input.projectId)
        .eq('user_id', userId);
      if (deleteError) throw new ProjectError('Project details were saved, but a team member could not be unassigned.');
    }

    const idsToAdd = nextAssignedIds.filter((id) => !currentIds.includes(id));
    if (idsToAdd.length > 0) {
      const { error: insertError } = await supabase.from('project_assignments').insert(
        idsToAdd.map((userId) => ({ project_id: input.projectId, user_id: userId }))
      );
      if (insertError) throw new ProjectError('Project details were saved, but the team assignment could not be updated.');
    }
  }
  return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
}

/**
 * Deactivates a workspace project (Workspace Owner only).
 */
export async function deactivateProject(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can deactivate projects.');
  }
  return updateProject({
    ...input,
    is_active: false,
  });
}

/**
 * Reactivates a deactivated workspace project (Workspace Owner only).
 */
export async function reactivateProject(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can reactivate projects.');
  }
  return updateProject({
    ...input,
    is_active: true,
  });
}

/**
 * Adds a workspace member to a project (Workspace Owner only).
 */
export async function addProjectMember(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  memberId: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can manage project team members.');
  }

  const existing = await getProjectById(input.workspaceId, input.projectId);
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  if (existing.assigned_members.some((m) => m.user_id === input.memberId)) {
    return existing;
  }

  const nextIds = [...existing.assigned_members.map((m) => m.user_id), input.memberId];
  return updateProject({
    workspaceId: input.workspaceId,
    projectId: input.projectId,
    actorUserId: input.actorUserId,
    actorRole: input.actorRole,
    actorName: input.actorName,
    assigned_member_ids: nextIds,
  });
}

/**
 * Removes an assigned member from a project (Workspace Owner only).
 */
export async function removeProjectMember(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  memberId: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can manage project team members.');
  }

  const existing = await getProjectById(input.workspaceId, input.projectId);
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nextIds = existing.assigned_members
    .map((m) => m.user_id)
    .filter((id) => id !== input.memberId);

  return updateProject({
    workspaceId: input.workspaceId,
    projectId: input.projectId,
    actorUserId: input.actorUserId,
    actorRole: input.actorRole,
    actorName: input.actorName,
    assigned_member_ids: nextIds,
  });
}

/**
 * Adds a file attachment record to a project (Workspace Owner only).
 */
export async function addProjectFile(input: AddProjectFileInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can add project files.');
  }
  const trimmedName = input.name.trim();
  const trimmedType = input.file_type.trim() || 'File';
  if (!trimmedName) {
    throw new ProjectError('File name is required.');
  }

  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const { error } = await getSupabaseClient().from('project_files').insert({
      project_id: project.id,
      name: trimmedName,
      file_type: trimmedType.toUpperCase(),
      size_label: input.size_label?.trim() || '1.0 MB',
      url: input.url?.trim() || null,
      uploaded_by: input.actorName,
    });
    if (error) throw new ProjectError('Unable to add the project file.');
    await recordSupabaseActivity(project.id, null, input.actorName, 'resource_updated', `Uploaded file ${trimmedName}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const fileRecord: ProjectFile = {
    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    file_type: trimmedType.toUpperCase(),
    size_label: input.size_label?.trim() || '1.0 MB',
    url: input.url?.trim() || undefined,
    uploaded_at: nowIso,
    uploaded_by: input.actorName,
  };

  const updated: Project = {
    ...existing,
    files: [fileRecord, ...existing.files],
    activity: [
      createActivity('resource_updated', `Uploaded file ${trimmedName}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Updates an existing project file attachment (Workspace Owner only).
 */
export async function updateProjectFile(input: UpdateProjectFileInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can edit project files.');
  }
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new ProjectError('File name is required.');
  }

  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const file = project.files.find((item) => item.id === input.fileId);
    if (!file) throw new ProjectError('Project file not found.');
    const { error } = await getSupabaseClient()
      .from('project_files')
      .update({
        name: trimmedName,
        file_type: input.file_type.trim().toUpperCase() || file.file_type,
        size_label: input.size_label?.trim() || file.size_label || null,
        url: input.url?.trim() || file.url || null,
      })
      .eq('project_id', project.id)
      .eq('id', file.id);
    if (error) throw new ProjectError('Unable to update the project file.');
    await recordSupabaseActivity(project.id, null, input.actorName, 'resource_updated', `Updated file ${trimmedName}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    files: existing.files.map((f) =>
      f.id === input.fileId
        ? {
            ...f,
            name: trimmedName,
            file_type: input.file_type.trim().toUpperCase() || f.file_type,
            size_label: input.size_label?.trim() || f.size_label,
            url: input.url?.trim() || f.url,
          }
        : f
    ),
    activity: [
      createActivity('resource_updated', `Updated file ${trimmedName}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Removes a project file attachment (Workspace Owner only).
 */
export async function removeProjectFile(input: {
  workspaceId: string;
  projectId: string;
  fileId: string;
  actorRole: WorkspaceRole;
  actorName: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can remove project files.');
  }

  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const file = project.files.find((item) => item.id === input.fileId);
    if (!file) throw new ProjectError('Project file not found.');
    const { error } = await getSupabaseClient()
      .from('project_files')
      .delete()
      .eq('project_id', project.id)
      .eq('id', file.id);
    if (error) throw new ProjectError('Unable to remove the project file.');
    await recordSupabaseActivity(project.id, null, input.actorName, 'resource_updated', `Removed file ${file.name}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const target = existing.files.find((f) => f.id === input.fileId);
  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    files: existing.files.filter((f) => f.id !== input.fileId),
    activity: [
      createActivity(
        'resource_updated',
        `Removed file ${target?.name ?? 'attachment'}`,
        input.actorName,
        nowIso
      ),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Adds an external link resource to a project (Workspace Owner only).
 */
export async function addProjectLink(input: AddProjectLinkInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can add project links.');
  }
  const trimmedTitle = input.title.trim();
  const trimmedUrl = input.url.trim();
  if (!trimmedTitle || !trimmedUrl) {
    throw new ProjectError('Link title and URL are required.');
  }
  if (!isValidHttpUrl(trimmedUrl)) {
    throw new ProjectError('Enter a valid URL starting with http:// or https://.');
  }

  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const { error } = await getSupabaseClient().from('project_links').insert({
      project_id: project.id,
      title: trimmedTitle,
      url: trimmedUrl,
      category: input.category?.trim() || 'Reference',
      added_by: input.actorName,
    });
    if (error) throw new ProjectError('Unable to add the project link.');
    await recordSupabaseActivity(project.id, null, input.actorName, 'resource_updated', `Added link ${trimmedTitle}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const linkRecord: ProjectLink = {
    id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: trimmedTitle,
    url: trimmedUrl,
    category: input.category?.trim() || 'Reference',
    added_at: nowIso,
    added_by: input.actorName,
  };

  const updated: Project = {
    ...existing,
    links: [linkRecord, ...existing.links],
    activity: [
      createActivity('resource_updated', `Added link ${trimmedTitle}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Updates an external project link (Workspace Owner only).
 */
export async function updateProjectLink(input: UpdateProjectLinkInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can edit project links.');
  }
  const trimmedTitle = input.title.trim();
  const trimmedUrl = input.url.trim();
  if (!trimmedTitle || !trimmedUrl) {
    throw new ProjectError('Link title and URL are required.');
  }
  if (!isValidHttpUrl(trimmedUrl)) {
    throw new ProjectError('Enter a valid URL starting with http:// or https://.');
  }

  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const link = project.links.find((item) => item.id === input.linkId);
    if (!link) throw new ProjectError('Project link not found.');
    const { error } = await getSupabaseClient()
      .from('project_links')
      .update({
        title: trimmedTitle,
        url: trimmedUrl,
        category: input.category?.trim() || link.category || null,
      })
      .eq('project_id', project.id)
      .eq('id', link.id);
    if (error) throw new ProjectError('Unable to update the project link.');
    await recordSupabaseActivity(project.id, null, input.actorName, 'resource_updated', `Updated link ${trimmedTitle}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    links: existing.links.map((l) =>
      l.id === input.linkId
        ? {
            ...l,
            title: trimmedTitle,
            url: trimmedUrl,
            category: input.category?.trim() || l.category,
          }
        : l
    ),
    activity: [
      createActivity('resource_updated', `Updated link ${trimmedTitle}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Removes an external project link (Workspace Owner only).
 */
export async function removeProjectLink(input: {
  workspaceId: string;
  projectId: string;
  linkId: string;
  actorRole: WorkspaceRole;
  actorName: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can remove project links.');
  }

  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const link = project.links.find((item) => item.id === input.linkId);
    if (!link) throw new ProjectError('Project link not found.');
    const { error } = await getSupabaseClient()
      .from('project_links')
      .delete()
      .eq('project_id', project.id)
      .eq('id', link.id);
    if (error) throw new ProjectError('Unable to remove the project link.');
    await recordSupabaseActivity(project.id, null, input.actorName, 'resource_updated', `Removed link ${link.title}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const target = existing.links.find((l) => l.id === input.linkId);
  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    links: existing.links.filter((l) => l.id !== input.linkId),
    activity: [
      createActivity(
        'resource_updated',
        `Removed link ${target?.title ?? 'resource'}`,
        input.actorName,
        nowIso
      ),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}


function getProjectOrThrow(projects: Project[], workspaceId: string, projectId: string): Project {
  const existing = projects.find((p) => p.id === projectId && p.workspace_id === workspaceId);
  if (!existing) throw new ProjectError('Project not found in this workspace.');
  return existing;
}

function recalcProject(project: Project): Project {
  const member_progress = computeMemberProgress(project.deliverables, project.assigned_members);
  const progress = computeProjectProgress(project.deliverables);
  const health = computeProjectHealth({ due_date: project.due_date, progress, milestones: project.milestones, deliverables: project.deliverables });
  let status = project.status;
  if (project.deliverables.length > 0) {
    const allApproved = project.deliverables.every((d) => d.status === 'Approved');
    if (allApproved) status = 'Completed';
    else if (status === 'Completed') status = 'In review';
    else if (status === 'Not started' && project.deliverables.some((d) => d.status !== 'Not started')) status = 'In progress';
  }
  return { ...project, member_progress, progress, health, status };
}

function persistUpdatedProject(projects: Project[], updated: Project): Project {
  const next = recalcProject({ ...updated, updated_at: new Date().toISOString() });
  writePreviewProjects(projects.map((p) => (p.id === next.id ? next : p)));
  return next;
}

function assertOwner(actorRole: WorkspaceRole, action: string): void {
  if (actorRole !== 'Owner') throw new ProjectError(`Only Workspace Owners can ${action}.`);
}

function findAssigneeName(project: Project, userId: string): string {
  return project.assigned_members.find((m) => m.user_id === userId)?.full_name
    ?? getPreviewAssigneeCatalog().find((a) => a.id === userId)?.full_name
    ?? 'Workspace Member';
}

async function recordSupabaseActivity(
  projectId: string,
  actorUserId: string | null,
  actorName: string,
  type: ProjectActivityType,
  message: string
): Promise<void> {
  const { error } = await getSupabaseClient().from('project_activity').insert({
    project_id: projectId,
    actor_user_id: actorUserId,
    actor_name: actorName,
    type,
    message,
  });
  if (error) throw new ProjectError('Unable to save the project activity update.');
}

async function getPersistedProjectOrThrow(
  workspaceId: string,
  projectId: string
): Promise<Project> {
  const project = await getProjectById(workspaceId, projectId);
  if (!project) throw new ProjectError('Project not found in this workspace.');
  return project;
}

export async function createProjectMilestone(input: CreateMilestoneInput): Promise<Project> {
  assertOwner(input.actorRole, 'create milestones');
  const name = input.name.trim();
  if (!name) throw new ProjectError('Milestone name is required.');
  if (!input.target_date) throw new ProjectError('Milestone target date is required.');
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const { error } = await getSupabaseClient().from('project_milestones').insert({
      project_id: project.id,
      name,
      description: input.description.trim(),
      target_date: input.target_date,
      status: input.status ?? 'Not started',
    });
    if (error) throw new ProjectError('Unable to create the project milestone.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'milestone_created', `Created milestone "${name}"`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const nowIso = new Date().toISOString();
  const milestone: ProjectMilestone = { id: createId('ms'), project_id: existing.id, name, description: input.description.trim(), target_date: input.target_date, status: input.status ?? 'Not started', created_at: nowIso, updated_at: nowIso };
  const updated: Project = { ...existing, milestones: [...existing.milestones, milestone], activity: [createActivity('milestone_created', `Created milestone "${milestone.name}"`, input.actorName, nowIso), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function updateProjectMilestone(input: UpdateMilestoneInput): Promise<Project> {
  assertOwner(input.actorRole, 'update milestones');
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const milestone = project.milestones.find((item) => item.id === input.milestoneId);
    if (!milestone) throw new ProjectError('Milestone not found.');
    const name = input.name !== undefined ? input.name.trim() : milestone.name;
    if (!name) throw new ProjectError('Milestone name is required.');
    const { error } = await getSupabaseClient()
      .from('project_milestones')
      .update({
        name,
        description: input.description !== undefined ? input.description.trim() : milestone.description,
        target_date: input.target_date ?? milestone.target_date,
        status: input.status ?? milestone.status,
        updated_at: new Date().toISOString(),
      })
      .eq('project_id', project.id)
      .eq('id', milestone.id);
    if (error) throw new ProjectError('Unable to update the project milestone.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'milestone_updated', `Updated milestone "${name}"`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const target = existing.milestones.find((m) => m.id === input.milestoneId);
  if (!target) throw new ProjectError('Milestone not found.');
  const name = input.name !== undefined ? input.name.trim() : target.name;
  if (!name) throw new ProjectError('Milestone name is required.');
  const nowIso = new Date().toISOString();
  const nextMilestone: ProjectMilestone = { ...target, name, description: input.description !== undefined ? input.description.trim() : target.description, target_date: input.target_date ?? target.target_date, status: input.status ?? target.status, updated_at: nowIso };
  const updated: Project = { ...existing, milestones: existing.milestones.map((m) => (m.id === target.id ? nextMilestone : m)), activity: [createActivity('milestone_updated', `Updated milestone "${nextMilestone.name}"`, input.actorName, nowIso), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function deleteProjectMilestone(input: DeleteMilestoneInput): Promise<Project> {
  assertOwner(input.actorRole, 'delete milestones');
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const milestone = project.milestones.find((item) => item.id === input.milestoneId);
    if (!milestone) throw new ProjectError('Milestone not found.');
    const { error } = await getSupabaseClient()
      .from('project_milestones')
      .delete()
      .eq('project_id', project.id)
      .eq('id', milestone.id);
    if (error) throw new ProjectError('Unable to delete the project milestone.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'milestone_deleted', `Deleted milestone "${milestone.name}" and its deliverables`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const target = existing.milestones.find((m) => m.id === input.milestoneId);
  if (!target) throw new ProjectError('Milestone not found.');
  const nowIso = new Date().toISOString();
  const updated: Project = { ...existing, milestones: existing.milestones.filter((m) => m.id !== target.id), deliverables: existing.deliverables.filter((d) => d.milestone_id !== target.id), activity: [createActivity('milestone_deleted', `Deleted milestone "${target.name}" and its deliverables`, input.actorName, nowIso), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function createProjectDeliverable(input: CreateDeliverableInput): Promise<Project> {
  assertOwner(input.actorRole, 'create deliverables');
  const title = input.title.trim();
  if (!title) throw new ProjectError('Deliverable title is required.');
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const milestone = project.milestones.find((item) => item.id === input.milestoneId);
    if (!milestone) throw new ProjectError('Select a valid milestone.');
    const assignee = project.assigned_members.find(
      (member) => member.user_id === input.assignee_user_id
    );
    if (!assignee) throw new ProjectError('Deliverable assignee must be assigned to the project.');
    const { error } = await getSupabaseClient().from('project_deliverables').insert({
      project_id: project.id,
      milestone_id: milestone.id,
      title,
      description: input.description.trim(),
      assignee_user_id: assignee.user_id,
      due_date: input.due_date || null,
    });
    if (error) throw new ProjectError('Unable to create the project deliverable.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'deliverable_created', `Created deliverable "${title}" in ${milestone.name}`);
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'deliverable_assigned', `Assigned "${title}" to ${assignee.full_name}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const milestone = existing.milestones.find((m) => m.id === input.milestoneId);
  if (!milestone) throw new ProjectError('Select a valid milestone.');
  if (!existing.assigned_members.some((m) => m.user_id === input.assignee_user_id)) throw new ProjectError('Deliverable assignee must be assigned to the project.');
  const nowIso = new Date().toISOString();
  const deliverable: ProjectDeliverable = { id: createId('del'), project_id: existing.id, milestone_id: milestone.id, title, description: input.description.trim(), assignee_user_id: input.assignee_user_id, assignee_name: findAssigneeName(existing, input.assignee_user_id), due_date: input.due_date || undefined, status: 'Not started', submissions: [], review_history: [], latest_submission: null, latest_review: null, created_at: nowIso, updated_at: nowIso };
  const updated: Project = { ...existing, deliverables: [...existing.deliverables, deliverable], activity: [createActivity('deliverable_created', `Created deliverable "${deliverable.title}" in ${milestone.name}`, input.actorName, nowIso), createActivity('deliverable_assigned', `Assigned "${deliverable.title}" to ${deliverable.assignee_name}`, input.actorName, nowIso), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function updateProjectDeliverable(input: UpdateDeliverableInput): Promise<Project> {
  assertOwner(input.actorRole, 'update deliverables');
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const deliverable = project.deliverables.find((item) => item.id === input.deliverableId);
    if (!deliverable) throw new ProjectError('Deliverable not found.');
    const milestoneId = input.milestoneId ?? deliverable.milestone_id;
    if (!project.milestones.some((item) => item.id === milestoneId)) {
      throw new ProjectError('Select a valid milestone.');
    }
    const assigneeId = input.assignee_user_id ?? deliverable.assignee_user_id;
    const assignee = project.assigned_members.find((member) => member.user_id === assigneeId);
    if (!assignee) throw new ProjectError('Deliverable assignee must be assigned to the project.');
    const title = input.title !== undefined ? input.title.trim() : deliverable.title;
    if (!title) throw new ProjectError('Deliverable title is required.');
    const { error } = await getSupabaseClient()
      .from('project_deliverables')
      .update({
        milestone_id: milestoneId,
        title,
        description: input.description !== undefined ? input.description.trim() : deliverable.description,
        assignee_user_id: assigneeId,
        due_date: input.due_date !== undefined ? input.due_date || null : deliverable.due_date ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('project_id', project.id)
      .eq('id', deliverable.id);
    if (error) throw new ProjectError('Unable to update the project deliverable.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'deliverable_updated', `Updated deliverable "${title}"`);
    if (assigneeId !== deliverable.assignee_user_id) {
      await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'deliverable_assigned', `Assigned "${title}" to ${assignee.full_name}`);
    }
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const target = existing.deliverables.find((d) => d.id === input.deliverableId);
  if (!target) throw new ProjectError('Deliverable not found.');
  const milestoneId = input.milestoneId ?? target.milestone_id;
  if (!existing.milestones.some((m) => m.id === milestoneId)) throw new ProjectError('Select a valid milestone.');
  const assigneeUserId = input.assignee_user_id ?? target.assignee_user_id;
  if (!existing.assigned_members.some((m) => m.user_id === assigneeUserId)) throw new ProjectError('Deliverable assignee must be assigned to the project.');
  const title = input.title !== undefined ? input.title.trim() : target.title;
  if (!title) throw new ProjectError('Deliverable title is required.');
  const nowIso = new Date().toISOString();
  const next: ProjectDeliverable = { ...target, milestone_id: milestoneId, title, description: input.description !== undefined ? input.description.trim() : target.description, assignee_user_id: assigneeUserId, assignee_name: findAssigneeName(existing, assigneeUserId), due_date: input.due_date !== undefined ? (input.due_date || undefined) : target.due_date, updated_at: nowIso };
  const changedAssignee = assigneeUserId !== target.assignee_user_id;
  const updated: Project = { ...existing, deliverables: existing.deliverables.map((d) => (d.id === target.id ? next : d)), activity: [createActivity('deliverable_updated', `Updated deliverable "${next.title}"`, input.actorName, nowIso), ...(changedAssignee ? [createActivity('deliverable_assigned', `Assigned "${next.title}" to ${next.assignee_name}`, input.actorName, nowIso)] : []), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function updateDeliverableStatus(input: UpdateDeliverableStatusInput): Promise<Project> {
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const deliverable = project.deliverables.find((item) => item.id === input.deliverableId);
    if (!deliverable) throw new ProjectError('Deliverable not found.');
    const isOwner = input.actorRole === 'Owner';
    const isAssignedMember = deliverable.assignee_user_id === input.actorUserId
      && project.assigned_members.some((member) => member.user_id === input.actorUserId);
    if (!isOwner && !isAssignedMember) {
      throw new ProjectError('You can only update your own deliverables.');
    }
    if (!isOwner && !['Not started', 'In progress'].includes(input.status)) {
      throw new ProjectError('Team Members must submit work for owner review.');
    }
    if (!isOwner && ['Submitted', 'Approved'].includes(deliverable.status)) {
      throw new ProjectError('Submitted or approved work cannot be changed by a Team Member.');
    }
    if (isOwner && ['Approved', 'Revision requested'].includes(input.status)) {
      throw new ProjectError('Use the review action to approve or request revision.');
    }
    const { error } = await getSupabaseClient()
      .from('project_deliverables')
      .update({ status: input.status, updated_at: new Date().toISOString() })
      .eq('project_id', project.id)
      .eq('id', deliverable.id);
    if (error) throw new ProjectError('Unable to update deliverable progress.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'deliverable_status_updated', `Updated "${deliverable.title}" status to ${input.status}`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const target = existing.deliverables.find((d) => d.id === input.deliverableId);
  if (!target) throw new ProjectError('Deliverable not found.');
  const isOwner = input.actorRole === 'Owner';
  const isAssignedMember =
    input.actorUserId === target.assignee_user_id &&
    (existing.assigned_to === input.actorUserId ||
      existing.assigned_members.some((member) => member.user_id === input.actorUserId));
  if (!isOwner && !isAssignedMember) throw new ProjectError('You can only update your own deliverables.');
  const allowedForMember: DeliverableStatus[] = ['Not started', 'In progress'];
  if (!isOwner && !allowedForMember.includes(input.status)) throw new ProjectError('Team Members can set deliverable status to Not started or In progress. Use Submit for review.');
  if (!isOwner && (target.status === 'Submitted' || target.status === 'Approved')) {
    throw new ProjectError('Submitted or approved work cannot be changed by a Team Member.');
  }
  if (isOwner && (input.status === 'Approved' || input.status === 'Revision requested')) throw new ProjectError('Use the review action to approve or request revision.');
  const nowIso = new Date().toISOString();
  const next: ProjectDeliverable = { ...target, status: input.status, updated_at: nowIso };
  const updated: Project = { ...existing, deliverables: existing.deliverables.map((d) => (d.id === target.id ? next : d)), activity: [createActivity('deliverable_status_updated', `Updated "${target.title}" status to ${input.status}`, input.actorName, nowIso), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function submitDeliverable(input: SubmitDeliverableInput): Promise<Project> {
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const deliverable = project.deliverables.find((item) => item.id === input.deliverableId);
    if (!deliverable) throw new ProjectError('Deliverable not found.');
    const isOwner = input.actorRole === 'Owner';
    const isAssignedMember = deliverable.assignee_user_id === input.actorUserId
      && project.assigned_members.some((member) => member.user_id === input.actorUserId);
    if (!isOwner && !isAssignedMember) throw new ProjectError('You can only submit your own deliverables.');
    if (!isOwner && ['Submitted', 'Approved'].includes(deliverable.status)) {
      throw new ProjectError('You can only submit work that is not already awaiting review or approved.');
    }
    const name = input.name.trim();
    if (!name) throw new ProjectError('Submission name is required.');
    const url = input.url?.trim();
    if (input.submissionType === 'link' && (!url || !isValidHttpUrl(url))) {
      throw new ProjectError('A valid submission link (http/https) is required.');
    }
    const nowIso = new Date().toISOString();
    const supabase = getSupabaseClient();
    const { error: submissionError } = await supabase.from('deliverable_submissions').insert({
      deliverable_id: deliverable.id,
      type: input.submissionType,
      name,
      url: url || null,
      note: input.note?.trim() || null,
      submitted_by_user_id: input.actorUserId,
      submitted_by_name: input.actorName,
      submitted_at: nowIso,
    });
    if (submissionError) throw new ProjectError('Unable to submit deliverable work.');
    const { error: statusError } = await supabase
      .from('project_deliverables')
      .update({ status: 'Submitted', updated_at: nowIso })
      .eq('project_id', project.id)
      .eq('id', deliverable.id);
    if (statusError) throw new ProjectError('Submission was saved, but the deliverable could not be marked submitted.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'deliverable_submitted', `Submitted "${deliverable.title}" (${input.submissionType})`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const target = existing.deliverables.find((d) => d.id === input.deliverableId);
  if (!target) throw new ProjectError('Deliverable not found.');
  const isOwner = input.actorRole === 'Owner';
  const isAssignedMember =
    input.actorUserId === target.assignee_user_id &&
    (existing.assigned_to === input.actorUserId ||
      existing.assigned_members.some((member) => member.user_id === input.actorUserId));
  if (!isOwner && !isAssignedMember) throw new ProjectError('You can only submit your own deliverables.');
  if (!isOwner && (target.status === 'Submitted' || target.status === 'Approved')) {
    throw new ProjectError('You can only submit work that is not already awaiting review or approved.');
  }
  const name = input.name.trim();
  if (!name) throw new ProjectError('Submission name is required.');
  const url = input.url?.trim();
  if (input.submissionType === 'link') {
    if (!url || !isValidHttpUrl(url)) throw new ProjectError('A valid submission link (http/https) is required.');
  }
  const nowIso = new Date().toISOString();
  const submission: DeliverableSubmission = { id: createId('sub'), deliverable_id: target.id, type: input.submissionType, name, url: url || undefined, note: input.note?.trim() || undefined, submitted_by_user_id: input.actorUserId, submitted_by_name: input.actorName, submitted_at: nowIso };
  const next: ProjectDeliverable = { ...target, status: 'Submitted', submissions: [submission, ...target.submissions], latest_submission: submission, updated_at: nowIso };
  const updated: Project = { ...existing, deliverables: existing.deliverables.map((d) => (d.id === target.id ? next : d)), activity: [createActivity('deliverable_submitted', `Submitted "${target.title}" (${input.submissionType})`, input.actorName, nowIso), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function reviewDeliverable(input: ReviewDeliverableInput): Promise<Project> {
  assertOwner(input.actorRole, 'review deliverables');
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const deliverable = project.deliverables.find((item) => item.id === input.deliverableId);
    if (!deliverable) throw new ProjectError('Deliverable not found.');
    if (deliverable.status !== 'Submitted') {
      throw new ProjectError('Only submitted deliverables can be approved or returned for revision.');
    }
    const comment = input.comment.trim();
    if (input.decision === 'Revision requested' && !comment) {
      throw new ProjectError('A comment is required when requesting revision.');
    }
    const supabase = getSupabaseClient();
    const { error: reviewError } = await supabase.from('deliverable_reviews').insert({
      deliverable_id: deliverable.id,
      decision: input.decision,
      comment,
      reviewer_user_id: input.actorUserId,
      reviewer_name: input.actorName,
    });
    if (reviewError) throw new ProjectError('Unable to save the deliverable review.');
    const status = input.decision === 'Approved' ? 'Approved' : 'Revision requested';
    const { error: statusError } = await supabase
      .from('project_deliverables')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('project_id', project.id)
      .eq('id', deliverable.id);
    if (statusError) throw new ProjectError('Review was saved, but the deliverable status could not be updated.');
    const activityType: ProjectActivityType = input.decision === 'Approved'
      ? 'deliverable_approved'
      : 'deliverable_revision_requested';
    const message = input.decision === 'Approved'
      ? `Approved "${deliverable.title}"`
      : `Requested revision for "${deliverable.title}"`;
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, activityType, message);
    if (comment) {
      await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'review_comment', `Comment on "${deliverable.title}": ${comment}`);
    }
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }
  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const target = existing.deliverables.find((d) => d.id === input.deliverableId);
  if (!target) throw new ProjectError('Deliverable not found.');
  if (target.status !== 'Submitted') {
    throw new ProjectError('Only submitted deliverables can be approved or returned for revision.');
  }
  const comment = input.comment.trim();
  if (input.decision === 'Revision requested' && !comment) throw new ProjectError('A comment is required when requesting revision.');
  const nowIso = new Date().toISOString();
  const review: DeliverableReviewRecord = { id: createId('rev'), deliverable_id: target.id, decision: input.decision, comment, reviewer_user_id: input.actorUserId, reviewer_name: input.actorName, created_at: nowIso };
  const next: ProjectDeliverable = { ...target, status: input.decision === 'Approved' ? 'Approved' : 'Revision requested', review_history: [review, ...target.review_history], latest_review: review, updated_at: nowIso };
  const type: ProjectActivityType = input.decision === 'Approved' ? 'deliverable_approved' : 'deliverable_revision_requested';
  const message = input.decision === 'Approved' ? `Approved "${target.title}"` : `Requested revision for "${target.title}"`;
  const updated: Project = { ...existing, deliverables: existing.deliverables.map((d) => (d.id === target.id ? next : d)), activity: [createActivity(type, message, input.actorName, nowIso), ...(comment ? [createActivity('review_comment', `Comment on "${target.title}": ${comment}`, input.actorName, nowIso)] : []), ...existing.activity] };
  return persistUpdatedProject(projects, updated);
}

export async function createProjectBlocker(input: CreateProjectBlockerInput): Promise<Project> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) throw new ProjectError('Blocker title is required.');
  if (!description) throw new ProjectError('Blocker description is required.');

  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const isOwner = input.actorRole === 'Owner';
    const isAssignedMember = project.assigned_members.some(
      (member) => member.user_id === input.actorUserId
    );
    if (!isOwner && !isAssignedMember) {
      throw new ProjectError('Only members assigned to this project can report blockers.');
    }
    if (input.deliverableId) {
      const deliverable = project.deliverables.find((item) => item.id === input.deliverableId);
      if (!deliverable) throw new ProjectError('Select a valid project deliverable.');
      if (!isOwner && deliverable.assignee_user_id !== input.actorUserId) {
        throw new ProjectError('You can only link a blocker to your own deliverables.');
      }
    }
    const { error } = await getSupabaseClient().from('project_blockers').insert({
      project_id: project.id,
      deliverable_id: input.deliverableId || null,
      title,
      description,
      reported_by_user_id: input.actorUserId,
      reported_by_name: input.actorName,
      status: 'Open',
    });
    if (error) throw new ProjectError('Unable to report the project blocker.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'blocker_reported', `Reported blocker "${title}"`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const isOwner = input.actorRole === 'Owner';
  const isAssignedMember =
    existing.assigned_to === input.actorUserId ||
    existing.assigned_members.some((member) => member.user_id === input.actorUserId);
  if (!isOwner && !isAssignedMember) {
    throw new ProjectError('Only members assigned to this project can report blockers.');
  }

  if (input.deliverableId) {
    const deliverable = existing.deliverables.find((item) => item.id === input.deliverableId);
    if (!deliverable) throw new ProjectError('Select a valid project deliverable.');
    if (!isOwner && deliverable.assignee_user_id !== input.actorUserId) {
      throw new ProjectError('You can only link a blocker to your own deliverables.');
    }
  }

  const nowIso = new Date().toISOString();
  const blocker: ProjectBlocker = {
    id: createId('blk'),
    project_id: existing.id,
    deliverable_id: input.deliverableId || undefined,
    title,
    description,
    reported_by_user_id: input.actorUserId,
    reported_by_name: input.actorName,
    status: 'Open',
    created_at: nowIso,
  };
  const updated: Project = {
    ...existing,
    blockers: [blocker, ...existing.blockers],
    activity: [
      createActivity('blocker_reported', `Reported blocker "${title}"`, input.actorName, nowIso),
      ...existing.activity,
    ],
  };
  return persistUpdatedProject(projects, updated);
}

export async function resolveProjectBlocker(input: ResolveProjectBlockerInput): Promise<Project> {
  assertOwner(input.actorRole, 'resolve project blockers');
  if (isSupabaseConfigured()) {
    const project = await getPersistedProjectOrThrow(input.workspaceId, input.projectId);
    const blocker = project.blockers.find((item) => item.id === input.blockerId);
    if (!blocker) throw new ProjectError('Blocker not found.');
    if (blocker.status === 'Resolved') return project;
    const nowIso = new Date().toISOString();
    const { error } = await getSupabaseClient()
      .from('project_blockers')
      .update({ status: 'Resolved', resolved_at: nowIso, resolved_by_name: input.actorName })
      .eq('project_id', project.id)
      .eq('id', blocker.id);
    if (error) throw new ProjectError('Unable to resolve the project blocker.');
    await recordSupabaseActivity(project.id, input.actorUserId, input.actorName, 'blocker_resolved', `Resolved blocker "${blocker.title}"`);
    return getPersistedProjectOrThrow(input.workspaceId, input.projectId);
  }

  const projects = readPreviewProjects();
  const existing = getProjectOrThrow(projects, input.workspaceId, input.projectId);
  const target = existing.blockers.find((blocker) => blocker.id === input.blockerId);
  if (!target) throw new ProjectError('Blocker not found.');
  if (target.status === 'Resolved') return existing;

  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    blockers: existing.blockers.map((blocker) =>
      blocker.id === target.id
        ? { ...blocker, status: 'Resolved', resolved_at: nowIso, resolved_by_name: input.actorName }
        : blocker
    ),
    activity: [
      createActivity('blocker_resolved', `Resolved blocker "${target.title}"`, input.actorName, nowIso),
      ...existing.activity,
    ],
  };
  return persistUpdatedProject(projects, updated);
}
/**
 * Deletes a workspace project (Workspace Owner only).
 */
export async function deleteProject(
  workspaceId: string,
  projectId: string,
  actorRole: WorkspaceRole
): Promise<void> {
  if (actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can delete projects.');
  }

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const exists = projects.some(
      (p) => p.id === projectId && p.workspace_id === workspaceId
    );
    if (!exists) {
      throw new ProjectError('Project not found in this workspace.');
    }
    writePreviewProjects(projects.filter((p) => p.id !== projectId));
    return;
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', projectId);

  if (error) {
    throw new ProjectError(error.message || 'Unable to delete project.');
  }
}

/**
 * Computes live dashboard summary metrics, recent projects, and upcoming deadlines
 * over active (non-deactivated) workspace projects.
 */
export function computeDashboardSummary(
  projects: Project[],
  referenceDate: Date = new Date()
): DashboardSummary {
  const activePool = projects.filter((p) => p.is_active !== false);
  const startOfToday = new Date(referenceDate);
  startOfToday.setHours(0, 0, 0, 0);

  const windowEnd = new Date(startOfToday);
  windowEnd.setDate(windowEnd.getDate() + UPCOMING_WINDOW_DAYS);

  const completedProjects = activePool.filter((p) => p.status === 'Completed').length;
  const activeProjects = activePool.filter((p) => p.status !== 'Completed').length;
  const inProgressCount = activePool.filter((p) => p.status === 'In progress').length;
  const inReviewCount = activePool.filter((p) => p.status === 'In review').length;
  const notStartedCount = activePool.filter((p) => p.status === 'Not started').length;
  const onHoldCount = activePool.filter((p) => p.status === 'On hold').length;
  const overdueCount = activePool.filter((p) => isProjectOverdue(p, referenceDate)).length;
  const averageCompletion =
    activePool.length > 0
      ? Math.round(activePool.reduce((sum, p) => sum + p.progress, 0) / activePool.length)
      : 0;

  const upcomingDeadlines = activePool
    .filter((p) => {
      if (p.status === 'Completed' || !p.due_date) return false;
      const due = new Date(`${p.due_date}T00:00:00`);
      return due <= windowEnd;
    })
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const recentProjects = [...activePool]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 5);

  return {
    totalProjects: activePool.length,
    activeProjects,
    completedProjects,
    upcomingDeadlinesCount: upcomingDeadlines.length,
    overdueCount,
    inProgressCount,
    inReviewCount,
    notStartedCount,
    onHoldCount,
    averageCompletion,
    recentProjects,
    upcomingDeadlines: upcomingDeadlines.slice(0, 5),
  };
}

/**
 * Checks whether an active, non-completed project's due date is before today.
 */
export function isProjectOverdue(project: Project, referenceDate: Date = new Date()): boolean {
  if (project.is_active === false || project.status === 'Completed' || !project.due_date) {
    return false;
  }
  const todayIso = referenceDate.toISOString().slice(0, 10);
  return project.due_date < todayIso;
}
