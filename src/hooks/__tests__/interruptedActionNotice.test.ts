// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Proof for the pending-action flag and the three short interrupted-action sentences.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  LAST_BACKUP_META_STORAGE_KEY,
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  pendingKeeperAction,
} from '../workspaceStore/backupReminder';
import { computeBackupContentFingerprint } from '../../domain/backupStatus';
import { scopeStorageKey } from '../../storage/storageNamespace';

const NOTICES = {
  save: 'Save did not finish. Nothing changed.',
  import: 'Import did not finish. Nothing changed.',
  backup: 'Backup did not finish. Nothing changed.',
};

describe('interrupted action notice', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('uses the scoped key and the three short keeper sentences', () => {
    expect(PENDING_KEEPER_ACTION_STORAGE_KEY).toBe(
      scopeStorageKey('pedigree.pendingKeeperAction.v1')
    );
    expect(NOTICES.save).toBe('Save did not finish. Nothing changed.');
    expect(NOTICES.import).toBe('Import did not finish. Nothing changed.');
    expect(NOTICES.backup).toBe('Backup did not finish. Nothing changed.');
  });

  it('shows the save line only for the old snapshot and consumes the mark once', () => {
    const oldSnapshot = makeEmptySnapshot({ animals: [makeAnimal('a1', { name: 'Baseline' })] });
    const newSnapshot = makeEmptySnapshot({ animals: [makeAnimal('a1', { name: 'Edited' })] });

    pendingKeeperAction('save', oldSnapshot);
    const raw = localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(raw).toBe(`s${computeBackupContentFingerprint(oldSnapshot)}`);

    expect(pendingKeeperAction('read', oldSnapshot)).toBe(NOTICES.save);
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    expect(pendingKeeperAction('read', oldSnapshot)).toBeNull();

    pendingKeeperAction('save', oldSnapshot);
    expect(pendingKeeperAction('read', newSnapshot)).toBeNull();
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('shows the import line for old state and clears it for new state', () => {
    const oldSnapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    const newSnapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1'), makeAnimal('a2')],
    });

    pendingKeeperAction('import', oldSnapshot);
    expect(pendingKeeperAction('read', oldSnapshot)).toBe(NOTICES.import);
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();

    pendingKeeperAction('import', oldSnapshot);
    expect(pendingKeeperAction('read', newSnapshot)).toBeNull();
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('shows the backup line when the stored last-backup signature did not change', () => {
    const oldMeta = {
      exportedAtIso: '2026-12-20T10:00:00.000Z',
      format: 'zip' as const,
      fileName: 'pedigree-archive-old.zip',
    };
    localStorage.setItem(LAST_BACKUP_META_STORAGE_KEY, JSON.stringify(oldMeta));
    const snapshot = makeEmptySnapshot();

    pendingKeeperAction('backup', snapshot);
    expect(pendingKeeperAction('read', snapshot)).toBe(NOTICES.backup);
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();

    pendingKeeperAction('backup', snapshot);
    localStorage.setItem(
      LAST_BACKUP_META_STORAGE_KEY,
      JSON.stringify({
        ...oldMeta,
        exportedAtIso: '2026-12-20T10:05:00.000Z',
        fileName: 'pedigree-archive-new.zip',
      })
    );
    expect(pendingKeeperAction('read', snapshot)).toBeNull();
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();

    localStorage.removeItem(LAST_BACKUP_META_STORAGE_KEY);
    pendingKeeperAction('backup', snapshot);
    expect(pendingKeeperAction('read', snapshot)).toBe(NOTICES.backup);
  });

  it('removes corrupt and wrong-shape marks without throwing', () => {
    const snapshot = makeEmptySnapshot();
    for (const raw of ['x', 's', 'sbad', 'qanything', 'bwrong']) {
      localStorage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, raw);
      expect(pendingKeeperAction('read', snapshot)).toBeNull();
      expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    }
    expect(pendingKeeperAction('read', snapshot)).toBeNull();
  });

  it('never throws when storage is blocked', () => {
    const snapshot = makeEmptySnapshot();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => pendingKeeperAction('save', snapshot)).not.toThrow();
    expect(() => pendingKeeperAction('clear')).not.toThrow();
    expect(pendingKeeperAction('read', snapshot)).toBeNull();
  });
});
