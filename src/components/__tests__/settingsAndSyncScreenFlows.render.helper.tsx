// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and render helpers for the SettingsAndSyncScreen flow suites. Each
 * focused test file imports this helper and calls setupSettingsAndSyncTestHooks().
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import { DEFAULT_CALENDAR_SYNC_SETTINGS, type WorkspaceSnapshot } from '../../domain/models';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';
import type {
  GoogleCalendarDataSnapshot,
  GoogleCalendarEventSummary,
} from '@app/pedigreeCalendarClient';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
} from '../../app/moduleHiderIds';

const hasShippedGoogleCalendarClientId = vi.hoisted(() => vi.fn(() => false));

const googleState = vi.hoisted(() => ({
  token: null as string | null,
  setToken: vi.fn((token: string) => {
    googleState.token = token;
  }),
  fetchEvents: vi.fn(
    async (): Promise<GoogleCalendarEventSummary[]> => []
  ),
  fetchAllData: vi.fn(async (): Promise<GoogleCalendarDataSnapshot> => ({ calendars: [], events: [] })),
  shareFile: vi.fn(
    async (_params: {
      filename: string;
      content: string;
      mimeType: string;
      title: string;
      text?: string;
    }): Promise<'shared' | 'downloaded' | 'cancelled'> => 'downloaded'
  ),
}));

const pwaState = vi.hoisted(() => ({
  canPromptInstall: true,
  isInstalled: false,
  isIos: false,
  promptInstall: vi.fn(async () => {}),
}));

const bridgeState = vi.hoisted(() => ({
  openExternalUrl: vi.fn(() => true),
}));

const optimizerState = vi.hoisted(() => ({
  optimizeImageFile: vi.fn(async () => ({
    dataUrl: 'data:image/png;base64,AAAA',
    thumbnailDataUrl: 'data:image/png;base64,BBBB',
  })),
}));

export { googleState, pwaState, bridgeState, optimizerState, hasShippedGoogleCalendarClientId };

// Every icon in this screen is decorative (aria-hidden SVG paths) and the flows assert text, roles
// and classes, never the icon artwork. Stubbing the icon components keeps the same DOM labels and
// button names without rebuilding hundreds of SVG trees on every one of the screen's re-renders.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

// The health library and both sync modules are switched off in the shipped build; this case
// exercises their Settings launchers and notices next to the others, so they are forced on here.
export const FORCED_ON = new Set(['healthReference', 'p2p-sync', 'cloud-sync']);
export const FORCED_OFF = new Set<string>();
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      FORCED_OFF.has(id) ? false : FORCED_ON.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => ({
    getCapabilities: () => ({
      hasNativeBridge: false,
      platform: 'web' as const,
      capabilities: {},
    }),
    openExternalUrl: bridgeState.openExternalUrl,
  }),
}));

vi.mock('../../app/ports/storageProtection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/storageProtection')>()),
  usePWAInstall: () => ({
    canPromptInstall: pwaState.canPromptInstall,
    isInstalled: pwaState.isInstalled,
    isIos: pwaState.isIos,
    promptInstall: pwaState.promptInstall,
  }),
}));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/imageOptimizer')>();
  return {
    ...actual,
    detectCurrentDeviceTierForPhotos: () => 5,
    getImageOptimizerPort: () => ({ optimizeImageFile: optimizerState.optimizeImageFile }),
  };
});

vi.mock('@app/pedigreeCalendarClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@app/pedigreeCalendarClient')>()),
  hasShippedGoogleCalendarClientId,
  getGoogleCalendarAccessToken: () => googleState.token,
  setGoogleCalendarAccessToken: googleState.setToken,
  fetchUpcomingGoogleCalendarEvents: googleState.fetchEvents,
  fetchAllGoogleCalendarData: googleState.fetchAllData,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  shareTextFileOrDownload: googleState.shareFile,
}));

