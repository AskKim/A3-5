import { describe, expect, it } from 'vitest';
import {
  computeBackupContentFingerprint,
  evaluateBackupStatus,
  formatLocalDateTimeReadable,
  formatRelativeBackupAge,
  getLatestSnapshotTimestamp,
  hasNonTestingWorkspaceData,
  hasWorkspaceDataToProtect,
  LastBackupMeta,
  recordIsNewerThanExport,
} from '../backupStatus';
import type { WorkspaceSnapshot } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const COLLECTION_FIELDS: Array<keyof WorkspaceSnapshot> = [
  'animals',
  'animalPhotos',
  'speciesProfiles',
  'cages',
  'breedings',
  'tasks',
  'careLogs',
  'shows',
  'feedBatches',
  'feedAllocations',
  'ledgerEntries',
  'processingLogs',
  'youthProjectBooks',
  'clientContacts',
  'waitlistEntries',
  'animalReservations',
  'woolHarvests',
  'mileageLogs',
  'journalEntries',
  'judgeClubs',
  'judgeAssignments',
  'judgeExpenses',
];

const OPTIONAL_RECORD_FIELDS: Array<keyof WorkspaceSnapshot> = [
  'ledgerEntries',
  'processingLogs',
  'youthProjectBooks',
  'clientContacts',
  'waitlistEntries',
  'animalReservations',
  'woolHarvests',
  'mileageLogs',
  'journalEntries',
  'judgeClubs',
  'judgeAssignments',
  'judgeExpenses',
];

/** An older snapshot file can omit a collection the current type requires. */
function withoutField(snapshot: WorkspaceSnapshot, field: keyof WorkspaceSnapshot): WorkspaceSnapshot {
  const copy: Record<string, unknown> = { ...snapshot };
  delete copy[field];
  return copy as unknown as WorkspaceSnapshot;
}

