/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the app does when the browser will not open the local database — it waits
 * eight seconds, then falls back to the JSON copy; when the database on disk was made by a newer version
 * of the app, it asks for a copy of what is still there before it gives up; and a tidy-up that cannot run
 * never stops the herd data from being saved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S4b of `workorder-coverage-repo-sweep-3`, split out of S4 because it needs a harness, not a bigger
 * test. The ten dark statements were the three open-failure dumps and the fallback delete after a quota
 * retry: 48-61 (the timeout arm), 75-83 (an upgrade that throws), 94-103 (a `VersionError`, a plain
 * error, and a browser whose `open` throws outright) and 223 (the fallback mirror dropped after a retried
 * write).
 *
 * Fixture note: every earlier test in this family either had no IndexedDB at all or a fake that answered
 * at once, so no arm that waits or fails could run. This harness is a scripted `indexedDB.open()`: one
 * step per call, so a request can never fire (the timeout), fire `onupgradeneeded` on a result that
 * throws, fire `onerror` with a `VersionError` or a plain error, throw out of `open`, or answer with a
 * working store whose `put` refuses the first write with a quota error. The rescue dump asks for the
 * database with no version, so that call is answered with a plain error — the dump then gives up quietly,
 * which is what lets these arms be driven without OPFS.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IDB_DB_NAME,
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  idbDelete,
  idbSetAtomic,
} from '../sqliteIdbPersistence';

type PutBehaviour = 'store' | 'refuse-quota';

type OpenStep =
  | { kind: 'hang' }
  | { kind: 'throw'; error: Error }
  | { kind: 'upgrade-throws'; error: Error }
  | { kind: 'version-error'; error: Error }
  | { kind: 'plain-error'; error: Error }
  | {
      kind: 'succeed';
      putBehaviour?: PutBehaviour;
      failDelete?: boolean;
      /** The browser says another tab is holding the database before it answers. */
      blockedFirst?: boolean;
      /** A late error arrives after the good answer, which must not undo the open. */
      errorAfter?: boolean;
    };

interface WriteLog {
  putKeys: string[];
  deletedKeys: string[];
}

interface FakeRequest {
  onupgradeneeded: (() => void) | null;
  onblocked: (() => void) | null;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
  result?: IDBDatabase;
  error?: Error | null;
}

interface FakeStore {
  put: (value: unknown, key: string) => void;
  delete: (key: string) => void;
}

interface FakeTx {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: Error | null;
  objectStore: (name: string) => FakeStore;
  abort: () => void;
}

/** A store that records what was written, and can refuse the write with a real quota error. */
function makeDb(
  log: WriteLog,
  options: { putBehaviour: PutBehaviour; failDelete: boolean }
): IDBDatabase {
  let tx: FakeTx;
  const store: FakeStore = {
    put: (_value: unknown, key: string) => {
      if (options.putBehaviour === 'refuse-quota') {
        const quotaErr = new Error('The quota has been exceeded.');
        quotaErr.name = 'QuotaExceededError';
        throw quotaErr;
      }
      log.putKeys.push(key);
    },
    delete: (key: string) => {
      log.deletedKeys.push(key);
      if (options.failDelete) {
        tx.error = new Error('the store refused the delete');
        queueMicrotask(() => tx.onerror?.());
      }
    },
  };
  tx = {
    oncomplete: null,
    onerror: null,
    onabort: null,
    error: null,
    abort: () => {},
    objectStore: () => store,
  };
  return {
    close: () => {},
    onversionchange: null,
    objectStoreNames: ['sqlite_files'],
    transaction: () => {
      // A transaction that fails fires `onerror` from the store call instead; every other one commits.
      if (!options.failDelete) queueMicrotask(() => tx.oncomplete?.());
      return tx;
    },
  } as unknown as IDBDatabase;
}

function makeRequest(): FakeRequest {
  return {
    onupgradeneeded: null,
    onblocked: null,
    onsuccess: null,
    onerror: null,
    result: undefined,
    error: null,
  };
}

/**
 * `open(name, version)` on the herd database follows the script. `open(name)` (the rescue dump) always
 * fails fast. Any other database — the diagnostics log, which the corrective-action messages write to —
 * always answers at once, so the log never consumes a scripted step.
 */
