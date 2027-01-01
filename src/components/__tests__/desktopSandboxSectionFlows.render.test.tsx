// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Desktop Sandbox section flows beyond the first render: creating, switching, renaming, deleting
 * with cancel, backup results, setting toggles, folder failures and error surfacing from the
 * Tauri bridge commands.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesktopSandboxSection } from '../settings-sync/DesktopSandboxSection';

type Sandbox = { id: string; name: string; createdAt: string };
type SandboxState = {
  ok: boolean;
  isPortable: boolean;
  isAdminTest: boolean;
  productName: string;
  recordsFolderLabel: string;
  activeId: string;
  askOnLaunch: boolean;
  startMinimized: boolean;
  backupOnExit: boolean;
  backupSchedule: string;
  sandboxes: Sandbox[];
  error?: string;
};

function baseState(overrides: Partial<SandboxState> = {}): SandboxState {
  return {
    ok: true,
    isPortable: false,
    isAdminTest: true,
    productName: 'The Free Pedigree Project',
    recordsFolderLabel: 'AppData/Pedigree',
    activeId: 'default',
    askOnLaunch: false,
    startMinimized: false,
    backupOnExit: false,
    backupSchedule: 'off',
    sandboxes: [
      { id: 'default', name: 'Default', createdAt: '100' },
      { id: 'kim', name: 'Kim', createdAt: '200' },
    ],
    ...overrides,
  };
}

function installInvoke(invoke: (cmd: string, args?: Record<string, unknown>) => unknown) {
  (window as unknown as { __TAURI_INTERNALS__: { invoke: typeof invoke } }).__TAURI_INTERNALS__ = {
    invoke,
  };
}

afterEach(() => {
  cleanup();
  delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
});

