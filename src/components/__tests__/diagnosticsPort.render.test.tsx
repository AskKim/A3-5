// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The crash surfaces must reach diagnostics through the injected port, not the storage module, so a
 * test can feed them a notice list without IndexedDB.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type AsyncErrorNotice,
  type DiagnosticsPort,
  type PausedBackgroundJob,
} from '../../app/ports/diagnostics';
import { AsyncErrorToastHost } from '../AsyncErrorToastHost';

const NOTICE: AsyncErrorNotice = {
  id: 'toast-1',
  title: 'Storage write failed',
  detail: 'The workspace snapshot could not be written.',
  timestampMs: 1_764_000_000_000,
  severity: 'error',
  sticky: true,
  category: 'storage',
};

const buildPort = (over: Partial<DiagnosticsPort> = {}): DiagnosticsPort => ({
  ...getDiagnosticsPort(),
  getActiveAsyncErrorToasts: vi.fn(() => [NOTICE]),
  subscribeAsyncErrorToasts: vi.fn(() => () => {}),
  subscribePausedBackgroundJobs: vi.fn(() => () => {}),
  getPausedBackgroundJobs: vi.fn(() => []),
  dismissAsyncErrorToast: vi.fn(),
  resumePausedBackgroundJob: vi.fn(async () => true),
  ...over,
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
});

describe('diagnostics port', () => {
  it('swaps and restores the active diagnostics port', () => {
    const browser = getDiagnosticsPort();
    const fake = buildPort();
    setDiagnosticsPort(fake);
    expect(getDiagnosticsPort()).toBe(fake);
    resetDiagnosticsPort();
    expect(getDiagnosticsPort()).toBe(browser);
  });

  it('renders the toast host from the injected notice list and dismisses through the port', async () => {
    const port = buildPort();
    setDiagnosticsPort(port);

    render(
      <AsyncErrorToastHost onOpenDiagnostics={() => {}} isOnSettingsRoute={false} />
    );

    expect(await screen.findByText('Storage write failed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /dismiss storage write failed/i }));
    await waitFor(() => expect(port.dismissAsyncErrorToast).toHaveBeenCalledWith(NOTICE.id));
  });

  it('opens diagnostics from a sticky notice and hides that action on the settings route', async () => {
    const port = buildPort({
      getActiveAsyncErrorToasts: vi.fn((): AsyncErrorNotice[] => [
        { ...NOTICE, canOpenDiagnostics: true },
      ]),
    });
    setDiagnosticsPort(port);
    const onOpenDiagnostics = vi.fn();

    const { unmount } = render(
      <AsyncErrorToastHost
        onOpenDiagnostics={onOpenDiagnostics}
        isOnSettingsRoute={false}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Open Diagnostics' }));
    expect(port.dismissAsyncErrorToast).toHaveBeenCalledWith(NOTICE.id);
    expect(onOpenDiagnostics).toHaveBeenCalledTimes(1);
    unmount();

    // Already on Settings: the shortcut is noise, so only Dismiss stays.
    render(
      <AsyncErrorToastHost onOpenDiagnostics={onOpenDiagnostics} isOnSettingsRoute />
    );
    expect(await screen.findByRole('button', { name: 'Dismiss' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open Diagnostics' })).toBeNull();
  });

  it('offers the backup recovery route and calls it after dismissing', async () => {
    const port = buildPort({
      getActiveAsyncErrorToasts: vi.fn((): AsyncErrorNotice[] => [
        { ...NOTICE, id: 'toast-2', canOpenBackups: true, sticky: false, severity: 'warning' },
      ]),
    });
    setDiagnosticsPort(port);
    const onOpenBackups = vi.fn();

    render(
      <AsyncErrorToastHost
        onOpenDiagnostics={() => {}}
        isOnSettingsRoute={false}
        onOpenBackups={onOpenBackups}
        isOnBackupsRoute={false}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: /open recovery & backups/i }));
    expect(port.dismissAsyncErrorToast).toHaveBeenCalledWith('toast-2');
    expect(onOpenBackups).toHaveBeenCalledTimes(1);
  });

  it('shows a paused severe job and resumes it once, ignoring a minor pause', async () => {
    let finishResume: ((value: boolean) => void) | undefined;
    const port = buildPort({
      getActiveAsyncErrorToasts: vi.fn((): AsyncErrorNotice[] => []),
      getPausedBackgroundJobs: vi.fn((): PausedBackgroundJob[] => [
        {
          taskId: 'task-1',
          label: 'Photo import',
          pausedAtMs: 1_764_000_000_000,
          severity: 'severity',
          severityReason: 'The device ran out of memory.',
          resumeHandler: () => {},
        },
        {
          taskId: 'task-2',
          label: 'Cache warm',
          pausedAtMs: 1_764_000_000_000,
          severity: 'minor',
          resumeHandler: () => {},
        },
      ]),
      resumePausedBackgroundJob: vi.fn(
        () => new Promise<boolean>((resolve) => {
          finishResume = resolve;
        })
      ),
    });
    setDiagnosticsPort(port);

    render(<AsyncErrorToastHost onOpenDiagnostics={() => {}} isOnSettingsRoute={false} />);

    expect(await screen.findByText(/Photo import Paused/)).toBeTruthy();
    expect(screen.getByText('The device ran out of memory.')).toBeTruthy();
    expect(screen.queryByText(/Cache warm/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /tap to resume/i }));
    expect(port.resumePausedBackgroundJob).toHaveBeenCalledWith('task-1');
    expect(screen.getByRole('button', { name: /resuming/i })).toBeTruthy();

    finishResume?.(true);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /tap to resume/i })).toBeTruthy()
    );
  });
});
