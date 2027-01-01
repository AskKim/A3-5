// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining behaviour paths for `DesktopSandboxSection`: load errors, empty/installed states,
 * create/switch/rename, backup and delete failures, folder errors, and the name-length hints.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DesktopSandboxSection } from '../settings-sync/DesktopSandboxSection';
import type {
  DesktopOpenFolderResult,
  DesktopSandboxBackupResult,
  DesktopSandboxClient,
  DesktopSandboxState,
} from '@engine/bridge/desktopSandboxClient';

const baseState: DesktopSandboxState = {
  ok: true,
  isPortable: false,
  isAdminTest: true,
  productName: 'The Free Pedigree Project',
  recordsFolderLabel: 'Program Files (installed)',
  activeId: 'default',
  askOnLaunch: false,
  startMinimized: false,
  backupOnExit: false,
  backupSchedule: 'off',
  sandboxes: [
    { id: 'default', name: 'Default', createdAt: '100' },
    { id: 'kim', name: 'Kim', createdAt: '200' },
  ],
};

function installClient() {
  const client = {
    getState: vi.fn(async () => baseState),
    create: vi.fn(async (name: string, switchTo = false) => ({
      ...baseState,
      ok: true,
      activeId: switchTo ? 'new-1' : baseState.activeId,
      sandboxes: [
        ...baseState.sandboxes,
        ...(name ? [{ id: 'new-1', name, createdAt: '300' }] : []),
      ],
    })),
    switchTo: vi.fn(async (id: string) => ({ ...baseState, activeId: id })),
    rename: vi.fn(async (id: string, name: string) => ({
      ...baseState,
      sandboxes: baseState.sandboxes.map((entry) =>
        entry.id === id ? { ...entry, name } : entry
      ),
    })),
    remove: vi.fn(async (id: string) => ({
      ...baseState,
      sandboxes: baseState.sandboxes.filter((entry) => entry.id !== id),
    })),
    backup: vi.fn(async (): Promise<DesktopSandboxBackupResult> => ({ ok: true, status: 'saved' })),
    setAskOnLaunch: vi.fn(async (askOnLaunch: boolean) => ({ ...baseState, askOnLaunch })),
    setStartMinimized: vi.fn(async (startMinimized: boolean) => ({ ...baseState, startMinimized })),
    setBackupOnExit: vi.fn(async (backupOnExit: boolean) => ({ ...baseState, backupOnExit })),
    setBackupSchedule: vi.fn(async (backupSchedule: 'off' | 'daily') => ({
      ...baseState,
      backupSchedule,
    })),
    openFolder: vi.fn(async (): Promise<DesktopOpenFolderResult> => ({ ok: true, status: 'opened' })),
  };
  return client;
}

vi.mock('@engine/bridge/desktopSandboxClient', () => ({
  createDesktopSandboxClient: vi.fn(),
}));

async function clientReturning(client: DesktopSandboxClient | null) {
  const mod = await import('@engine/bridge/desktopSandboxClient');
  vi.mocked(mod.createDesktopSandboxClient).mockReturnValue(client);
  return client;
}