describe('DesktopSandboxSection flows', () => {
  it('creates, creates and switches, renames, switches, cancels delete and toggles settings', async () => {
    let state = baseState();
    const invoke = vi.fn(async (cmd: string, args?: Record<string, unknown>) => {
      if (cmd === 'bridge_sandbox_state') return state;
      if (cmd === 'bridge_sandbox_create') {
        const name = String(args?.name ?? '');
        const id = name.toLowerCase();
        state = {
          ...state,
          sandboxes: [...state.sandboxes, { id, name, createdAt: '300' }],
          activeId: args?.switchTo ? id : state.activeId,
        };
        return state;
      }
      if (cmd === 'bridge_sandbox_rename') {
        state = {
          ...state,
          sandboxes: state.sandboxes.map((s) =>
            s.id === args?.id ? { ...s, name: String(args?.name ?? s.name) } : s
          ),
        };
        return state;
      }
      if (cmd === 'bridge_sandbox_switch') return { ...state, activeId: String(args?.id) };
      if (cmd === 'bridge_sandbox_set_ask_on_launch') {
        state = { ...state, askOnLaunch: Boolean(args?.askOnLaunch) };
        return state;
      }
      if (cmd === 'bridge_sandbox_set_start_minimized') {
        state = { ...state, startMinimized: Boolean(args?.startMinimized) };
        return state;
      }
      return state;
    });
    installInvoke(invoke);

    render(<DesktopSandboxSection />);
    await waitFor(() => expect(screen.getByText(/Kim/)).toBeTruthy());
    expect(screen.getByText(/Installed/)).toBeTruthy();
    expect(screen.getByText(/Admin Test \(isolated\)/)).toBeTruthy();

    // Blank names keep both buttons disabled.
    const nameInput = screen.getByLabelText('New record folder name');
    const createButton = screen.getByRole('button', { name: 'Create' }) as HTMLButtonElement;
    const createSwitch = screen.getByRole('button', { name: /Create & Switch/ }) as HTMLButtonElement;
    expect(createButton.disabled).toBe(true);
    expect(createSwitch.disabled).toBe(true);

    fireEvent.change(nameInput, { target: { value: '  Ranch  ' } });
    expect(screen.getByText(/character/)).toBeTruthy();
    fireEvent.click(createButton);
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_create', { name: 'Ranch', switchTo: false });
    });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Record folder created.'));
    expect((nameInput as HTMLInputElement).value).toBe('');

    fireEvent.change(nameInput, { target: { value: 'Field' } });
    fireEvent.click(createSwitch);
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_create', { name: 'Field', switchTo: true });
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Switching to new record folder…')
    );

    // Rename the active "Field" sandbox; the full-length hint appears at 60 characters.
    fireEvent.click(screen.getAllByRole('button', { name: 'Rename' })[3]);
    const renameInput = screen.getByLabelText('Rename Field') as HTMLInputElement;
    expect(renameInput.value).toBe('Field');
    fireEvent.change(renameInput, { target: { value: 'x'.repeat(60) } });
    expect(screen.getByText('Field is full (60 characters max). Extra text is not added.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_rename', {
        id: 'field',
        name: 'x'.repeat(60),
      });
    });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Record folder renamed.'));

    // Rename cancel, then a blank save does nothing.
    fireEvent.click(screen.getAllByRole('button', { name: 'Rename' })[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Rename Kim')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Rename' })[1]);
    fireEvent.change(screen.getByLabelText('Rename Kim'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(invoke).not.toHaveBeenCalledWith('bridge_sandbox_rename', { id: 'kim', name: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // Switch to Kim.
    fireEvent.click(screen.getAllByRole('button', { name: 'Switch' })[1]);
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_switch', { id: 'kim' });
    });

    // Delete is offered only for a non-active sandbox with siblings; Cancel closes the dialog.
    const deleteButtons = screen.getAllByRole('button', { name: /Delete/ });
    expect(deleteButtons.some((button) => (button as HTMLButtonElement).disabled === false)).toBe(true);
    const enabledDelete = deleteButtons.find(
      (button) => (button as HTMLButtonElement).disabled === false
    ) as HTMLButtonElement;
    fireEvent.click(enabledDelete);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    fireEvent.click(screen.getByRole('checkbox', { name: /Ask which record folder to open on launch/i }));
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_set_ask_on_launch', { askOnLaunch: true });
    });
  });

  it('shows backup failure, action errors, thrown errors and folder errors', async () => {
    const state = baseState();
    const invoke = vi.fn(async (cmd: string, args?: Record<string, unknown>) => {
      if (cmd === 'bridge_sandbox_state') return state;
      if (cmd === 'bridge_sandbox_backup') return { ok: false, status: 'failed', error: 'Disk full' };
      if (cmd === 'bridge_sandbox_rename') return { ...state, ok: false, error: 'Name already taken' };
      if (cmd === 'bridge_sandbox_switch') throw new Error('Bridge offline');
      if (cmd === 'bridge_shell_open_folder') {
        return { ok: false, error: `Cannot open ${String(args?.kind)}` };
      }
      return state;
    });
    installInvoke(invoke);

    render(<DesktopSandboxSection />);
    await waitFor(() => expect(screen.getByText(/Kim/)).toBeTruthy());

    // Backup failed inside the delete warning.
    fireEvent.click(screen.getAllByRole('button', { name: /Delete/ })[1]);
    fireEvent.click(screen.getByRole('button', { name: /Back up first/ }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Disk full'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // Rename refusal from the bridge.
    fireEvent.click(screen.getAllByRole('button', { name: 'Rename' })[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Name already taken'));
    // Close the rename editor before switching sandboxes.
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // Thrown error is surfaced as the alert text.
    fireEvent.click(screen.getByRole('button', { name: 'Switch' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Bridge offline'));

    // Folder failure replaces the notice.
    fireEvent.click(screen.getByRole('button', { name: 'Open Logs Folder' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Cannot open logs'));
  });

  it('reports an empty sandbox list and a state that returns ok:false or rejects', async () => {
    installInvoke(async (cmd: string) => {
      if (cmd === 'bridge_sandbox_state') return baseState({ sandboxes: [], activeId: '' });
      return baseState();
    });
    const { unmount } = render(<DesktopSandboxSection />);
    await waitFor(() =>
      expect(screen.getByText('No separate record folders yet. Create one below to start.')).toBeTruthy()
    );
    unmount();

    installInvoke(async (cmd: string) => {
      if (cmd === 'bridge_sandbox_state') return { ok: false, error: 'State unavailable' };
      return baseState();
    });
    render(<DesktopSandboxSection />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('State unavailable'));
    cleanup();

    installInvoke(async (cmd: string) => {
      if (cmd === 'bridge_sandbox_state') throw new Error('Load exploded');
      return baseState();
    });
    render(<DesktopSandboxSection />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Load exploded'));
  });

  it('falls back to default error messages when the bridge omits the error text', async () => {
    const state = baseState();
    installInvoke(async (cmd: string, args?: Record<string, unknown>) => {
      if (cmd === 'bridge_sandbox_state') return state;
      if (cmd === 'bridge_sandbox_switch') return { ...state, ok: false };
      if (cmd === 'bridge_sandbox_backup') return { ok: true, status: 'canceled' };
      if (cmd === 'bridge_shell_open_folder') return { ok: false };
      if (cmd === 'bridge_sandbox_delete') return { ...state, ok: false };
      return state;
    });
    render(<DesktopSandboxSection />);
    await waitFor(() => expect(screen.getByText(/Kim/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Switch' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Record folder action failed.'));

    fireEvent.click(screen.getAllByRole('button', { name: /Delete/ })[1]);
    fireEvent.click(screen.getByRole('button', { name: /Back up first/ }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Record folder action failed.'));
    fireEvent.click(screen.getByRole('button', { name: /Delete permanently/ }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Record folder action failed.'));

    fireEvent.click(screen.getByRole('button', { name: 'Open Backups Folder' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('folder'));
  });
});
