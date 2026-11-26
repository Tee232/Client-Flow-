import { MoreHorizontal, Plus, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  DropdownMenu,
  EmptyState,
  Input,
  LoadingState,
  Modal,
  PasswordInput,
  RadioGroup,
  Select,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  ThemeSwitcher,
  Toggle,
  useToast,
} from '../components/ui';
import { useTheme } from '../hooks/useTheme';

const SAMPLE_ROWS = [
  {
    name: 'Brand Identity Refresh',
    client: 'Northstar Goods',
    status: 'In progress' as const,
    progress: '65%',
  },
  {
    name: 'Autumn Campaign Site',
    client: 'Verge Studio',
    status: 'In review' as const,
    progress: '90%',
  },
  {
    name: 'Packaging System',
    client: 'Kora Botanicals',
    status: 'Completed' as const,
    progress: '100%',
  },
];

/**
 * Stage 1 Design System & Component Foundation verification page.
 */
export function DesignSystemPage() {
  const { theme, resolvedTheme } = useTheme();
  const { pushToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [checked, setChecked] = useState(true);
  const [toggleOn, setToggleOn] = useState(true);
  const [radioValue, setRadioValue] = useState('list');
  const [selectValue, setSelectValue] = useState('in_progress');
  const [selectedAction, setSelectedAction] = useState('List view');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Design System Foundation"
        description={`Stage 1 tokens, typography (Manrope & Source Sans 3), reusable components, and theme switcher (active: ${theme} → ${resolvedTheme}).`}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() =>
                pushToast({
                  title: 'Design tokens active',
                  description: `Currently rendering ${resolvedTheme} theme tokens.`,
                  variant: 'info',
                })
              }
            >
              Trigger Toast
            </Button>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
              Open Sample Modal
            </Button>
          </>
        }
      />

      {/* Theme & Color Tokens */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Theme & Brand Tokens</CardTitle>
              <CardDescription>
                Switch between Light, Dark, and System preferences with zero-flash persistence.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ThemeSwitcher />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                <div className="h-8 rounded-[var(--radius-xs)] bg-[var(--color-primary)]" />
                <p className="mt-2 text-[12px] font-semibold">Primary</p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                <div className="h-8 rounded-[var(--radius-xs)] bg-[var(--color-accent)]" />
                <p className="mt-2 text-[12px] font-semibold">Accent</p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                <div className="h-8 rounded-[var(--radius-xs)] bg-[var(--color-surface-secondary)]" />
                <p className="mt-2 text-[12px] font-semibold">Surface 2</p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                <div className="h-8 rounded-[var(--radius-xs)] bg-[var(--color-success)]" />
                <p className="mt-2 text-[12px] font-semibold">Semantic</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Buttons & Menus</CardTitle>
              <CardDescription>
                Small (32px), Medium (40px), Large (44px) buttons and keyboard-accessible menus.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button loading>Saving</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small 32px</Button>
              <Button size="md">Medium 40px</Button>
              <Button size="lg">Large 44px</Button>
              <DropdownMenu
                triggerLabel="Open view options"
                trigger={
                  <span className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[14px] font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]">
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span>{selectedAction}</span>
                  </span>
                }
                items={[
                  {
                    id: 'list',
                    label: 'List view',
                    selected: selectedAction === 'List view',
                    onSelect: () => setSelectedAction('List view'),
                  },
                  {
                    id: 'board',
                    label: 'Board view',
                    selected: selectedAction === 'Board view',
                    onSelect: () => setSelectedAction('Board view'),
                  },
                  {
                    id: 'archive',
                    label: 'Reset preview',
                    destructive: true,
                    onSelect: () =>
                      pushToast({
                        title: 'Preview reset',
                        variant: 'warning',
                      }),
                  },
                ]}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Form controls */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Form Controls</CardTitle>
            <CardDescription>
              44px minimum touch targets, explicit labels, helper text, and validation states.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Input
            label="Project name"
            placeholder="e.g. Brand Identity Refresh"
            helperText="Visible across dashboard, list, and board views."
          />
          <PasswordInput
            label="Password"
            placeholder="Enter password"
            helperText="Includes accessible visibility toggle."
          />
          <Input
            label="Client email"
            type="email"
            defaultValue="invalid-email"
            error="Enter a valid email address."
          />
          <Select
            label="Project status"
            value={selectValue}
            onChange={(e) => setSelectValue(e.target.value)}
            options={[
              { value: 'not_started', label: 'Not started' },
              { value: 'in_progress', label: 'In progress' },
              { value: 'in_review', label: 'In review' },
              { value: 'completed', label: 'Completed' },
              { value: 'on_hold', label: 'On hold' },
            ]}
          />
          <Textarea
            label="Project description"
            placeholder="Describe project scope and deliverables..."
          />
          <div className="space-y-3">
            <Checkbox
              label="Notify assigned team member"
              description="Enabled when project assignments change."
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />
            <Toggle
              label="Compact dashboard density"
              description="Demonstrates accessible switch control."
              checked={toggleOn}
              onChange={setToggleOn}
            />
            <RadioGroup
              label="Default view preference"
              value={radioValue}
              onChange={setRadioValue}
              options={[
                { value: 'list', label: 'List view' },
                { value: 'board', label: 'Board view' },
              ]}
            />
          </div>
        </CardContent>
      </Card>

      {/* Status Badges & Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Status Badges & Table</CardTitle>
            <CardDescription>
              Status pills pair colour with icons and text; tables use 54px rows and subtle horizontal dividers.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="Not started" />
            <StatusBadge status="In progress" />
            <StatusBadge status="In review" />
            <StatusBadge status="Completed" />
            <StatusBadge status="On hold" />
            <StatusBadge status="Pending" />
            <StatusBadge status="Accepted" />
            <StatusBadge status="Expired" />
            <StatusBadge status="Revoked" />
            <StatusBadge status="Overdue" />
            <Badge tone="accent" icon={<Sparkles className="h-3.5 w-3.5" />}>
              Accent Pill
            </Badge>
          </div>

          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SAMPLE_ROWS.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell className="font-semibold">{row.name}</TableCell>
                    <TableCell className="text-[var(--color-text-secondary)]">
                      {row.client}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell>{row.progress}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Loading & Empty states */}
      <div className="grid gap-6 md:grid-cols-2">
        <LoadingState label="Loading workspace resources..." />
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching records"
          description="Empty states keep guidance clear and offer a concise next action."
          action={
            <Button
              variant="outline"
              onClick={() => pushToast({ title: 'Action triggered', variant: 'success' })}
            >
              Reset filter
            </Button>
          }
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Foundation Modal"
        description="Modals support 480px/640px widths, Escape dismissal, and consistent bottom actions."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false);
                pushToast({
                  title: 'Modal confirmed',
                  description: 'Toast notification triggered from modal action.',
                  variant: 'success',
                });
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          This modal verifies surface contrast, border radius (12px), and keyboard dismissal in both light and dark themes.
        </p>
      </Modal>
    </div>
  );
}