export const storageStatus: StorageProtectionStatus = {
  supported: true,
  persisted: true,
  usageBytes: 900_000_000,
  quotaBytes: 1_000_000_000,
  percentUsed: 90,
  checkedAtIso: '2026-12-02T09:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

export const pendingBackup: BackupStatusEvaluation = {
  level: 'changes_pending',
  hasRealData: true,
  hasChangesSinceBackup: true,
  ageDays: 4,
  latestRecordUpdatedAt: '2026-11-28T08:00:00.000Z',
  needsReminder: true,
  showDismissibleBanner: false,
  headline: 'Changes since your last backup',
  detail: 'Four days of edits are not in an external file yet.',
  detailOnHub: 'Four days of edits are not in an external file yet.',
  lastExportLabel: 'ZIP export',
  lastExportRelative: '4 days ago',
  latestChangeLabel: 'Yesterday',
};

export function setupSettingsAndSyncTestHooks(): void {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    FORCED_OFF.clear();
    // A sandbox override is browser-local state: clear it so one test cannot switch a module on for the next.
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
    googleState.token = null;
    pwaState.canPromptInstall = true;
    pwaState.isInstalled = false;
    pwaState.isIos = false;
  });

  beforeEach(() => {
    // jsdom has no layout, so the section jump's scrollIntoView would throw.
    Element.prototype.scrollIntoView = vi.fn();
    optimizerState.optimizeImageFile.mockResolvedValue({
      dataUrl: 'data:image/png;base64,AAAA',
      thumbnailDataUrl: 'data:image/png;base64,BBBB',
    } as never);
    googleState.fetchEvents.mockResolvedValue([]);
    googleState.fetchAllData.mockResolvedValue({ calendars: [], events: [] });
    googleState.shareFile.mockResolvedValue('downloaded');
  });

}

const baseSnapshot = makeCompactSampleSnapshot();

export function snapshotWith(
  settingsPatch: Partial<WorkspaceSnapshot['settings']> = {}
): WorkspaceSnapshot {
  return { ...baseSnapshot, settings: { ...baseSnapshot.settings, ...settingsPatch } };
}

export function snapshotWithGoogleCalendar(): WorkspaceSnapshot {
  const snapshot = snapshotWith();
  return {
    ...snapshot,
    settings: {
      ...snapshot.settings,
      calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' },
    },
  };
}

type Props = React.ComponentProps<typeof SettingsAndSyncScreen>;

export function renderScreen(overrides: Partial<Props> = {}) {
  const onUpdateSettings = vi.fn();
  const onConsumedOpenAddSpecies = vi.fn();
  const onSaveSpecies = vi.fn();
  const snapshot = overrides.snapshot ?? snapshotWith();
  const { container } = render(
    <SettingsAndSyncScreen
      snapshot={snapshot}
      activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
      storageStatus={storageStatus}
      backupStatus={pendingBackup}
      openAddSpeciesOnMount={false}
      onConsumedOpenAddSpecies={onConsumedOpenAddSpecies}
      onUpdateSettings={onUpdateSettings}
      onSaveSpecies={onSaveSpecies}
      onDeleteSpecies={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
      {...overrides}
    />
  );
  return { container, onUpdateSettings, onConsumedOpenAddSpecies, onSaveSpecies };
}

export function openSection(name: string) {
  fireEvent.click(screen.getByRole('button', { name: `Jump to ${name}` }));
}

type RecordedPort = {
  mock: { calls: unknown[][]; results: Array<{ type: string; value?: unknown }> };
};

export async function waitForPortSettled<T>(
  port: RecordedPort,
  callIndex: number,
  outcome: 'resolved' | 'rejected' = 'resolved'
): Promise<T> {
  await waitFor(() => expect(port.mock.calls.length).toBeGreaterThan(callIndex));
  const result = port.mock.results[callIndex];
  expect(result?.type).toBe('return');
  const promise = result?.value as Promise<T>;
  if (outcome === 'rejected') {
    let error: unknown;
    await act(async () => {
      try {
        await promise;
      } catch (caught: unknown) {
        error = caught;
      }
    });
    expect(error).toBeInstanceOf(Error);
    return undefined as T;
  }
  let value: T | undefined;
  await act(async () => {
    value = await promise;
  });
  return value as T;
}
