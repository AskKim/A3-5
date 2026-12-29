// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A visible Privacy Policy box (heading, plain-language line, "Read the Privacy Policy" link)
 * sits at the bottom of Settings and at the bottom of Developer, so it is reachable on mobile;
 * the About window keeps its quiet "Privacy and data map" link. All point at the static
 * privacy page beside the app, using the build's base path.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AboutModal } from '../AboutModal';
import { DevelopmentScreen } from '../DevelopmentScreen';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
  type DeviceCapabilityController,
} from '../../storage/deviceCapabilityDetector';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { staticFileHrefFor } from '../../domain/routePaths';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { StorageProtectionStatus } from '../../storage/storageProtection';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;

const backupStatus: BackupStatusEvaluation = {
  level: 'up_to_date',
  hasRealData: true,
  hasChangesSinceBackup: false,
  ageDays: 0,
  latestRecordUpdatedAt: '2026-11-28T10:00:00.000Z',
  needsReminder: false,
  showDismissibleBanner: false,
  headline: 'Backup is up to date',
  detail: 'Your latest changes are in an external backup.',
  detailOnHub: 'Your latest changes are in an external backup.',
  lastExportLabel: 'ZIP export',
  lastExportRelative: 'today',
  latestChangeLabel: 'Today',
};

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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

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

describe('privacy links', () => {
  it('puts one Privacy Policy box on Settings, one on Developer, and one Privacy and data map link inside About', () => {
    expect(staticFileHrefFor('privacy.html', '/A3-5/')).toBe('/A3-5/privacy.html');
    expect(staticFileHrefFor('privacy.html', '/')).toBe('/privacy.html');

    render(
      <SettingsAndSyncScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        storageStatus={storageStatus}
        backupStatus={backupStatus}
        openAddSpeciesOnMount={false}
        onConsumedOpenAddSpecies={vi.fn()}
        onUpdateSettings={vi.fn()}
        onSaveSpecies={vi.fn()}
        onDeleteSpecies={vi.fn()}
        onDownloadTimestampedSpeciesBackup={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy();
    expect(
      screen.getByText('Your records stay on your device. What we do with data, in plain language.')
    ).toBeTruthy();
    const settingsLinks = screen.getAllByRole('link', { name: 'Read the Privacy Policy' });
    expect(settingsLinks).toHaveLength(1);
    expect(settingsLinks[0].getAttribute('href')).toBe('/privacy.html');
    // The Settings privacy box is a plain element, not a footer, so it adds no
    // contentinfo landmark inside <main>; the app shell keeps the one footer.
    expect(settingsLinks[0].closest('footer')).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();

    cleanup();
    render(
      <DevelopmentScreen
        snapshot={snapshot}
        engineName="SQLite WASM + IndexedDB"
        storageStatus={null}
        opfsSupported={false}
        opfsVaultBackups={[]}
        deviceCapability={makeDeviceCapability()}
        deviceId="privacy-test-device"
        onBackToSettings={vi.fn()}
        onRefreshStorageStatus={vi.fn(async () => storageStatus)}
        onRequestPersistentStorage={vi.fn()}
        onPurgeOpfsTmp={vi.fn(async () => ({ filesRemoved: 0, bytesFreed: 0 }))}
        onClearLocalSyncAndReminderState={vi.fn(async () => undefined)}
        recordBackupExport={vi.fn()}
        onScanDatabaseHealth={vi.fn(async () => null)}
        onRepairDatabaseHealth={vi.fn(async () => null)}
        onResetDatabaseConnection={vi.fn(async () => undefined)}
        onPurgeCorruptedCaches={vi.fn(async () => ({
          cachesCleared: 0,
          serviceWorkersUnregistered: 0,
          backupFilename: null,
        }))}
        onSeedAllSpecies={vi.fn(async () => undefined)}
        onClearAllRecords={vi.fn(async () => undefined)}
        onRestoreFactoryDefaults={vi.fn(async () => undefined)}
      />
    );

    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy();
    const developerLinks = screen.getAllByRole('link', { name: 'Read the Privacy Policy' });
    expect(developerLinks).toHaveLength(1);
    expect(developerLinks[0].getAttribute('href')).toBe('/privacy.html');

    cleanup();
    render(<AboutModal isOpen onClose={vi.fn()} />);

    const aboutLinks = screen.getAllByRole('link', { name: 'Privacy and data map' });
    expect(aboutLinks).toHaveLength(1);
    expect(aboutLinks[0].getAttribute('href')).toBe('/privacy.html');
  });
});
