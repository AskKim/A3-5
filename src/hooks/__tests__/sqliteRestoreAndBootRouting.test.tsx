// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store has two jobs nobody sees. One is to hand a breeder's herd over to
 * a `.sqlite` file and take it back without ever writing an empty database over a full one. The
 * other is to land on the right screen when the app is opened from a QR code, a shortcut or the back
 * button — and to notice when another tab has just replaced the dataset. A wrong answer in either
 * place is silent: a backup with no animals, a restore that quietly keeps the old herd, or a scan
 * that opens an empty page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useWorkspaceStore`: the SQLite export/import seam (`exportSqliteBytes`,
 * `inspectSqliteRestoreBytes`, `importSqliteBytes`) and boot-time routing (deep links, the popstate
 * back step, the cross-tab commit subscription, wipe/corruption recovery notices).
 *
 * The store runs for real against the in-memory adapter; only the raw byte boundary is stubbed, so
 * the safety-backup, marker-clearing, snapshot swap and selection pruning code is the real code.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  SQLITE_BACKUP_UNSEALED_WARNING,
  sealSqliteBackupBytes,
} from '../../domain/backupIntegrity';
import { evaluateSetupState } from '../../domain/onboarding';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import type { WipedStorageRecoveryContext } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../useWorkspaceStore';
import {
  createMemoryStorageAdapter,
  type MemoryStorageAdapter,
} from './support/memoryStorageAdapter';

const channels = vi.hoisted(() => ({ handlers: [] as Array<(event: import('../../storage/localSyncChannels').CrossTabDbCommitEvent) => void> }));

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    subscribeCrossTabDbCommits: (handler: (event: import('../../storage/localSyncChannels').CrossTabDbCommitEvent) => void) => {
      channels.handlers.push(handler);
      return () => {
        const index = channels.handlers.indexOf(handler);
        if (index >= 0) channels.handlers.splice(index, 1);
      };
    },
  };
});

const BYTES = new Uint8Array([0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6f, 0x72, 0x6d]);

function seedSnapshot(): WorkspaceSnapshot {
  return makeCompactSampleSnapshot();
}

function mountStore(
  options: { search?: string; pathname?: string; adapter?: MemoryStorageAdapter } = {}
) {
  const pathname = options.pathname ?? '/';
  window.history.replaceState(
    {},
    '',
    options.search ? `${pathname}?${options.search}` : pathname
  );
  const adapter = options.adapter ?? createMemoryStorageAdapter(seedSnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  return { adapter, view };
}

type StoreView = ReturnType<typeof mountStore>['view'];

async function booted(view: StoreView): Promise<void> {
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
}

beforeEach(() => {
  channels.handlers.length = 0;
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
  window.history.replaceState({}, '', '/');
});

describe('SQLite export seam', () => {
  it('returns the bytes when the serialized database still holds every loaded animal', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const snapshot = view.result.current.snapshot!;
    adapter.exportRawSqliteBytes = vi.fn(async () => BYTES);
    adapter.inspectRawSqliteBytes = vi.fn(async () => snapshot);

    let exported: Uint8Array | null = null;
    await act(async () => {
      exported = await view.result.current.exportSqliteBytes();
    });

    expect(exported).toBe(BYTES);
    expect(adapter.inspectRawSqliteBytes).toHaveBeenCalledWith(BYTES, { lightweightPhotos: true });
  });

  it('refuses to hand back a database that lost the animals the screen is holding', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const empty = { ...view.result.current.snapshot!, animals: [] };
    adapter.exportRawSqliteBytes = vi.fn(async () => BYTES);
    adapter.inspectRawSqliteBytes = vi.fn(async () => empty);

    await expect(view.result.current.exportSqliteBytes()).rejects.toThrow(
      /Blocked empty SQLite export/
    );
  });

  it('returns raw bytes when the engine has no inspector to cross-check them', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    adapter.exportRawSqliteBytes = vi.fn(async () => BYTES);

    const exported = await view.result.current.exportSqliteBytes();

    expect(exported).toBe(BYTES);
  });
});

describe('SQLite restore inspection', () => {
  it('rejects with a clear message when the browser cannot inspect SQLite', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    expect(adapter.inspectRawSqliteBytes).toBeUndefined();

    await expect(view.result.current.inspectSqliteRestoreBytes(BYTES)).rejects.toThrow(
      'This browser cannot check this database backup before restore. Restore a JSON or ZIP backup instead.'
    );
  });

  it('describes an incoming database against the herd already on screen', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const current = view.result.current.snapshot!;
    const incoming = {
      ...current,
      animals: current.animals.slice(0, 2),
      animalPhotos: [],
      settings: { ...current.settings, workspaceName: 'Imported Warren' },
    };
    adapter.inspectRawSqliteBytes = vi.fn(async () => incoming);

    const inspection = await view.result.current.inspectSqliteRestoreBytes(
      BYTES,
      'herd-backup.sqlite'
    );

    expect(inspection.fileName).toBe('herd-backup.sqlite');
    expect(inspection.sourceFormat).toBe('sqlite');
    expect(inspection.animalCount).toBe(2);
    expect(inspection.workspaceName).toBe('Imported Warren');
  });

  it('warns on an older unsealed SQLite backup and still opens it, with no warning on a sealed file', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const current = view.result.current.snapshot!;
    const incoming = { ...current, animals: current.animals.slice(0, 2) };
    adapter.inspectRawSqliteBytes = vi.fn(async () => incoming);

    const body = new Uint8Array(512);
    body.set(new TextEncoder().encode('SQLite format 3\0'));
    body[16] = 0x02;
    body[17] = 0x00;
    body[31] = 1;

    const unsealed = await view.result.current.inspectSqliteRestoreBytes(body, 'older.sqlite');
    expect(unsealed.animalCount).toBe(2);
    expect(unsealed.fileWarnings).toEqual([SQLITE_BACKUP_UNSEALED_WARNING]);

    const sealed = await view.result.current.inspectSqliteRestoreBytes(
      sealSqliteBackupBytes(body),
      'sealed.sqlite'
    );
    expect(sealed.fileWarnings ?? []).not.toContain(SQLITE_BACKUP_UNSEALED_WARNING);
  });
});

describe('SQLite import seam', () => {
  it('swaps in the imported herd, clears backup markers and says what it loaded', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const current = view.result.current.snapshot!;
    const imported: WorkspaceSnapshot = {
      ...current,
      animals: current.animals.slice(0, 2).map((animal) => ({ ...animal, name: `${animal.name} ★` })),
      animalPhotos: [],
      settings: { ...current.settings, backupReminderSnoozedUntilMs: 42 },
    };
    adapter.importRawSqliteBytes = vi.fn(async () => structuredClone(imported));

    await act(async () => {
      await view.result.current.importSqliteBytes(BYTES);
    });

    await waitFor(() =>
      expect(view.result.current.snapshot!.animals[0].name).toBe(`${imported.animals[0].name}`)
    );
    expect(view.result.current.snapshot!.animals).toHaveLength(2);
    expect(view.result.current.statusMessage).toBe('Loaded SQLite database (2 animals, 0 photos).');
    expect(adapter.writes).toContain('save:settings');
    // The reminder marker came from the other device and must not fire again here.
    expect(adapter.read().settings.backupReminderSnoozedUntilMs).toBeUndefined();
  });

  it('clears selections that are not in the loaded database and says so', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const current = view.result.current.snapshot!;
    const gone = current.animals[current.animals.length - 1]!;
    const imported: WorkspaceSnapshot = {
      ...current,
      animals: current.animals.slice(0, 2),
      tasks: [],
      animalPhotos: [],
    };
    adapter.importRawSqliteBytes = vi.fn(async () => structuredClone(imported));
    await act(async () => {
      view.result.current.setSelectedAnimalId(gone.id);
      view.result.current.setHighlightedTaskId(current.tasks[0]?.id ?? null);
    });

    await act(async () => {
      await view.result.current.importSqliteBytes(BYTES);
    });

    await waitFor(() => expect(view.result.current.selectedAnimalId).toBeNull());
    expect(view.result.current.highlightedTaskId).toBeNull();
    expect(view.result.current.statusMessage).toContain('the selection was cleared.');
  });

  it('keeps the current herd and reports the file when the import fails', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const before = view.result.current.snapshot!;
    adapter.importRawSqliteBytes = vi.fn(async () => {
      throw new Error('file is not a database');
    });

    await expect(view.result.current.importSqliteBytes(BYTES)).rejects.toThrow(
      /file is not a database/
    );

    await waitFor(() =>
      expect(view.result.current.errorMessage).toBe(
        'Could not load SQLite database file. Nothing was saved; try again.'
      )
    );
    expect(view.result.current.snapshot!.animals).toHaveLength(before.animals.length);
  });
});

describe('boot-time routing', () => {
  it('opens the scanned animal profile from a QR deep link', async () => {
    const seed = seedSnapshot();
    const target = seed.animals[0];
    const { view } = mountStore({
      search: `animalId=${encodeURIComponent(target.id)}`,
      adapter: createMemoryStorageAdapter(seed),
    });
    await booted(view);

    expect(view.result.current.route).toBe('herd');
    expect(view.result.current.selectedAnimalId).toBe(target.id);
    expect(window.location.search).toBe('');
  });

  it('lands on home with a notice when the scanned animal no longer exists', async () => {
    const { view } = mountStore({ search: 'animalId=deleted-long-ago' });
    await booted(view);

    expect(view.result.current.route).toBe('home');
    expect(view.result.current.statusMessage).toMatch(/Scanned animal profile was not found/);
  });

  it('highlights the linked cage on the dashboard for a cage deep link', async () => {
    const seed = seedSnapshot();
    const cage = seed.cages[0];
    const { view } = mountStore({
      search: `cageId=${encodeURIComponent(cage.id)}`,
      adapter: createMemoryStorageAdapter(seed),
    });
    await booted(view);

    expect(view.result.current.route).toBe('dashboard');
    expect(view.result.current.highlightedCageId).toBe(cage.id);
  });

  it('highlights the linked chore for a calendar task deep link', async () => {
    const seed = seedSnapshot();
    const task = seed.tasks[0];
    const { view } = mountStore({
      search: `taskId=${encodeURIComponent(task.id)}`,
      adapter: createMemoryStorageAdapter(seed),
    });
    await booted(view);

    expect(view.result.current.route).toBe('dashboard');
    expect(view.result.current.highlightedTaskId).toBe(task.id);
  });

  it('honours a route-only link and falls back to the default species', async () => {
    const { view } = mountStore({ search: 'route=herd' });
    await booted(view);

    expect(view.result.current.route).toBe('herd');
    expect(view.result.current.activeSpeciesName).toBe(
      view.result.current.snapshot!.settings.defaultSpecies
    );
  });

  it('reloads onto /breeding/ with an empty, uncleared first-run workspace and lands on Home', async () => {
    const { view } = mountStore({
      pathname: '/breeding/',
      adapter: createMemoryStorageAdapter(makeEmptySnapshot()),
    });
    await booted(view);

    expect(view.result.current.route).toBe('home');
    expect(evaluateSetupState(view.result.current.snapshot!).needsGettingStarted).toBe(true);
    expect(window.location.pathname).toBe('/');
  });

  it('steps back to the previous route when the browser fires popstate', async () => {
    const { view } = mountStore();
    await booted(view);
    await act(async () => {
      view.result.current.setRoute('herd');
    });
    await waitFor(() => expect(view.result.current.route).toBe('herd'));
    await act(async () => {
      view.result.current.setRoute('dashboard');
    });
    await waitFor(() => expect(view.result.current.route).toBe('dashboard'));

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeRoute: 'herd' } }));
    });

    await waitFor(() => expect(view.result.current.route).toBe('herd'));
  });

  it('says the scanned animal is missing when the linked species is unknown too', async () => {
    const { view } = mountStore({ search: 'species=Unicorn&animalId=ghost-1' });
    await booted(view);

    expect(view.result.current.route).toBe('home');
    expect(view.result.current.activeSpeciesName).toBe(
      view.result.current.snapshot!.settings.defaultSpecies
    );
    expect(view.result.current.statusMessage).toMatch(/Scanned animal profile was not found/);
  });

  it('opens a pinned landing species on its dashboard instead of the home page', async () => {
    const seed = seedSnapshot();
    seed.settings = { ...seed.settings, pinnedLandingSpecies: 'Sheep' };
    const { view } = mountStore({ adapter: createMemoryStorageAdapter(seed) });
    await booted(view);

    expect(view.result.current.route).toBe('dashboard');
    expect(view.result.current.activeSpeciesName).toBe('Sheep');
  });
});

describe('cross-tab and recovery signals at boot', () => {
  it('reloads from the adapter when another tab commits and drops a stale selection', async () => {
    const { adapter, view } = mountStore();
    await booted(view);
    const target = view.result.current.snapshot!.animals[0];
    const remaining = {
      ...adapter.read(),
      animals: adapter.read().animals.filter((animal) => animal.id !== target.id),
    };
    await act(async () => {
      view.result.current.setSelectedAnimalId(target.id);
    });
    expect(view.result.current.selectedAnimalId).toBe(target.id);
    expect(channels.handlers.length).toBeGreaterThan(0);

    adapter.seed(remaining);
    await act(async () => {
      channels.handlers.forEach((handler) => handler({ epoch: 1, writerTabId: 'other-tab', committedAtIso: '2026-01-01T00:00:00.000Z' }));
    });

    await waitFor(() =>
      expect(view.result.current.snapshot!.animals.some((a) => a.id === target.id)).toBe(false)
    );
    expect(view.result.current.selectedAnimalId).toBeNull();
  });

  it('surfaces a wiped-storage recovery context instead of a normal boot', async () => {
    const adapter = createMemoryStorageAdapter(seedSnapshot());
    const context: WipedStorageRecoveryContext = {
      detected: true,
      reason: 'opfs_backups',
      sentinel: null,
      latestOpfsBackup: null,
      opfsBackupsCount: 2,
      opfsColdCount: 0,
    };
    adapter.getWipedRecoveryContext = () => context;
    const { view } = mountStore({ adapter });
    await booted(view);

    expect(view.result.current.wipedRecoveryContext?.detected).toBe(true);
    expect(view.result.current.wipedRecoveryContext?.reason).toBe('opfs_backups');
  });

  it('shows the corruption notice the engine raised while opening the file', async () => {
    const adapter = createMemoryStorageAdapter(seedSnapshot());
    adapter.getCorruptionRecoveryNotice = () => 'Database was rebuilt after corruption.';
    const { view } = mountStore({ adapter });
    await booted(view);

    expect(view.result.current.errorMessage).toBe('Database was rebuilt after corruption.');
  });
});
