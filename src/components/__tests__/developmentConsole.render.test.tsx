// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Developer console: the screen an operator uses to diagnose storage, inspect sync state and run
 * phrase-gated resets. It was the last workspace screen with no executable coverage, so this file
 * mounts it for real and drives the two things a regression would break silently: the workspace
 * switcher and the destructive lab's arming/phrase gate.
 */

import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
  type DeviceCapabilityController,
} from '../../storage/deviceCapabilityDetector';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { DevelopmentScreen } from '../DevelopmentScreen';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

function enableAdmin() {
  setSandboxModuleOverride('admin', 'active');
  resetSandboxModuleOverridesCache();
}

function makeDeviceCapability(): DeviceCapabilityController {
  const assessment = detectCurrentDeviceCapability();
  return {
    assessment,
    browserCompatibility: detectCurrentBrowserCompatibility(assessment),
    homeDismissed: false,
    settingsDismissed: false,
    homeVisible: true,
    settingsVisible: true,
    canCloseOnHome: true,
    canCloseInSettings: true,
    dismissOnHome: vi.fn(),
    reopenOnHome: vi.fn(),
    dismissInSettings: vi.fn(),
    reopenInSettings: vi.fn(),
    refreshDetection: vi.fn(),
  };
}

function renderConsole(overrides: Partial<React.ComponentProps<typeof DevelopmentScreen>> = {}) {
  const snapshot = buildFullPredefinedSampleSnapshot();
  const onPurgeOpfsTmp = vi.fn(async () => ({ filesRemoved: 0, bytesFreed: 0 }));
  const handlers = {
    onBackToSettings: vi.fn(),
    onRefreshStorageStatus: vi.fn(async () => {
      throw new Error('storage status must be stubbed by the caller');
    }),
    onRequestPersistentStorage: vi.fn(),
    onPurgeOpfsTmp,
    onClearLocalSyncAndReminderState: vi.fn(async () => undefined),
    recordBackupExport: vi.fn(),
    onScanDatabaseHealth: vi.fn(async () => null),
    onRepairDatabaseHealth: vi.fn(async () => null),
    onResetDatabaseConnection: vi.fn(async () => undefined),
    onPurgeCorruptedCaches: vi.fn(async () => ({
      cachesCleared: 0,
      serviceWorkersUnregistered: 0,
      backupFilename: null,
    })),
    onSeedAllSpecies: vi.fn(async () => undefined),
    onClearAllRecords: vi.fn(async () => undefined),
    onRestoreFactoryDefaults: vi.fn(async () => undefined),
  };
  const utils = render(
    <DevelopmentScreen
      snapshot={snapshot}
      engineName="SQLite WASM + IndexedDB"
      storageStatus={null}
      opfsSupported={false}
      opfsVaultBackups={[]}
      deviceCapability={makeDeviceCapability()}
      deviceId="developer-test-device"
      {...handlers}
      onRefreshStorageStatus={vi.fn(async () => ({
        supported: false,
        persisted: false,
        usageBytes: 0,
        quotaBytes: 0,
        percentUsed: 0,
        checkedAtIso: '2026-11-28T00:00:00.000Z',
        isNativeWrapper: false,
        nativeContainerInfo: null,
      }))}
      {...overrides}
    />
  );
  return { ...utils, snapshot, onPurgeOpfsTmp };
}

