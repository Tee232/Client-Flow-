import { fireEvent, render, screen } from '@testing-library/react';
import {
  Button,
  Checkbox,
  DropdownMenu,
  Input,
  Modal,
  PasswordInput,
  Select,
  StatusBadge,
  ToastProvider,
  Toggle,
  useToast,
} from './index';

function ToastTester() {
  const { pushToast } = useToast();
  return (
    <Button onClick={() => pushToast({ title: 'Saved changes', variant: 'success' })}>
      Notify
    </Button>
  );
}

describe('Stage 1 reusable UI components', () => {
  it('toggles password visibility with accessible labels', () => {
    render(<PasswordInput label="Password" />);

    const input = screen.getByLabelText('Password') as HTMLInputElement;
    expect(input.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input.type).toBe('password');
  });

  it('renders validation errors on form inputs and selects', () => {
    render(
      <>
        <Input label="Email" error="Invalid email" />
        <Select
          label="Role"
          options={[{ value: 'member', label: 'Team Member' }]}
          error="Role is required"
        />
      </>
    );

    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
    expect(screen.getByLabelText('Role')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Role is required')).toBeInTheDocument();
  });

  it('handles checkbox and toggle interactions', () => {
    const onToggle = vi.fn();
    render(
      <>
        <Checkbox label="Accept terms" defaultChecked={false} />
        <Toggle label="Dark density" checked={false} onChange={onToggle} />
      </>
    );

    const checkbox = screen.getByRole('checkbox', { name: 'Accept terms' });
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    const switchBtn = screen.getByRole('switch', { name: 'Dark density' });
    fireEvent.click(switchBtn);
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('opens and closes modal on Escape and close button', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Invite Member">
        <p>Body</p>
      </Modal>
    );

    expect(screen.getByRole('dialog', { name: 'Invite Member' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('opens dropdown menu and invokes item handler', () => {
    const onSelect = vi.fn();
    render(
      <DropdownMenu
        triggerLabel="View options"
        trigger={<span>Options</span>}
        items={[{ id: 'board', label: 'Board view', onSelect }]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'View options' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Board view' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('renders toast notifications and dismisses them', () => {
    render(
      <ToastProvider>
        <ToastTester />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(screen.getByText('Saved changes')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('Saved changes')).not.toBeInTheDocument();
  });

  it('renders status badges with text labels', () => {
    render(<StatusBadge status="Pending" />);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });
});