afterEach(() => {
  cleanup();
  delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('DesktopSandboxSection remaining paths', () => {
  it('renders nothing without a desktop client and handles a noisy load', async () => {
    await clientReturning(null);
    const { container } = render(<DesktopSandboxSection />);
    expect(container.firstChild).toBeNull();

    cleanup();
    const rejecting = installClient();
    rejecting.getState.mockRejectedValueOnce(new Error('bridge missing'));
    await clientReturning(rejecting);
    render(<DesktopSandboxSection />);
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'bridge missing');

    cleanup();
    const rejectingString = installClient();
    rejectingString.getState.mockRejectedValueOnce('bridge gone');
    await clientReturning(rejectingString);
    render(<DesktopSandboxSection />);
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'bridge gone');

    cleanup();
    const failed = installClient();
    failed.getState.mockResolvedValueOnce({ ...baseState, ok: false });
    await clientReturning(failed);
    render(<DesktopSandboxSection />);
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Could not load record folders.'
    );
  });

  it('ignores getState results and errors that arrive after unmount', async () => {
    let resolveState: ((state: DesktopSandboxState) => void) | undefined;
    const resolving = installClient();
    resolving.getState.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveState = resolve;
        })
    );
    await clientReturning(resolving);
    const first = render(<DesktopSandboxSection />);
    first.unmount();
    resolveState?.(baseState);
    await Promise.resolve();

    let rejectState: ((err: Error) => void) | undefined;
    const rejecting = installClient();
    rejecting.getState.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectState = reject;
        })
    );
    await clientReturning(rejecting);
    const second = render(<DesktopSandboxSection />);
    second.unmount();
    rejectState?.(new Error('late load error'));
    await Promise.resolve();
  });

  it('shows the installed admin banner, empty list and name-length hints', async () => {
    const client = installClient();
    client.getState.mockResolvedValueOnce({ ...baseState, sandboxes: [] });
    await clientReturning(client);
    render(<DesktopSandboxSection />);
    await screen.findByText('No separate record folders yet. Create one below to start.');
    expect(screen.getByText(/Installed/).textContent).toContain('Admin Test (isolated)');

    const input = screen.getByLabelText('New record folder name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'a'.repeat(59) } });
    expect(screen.getByText(/1 character left/)).toBeTruthy();
    fireEvent.change(input, { target: { value: 'a'.repeat(60) } });
    expect(screen.getByText(/Field is full \(60 characters max\)/)).toBeTruthy();
  });

  it('creates, creates and switches, switches, renames, cancels rename, and blocks blank names', async () => {
    const client = installClient();
    await clientReturning(client);
    render(<DesktopSandboxSection />);
    await screen.findByText(/Default/);

    fireEvent.change(screen.getByLabelText('New record folder name'), { target: { value: '  Herd  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    await waitFor(() => expect(client.create).toHaveBeenCalledWith('Herd', false));
    expect(await screen.findByText(/Record folder created\./)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('New record folder name'), { target: { value: 'Second' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create & Switch' }));
    await waitFor(() => expect(client.create).toHaveBeenCalledWith('Second', true));
    expect(await screen.findByText(/Switching to new record folder/)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Switch' })[1]!);
    await waitFor(() => expect(client.switchTo).toHaveBeenCalledWith('kim'));

    fireEvent.click(screen.getAllByRole('button', { name: 'Rename' })[1]!);
    const renameInput = screen.getByLabelText('Rename Kim') as HTMLInputElement;
    fireEvent.change(renameInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(client.rename).not.toHaveBeenCalledWith('kim', '   ');

    fireEvent.change(renameInput, { target: { value: 'Kim 2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(client.rename).toHaveBeenCalledWith('kim', 'Kim 2'));
    expect(await screen.findByText(/Record folder renamed\./)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Rename' })[0]!);
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]!);
    expect(screen.queryByLabelText('Rename Default')).toBeNull();
  });

  it('reports a failed create default message without clearing the typed name', async () => {
    const client = installClient();
    client.create.mockResolvedValueOnce({ ...baseState, ok: false });
    await clientReturning(client);
    render(<DesktopSandboxSection />);
    await screen.findByText(/Default/);

    fireEvent.change(screen.getByLabelText('New record folder name'), { target: { value: 'Bad' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByText('Record folder action failed.')).toBeTruthy();
    expect((screen.getByLabelText('New record folder name') as HTMLInputElement).value).toBe('Bad');

    client.create.mockRejectedValueOnce('disk full');
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByText('disk full')).toBeTruthy();
  });

  it('covers backup failures, delete confirmation cancel and failure, ask-on-launch and settings', async () => {
    const client = installClient();
    client.backup.mockResolvedValueOnce({ ok: false, status: 'failed' });
    await clientReturning(client);
    render(<DesktopSandboxSection />);
    await screen.findByText(/Kim/);

    fireEvent.click(screen.getAllByRole('button', { name: /Delete/ })[1]!);
    fireEvent.click(screen.getByRole('button', { name: /Back up first/ }));
    expect(await screen.findByText('Backup failed.')).toBeTruthy();

    client.backup.mockResolvedValueOnce({ ok: false, status: 'failed', error: 'zip failed' });
    fireEvent.click(screen.getByRole('button', { name: /Back up first/ }));
    expect(await screen.findByText('zip failed')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: /Delete/ })[1]!);
    client.remove.mockResolvedValueOnce({ ...baseState, ok: false, error: 'locked' });
    fireEvent.click(screen.getByRole('button', { name: /Delete permanently/ }));
    expect(await screen.findByText('locked')).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: /Ask which record folder/ }));
    await waitFor(() => expect(client.setAskOnLaunch).toHaveBeenCalledWith(true));

    fireEvent.click(screen.getByRole('checkbox', { name: /Daily backup/ }));
    await waitFor(() => expect(client.setBackupSchedule).toHaveBeenCalledWith('daily'));
    fireEvent.click(screen.getByRole('checkbox', { name: /Daily backup/ }));
    await waitFor(() => expect(client.setBackupSchedule).toHaveBeenCalledWith('off'));
  });

  it('reports fallback and explicit open-folder failures', async () => {
    const client = installClient();
    await clientReturning(client);
    render(<DesktopSandboxSection />);
    await screen.findByText(/Default/);

    client.openFolder.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByRole('button', { name: 'Open Backups Folder' }));
    expect(await screen.findByText('Could not open folder.')).toBeTruthy();

    client.openFolder.mockResolvedValueOnce({ ok: false, error: 'no logs' });
    fireEvent.click(screen.getByRole('button', { name: 'Open Logs Folder' }));
    expect(await screen.findByText('no logs')).toBeTruthy();
  });

  it('does not act twice while a request is still busy', async () => {
    const client = installClient();
    let release: (() => void) | undefined;
    client.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () =>
            resolve({
              ...baseState,
              sandboxes: [...baseState.sandboxes, { id: 'new-1', name: 'Slow', createdAt: '300' }],
            });
        })
    );
    await clientReturning(client);
    render(<DesktopSandboxSection />);
    await screen.findByText(/Default/);

    fireEvent.change(screen.getByLabelText('New record folder name'), { target: { value: 'Slow' } });
    const create = screen.getByRole('button', { name: 'Create' }) as HTMLButtonElement;
    fireEvent.click(create);
    expect(create.disabled).toBe(true);
    fireEvent.click(create);
    fireEvent.click(screen.getAllByRole('button', { name: 'Rename' })[0]!);
    expect(client.create).toHaveBeenCalledTimes(1);
    release?.();
    await screen.findByText(/Record folder created\./);
    expect(create.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('New record folder name'), { target: { value: 'Again' } });
    expect(create.disabled).toBe(false);
  });
});
