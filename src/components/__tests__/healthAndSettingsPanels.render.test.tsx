// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Mount coverage for the two largest screens that still had zero executable statements: the health
 * reference library (curated wiki cards + the offline vet-PDF folder pointer) and Settings & Sync
 * (seven collapsible preference sections). Both render real data instead of being skipped as
 * unimported modules, so their filter tabs, section toggles and preference writes actually execute.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HealthReferencePanel } from '../HealthReferencePanel';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import {
  createDefaultVetDocsFolderMeta,
  DEFAULT_ALLOWED_WIKI_LANGUAGES,
  DEFAULT_PREFERRED_WIKI_SOURCES,
  DEFAULT_RESTRICTED_WIKI_SOURCES,
  evaluateVetDocsBackupReminder,
} from '@askkim/health-reference/healthReference';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';
import { getDefaultPedigreeBridge } from '../../app/pedigreeAppWiring';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;

const storageStatus: StorageProtectionStatus = {
  supported: true,
  persisted: true,
  usageBytes: 12_000_000,
  quotaBytes: 2_000_000_000,
  percentUsed: 0.6,
  checkedAtIso: '2026-11-28T10:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

const backupStatus: BackupStatusEvaluation = {
  level: 'changes_pending',
  hasRealData: true,
  hasChangesSinceBackup: true,
  ageDays: 4,
  latestRecordUpdatedAt: '2026-11-24T08:00:00.000Z',
  needsReminder: true,
  showDismissibleBanner: false,
  headline: 'Changes since your last backup',
  detail: 'Four days of edits are not in an external file yet.',
  detailOnHub: 'Four days of edits are not in an external file yet.',
  lastExportLabel: 'ZIP export',
  lastExportRelative: '4 days ago',
  latestChangeLabel: 'Yesterday',
};

function healthPanelHostProps() {
  const meta = createDefaultVetDocsFolderMeta();
  const status = {
    supported: false,
    hasDirectoryHandle: false,
    permissionState: 'unsupported' as const,
    meta,
    reminder: evaluateVetDocsBackupReminder(meta, Date.now(), false),
  };
  const preferred = [...DEFAULT_PREFERRED_WIKI_SOURCES];
  const restricted = [...DEFAULT_RESTRICTED_WIKI_SOURCES];
  return {
    isOnline: true,
    offlineLinkMessage: 'Turn off Manual Offline Mode to open links.',
    vetDocs: {
      getVetDocsFolderStatus: async () => status,
      connectVetDocsFolder: async () => {
        throw new Error('Directory picker is unsupported.');
      },
      reauthorizeVetDocsFolder: async () => ({ status, scan: null }),
      refreshVetDocsFolderScan: async () => ({ status, scan: null }),
      disconnectVetDocsFolder: async () => status,
      saveVetDocsLocationNote: () => meta,
      markVetDocsBackedUpNow: () => meta,
      snoozeVetDocsBackupReminder: () => meta,
      setVetDocsReminderIntervalDays: () => meta,
      readVetPdfFromHandle: async () => {
        throw new Error('PDF preview is unavailable.');
      },
      subscribeVetDocsMetaChange: () => () => undefined,
      subscribeRestrictedWikiSourcesChange: () => () => undefined,
      subscribePreferredWikiSourcesChange: () => () => undefined,
      subscribeAllowedWikiLanguagesChange: () => () => undefined,
      readAllowedWikiLanguages: () => [...DEFAULT_ALLOWED_WIKI_LANGUAGES],
      readPreferredWikiSources: () => preferred,
      readRestrictedWikiSources: () => restricted,
      addCustomRestrictedWikiSource: () => restricted,
      removeCustomRestrictedWikiSource: () => restricted,
      addCustomPreferredWikiSource: () => preferred,
      removeCustomPreferredWikiSource: () => preferred,
    },
    openExternalUrl: () => true,
    downloadPdf: async () => undefined,
  };
}

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  vi.restoreAllMocks();
});

function renderSettings(overrides: Partial<React.ComponentProps<typeof SettingsAndSyncScreen>> = {}) {
  const onUpdateSettings = vi.fn();
  const onConsumedOpenAddSpecies = vi.fn();
  const onSaveSpecies = vi.fn();
  render(
    <SettingsAndSyncScreen
      snapshot={snapshot}
      activeSpeciesName={speciesName}
      storageStatus={storageStatus}
      backupStatus={backupStatus}
      openAddSpeciesOnMount={false}
      onConsumedOpenAddSpecies={onConsumedOpenAddSpecies}
      onUpdateSettings={onUpdateSettings}
      onSaveSpecies={onSaveSpecies}
      onDeleteSpecies={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
      {...overrides}
    />
  );
  return { onUpdateSettings, onConsumedOpenAddSpecies, onSaveSpecies };
}

describe('HealthReferencePanel', () => {
  it('lists the species guides and widens the filter to every species', () => {
    render(<HealthReferencePanel speciesName={speciesName} {...healthPanelHostProps()} />);

    expect(screen.getByText('Health Reference Wikis & Offline Veterinary PDFs')).toBeTruthy();
    expect(screen.getByText(`Rabbit & General (4)`)).toBeTruthy();
    const speciesGuideCount = screen.getAllByText('Open Guide').length;
    expect(speciesGuideCount).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'All Species (16)' }));
    expect(screen.getAllByText('Open Guide').length).toBeGreaterThan(speciesGuideCount);
  });

  it('opens and closes the preferred-source editor', () => {
    const onStatusNotice = vi.fn();
    render(
      <HealthReferencePanel
        speciesName={speciesName}
        initialSection="all"
        onStatusNotice={onStatusNotice}
        {...healthPanelHostProps()}
      />
    );

    const toggle = screen.getByRole('button', { name: /Preferred Wiki Sources/ });
    fireEvent.click(toggle);
    expect(toggle.textContent).toContain('Hide');
    fireEvent.click(toggle);
    expect(toggle.textContent).toContain('Manage');
  });

  it('renders only the offline PDF folder pointer when asked for that section', () => {
    render(
      <HealthReferencePanel
        speciesName={speciesName}
        initialSection="pdfs"
        {...healthPanelHostProps()}
      />
    );

    expect(screen.getByText('Local Veterinary PDF Folder Pointer (Offline)')).toBeTruthy();
    expect(screen.queryByText('Curated Health Reference Wikis')).toBeNull();
  });
});