describe('backupStatus — freshness evaluation, sample gating & readable timestamps', () => {
  it('distinguishes sample-only testing herds from non-testing breeder data', () => {
    const sampleOnly = makeEmptySnapshot({
      animals: [makeAnimal('seed-rabbit-1', { name: 'Demo Buck' })],
    });
    expect(hasNonTestingWorkspaceData(sampleOnly)).toBe(false);

    const withRealAnimal = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-1', { name: 'Demo Buck' }),
        makeAnimal('real-animal-1', { name: 'Workspace Buck' }),
      ],
    });
    expect(hasNonTestingWorkspaceData(withRealAnimal)).toBe(true);

    const withCustomSpecies = makeEmptySnapshot({
      speciesProfiles: [
        {
          id: 'sp-buffalo',
          name: 'Water Buffalo',
          sortOrder: 0,
          gestationDays: 315,
          rebreedDaysAfterBirth: 60,
          weanDaysAfterBirth: 180,
          birthEventLabel: 'Calving',
          maleLabel: 'Bull',
          femaleLabel: 'Cow',
          offspringLabel: 'Calf',
          exampleBreeds: ['Murrah'],
          milestones: [],
          createdAt: '2026-03-01T12:00:00.000Z',
          updatedAt: '2026-03-01T12:00:00.000Z',
        },
      ],
    });
    expect(hasNonTestingWorkspaceData(withCustomSpecies)).toBe(true);
  });

  it('finds the newest ISO updatedAt timestamp across all collections and settings', () => {
    const snap = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-01-01T00:00:00.000Z' }),
      animals: [makeAnimal('a1', { updatedAt: '2026-04-10T08:30:00.000Z' })],
      shows: [
        {
          id: 'sh1',
          species: 'Rabbit',
          name: 'Spring Classic',
          location: 'Fairgrounds',
          sanctioningBody: 'ARBA',
          eventDateIso: '2026-05-01',
          entryDeadlineIso: '2026-04-20',
          enteredAnimalIds: ['a1'],
          notes: 'BOB',
          createdAt: '2026-05-01T08:00:00.000Z',
          updatedAt: '2026-05-02T14:15:00.000Z',
        },
      ],
    });

    expect(getLatestSnapshotTimestamp(snap)).toBe('2026-05-02T14:15:00.000Z');
  });

  it('ignores stored last-backup metadata with a date but no usable format', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-14T10:00:00.000Z' }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });
    const badMeta = { exportedAtIso: '2026-06-15T11:00:00.000Z' } as unknown as LastBackupMeta;
    const status = evaluateBackupStatus(snap, badMeta, nowMs, 0);
    expect(status.level).toBe('never_backed_up');
  });

  it('evaluates never_backed_up, up_to_date, changes_pending, overdue, and 24h snooze states', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-14T10:00:00.000Z' }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });

    // 1. No copy off this device yet -> needs reminder & shows banner for real data
    const never = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(never.level).toBe('never_backed_up');
    expect(never.needsReminder).toBe(true);
    expect(never.showDismissibleBanner).toBe(true);

    // 2. Snoozed -> still needsReminder in Settings, but banner hidden
    const snoozed = evaluateBackupStatus(snap, null, nowMs, nowMs + 1000 * 60 * 60);
    expect(snoozed.needsReminder).toBe(true);
    expect(snoozed.showDismissibleBanner).toBe(false);

    // 3. Exported after latest edit -> up_to_date
    const recentBackup: LastBackupMeta = {
      exportedAtIso: '2026-06-14T12:00:00.000Z',
      format: 'json',
      fileName: 'workspace-backup.json',
    };
    const upToDate = evaluateBackupStatus(snap, recentBackup, nowMs, 0);
    expect(upToDate.level).toBe('up_to_date');
    expect(upToDate.needsReminder).toBe(false);
    expect(upToDate.showDismissibleBanner).toBe(false);
    expect(upToDate.lastExportLabel).toContain('.JSON');

    // 4. Record edited after last export -> changes_pending
    const editedSnap = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-14T10:00:00.000Z' }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-15T09:00:00.000Z' })],
    });
    const pending = evaluateBackupStatus(editedSnap, recentBackup, nowMs, 0);
    expect(pending.level).toBe('changes_pending');
    expect(pending.hasChangesSinceBackup).toBe(true);
    expect(pending.showDismissibleBanner).toBe(true);
    expect(pending.detail).toContain('Your last backup was saved');
    expect(pending.detail).not.toContain('(.JSON)');

    // 5. Export >= 7 days old -> overdue
    const oldBackup: LastBackupMeta = {
      exportedAtIso: '2026-06-01T12:00:00.000Z',
      format: 'sqlite',
    };
    const overdue = evaluateBackupStatus(editedSnap, oldBackup, nowMs, 0);
    expect(overdue.level).toBe('overdue');
    expect(overdue.ageDays).toBeGreaterThanOrEqual(7);
    expect(overdue.showDismissibleBanner).toBe(true);
  });

  it('ignores the export’s own settings write and still reports a real later edit', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    // The export stamps 11:59:55 and its settings write lands at 12:00:00, five seconds later.
    const exportMeta: LastBackupMeta = {
      exportedAtIso: '2026-06-15T11:59:55.000Z',
      format: 'zip',
      fileName: 'pedigree-backup.zip',
    };
    const ownWrite = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-15T12:00:00.000Z' }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-15T11:59:00.000Z' })],
    });
    const quiet = evaluateBackupStatus(ownWrite, exportMeta, nowMs, 0);
    expect(quiet.hasChangesSinceBackup).toBe(false);
    expect(quiet.level).toBe('up_to_date');
    expect(quiet.showDismissibleBanner).toBe(false);

    // Two minutes later the breeder saves a real edit, outside the export's grace window.
    const realEdit = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-15T12:02:00.000Z' }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-15T12:02:00.000Z' })],
    });
    const pending = evaluateBackupStatus(realEdit, exportMeta, nowMs, 0);
    expect(pending.hasChangesSinceBackup).toBe(true);
    expect(pending.level).toBe('changes_pending');
    expect(pending.headline).toBe('New changes since your last backup');
    expect(pending.latestRecordUpdatedAt).toBe('2026-06-15T12:02:00.000Z');
  });

  it('clamps a future-stamped export so the workspace cannot stay up to date for ever', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const futureExport: LastBackupMeta = {
      exportedAtIso: '2026-06-15T12:30:00.000Z',
      format: 'json',
    };
    const laterEdit = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-15T12:05:00.000Z' }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-15T12:05:00.000Z' })],
    });

    const status = evaluateBackupStatus(laterEdit, futureExport, nowMs, 0);
    expect(status.hasChangesSinceBackup).toBe(true);
    expect(status.level).toBe('changes_pending');
  });

  it('falls back to string order when an instant cannot be parsed', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    expect(
      recordIsNewerThanExport('2026-06-15T12:00:00.000Z?x', '2026-06-15T11:00:00.000Z', nowMs)
    ).toBe(true);
    expect(
      recordIsNewerThanExport('2026-06-15T09:00:00.000Z', '2026-06-15T11:00:00.000Z', nowMs)
    ).toBe(false);
    expect(recordIsNewerThanExport('', '2026-06-15T11:00:00.000Z', nowMs)).toBe(false);
  });

  it('compares an offset timestamp as an instant, not as a string', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    // `08:00+02:00` is 06:00Z — older than the 07:00Z export, though it sorts after it as text.
    const snap = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-14T05:00:00.000Z' }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T08:00:00+02:00' })],
    });
    const backup: LastBackupMeta = {
      exportedAtIso: '2026-06-14T07:00:00.000Z',
      format: 'json',
      fileName: 'workspace-backup.json',
    };
    const status = evaluateBackupStatus(snap, backup, nowMs, 0);
    expect(status.hasChangesSinceBackup).toBe(false);
    expect(status.level).toBe('up_to_date');
  });

  it('raises no banner when only the clock moved since a fingerprinted backup', () => {
    const nowMs = new Date('2026-06-15T12:30:00.000Z').getTime();
    const backedUp = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-15T12:00:00.000Z' }),
      animals: [makeAnimal('real-1', { name: 'Willow', updatedAt: '2026-06-15T12:00:00.000Z' })],
    });
    const backup: LastBackupMeta = {
      exportedAtIso: '2026-06-15T12:00:00.000Z',
      format: 'json',
      contentFingerprint: computeBackupContentFingerprint(backedUp),
    };

    // Half an hour later the app rewrites settings and an animal with the same values.
    const noOpSave = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-15T12:30:00.000Z' }),
      animals: [makeAnimal('real-1', { name: 'Willow', updatedAt: '2026-06-15T12:30:00.000Z' })],
    });
    const status = evaluateBackupStatus(noOpSave, backup, nowMs, 0);
    expect(status.latestRecordUpdatedAt).toBe('2026-06-15T12:30:00.000Z');
    expect(status.hasChangesSinceBackup).toBe(false);
    expect(status.showDismissibleBanner).toBe(false);

    // One real edit to a stored field raises it, even inside the old grace window.
    const edited = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '2026-06-15T12:00:10.000Z' }),
      animals: [makeAnimal('real-1', { name: 'Willow II', updatedAt: '2026-06-15T12:00:10.000Z' })],
    });
    const pending = evaluateBackupStatus(edited, backup, nowMs, 0);
    expect(pending.hasChangesSinceBackup).toBe(true);
    expect(pending.showDismissibleBanner).toBe(true);
  });

  it('fingerprints content, not order or write clocks', () => {
    const a = makeAnimal('real-1', { name: 'Willow', updatedAt: '2026-06-15T12:00:00.000Z' });
    const b = makeAnimal('real-2', { name: 'Cedar', updatedAt: '2026-06-15T12:00:00.000Z' });
    const first = makeEmptySnapshot({ animals: [a, b] });
    const reordered = makeEmptySnapshot({
      animals: [{ ...b, updatedAt: '2026-07-01T00:00:00.000Z' }, { ...a }],
    });
    expect(computeBackupContentFingerprint(reordered)).toBe(computeBackupContentFingerprint(first));

    const renamed = makeEmptySnapshot({ animals: [a, { ...b, name: 'Cedar Two' }] });
    expect(computeBackupContentFingerprint(renamed)).not.toBe(computeBackupContentFingerprint(first));

    const deleted = makeEmptySnapshot({ animals: [a] });
    expect(computeBackupContentFingerprint(deleted)).not.toBe(computeBackupContentFingerprint(first));
  });

  it('sends a keeper to the Import/Export for the .ZIP button, not to Settings', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });

    const never = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(never.level).toBe('never_backed_up');
    // The .ZIP button lives on the Import/Export, so the sentence must name that screen
    // and the button a keeper presses there. Settings has no .ZIP button.
    expect(never.detail).toContain('Import/Export → Complete Backup (.ZIP)');
    expect(never.detail).not.toContain('Settings');
  });

  it('on the hub itself, does not send a keeper to the hub already on screen', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });

    const never = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(never.level).toBe('never_backed_up');
    expect(never.detailOnHub).toContain('Complete Backup (.ZIP)');
    expect(never.detailOnHub).not.toContain('Import/Export');
    expect(never.detailOnHub).not.toContain('Settings');
    expect(never.detailOnHub).not.toContain('→');
  });

  it('on the hub itself, also stays put after a local-snapshot restore', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      settings: makeSettings({
        lastRestoreMeta: { restoredAtIso: '2026-06-15T11:55:00.000Z' },
      }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });

    const status = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(status.level).toBe('never_backed_up');
    expect(status.detail).toContain(
      'Import/Export → Complete Backup (.ZIP)'
    );
    expect(status.detailOnHub).toContain('No copy saved off this device yet.');
    expect(status.detailOnHub).toContain('Complete Backup (.ZIP)');
    expect(status.detailOnHub).not.toContain('Import/Export');
    expect(status.detailOnHub).not.toContain('Settings');
    expect(status.detailOnHub).not.toContain('→');
  });

  it('says a backup was restored, not no copy off device, after a file restore', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      settings: makeSettings({
        updatedAt: '2026-06-14T10:00:00.000Z',
        lastRestoreMeta: {
          restoredAtIso: '2026-06-15T11:55:00.000Z',
          fileName: 'pedigree-full-backup-2026-06-14-195032.json',
          format: 'json',
        },
      }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });

    const status = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(status.lastExportLabel).toBe(
      'Restored from pedigree-full-backup-2026-06-14-195032.json'
    );
    expect(status.lastExportLabel).not.toContain('No copy saved off this device yet');
    expect(status.level).toBe('up_to_date');
    expect(status.headline).toBe('Backup restored');
    expect(status.lastExportRelative).toBe('5m ago');

    const edited = makeEmptySnapshot({
      settings: snap.settings,
      animals: [
        makeAnimal('real-1', { name: 'Willow II', updatedAt: '2026-06-15T12:10:00.000Z' }),
      ],
    });
    const pending = evaluateBackupStatus(edited, null, nowMs, 0);
    expect(pending.level).toBe('changes_pending');
    expect(pending.headline).toBe('New changes since your last backup');
    expect(pending.detail).toContain('after your restore');
  });

  it('uses the restore date and format when the restored file name is not known', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      settings: makeSettings({
        lastRestoreMeta: {
          restoredAtIso: '2026-06-15T11:55:00.000Z',
          format: 'zip',
        },
      }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });

    const status = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(status.lastExportLabel).toContain('Restored');
    expect(status.lastExportLabel).toContain('(.ZIP)');
    expect(status.lastExportLabel).not.toContain('No copy saved off this device yet');
    expect(status.level).toBe('up_to_date');
  });

  it('does not claim an external backup after restoring a local snapshot', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({
      settings: makeSettings({
        lastRestoreMeta: { restoredAtIso: '2026-06-15T11:55:00.000Z' },
      }),
      animals: [makeAnimal('real-1', { updatedAt: '2026-06-14T11:00:00.000Z' })],
    });

    const status = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(status.level).toBe('never_backed_up');
    expect(status.headline).toBe('Restored from a local Backup Copy');
    expect(status.detail).toContain('No copy saved off this device yet');
    expect(status.lastExportLabel).toContain('Restored from local Backup Copy');
    expect(status.lastExportLabel).not.toContain('No copy saved off this device yet');
  });

  it('says no copy is off the device yet when there is neither a backup nor a restore', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const snap = makeEmptySnapshot({ animals: [makeAnimal('real-1')] });
    const status = evaluateBackupStatus(snap, null, nowMs, 0);
    expect(status.level).toBe('never_backed_up');
    expect(status.lastExportLabel).toBe('No copy saved off this device yet');
    expect(status.headline).toBe('No copy saved off this device yet');
    expect(status.detail).toContain('Local Backup Copies stay in this browser.');
    expect(status.detailOnHub).toContain('Local Backup Copies stay in this browser.');
  });

  it('formats readable relative and local timestamps safely', () => {
    const baseMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    expect(formatRelativeBackupAge('2026-06-15T11:59:30.000Z', baseMs)).toBe('just now');
    expect(formatRelativeBackupAge('2026-06-15T11:45:00.000Z', baseMs)).toBe('15m ago');
    expect(formatRelativeBackupAge('2026-06-15T09:00:00.000Z', baseMs)).toBe('3h ago');
    expect(formatRelativeBackupAge('2026-06-10T12:00:00.000Z', baseMs)).toBe('5d ago');
    expect(formatLocalDateTimeReadable(null)).toBe('Not recorded');
  });

  it('returns the raw or empty label for missing and unreadable timestamps', () => {
    const baseMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    expect(formatLocalDateTimeReadable('not-a-date')).toBe('not-a-date');
    expect(formatRelativeBackupAge(null, baseMs)).toBe('');
    expect(formatRelativeBackupAge('not-a-date', baseMs)).toBe('');
  });

  it('treats each optional collection row as real data and tolerates missing lists', () => {
    for (const field of OPTIONAL_RECORD_FIELDS) {
      const snapshot = {
        ...makeEmptySnapshot(),
        [field]: [{ id: 'real-record-1', updatedAt: '2026-06-01T00:00:00.000Z' }],
      } as unknown as WorkspaceSnapshot;
      expect(hasNonTestingWorkspaceData(snapshot)).toBe(true);
    }

    for (const field of COLLECTION_FIELDS) {
      const missing = withoutField(makeEmptySnapshot(), field);
      expect(hasNonTestingWorkspaceData(missing)).toBe(false);
      expect(getLatestSnapshotTimestamp(missing)).toBe('2026-01-15T12:00:00.000Z');
      expect(computeBackupContentFingerprint(missing)).toMatch(/^[0-9a-f]{16}$/);
    }

    const noAnimals = withoutField(makeEmptySnapshot(), 'animals');
    expect(hasWorkspaceDataToProtect(noAnimals)).toBe(false);
    expect(hasWorkspaceDataToProtect(withoutField(makeEmptySnapshot(), 'settings'))).toBe(false);
    const tidyOnly = makeEmptySnapshot({
      tasks: [
        { id: 'task-tidy-1', title: 'Tidy app data', completed: false } as unknown as WorkspaceSnapshot['tasks'][number],
      ],
    });
    expect(hasWorkspaceDataToProtect(tidyOnly)).toBe(false);
    const keeperTask = makeEmptySnapshot({
      tasks: [
        { id: 'task-keeper-1', title: 'Weigh the herd', completed: false } as unknown as WorkspaceSnapshot['tasks'][number],
      ],
    });
    expect(hasWorkspaceDataToProtect(keeperTask)).toBe(true);
    expect(computeBackupContentFingerprint(withoutField(makeEmptySnapshot(), 'settings'))).toMatch(
      /^[0-9a-f]{16}$/
    );
  });

  it('uses an empty latest timestamp when the workspace settings carry none', () => {
    const snap = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: '' }),
      speciesProfiles: [],
      animals: [],
    });
    expect(getLatestSnapshotTimestamp(snap)).toBe('');
  });

  it('ignores settings bookkeeping and hashes string image payloads only', () => {
    const photo = (id: string, dataUrl: unknown, thumbnailDataUrl: unknown = 'thumb') =>
      ({
        id,
        dataUrl,
        thumbnailDataUrl,
        updatedAt: '2026-06-01T00:00:00.000Z',
      }) as unknown as WorkspaceSnapshot['animalPhotos'][number];

    const withMeta = makeEmptySnapshot({
      settings: makeSettings({
        lastRestoreMeta: { restoredAtIso: '2026-06-01T00:00:00.000Z' },
        backupReminderSnoozedUntilMs: 1_000,
      }),
      animalPhotos: [photo('photo-1', 'data:image/png;base64,AAA')],
    });
    const otherMeta = makeEmptySnapshot({
      settings: makeSettings({
        lastRestoreMeta: { restoredAtIso: '2026-06-02T00:00:00.000Z' },
        backupReminderSnoozedUntilMs: 2_000,
      }),
      animalPhotos: [photo('photo-1', 'data:image/png;base64,AAA')],
    });
    const first = computeBackupContentFingerprint(withMeta);
    expect(computeBackupContentFingerprint(withMeta)).toBe(first);
    expect(computeBackupContentFingerprint(otherMeta)).toBe(first);

    const nonString = makeEmptySnapshot({
      animalPhotos: [photo('photo-2', 123, null)],
    });
    expect(computeBackupContentFingerprint(nonString)).toMatch(/^[0-9a-f]{16}$/);
  });

  it('clears the photo payload cache after more than 4,000 distinct images', () => {
    const many = makeEmptySnapshot({
      animalPhotos: Array.from({ length: 4_002 }, (_, index) => ({
        id: `photo-${index}`,
        dataUrl: `data:image/png;base64,${index}`,
        thumbnailDataUrl: '',
        updatedAt: '2026-06-01T00:00:00.000Z',
      })) as unknown as WorkspaceSnapshot['animalPhotos'],
    });
    expect(computeBackupContentFingerprint(many)).toMatch(/^[0-9a-f]{16}$/);
  });

  it('sorts rows without ids by their blank id', () => {
    const rows = [{ name: 'A' }, { name: 'B' }] as unknown as WorkspaceSnapshot['animals'];
    const snap = makeEmptySnapshot({ animals: rows });
    const first = computeBackupContentFingerprint(snap);
    expect(first).toMatch(/^[0-9a-f]{16}$/);
    expect(computeBackupContentFingerprint(snap)).toBe(first);
  });

  it('reports overdue restores and backups with singular and plural day counts', () => {
    const nowMs = new Date('2026-06-15T12:00:00.000Z').getTime();
    const dayMs = 24 * 60 * 60 * 1000;
    const iso = (offsetMs: number) => new Date(nowMs + offsetMs).toISOString();
    const oldRecord = makeEmptySnapshot({
      settings: makeSettings({ updatedAt: iso(-10 * dayMs) }),
      animals: [makeAnimal('real-1', { updatedAt: iso(-10 * dayMs) })],
    });
    const editedAfterRestore = (restoreOffsetMs: number) =>
      makeEmptySnapshot({
        settings: makeSettings({
          updatedAt: iso(restoreOffsetMs + 120_000),
          lastRestoreMeta: {
            restoredAtIso: iso(restoreOffsetMs),
            fileName: 'backup.zip',
          },
        }),
        animals: [makeAnimal('real-1', { updatedAt: iso(restoreOffsetMs + 120_000) })],
      });
    const editedAfterExport = (exportOffsetMs: number) =>
      makeEmptySnapshot({
        settings: makeSettings({ updatedAt: iso(exportOffsetMs + 120_000) }),
        animals: [makeAnimal('real-1', { updatedAt: iso(exportOffsetMs + 120_000) })],
      });

    const restoredOneDay = evaluateBackupStatus(
      editedAfterRestore(-1 * dayMs),
      null,
      nowMs,
      0,
      1
    );
    expect(restoredOneDay.level).toBe('overdue');
    expect(restoredOneDay.headline).toBe('Backup is 1 day old with new edits');
    expect(restoredOneDay.detail).toContain('restored 1 day ago');

    const restoredTwoDays = evaluateBackupStatus(
      editedAfterRestore(-2 * dayMs),
      null,
      nowMs,
      0,
      1
    );
    expect(restoredTwoDays.headline).toBe('Backup is 2 days old with new edits');
    expect(restoredTwoDays.detail).toContain('restored 2 days ago');

    const oldRestoreOneDay = evaluateBackupStatus(
      makeEmptySnapshot({
        settings: makeSettings({
          lastRestoreMeta: { restoredAtIso: iso(-1 * dayMs), fileName: 'backup.zip' },
        }),
        animals: [makeAnimal('real-1', { updatedAt: iso(-10 * dayMs) })],
      }),
      null,
      nowMs,
      0,
      1
    );
    expect(oldRestoreOneDay.level).toBe('overdue');
    expect(oldRestoreOneDay.headline).toBe('Restored backup is 1 day old');

    const oldRestoreTwoDays = evaluateBackupStatus(
      makeEmptySnapshot({
        settings: makeSettings({
          lastRestoreMeta: { restoredAtIso: iso(-2 * dayMs), fileName: 'backup.zip' },
        }),
        animals: [makeAnimal('real-1', { updatedAt: iso(-10 * dayMs) })],
      }),
      null,
      nowMs,
      0,
      1
    );
    expect(oldRestoreTwoDays.headline).toBe('Restored backup is 2 days old');

    const exportedOneDay = evaluateBackupStatus(
      editedAfterExport(-1 * dayMs),
      { exportedAtIso: iso(-1 * dayMs), format: 'zip' },
      nowMs,
      0,
      1
    );
    expect(exportedOneDay.level).toBe('overdue');
    expect(exportedOneDay.headline).toBe('Backup is 1 day old with new edits');

    const exportedTwoDays = evaluateBackupStatus(
      editedAfterExport(-2 * dayMs),
      { exportedAtIso: iso(-2 * dayMs), format: 'zip' },
      nowMs,
      0,
      1
    );
    expect(exportedTwoDays.headline).toBe('Backup is 2 days old with new edits');

    const unchangedBackupOneDay = evaluateBackupStatus(
      oldRecord,
      { exportedAtIso: iso(-1 * dayMs), format: 'zip' },
      nowMs,
      0,
      1
    );
    expect(unchangedBackupOneDay.level).toBe('overdue');
    expect(unchangedBackupOneDay.headline).toBe('Last backup was 1 day ago');

    const unchangedBackupTwoDays = evaluateBackupStatus(
      oldRecord,
      { exportedAtIso: iso(-2 * dayMs), format: 'zip' },
      nowMs,
      0,
      1
    );
    expect(unchangedBackupTwoDays.headline).toBe('Last backup was 2 days ago');
  });
});