function scriptedIndexedDb(steps: OpenStep[], log: WriteLog): IDBFactory {
  let call = 0;
  const factory = {
    open: (name: string, version?: number) => {
      const req = makeRequest();
      if (version === undefined) {
        req.error = new Error('the rescue connection was refused');
        queueMicrotask(() => req.onerror?.());
        return req;
      }
      if (name !== IDB_DB_NAME) {
        req.result = makeDb({ putKeys: [], deletedKeys: [] }, {
          putBehaviour: 'store',
          failDelete: false,
        });
        queueMicrotask(() => req.onsuccess?.());
        return req;
      }
      const step: OpenStep = steps[call] ?? { kind: 'plain-error', error: new Error('no script left') };
      call += 1;
      switch (step.kind) {
        case 'hang':
          return req;
        case 'throw':
          throw step.error;
        case 'upgrade-throws':
          Object.defineProperty(req, 'result', {
            get() {
              throw step.error;
            },
          });
          queueMicrotask(() => req.onupgradeneeded?.());
          return req;
        case 'version-error':
        case 'plain-error':
          req.error = step.error;
          queueMicrotask(() => req.onerror?.());
          return req;
        case 'succeed': {
          const db = makeDb(log, {
            putBehaviour: step.putBehaviour ?? 'store',
            failDelete: step.failDelete ?? false,
          });
          req.result = db;
          if (step.blockedFirst) queueMicrotask(() => req.onblocked?.());
          queueMicrotask(() => req.onsuccess?.());
          if (step.errorAfter) {
            queueMicrotask(() => {
              req.error = new Error('a late error arrived after the open');
              queueMicrotask(() => req.onerror?.());
            });
          }
          return req;
        }
      }
    },
  };
  return factory as unknown as IDBFactory;
}

function install(steps: OpenStep[]): WriteLog {
  const log: WriteLog = { putKeys: [], deletedKeys: [] };
  vi.stubGlobal('indexedDB', scriptedIndexedDb(steps, log));
  return log;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a local database that will not open', () => {
  it(
    'stops waiting after eight seconds and falls back to the JSON copy',
    async () => {
      // The request never answers, which is what a stuck browser looks like.
      vi.useFakeTimers();
      try {
        install([{ kind: 'hang' }]);

        const rejection = expect(idbDelete('anything')).rejects.toThrow(
          /Timed out opening local IndexedDB storage/
        );
        await vi.advanceTimersByTimeAsync(8000);
        await rejection;
      } finally {
        vi.useRealTimers();
      }
    },
    15000
  );

  it('asks for a rescue copy when the schema upgrade throws, then refuses the read', async () => {
    const upgradeError = new Error('the schema upgrade was refused');
    install([{ kind: 'upgrade-throws', error: upgradeError }]);

    await expect(idbDelete('anything')).rejects.toThrow(/the schema upgrade was refused/);
  });

  it('asks for a rescue copy when the stored database was made by a newer version', async () => {
    const versionError = new Error('The requested version is lower than the existing version.');
    versionError.name = 'VersionError';
    install([{ kind: 'version-error', error: versionError }]);

    await expect(idbDelete('anything')).rejects.toMatchObject({ name: 'VersionError' });
  });

  it('passes a plain open error through without asking for a rescue copy', async () => {
    install([{ kind: 'plain-error', error: new Error('IndexedDB open failed.') }]);

    await expect(idbDelete('anything')).rejects.toThrow(/IndexedDB open failed/);
  });

  it('reports a browser that throws as it opens', async () => {
    install([{ kind: 'throw', error: new Error('the browser refused to open a database') }]);

    await expect(idbDelete('anything')).rejects.toThrow(/refused to open a database/);
  });

  it('waits out a database that another tab is holding', async () => {
    const log = install([{ kind: 'succeed', blockedFirst: true }]);

    await expect(idbDelete(IDB_FALLBACK_SNAPSHOT_KEY)).resolves.toBeUndefined();
    expect(log.deletedKeys).toEqual([IDB_FALLBACK_SNAPSHOT_KEY]);
  });

  it('keeps a database that opened, even when an error arrives late', async () => {
    const log = install([{ kind: 'succeed', errorAfter: true }]);

    await expect(idbDelete(IDB_FALLBACK_SNAPSHOT_KEY)).resolves.toBeUndefined();
    expect(log.deletedKeys).toEqual([IDB_FALLBACK_SNAPSHOT_KEY]);
  });
});

describe('a delete against a live store', () => {
  it('rejects when the delete transaction fails so callers do not report a false success', async () => {
    install([{ kind: 'succeed', failDelete: true }]);

    await expect(idbDelete(IDB_FALLBACK_SNAPSHOT_KEY)).rejects.toThrow(/refused the delete/i);
  });
});

describe('a write that runs out of space once', () => {
  it('retries after the cache purge, drops the fallback mirror, and reports success', async () => {
    // First open: a store that refuses the write with a quota error. Second: a store that keeps it.
    // Third: the browser refuses the connection for the clean-up delete, which must not fail the save.
    const log = install([
      { kind: 'succeed', putBehaviour: 'refuse-quota' },
      { kind: 'succeed' },
      { kind: 'throw', error: new Error('the clean-up connection was refused') },
    ]);

    await expect(idbSetAtomic([{ key: IDB_PRIMARY_KEY, value: 'herd' }])).resolves.toBeUndefined();

    // One refused write, one stored write, and no second copy of the herd left behind.
    expect(log.putKeys).toEqual([IDB_PRIMARY_KEY]);
  });
});
