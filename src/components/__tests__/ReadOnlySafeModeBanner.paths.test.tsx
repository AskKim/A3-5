// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Read-Only Safe Mode banner: visibility gate, export success/failure, developer-tools door and
 * the inline-confirm exit flow including Escape, cancel and listener teardown.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';

const state = vi.hoisted(() => ({
  storedActive: false,
  moduleOn: false,
  saveBackup: vi.fn(),
  syncModule: vi.fn(),
  exitSafeMode: vi.fn(),
  subscribeSafeMode: vi.fn(() => () => undefined),
  subscribeModuleOverrides: vi.fn(() => () => undefined),
}));

vi.mock('../../domain/readOnlySafeMode', () => ({
  READ_ONLY_SAFE_MODE_MESSAGE: 'Read-Only Safe Mode is on — export your data first.',
  subscribeSafeMode: state.subscribeSafeMode,
  isSafeModeActive: () => state.storedActive,
}));

vi.mock('../../app/moduleHiderIds', () => ({
  subscribeSandboxModuleOverrides: state.subscribeModuleOverrides,
}));

vi.mock('../../app/readOnlySafeModeGate', () => ({
  isReadOnlySafeModeModuleOn: () => state.moduleOn,
  syncReadOnlySafeModeModule: state.syncModule,
  exitReadOnlySafeMode: state.exitSafeMode,
}));

vi.mock('../../app/readOnlySafeModeBackup', () => ({
  saveReadOnlySafeModeBackup: state.saveBackup,
}));

import { ReadOnlySafeModeBanner } from '../ReadOnlySafeModeBanner';

const snapshot = makeEmptySnapshot();
const hydrateSnapshotForExport = vi.fn(async (s?: WorkspaceSnapshot) => s ?? snapshot);

function renderBanner(onOpenDeveloperTools = vi.fn()) {
  const view = render(
    <ReadOnlySafeModeBanner
      snapshot={snapshot}
      hydrateSnapshotForExport={hydrateSnapshotForExport}
      onOpenDeveloperTools={onOpenDeveloperTools}
    />
  );
  return { ...view, onOpenDeveloperTools };
}

beforeEach(() => {
  state.storedActive = false;
  state.moduleOn = false;
  state.saveBackup.mockReset().mockResolvedValue(undefined);
  state.syncModule.mockReset();
  state.exitSafeMode.mockReset();
  hydrateSnapshotForExport.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ReadOnlySafeModeBanner', () => {
  it('renders nothing until the module override is on, and stays up with only the module on', () => {
    const { container, rerender } = render(
      <ReadOnlySafeModeBanner snapshot={snapshot} onOpenDeveloperTools={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();

    state.storedActive = true;
    rerender(
      <ReadOnlySafeModeBanner snapshot={snapshot} onOpenDeveloperTools={vi.fn()} />
    );
    expect(screen.queryByRole('region', { name: 'Read-Only Safe Mode' })).toBeNull();

    state.storedActive = false;
    state.moduleOn = true;
    rerender(
      <ReadOnlySafeModeBanner snapshot={snapshot} onOpenDeveloperTools={vi.fn()} />
    );
    expect(screen.getByRole('region', { name: 'Read-Only Safe Mode' })).toBeTruthy();
  });

  it('shows the strip while active and syncs the hidden module override', () => {
    state.storedActive = true;
    state.moduleOn = true;
    renderBanner();

    expect(screen.getByRole('region', { name: 'Read-Only Safe Mode' })).toBeTruthy();
    expect(screen.getByText('Read-Only Safe Mode is on — export your data first.')).toBeTruthy();
    expect(state.syncModule).toHaveBeenCalledTimes(1);
  });

  it('exports a backup through the app layer and opens developer tools', async () => {
    state.storedActive = true;
    state.moduleOn = true;
    const { onOpenDeveloperTools } = renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Export Backup' }));
    await waitFor(() =>
      expect(state.saveBackup).toHaveBeenCalledWith({
        liveSnapshot: snapshot,
        hydrateSnapshotForExport,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open Developer Tools' }));
    expect(onOpenDeveloperTools).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the banner on screen when export fails so the keeper can retry', async () => {
    state.storedActive = true;
    state.moduleOn = true;
    state.saveBackup.mockRejectedValueOnce(new Error('quota exceeded'));
    renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Export Backup' }));
    await waitFor(() => expect(state.saveBackup).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('region', { name: 'Read-Only Safe Mode' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Export Backup' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Export Backup' }));
    await waitFor(() => expect(state.saveBackup).toHaveBeenCalledTimes(2));
  });

  it('asks for inline confirmation before exiting safe mode', () => {
    state.storedActive = true;
    state.moduleOn = true;
    renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancel);
    expect(state.exitSafeMode).not.toHaveBeenCalled();

    fireEvent.click(cancel);
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Exit Safe Mode' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, allow saves' }));
    expect(state.exitSafeMode).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();
  });

  it('closes the confirmation on Escape and removes the keydown listener on unmount', () => {
    state.storedActive = true;
    state.moduleOn = true;
    const addSpy = vi.spyOn(document, 'addEventListener');
    const removeSpy = vi.spyOn(document, 'removeEventListener');

    const { unmount } = renderBanner();
    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    expect(addSpy.mock.calls.some(([type]) => type === 'keydown')).toBe(true);

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();
    expect(removeSpy.mock.calls.some(([type]) => type === 'keydown')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    unmount();
    expect(removeSpy.mock.calls.filter(([type]) => type === 'keydown').length).toBeGreaterThan(1);
  });
});
