import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makePhoto } from '../../domain/__tests__/testFixtures';
import { computeBackupContentFingerprint } from '../../domain/backupStatus';
import { scopeStorageKey } from '../../storage/storageNamespace';
import {
  INTERRUPTED_ACTION_NOTICES,
  isInterruptedActionNotice,
} from '../../domain/interruptedActionNotice';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  backupSignature,
  beginPendingKeeperAction,
  clearPendingKeeperAction,
  readInterruptedActionNotice,
} from '../workspaceStore/pendingKeeperAction';
import { writeStoredLastBackupMeta } from '../workspaceStore/backupReminder';

const KEY = scopeStorageKey('pedigree.pendingKeeperAction.v1');

function installLocalStorage() {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
  vi.stubGlobal('localStorage', storage);
  return { store, storage };
}

beforeEach(() => {
  installLocalStorage();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('interrupted action notices', () => {
  it('keeps the exact key and the exact sentences', () => {
    expect(PENDING_KEEPER_ACTION_STORAGE_KEY).toBe(KEY);
    expect(INTERRUPTED_ACTION_NOTICES).toEqual({
      save: 'Your last save was cut off. Go back to the screen you were on and save again.',
      savePhotos:
        'Your last save was cut off. The animal was saved without all its photos. Open its record and add the missing photos again.',
      import:
        'Your last import did not finish. Nothing was changed. Open Import / Export and import the file again.',
      backup:
        'Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.',
      restore: 'Restore cut off.',
      wipe: 'Reset cut off.',
    });
    expect(isInterruptedActionNotice(INTERRUPTED_ACTION_NOTICES.save)).toBe(true);
    expect(isInterruptedActionNotice(INTERRUPTED_ACTION_NOTICES.savePhotos)).toBe(true);
    expect(isInterruptedActionNotice(INTERRUPTED_ACTION_NOTICES.import)).toBe(true);
    expect(isInterruptedActionNotice(INTERRUPTED_ACTION_NOTICES.backup)).toBe(true);
    expect(isInterruptedActionNotice(INTERRUPTED_ACTION_NOTICES.restore)).toBe(true);
    expect(isInterruptedActionNotice(INTERRUPTED_ACTION_NOTICES.wipe)).toBe(true);
    expect(isInterruptedActionNotice(`${INTERRUPTED_ACTION_NOTICES.save} `)).toBe(false);
    expect(isInterruptedActionNotice('Saved')).toBe(false);
    expect(isInterruptedActionNotice(null)).toBe(false);
  });

  it('shows the save line while the old state stays and keeps the mark until cleared', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', snapshot);
    expect(JSON.parse(localStorage.getItem(KEY) ?? '{}')).toMatchObject({ v: 1, action: 'save' });

    expect(await readInterruptedActionNotice(snapshot)).toBe(INTERRUPTED_ACTION_NOTICES.save);
    expect(localStorage.getItem(KEY)).not.toBeNull();
    expect(await readInterruptedActionNotice(snapshot)).toBe(INTERRUPTED_ACTION_NOTICES.save);
    clearPendingKeeperAction();
    expect(await readInterruptedActionNotice(snapshot)).toBeNull();
  });

  it('shows the photo line when a save left the animal without its staged photos', async () => {
    const id = 'new-animal';
    const before = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', before, { animalId: id, count: 37 });
    const halfSaved = makeEmptySnapshot({ animals: [makeAnimal('a1'), makeAnimal(id)] });

    expect(await readInterruptedActionNotice(halfSaved)).toBe(
      INTERRUPTED_ACTION_NOTICES.savePhotos
    );
    expect(localStorage.getItem(KEY)).not.toBeNull();

    const fullySaved = makeEmptySnapshot({
      animals: [makeAnimal('a1'), makeAnimal(id)],
      animalPhotos: Array.from({ length: 37 }, (_, index) => makePhoto(`p-${index}`, id)),
    });
    expect(await readInterruptedActionNotice(fullySaved)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('shows the import line once on an old state and stays quiet on a new state', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('import', snapshot);
    expect(await readInterruptedActionNotice(snapshot)).toBe(INTERRUPTED_ACTION_NOTICES.import);

    beginPendingKeeperAction('import', snapshot);
    const changed = makeEmptySnapshot({
      animals: [makeAnimal('a1'), makeAnimal('a2')],
    });
    expect(await readInterruptedActionNotice(changed)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('compares the stored backup signature and removes the mark on both reads', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    writeStoredLastBackupMeta({ exportedAtIso: '2026-12-20T10:00:00.000Z', format: 'zip', fileName: 'old.zip' });
    expect(backupSignature({ exportedAtIso: '2026-12-20T10:00:00.000Z', format: 'zip', fileName: 'old.zip' })).toBe('2026-12-20T10:00:00.000Z|old.zip');

    beginPendingKeeperAction('backup', snapshot);
    expect(await readInterruptedActionNotice(snapshot)).toBe(INTERRUPTED_ACTION_NOTICES.backup);
    expect(localStorage.getItem(KEY)).not.toBeNull();
    clearPendingKeeperAction();

    beginPendingKeeperAction('backup', snapshot);
    writeStoredLastBackupMeta({ exportedAtIso: '2026-12-21T10:00:00.000Z', format: 'zip', fileName: 'new.zip' });
    expect(await readInterruptedActionNotice(snapshot)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('clears the mark on request', () => {
    beginPendingKeeperAction('save', makeEmptySnapshot());
    clearPendingKeeperAction();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('removes a malformed or wrong-shape mark safely and shows nothing', async () => {
    const snapshot = makeEmptySnapshot();
    const goodFingerprint = computeBackupContentFingerprint(snapshot);
    const badMarks = [
      '{not json',
      JSON.stringify({ v: 2, action: 'save', startedAtIso: 'x', beforeFingerprint: goodFingerprint }),
      JSON.stringify({ v: 1, action: 'unknown', startedAtIso: 'x', beforeFingerprint: goodFingerprint }),
      JSON.stringify({ v: 1, action: 'save', startedAtIso: 'x', beforeFingerprint: 7 }),
      JSON.stringify({ v: 1, action: 'backup', startedAtIso: 'x', beforeBackupSignature: null }),
    ];
    for (const raw of badMarks) {
      localStorage.setItem(KEY, raw);
      expect(await readInterruptedActionNotice(snapshot)).toBeNull();
      expect(localStorage.getItem(KEY)).toBeNull();
    }
  });

  it('never throws when storage reads, writes or removes throw', async () => {
    const snapshot = makeEmptySnapshot();
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    vi.stubGlobal('localStorage', broken);

    expect(() => beginPendingKeeperAction('save', snapshot)).not.toThrow();
    await expect(readInterruptedActionNotice(snapshot)).resolves.toBeNull();
    expect(() => clearPendingKeeperAction()).not.toThrow();
    expect(await readInterruptedActionNotice(snapshot)).toBeNull();
  });
});
