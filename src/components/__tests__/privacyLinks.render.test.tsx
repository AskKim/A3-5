// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * One quiet "Privacy and data map" link sits at the bottom of Settings and inside the About
 * window. Both point at the static privacy page beside the app, using the build's base path.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AboutModal } from '../AboutModal';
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

describe('privacy links', () => {
  it('puts one Privacy and data map link on Settings and one inside About', () => {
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

    const settingsLinks = screen.getAllByRole('link', { name: 'Privacy and data map' });
    expect(settingsLinks).toHaveLength(1);
    expect(settingsLinks[0].getAttribute('href')).toBe('/privacy.html');

    cleanup();
    render(<AboutModal isOpen onClose={vi.fn()} />);

    const aboutLinks = screen.getAllByRole('link', { name: 'Privacy and data map' });
    expect(aboutLinks).toHaveLength(1);
    expect(aboutLinks[0].getAttribute('href')).toBe('/privacy.html');
  });
});
