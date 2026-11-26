import type { WorkspaceAssignee } from '../../services/projectService';
import type { Project, WorkspaceRole } from '../../types';
import { ProjectFormDrawer } from './ProjectFormDrawer';

export interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  assignees: WorkspaceAssignee[];
  onCreated: (project: Project) => void;
}

/**
 * Right-side slide-in drawer for Workspace Owners to create a new project.
 */
export function CreateProjectModal({
  open,
  onClose,
  workspaceId,
  actorRole,
  actorName,
  assignees,
  onCreated,
}: CreateProjectModalProps) {
  return (
    <ProjectFormDrawer
      open={open}
      onClose={onClose}
      mode="create"
      workspaceId={workspaceId}
      actorRole={actorRole}
      actorName={actorName}
      assignees={assignees}
      onSaved={onCreated}
    />
  );
}
