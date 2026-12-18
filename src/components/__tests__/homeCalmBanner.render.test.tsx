// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HOME-BANNER-CALM-1: the Home screen keeps one calm notice stack. Sample-only and
 * real-beside-sample states share one compact notice, a real-only workspace shows no sample
 * notice, and a never-exported backup reminder stays compact with its doors.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeSpeciesScreen } from '../HomeSpeciesScreen';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';

type HomeProps = ComponentProps<typeof HomeSpeciesScreen>;

function snapshotWith(animals: WorkspaceSnapshot['animals']): WorkspaceSnapshot {
  return makeEmptySnapshot({
    settings: makeSettings({ workspaceNameOnboarded: true, workspaceName: 'Meadowbrook' }),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
  });
}

function renderHome(overrides: Partial<HomeProps> = {}) {
  const handlers = {
    onOpenSpecies: vi.fn(),
    onMoveSpeciesCard: vi.fn(),
    onReorderSpeciesCards: vi.fn(),
    onSaveWorkspaceName: vi.fn(),
    onHideSummaryGrid: vi.fn(),
    onIgnoreTaskAlerts: vi.fn(),
    onClearTaskAlertGroup: vi.fn(),
    onDismissMemoAlert: vi.fn(),
    onDismissWithdrawalAlert: vi.fn(),
    onOpenWithdrawalHerd: vi.fn(),
    onToggleTaskCompleted: vi.fn(),
    onExportTasksToCalendar: vi.fn(),
    onNavigateToAddSpecies: vi.fn(),
    onOpenImportExportHub: vi.fn(),
    onRemoveAllSampleData: vi.fn(),
    onLoadSampleData: vi.fn(),
  };
  const props: HomeProps = {
    snapshot: snapshotWith([]),
    ...handlers,
    ...overrides,
  };
  const utils = render(<HomeSpeciesScreen {...props} />);
  return { ...utils, handlers };
}

const neverBackedUp: BackupStatusEvaluation = {
  level: 'never_backed_up',
  hasRealData: true,
  hasChangesSinceBackup: false,
  ageDays: null,
  latestRecordUpdatedAt: '2026-12-18T00:00:00.000Z',
  needsReminder: true,
  showDismissibleBanner: true,
  headline: 'No external backup exported yet',
  detail:
    'Download a complete .ZIP backup (Import / Export Hub -> Complete Archive (.ZIP)) to safeguard your records, database, and images.',
  detailOnHub:
    'Download a complete .ZIP backup (Import / Export Hub -> Complete Archive (.ZIP)) to safeguard your records, database, and images.',
  lastExportLabel: 'Never exported',
  lastExportRelative: '',
  latestChangeLabel: 'just now',
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('HOME-BANNER-CALM-1 — one merged sample notice on Home', () => {
  it('shows one warning notice when real records sit beside sample animals', () => {
    const { handlers } = renderHome({
      snapshot: snapshotWith([
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('seed-rabbit-2', { species: 'Rabbit' }),
        makeAnimal('live-rabbit-1', { species: 'Rabbit' }),
      ]),
    });

    expect(screen.getByText('Real records sit beside sample animals')).toBeTruthy();
    expect(screen.getByText(/Rabbit: 1 real record, 2 sample animals/)).toBeTruthy();
    // The old second sample panel repeated the first; it must not render beside the warning.
    expect(screen.queryByText(/^Sample data:/)).toBeNull();
    const removeButtons = screen.getAllByRole('button', { name: /Remove sample animals/i });
    expect(removeButtons).toHaveLength(1);
    fireEvent.click(removeButtons[0]);
    expect(handlers.onRemoveAllSampleData).toHaveBeenCalledTimes(1);
  });

  it('shows one short notice when only sample animals exist', () => {
    const { handlers } = renderHome({
      snapshot: snapshotWith([
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('seed-rabbit-2', { species: 'Rabbit' }),
      ]),
    });

    expect(screen.getAllByText(/Sample data:/)).toHaveLength(1);
    expect(screen.getByText('Sample data: 2 records across 1 species')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Remove sample animals/i }));
    expect(handlers.onRemoveAllSampleData).toHaveBeenCalledTimes(1);
  });

  it('shows no sample notice when only real records exist', () => {
    renderHome({
      snapshot: snapshotWith([makeAnimal('live-rabbit-1', { species: 'Rabbit' })]),
    });

    expect(screen.queryByText('Real records sit beside sample animals')).toBeNull();
    expect(screen.queryByText(/Sample data:/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Remove sample animals/i })).toBeNull();
  });
});

describe('HOME-BANNER-CALM-1 — compact backup notice on Home', () => {
  it('shows the never-exported reminder as one compact row with its doors', () => {
    const onSave = vi.fn();
    const onSnooze = vi.fn();
    const { handlers } = renderHome({
      snapshot: snapshotWith([makeAnimal('live-rabbit-1', { species: 'Rabbit' })]),
      backup: neverBackedUp,
      opfs: true,
      onSave,
      onSnooze,
    });

    expect(screen.getByText('No external backup exported yet')).toBeTruthy();
    // The long download sentence stays in the hub; the Home row keeps only the headline and doors.
    expect(screen.queryByText(/Download a complete \.ZIP backup/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open Backups' }));
    expect(handlers.onOpenImportExportHub).toHaveBeenCalledWith('backup');
    fireEvent.click(screen.getByRole('button', { name: 'Save to Vault' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Snooze 24h' }));
    expect(onSnooze).toHaveBeenCalledTimes(1);
  });

  it('hides the backup reminder when no reminder is due', () => {
    renderHome({
      snapshot: snapshotWith([makeAnimal('live-rabbit-1', { species: 'Rabbit' })]),
      backup: { ...neverBackedUp, showDismissibleBanner: false, needsReminder: false },
      opfs: true,
      onSave: vi.fn(),
      onSnooze: vi.fn(),
    });

    expect(screen.queryByText('No external backup exported yet')).toBeNull();
  });
});