describe('SettingsAndSyncScreen', () => {
  it('says plainly that no APK ships, on an Android phone', () => {
    const original = navigator.userAgent;
    Object.defineProperty(window.navigator, 'userAgent', {
      value:
        'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
      configurable: true,
    });
    try {
      renderSettings({ onOpenImportExportHub: vi.fn() });
      fireEvent.click(within(screen.getByRole('navigation', { name: 'Settings section navigation' })).getByRole('button', { name: /Backup, Install/i }));

      const apk = screen.getByRole('button', { name: /Android APK — not ready/ }) as HTMLButtonElement;
      expect(apk.disabled).toBe(true);
      expect(screen.getByRole('button', { name: /See release builds/ })).toBeTruthy();
      expect(screen.getByText(/No APK ships with this build/)).toBeTruthy();
    } finally {
      Object.defineProperty(window.navigator, 'userAgent', { value: original, configurable: true });
    }
  });

  it('opens the Android release builds link while Manual Offline Mode is on and the browser is online', () => {
    const original = navigator.userAgent;
    Object.defineProperty(window.navigator, 'userAgent', {
      value:
        'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
      configurable: true,
    });
    setManualOfflineMode(true);
    const openExternalUrl = vi
      .spyOn(getDefaultPedigreeBridge(), 'openExternalUrl')
      .mockReturnValueOnce(true);
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null);
    try {
      renderSettings({ onOpenImportExportHub: vi.fn() });
      fireEvent.click(within(screen.getByRole('navigation', { name: 'Settings section navigation' })).getByRole('button', { name: /Backup, Install/i }));
      fireEvent.click(screen.getByRole('button', { name: /See release builds/ }));

      expect(openExternalUrl).toHaveBeenCalledWith(
        'https://github.com/AskKim/Pedigree/releases/latest'
      );
      expect(openWindow).not.toHaveBeenCalled();
      expect(screen.queryByText(/Manual Offline Mode/)).toBeNull();
    } finally {
      Object.defineProperty(window.navigator, 'userAgent', { value: original, configurable: true });
    }
  });

  it('keeps the Android release builds link closed with the old sentence while the browser is offline', () => {
    const original = navigator.userAgent;
    Object.defineProperty(window.navigator, 'userAgent', {
      value:
        'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
      configurable: true,
    });
    setManualOfflineMode(true);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const openExternalUrl = vi.spyOn(getDefaultPedigreeBridge(), 'openExternalUrl');
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null);
    try {
      renderSettings({ onOpenImportExportHub: vi.fn() });
      fireEvent.click(within(screen.getByRole('navigation', { name: 'Settings section navigation' })).getByRole('button', { name: /Backup, Install/i }));
      fireEvent.click(screen.getByRole('button', { name: /See release builds/ }));

      expect(openExternalUrl).not.toHaveBeenCalled();
      expect(openWindow).not.toHaveBeenCalled();
      expect(
        screen.getByText('Turn off Manual Offline Mode to open links.')
      ).toBeTruthy();
    } finally {
      Object.defineProperty(window.navigator, 'userAgent', { value: original, configurable: true });
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    }
  });

  it('renders the preference summary with storage and backup state', () => {
    renderSettings();

    expect(screen.getByText('Preferences')).toBeTruthy();
    expect(screen.getByText('Changes since your last backup')).toBeTruthy();
    expect(screen.getByText(/about 0\.6% of the space this browser reports/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save App Preferences' })).toBeNull();
  });

  it('saves the workspace identity through onUpdateSettings on blur', () => {
    const { onUpdateSettings } = renderSettings();

    expect(screen.queryByRole('button', { name: 'Farm & Identity' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Farm & Breeder Identity' }));
    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: 'Willow Bend Workspace' } });
    fireEvent.blur(nameInput);

    expect(onUpdateSettings).toHaveBeenCalled();
    const [patch] = onUpdateSettings.mock.calls.at(-1) as [{ workspaceName?: string }];
    expect(patch.workspaceName).toBe('Willow Bend Workspace');
  });

  it('consumes the add-species request handed in by the shell', () => {
    const { onConsumedOpenAddSpecies } = renderSettings({ openAddSpeciesOnMount: true });

    expect(onConsumedOpenAddSpecies).toHaveBeenCalled();
  });

  it('expands the storage section from the section jump list', () => {
    renderSettings();

    fireEvent.click(within(screen.getByRole('navigation', { name: 'Settings section navigation' })).getByRole('button', { name: /Storage, Photos & Memory/i }));
    expect(screen.getByText(/SQLite \+ IndexedDB/)).toBeTruthy();
  });
});
