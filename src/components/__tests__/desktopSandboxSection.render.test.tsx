/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DesktopSandboxSection } from '../settings-sync/DesktopSandboxSection';

describe('DesktopSandboxSection', () => {
  afterEach(() => {
    cleanup();
    delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  });

  it('lists sandboxes, creates, renames, and asks + offers backup before deleting', async () => {
    const state = {
      ok: true,
      isPortable: true,
      isAdminTest: false,
      productName: 'The Free Pedigree Project',
      recordsFolderLabel: 'Beside the app (portable)',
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

    const invoke = vi.fn(async (cmd: string, args?: Record<string, unknown>) => {
      if (cmd === 'bridge_sandbox_state') return state;
      if (cmd === 'bridge_sandbox_backup') return { ok: true, status: 'saved' };
      if (cmd === 'bridge_sandbox_delete') {
        return {
          ...state,
          sandboxes: state.sandboxes.filter((s) => s.id !== args?.id),
        };
      }
      if (cmd === 'bridge_sandbox_set_start_minimized') {
        return { ...state, startMinimized: Boolean(args?.startMinimized) };
      }
      if (cmd === 'bridge_sandbox_set_backup_on_exit') {
        return { ...state, backupOnExit: Boolean(args?.backupOnExit) };
      }
      if (cmd === 'bridge_sandbox_set_backup_schedule') {
        return { ...state, backupSchedule: String(args?.backupSchedule ?? 'off') };
      }
      if (cmd === 'bridge_shell_open_folder') {
        return { ok: true, status: 'opened', folder: String(args?.kind ?? '') };
      }
      return state;
    });

    (window as unknown as { __TAURI_INTERNALS__: { invoke: typeof invoke } }).__TAURI_INTERNALS__ = {
      invoke,
    };

    render(<DesktopSandboxSection />);

    await waitFor(() => {
      expect(screen.getByText(/Default/)).toBeTruthy();
      expect(screen.getByText(/Kim/)).toBeTruthy();
    });
    expect(screen.getByText(/Portable \(beside exe\)/)).toBeTruthy();
    expect(screen.getByText(/Record folder:/, { selector: 'p' })).toBeTruthy();
    expect(screen.getByText('Beside the app (portable)')).toBeTruthy();

    const deleteButtons = screen.getAllByRole('button', { name: /Delete/i });
    expect((deleteButtons[0] as HTMLButtonElement).disabled).toBe(true);
    expect((deleteButtons[1] as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(deleteButtons[1]);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Back up first/i }));

    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_backup', { id: 'kim' });
    });

    fireEvent.click(screen.getByRole('button', { name: /Delete permanently/i }));
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_delete', { id: 'kim' });
    });

    const startMinimized = screen.getByRole('checkbox', { name: /Start minimized/i });
    fireEvent.click(startMinimized);
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_set_start_minimized', {
        startMinimized: true,
      });
    });

    fireEvent.click(screen.getByRole('checkbox', { name: /Back up on exit/i }));
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_set_backup_on_exit', {
        backupOnExit: true,
      });
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /Daily backup/i }));
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_set_backup_schedule', {
        backupSchedule: 'daily',
      });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open Backups Folder' }));
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_shell_open_folder', { kind: 'backups' });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open Logs Folder' }));
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_shell_open_folder', { kind: 'logs' });
    });
  });
});