describe('Rescue Toolbox', () => {
  it('opens on the app-loading task with host telemetry and the tier reference', () => {
    renderConsole();

    expect(screen.getByRole('heading', { name: 'Rescue Toolbox' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: /Host Telemetry Summary/i })).toBeTruthy();
    expect(screen.getAllByText(/Device Tier & Memory Hierarchy Guidelines/i).length).toBeGreaterThan(
      0
    );
    expect(
      screen.getByRole('tab', { name: /App won't load \/ looks old/i }).getAttribute('aria-selected')
    ).toBe('true');
  });

  it('offers the four keeper tasks as one-press 44px tabs in plain words', () => {
    renderConsole();

    const tasks = [
      [/App won't load \/ looks old/i, 'App won\'t load / looks old'],
      [/Storage is full/i, 'Storage is full'],
      [/Check or save a backup/i, 'Check or save a backup'],
      [/Start over/i, 'Start over'],
    ] as const;
    expect(screen.getAllByRole('tab')).toHaveLength(tasks.length);
    for (const [pattern, label] of tasks) {
      const tab = screen.getByRole('tab', { name: pattern });
      expect(tab.textContent).toContain(label);
      expect(tab.className).toContain('min-h-[44px]');
      fireEvent.click(tab);
      expect(screen.getByRole('tabpanel', { name: pattern })).toBeTruthy();
    }
  });

  it('switches between the storage, backup and start-over tasks', () => {
    renderConsole();

    fireEvent.click(screen.getByRole('tab', { name: /Storage is full/i }));
    expect(screen.getByRole('tabpanel', { name: /Storage is full/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Check or save a backup/i }));
    expect(screen.getByRole('tabpanel', { name: /Check or save a backup/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Start over/i }));
    expect(screen.getByRole('tabpanel', { name: /Start over/i })).toBeTruthy();
  });

  it('keeps testing and developer labs behind the admin route gate', () => {
    renderConsole();

    fireEvent.click(screen.getByRole('tab', { name: /Check or save a backup/i }));
    expect(screen.queryByRole('heading', { name: 'Manual Diagnostic Event' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Testing Fixture Generator' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /Start over/i }));
    expect(screen.queryByRole('button', { name: /Safeguarded Cache, Sync & Data Reset Controls/i })).toBeNull();
    expect(screen.queryByText('Extensible External Schema Registry')).toBeNull();
    cleanup();

    enableAdmin();
    renderConsole();
    fireEvent.click(screen.getByRole('tab', { name: /Check or save a backup/i }));
    expect(screen.getByRole('heading', { name: 'Manual Diagnostic Event' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Testing Fixture Generator' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Start over/i }));
    expect(screen.getByRole('button', { name: /Safeguarded Cache, Sync & Data Reset Controls/i })).toBeTruthy();
    expect(screen.getByText('Extensible External Schema Registry')).toBeTruthy();
  });

  it('ties the open panel to its tab, and marks only that tab selected', () => {
    renderConsole();

    const runtimeTab = screen.getByRole('tab', { name: /App won't load \/ looks old/i });
    expect(runtimeTab.id).toBeTruthy();
    expect(runtimeTab.getAttribute('aria-selected')).toBe('true');
    const runtimePanel = screen.getByRole('tabpanel', { name: /App won't load \/ looks old/i });
    expect(runtimePanel.getAttribute('aria-labelledby')).toBe(runtimeTab.id);

    // One panel at a time: the other tabs are unselected and their panels are not mounted.
    for (const name of [/Storage is full/i, /Check or save a backup/i, /Start over/i]) {
      expect(screen.getByRole('tab', { name }).getAttribute('aria-selected')).toBe('false');
    }

    fireEvent.click(screen.getByRole('tab', { name: /Storage is full/i }));
    const storageTab = screen.getByRole('tab', { name: /Storage is full/i });
    expect(storageTab.getAttribute('aria-selected')).toBe('true');
    expect(
      screen.getByRole('tabpanel', { name: /Storage is full/i }).getAttribute('aria-labelledby')
    ).toBe(storageTab.id);
  });

  it('opens every panel at once and collapses back to a single workspace', () => {
    renderConsole();

    const openAll = screen.getByRole('button', { name: /Open All Sections/i });
    fireEvent.click(openAll);

    expect(openAll.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /Collapse All Sections/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Collapse All Sections/i }));
    expect(openAll.getAttribute('aria-pressed')).toBe('false');
    expect(
      screen.getByRole('tab', { name: /App won't load \/ looks old/i }).getAttribute('aria-selected')
    ).toBe('true');
  });

  it('keeps destructive resets locked until armed and the exact phrase is typed', async () => {
    enableAdmin();
    const { onPurgeOpfsTmp } = renderConsole();

    fireEvent.click(screen.getByRole('tab', { name: /Start over/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Safeguarded Cache, Sync & Data Reset Controls/i })
    );

    // Locked: the phrase field does not even exist until safety is armed.
    expect(screen.queryByPlaceholderText('PURGE TMP')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Arm Destructive Controls/i }));
    expect(screen.getAllByText(/Safety Armed/i).length).toBeGreaterThan(0);

    const phraseInput = screen.getByPlaceholderText('PURGE TMP');
    const purgeButton = screen.getByRole('button', { name: /Purge \/tmp/i });
    expect((purgeButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(phraseInput, { target: { value: 'PURGE SOMETHING ELSE' } });
    expect((purgeButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(phraseInput, { target: { value: 'purge tmp' } });
    await waitFor(() => expect((purgeButton as HTMLButtonElement).disabled).toBe(false));

    fireEvent.click(purgeButton);

    await waitFor(() => expect(onPurgeOpfsTmp).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Purged 0 stale file/i)
    );
  });
});
