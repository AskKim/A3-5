/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * In-memory `StorageAdapter` for the milestone 7 render-level harness.
 *
 * The render-level tests need a real React commit against a storage engine that behaves like the
 * SQLite one — replace, upsert, delete, cascade — without IndexedDB, OPFS or WASM. Every write lands
 * in a plain object; `loadSnapshot` hands back a fresh deep copy so the hook sees the same
 * new-object-per-reload shape it gets in the browser, which is exactly what the selector memo has to
 * survive.
 */
import type { AnimalPhoto, WorkspaceSnapshot, CareLog, WorkspaceTask } from '../../../domain/models';
import type { SnapshotLoadOptions, StorageAdapter } from '../../../storage/storageAdapter';

/** Method suffix → snapshot collection it upserts into. */
const COLLECTIONS: Record<string, keyof WorkspaceSnapshot> = {
  animal: 'animals',
  animalPhoto: 'animalPhotos',
  speciesProfile: 'speciesProfiles',
  cage: 'cages',
  breeding: 'breedings',
  task: 'tasks',
  careLog: 'careLogs',
  show: 'shows',
  feedBatch: 'feedBatches',
  feedAllocation: 'feedAllocations',
  ledgerEntry: 'ledgerEntries',
  processingLog: 'processingLogs',
  youthProjectBook: 'youthProjectBooks',
  clientContact: 'clientContacts',
  waitlistEntry: 'waitlistEntries',
  animalReservation: 'animalReservations',
  woolHarvest: 'woolHarvests',
  mileageLog: 'mileageLogs',
  journalEntry: 'journalEntries',
  judgeClub: 'judgeClubs',
  judgeAssignment: 'judgeAssignments',
  judgeExpense: 'judgeExpenses',
};

type Row = { id: string };

export interface MemoryStorageAdapter extends StorageAdapter {
  /** Replaces the stored dataset, as a restore or import would. */
  seed(snapshot: WorkspaceSnapshot): void;
  /** The dataset currently stored, without the deep copy `loadSnapshot` returns. */
  read(): WorkspaceSnapshot;
  /** Writes the adapter has accepted, in order. */
  readonly writes: string[];
}

export function createMemoryStorageAdapter(
  initial: WorkspaceSnapshot
): MemoryStorageAdapter {
  let current: WorkspaceSnapshot = structuredClone(initial);
  const writes: string[] = [];

  const collectionFor = (noun: string): keyof WorkspaceSnapshot | undefined =>
    COLLECTIONS[noun] ?? COLLECTIONS[noun.replace(/s$/, '')];

  const upsert = (noun: string, row: Row): void => {
    const key = collectionFor(noun);
    if (!key) throw new Error(`memory adapter: no collection for "save${noun}"`);
    const list = (current[key] ?? []) as Row[];
    const index = list.findIndex((r) => r.id === row.id);
    if (index >= 0) list[index] = structuredClone(row);
    else list.push(structuredClone(row));
    writes.push(`save:${noun}:${row.id}`);
  };

  const remove = (noun: string, id: string): void => {
    const key = collectionFor(noun);
    if (!key) throw new Error(`memory adapter: no collection for "delete${noun}"`);
    const list = (current[key] ?? []) as Row[];
    const remaining = list.filter((r) => r.id !== id);
    (current[key] as Row[]) = remaining;
    writes.push(`delete:${noun}:${id}`);
  };

  const base: Partial<StorageAdapter> &
    Pick<MemoryStorageAdapter, 'seed' | 'read' | 'writes'> = {
    engineName: 'In-memory test adapter',
    seed: (snapshot: WorkspaceSnapshot): void => {
      current = structuredClone(snapshot);
    },
    read: (): WorkspaceSnapshot => current,
    get writes(): string[] {
      return writes;
    },
    initialize: async (): Promise<WorkspaceSnapshot> => structuredClone(current),
    loadSnapshot: async (_options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> =>
      structuredClone(current),
    replaceSnapshot: async (snapshot: WorkspaceSnapshot): Promise<void> => {
      current = structuredClone(snapshot);
      writes.push('replace');
    },
    saveSettings: async (settings): Promise<void> => {
      current.settings = structuredClone(settings);
      writes.push('save:settings');
    },
    exportRawSqliteBytes: async (): Promise<Uint8Array | null> => null,
    importRawSqliteBytes: async (): Promise<WorkspaceSnapshot> => structuredClone(current),
    loadAnimalPhotoDataUrl: async (photoId: string): Promise<string | null> =>
      (current.animalPhotos ?? []).find((p) => p.id === photoId)?.dataUrl ?? null,
    syncFromPersistedStorageIfStale: async (): Promise<boolean> => false,
    getWipedRecoveryContext: () => null,
    getCorruptionRecoveryNotice: () => null,
    isEphemeralMode: () => false,
  };

  return new Proxy(base as StorageAdapter, {
    get(target, prop) {
      if (typeof prop !== 'string') return undefined;
      if (prop in target) return Reflect.get(target, prop);
      if (prop === 'saveCareLogWithAnimal') {
        return async (log: CareLog, animal?: { id: string }): Promise<void> => {
          upsert('careLog', log);
          if (animal) upsert('animal', animal);
        };
      }
      if (prop === 'saveBreedingWithTasks') {
        return async (
          breeding: { id: string },
          animals: Array<{ id: string }>,
          tasks: Array<{ id: string }>
        ): Promise<void> => {
          animals.forEach((animal) => upsert('animal', animal));
          upsert('breeding', breeding);
          tasks.forEach((task) => upsert('task', task));
        };
      }
      const save = /^save(\w+?)(sBatch)?$/.exec(prop);
      if (save) {
        const noun = save[1][0].toLowerCase() + save[1].slice(1);
        return save[2]
          ? async (rows: Row[]) => rows.forEach((row) => upsert(noun, row))
          : async (row: Row) => upsert(noun, row);
      }
      const del = /^delete(\w+?)(sBatch)?$/.exec(prop);
      if (del) {
        const noun = del[1][0].toLowerCase() + del[1].slice(1);
        return del[2]
          ? async (ids: string[]) => ids.forEach((id) => remove(noun, id))
          : async (id: string) => {
              if (noun === 'animal') {
                // The real adapter cascades animal deletes to photos, care logs and linked chores.
                (current.animalPhotos ?? [])
                  .filter((p: AnimalPhoto) => p.animalId === id)
                  .forEach((p) => remove('animalPhoto', p.id));
                (current.careLogs ?? [])
                  .filter((l: CareLog) => l.animalId === id)
                  .forEach((l) => remove('careLog', l.id));
              }
              if (noun === 'breeding') {
                // The real adapter deletes the breeding's linked chores in the same write.
                (current.tasks ?? [])
                  .filter((t: WorkspaceTask) => t.linkedBreedingId === id)
                  .forEach((t) => remove('task', t.id));
              }
              remove(noun, id);
            };
      }
      return undefined;
    },
  }) as unknown as MemoryStorageAdapter;
}
