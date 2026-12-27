// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the Read-Only Safe Mode banner: it stays hidden until safe mode is
 * on, then shows the message and actions; export runs through the backup helper; Exit Safe Mode
 * asks inline and can be cancelled with Escape or the Cancel button.
 * PART 2 — FOR AI / DEVELOPERS: Exercises `ReadOnlySafeModeBanner` with the real safe-mode flag,
 * module override and URL recovery-link sync, mocking only the backup helper.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyShellSnapshot } from '../../domain/models';
import {
  READ_ONLY_SAFE_MODE_MESSAGE,
  clearSafeMode,
  getSafeModeReason,
  isSafeModeActive,
} from '../../domain/readOnlySafeMode';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
} from '../../app/moduleHiderIds';
import {
  enableReadOnlySafeMode,
  exitReadOnlySafeMode,
  isReadOnlySafeModeModuleOn,
} from '../../app/readOnlySafeModeGate';
import { saveReadOnlySafeModeBackup } from '../../app/readOnlySafeModeBackup';
import { ReadOnlySafeModeBanner } from '../ReadOnlySafeModeBanner';

vi.mock('../../app/readOnlySafeModeBackup', () => ({
  saveReadOnlySafeModeBackup: vi.fn(async () => undefined),
}));

const saveBackupMock = vi.mocked(saveReadOnlySafeModeBackup);

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
  clearSafeMode();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  saveBackupMock.mockReset();
  saveBackupMock.mockResolvedValue({ filename: 'pedigree-full-backup-test.json' });
});

afterEach(() => {
  cleanup();
  clearSafeMode();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
});

function renderBanner(overrides: {
  onOpenDeveloperTools?: () => void;
  hydrateSnapshotForExport?: () => Promise<ReturnType<typeof buildEmptyShellSnapshot>>;
} = {}) {
  const snapshot = buildEmptyShellSnapshot();
  const onOpenDeveloperTools = overrides.onOpenDeveloperTools ?? vi.fn();
  render(
    <ReadOnlySafeModeBanner
      snapshot={snapshot}
      hydrateSnapshotForExport={overrides.hydrateSnapshotForExport}
      onOpenDeveloperTools={onOpenDeveloperTools}
    />
  );
  return { snapshot, onOpenDeveloperTools };
}

describe('ReadOnlySafeModeBanner', () => {
  it('is hidden while safe mode is off and does not activate the module', () => {
    renderBanner();
    expect(screen.queryByRole('region', { name: 'Read-Only Safe Mode' })).toBeNull();
    expect(isSafeModeActive()).toBe(false);
    expect(isReadOnlySafeModeModuleOn()).toBe(false);
  });

  it('shows the message and actions while safe mode is on and opens Developer Tools', () => {
    enableReadOnlySafeMode('keeper');
    const { onOpenDeveloperTools } = renderBanner();

    const region = screen.getByRole('region', { name: 'Read-Only Safe Mode' });
    expect(region.textContent).toContain(READ_ONLY_SAFE_MODE_MESSAGE);
    expect(screen.getByRole('button', { name: 'Export Backup' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Exit Safe Mode' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open Developer Tools' }));
    expect(onOpenDeveloperTools).toHaveBeenCalledTimes(1);
  });

  it('turns a ?safe=1 recovery link into a stored reason and shows the banner', async () => {
    window.history.replaceState({}, '', '/?safe=1');
    renderBanner();

    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Read-Only Safe Mode' })).toBeTruthy()
    );
    expect(getSafeModeReason()).toBe('recovery-link');
    expect(isReadOnlySafeModeModuleOn()).toBe(true);
  });

  it('exports through the backup helper and stays up when export fails, then can retry', async () => {
    enableReadOnlySafeMode('keeper');
    const hydrate = vi.fn(async () => buildEmptyShellSnapshot());
    const { snapshot } = renderBanner({ hydrateSnapshotForExport: hydrate });

    fireEvent.click(screen.getByRole('button', { name: 'Export Backup' }));
    await waitFor(() => expect(saveBackupMock).toHaveBeenCalledTimes(1));
    expect(saveBackupMock).toHaveBeenCalledWith({
      liveSnapshot: snapshot,
      hydrateSnapshotForExport: hydrate,
    });

    saveBackupMock.mockRejectedValueOnce(new Error('no room'));
    fireEvent.click(screen.getByRole('button', { name: 'Export Backup' }));
    await waitFor(() => expect(saveBackupMock).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('region', { name: 'Read-Only Safe Mode' })).toBeTruthy();

    saveBackupMock.mockResolvedValueOnce({ filename: 'pedigree-full-backup-test.json' });
    fireEvent.click(screen.getByRole('button', { name: 'Export Backup' }));
    await waitFor(() => expect(saveBackupMock).toHaveBeenCalledTimes(3));
  });

  it('asks inline before leaving safe mode and cancels with the button or Escape', () => {
    enableReadOnlySafeMode('keeper');
    renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancel);

    fireEvent.click(cancel);
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();
    expect(isSafeModeActive()).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();
    expect(isSafeModeActive()).toBe(true);
  });

  it('leaves safe mode on Yes, allow saves and hides the banner', () => {
    enableReadOnlySafeMode('keeper');
    renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, allow saves' }));

    expect(isSafeModeActive()).toBe(false);
    expect(isReadOnlySafeModeModuleOn()).toBe(false);
    expect(screen.queryByRole('region', { name: 'Read-Only Safe Mode' })).toBeNull();
  });

  it('exitReadOnlySafeMode clears the stored flag and module override from outside the banner', () => {
    enableReadOnlySafeMode('keeper');
    expect(isSafeModeActive()).toBe(true);
    exitReadOnlySafeMode();
    expect(isSafeModeActive()).toBe(false);
    expect(isReadOnlySafeModeModuleOn()).toBe(false);
  });
});
