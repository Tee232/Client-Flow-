import { AlertCircle, FolderKanban, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PageHeader } from '../components/layout';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '../components/ui';

export interface PlaceholderPageProps {
  title: string;
  description: string;
  stageLabel: string;
}

/**
 * Route placeholder for upcoming implementation stages (Stages 3–6).
 */
export function PlaceholderPage({ title, description, stageLabel }: PlaceholderPageProps) {
  const location = useLocation();
  const state = location.state as { accessDenied?: boolean; attemptedPath?: string } | null;

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={description}
        actions={
          <Link to="/design-system">
            <Button variant="outline" leftIcon={<Sparkles className="h-4 w-4" />}>
              Inspect Design System
            </Button>
          </Link>
        }
      />

      {state?.accessDenied && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3.5 text-[13px] text-[var(--color-error-text)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Access denied: only Workspace Owners can access{' '}
            <code>{state.attemptedPath ?? 'that page'}</code>.
          </span>
        </div>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{stageLabel}</CardTitle>
            <CardDescription>
              This protected route awaits its dedicated implementation stage.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title={`${title} screen scheduled`}
            description="Authentication and route protection are active; business features for this screen will be built in the scheduled stage."
          />
        </CardContent>
      </Card>
    </div>
  );
}
