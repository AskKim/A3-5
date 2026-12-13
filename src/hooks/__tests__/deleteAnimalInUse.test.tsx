// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The checks for work order "deleting an animal that is in use". Deleting a sire
 * or dam used to leave breeding rows pointing at nothing. These checks fail until the delete counts
 * its uses, takes a safety copy first, clears the breeding ids, and leaves a stub so no pedigree breaks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect DEF-DEL-INUSE. One describe block per check named in the work order:
 *   delete-animal-in-use, delete-animal-backup, archive-animal-intact, delete-counts,
 *   delete-keeps-stub, delete-stub-no-invention.
 */
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  buildEmptyShellSnapshot,
  isAnimalAvailableForBreeding,
  type Animal,
  type AnimalPhoto,
  type BreedingRecord,
  type LedgerEntry,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { countAnimalUsage } from '../../domain/animalUsage';
import { generateFormalPedigreeHtml } from '../../domain/syncExportBuilders';
import { DeleteAnimalDialog } from '../../components/animalEditor/DeleteAnimalDialog';
import {
  archiveAnimalsAction,
  deleteAnimalsBatchAction,
  type AnimalsCrudDeps,
} from '../workspaceStore/useAnimalsCrud';

const animal = (over: Partial<Animal> = {}): Animal => ({
  id: 'a1',
  tattoo: '',
  name: 'Doe',
  species: 'Rabbit',
  breed: 'Angora',
  variety: '',
  sex: 'Female',
  status: 'Active',
  birthDateIso: '2025-03-04',
  weightGrams: 0,
  genotype: [],
  genotypeRaw: '',
  registrationNumber: '',
  grandChampionNumber: '',
  legsCount: 0,
  cageLocation: '',
  breederName: '',
  ownerName: '',
  sireId: '',
  damId: '',
  notes: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

const breeding = (over: Partial<BreedingRecord> = {}): BreedingRecord => ({
  id: 'b1',
  species: 'Rabbit',
  sireId: '',
  damId: '',
  sireName: '',
  damName: '',
  bredDateIso: '2025-05-01',
  expectedDueDateIso: '2025-06-01',
  actualBirthDateIso: '',
  projectedCoiPercent: 0,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  status: 'Bred',
  notes: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

const photo = (over: Partial<AnimalPhoto> = {}): AnimalPhoto =>
  ({
    id: 'ph-1',
    species: 'Rabbit',
    animalId: 's1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'sire.webp',
    mimeType: 'image/webp',
    width: 10,
    height: 10,
    originalBytes: 10,
    storedBytes: 10,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  }) as AnimalPhoto;

/** A sire with two breedings and one offspring, plus a photo and a care log of his own. */
function usedSireSnapshot(): WorkspaceSnapshot {
  const base = buildEmptyShellSnapshot();
  return {
    ...base,
    animals: [
      animal({
        id: 's1',
        name: 'Bramble',
        sex: 'Male',
        tattoo: 'T-77',
        variety: 'Chestnut',
        registrationNumber: 'REG-9',
        grandChampionNumber: '4421',
        sireId: 'p1',
        damId: 'p2',
      }),
      animal({ id: 'p1', name: 'Ash', sex: 'Male' }),
      animal({ id: 'p2', name: 'Fern' }),
      animal({ id: 'o1', name: 'Clover', sireId: 's1', damId: 'd1' }),
      animal({ id: 'd1', name: 'Willow' }),
      animal({ id: 'd2', name: 'Hazel' }),
    ],
    breedings: [
      breeding({ id: 'b1', sireId: 's1', sireName: 'Bramble', damId: 'd1', damName: 'Willow' }),
      breeding({ id: 'b2', sireId: 's1', sireName: 'Bramble', damId: 'd2', damName: 'Hazel' }),
    ],
    animalPhotos: [photo()],
    careLogs: [],
  };
}

/**
 * An in-memory workspace plus the deps `deleteAnimalsBatchAction` needs, so the delete runs against
 * records rather than mocks and every assertion reads the stored state afterwards.
 */
function harness(snapshot: WorkspaceSnapshot) {
  const state: WorkspaceSnapshot = { ...snapshot };
  const adapter = {
    saveAnimal: vi.fn(async (a: Animal) => {
      state.animals = [...state.animals.filter((x) => x.id !== a.id), a];
    }),
    saveAnimalsBatch: vi.fn(async (list: Animal[]) => {
      for (const a of list) state.animals = [...state.animals.filter((x) => x.id !== a.id), a];
    }),
    saveAnimalPhotosBatch: vi.fn(async () => undefined),
    saveBreeding: vi.fn(async (b: BreedingRecord) => {
      state.breedings = [...state.breedings.filter((x) => x.id !== b.id), b];
    }),
    deleteAnimalsBatch: vi.fn(async (ids: string[]) => {
      const gone = new Set(ids);
      state.animals = state.animals.filter((a) => !gone.has(a.id));
      state.animalPhotos = state.animalPhotos.filter((p) => !gone.has(p.animalId));
      state.careLogs = state.careLogs.filter((l) => !gone.has(l.animalId));
    }),
  };
  const deps: AnimalsCrudDeps = {
    enqueueStoreMutation: (async <T,>(task: () => Promise<T>) => task()) as <T>(
      task: () => Promise<T>
    ) => Promise<T>,
    snapshotRef: { current: state },
    fallbackSnapshot: null,
    adapter,
    deviceId: 'dev-1',
    nextEntityRev: (_id: string, rev?: number) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-03-01T00:00:00.000Z',
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    reloadFromAdapterSilently: async () => undefined,
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    saveSafetyRollingBackup: vi.fn(async () => undefined),
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(),
    clearPedigreeAnimal: vi.fn(),
    isOpfsSupported: () => false,
    getOffloadAnimals: () => null,
  };
  return { state, adapter, deps };
}

const idsOf = (state: WorkspaceSnapshot) => new Set(state.animals.map((a) => a.id));

describe('DEF-DEL-INUSE check: delete-animal-in-use', () => {
  it('clears every breeding id that points at the deleted animal and keeps the typed name', async () => {
    const { state, deps } = harness(usedSireSnapshot());

    await deleteAnimalsBatchAction(deps, ['s1']);

    const known = idsOf(state);
    for (const row of state.breedings) {
      if (row.sireId) expect(known.has(row.sireId)).toBe(true);
      if (row.damId) expect(known.has(row.damId)).toBe(true);
    }
    const b1 = state.breedings.find((b) => b.id === 'b1')!;
    const b2 = state.breedings.find((b) => b.id === 'b2')!;
    expect(b1.sireId).toBe('');
    expect(b2.sireId).toBe('');
    expect(b1.sireName).toBe('Bramble');
    expect(b2.sireName).toBe('Bramble');
  });

  it('does not delete the breeding rows, the litter or the offspring', async () => {
    const { state, deps } = harness(usedSireSnapshot());

    await deleteAnimalsBatchAction(deps, ['s1']);

    expect(state.breedings).toHaveLength(2);
    expect(state.animals.some((a) => a.id === 'o1')).toBe(true);
  });
});

describe('DEF-DEL-INUSE check: delete-animal-backup', () => {
  it('writes the safety copy before the delete touches a record, and the animal is in it', async () => {
    const { deps } = harness(usedSireSnapshot());

    await deleteAnimalsBatchAction(deps, ['s1']);

    const backup = deps.saveSafetyRollingBackup as unknown as ReturnType<typeof vi.fn>;
    expect(backup).toHaveBeenCalledTimes(1);
    const copied = backup.mock.calls[0][0] as WorkspaceSnapshot;
    expect(copied.animals.some((a) => a.id === 's1')).toBe(true);
    const deleteCall = (deps.adapter.deleteAnimalsBatch as unknown as ReturnType<typeof vi.fn>)
      .mock.invocationCallOrder[0];
    expect(backup.mock.invocationCallOrder[0]).toBeLessThan(deleteCall);
  });

  it('stops the delete when the safety copy fails and says so plainly', async () => {
    const { state, deps } = harness(usedSireSnapshot());
    deps.saveSafetyRollingBackup = vi.fn(async () => {
      throw new Error('disk full');
    });

    await deleteAnimalsBatchAction(deps, ['s1']);

    expect(state.animals.some((a) => a.id === 's1')).toBe(true);
    expect(deps.adapter.deleteAnimalsBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('The safety copy failed; nothing was deleted.');
  });
});

describe('DEF-DEL-INUSE check: archive-animal-intact', () => {
  it('drops an archived animal from the breeding pick lists and keeps its pedigree readable', async () => {
    const { state, deps } = harness(usedSireSnapshot());

    await archiveAnimalsAction(deps, ['s1'], true);

    const sire = state.animals.find((a) => a.id === 's1')!;
    expect(isAnimalAvailableForBreeding(sire)).toBe(false);
    expect(sire.sireId).toBe('p1');
    const offspring = state.animals.find((a) => a.id === 'o1')!;
    const html = generateFormalPedigreeHtml(
      offspring,
      state.animals,
      state.speciesProfiles,
      state.settings,
      3
    );
    expect(html).toContain('Bramble');
  });
});

describe('DEF-DEL-INUSE check: delete-counts', () => {
  it('shows the exact use counts, with Keep first and Delete anyway small and last', () => {
    const snapshot = usedSireSnapshot();
    const usage = countAnimalUsage(snapshot, 's1');

    render(
      <DeleteAnimalDialog
        animalName="Bramble"
        usage={usage}
        onKeep={() => undefined}
        onArchive={() => undefined}
        onDeleteAnyway={() => undefined}
      />
    );

    expect(screen.getByText('Breeding records: 2')).toBeTruthy();
    expect(screen.getByText('Active pedigrees: 1')).toBeTruthy();
    expect(screen.getByText('Photos: 1')).toBeTruthy();
    expect(screen.getAllByRole('button')[0].textContent).toContain('Keep it');
    const buttons = screen.getAllByRole('button');
    expect(buttons[buttons.length - 1].textContent).toContain('Delete anyway');
  });

  it('counts only the money entries that name this animal, and hides the row when none do', () => {
    const base = usedSireSnapshot();
    const money: LedgerEntry = {
      id: 'e1',
      species: 'Rabbit',
      dateIso: '2026-02-01',
      entryType: 'expense',
      category: 'feed',
      amountCents: 2500,
      title: 'Hay',
      vendorOrParty: 'Feed store',
      linkedAnimalId: 's1',
      notes: '',
      createdAt: '2026-02-01T00:00:00.000Z',
      updatedAt: '2026-02-01T00:00:00.000Z',
    };
    const otherAnimal: LedgerEntry = { ...money, id: 'e2', linkedAnimalId: 'a9' };
    const dialog = (usage: ReturnType<typeof countAnimalUsage>): ReactElement => (
      <DeleteAnimalDialog
        animalName="Bramble"
        usage={usage}
        onKeep={() => undefined}
        onArchive={() => undefined}
        onDeleteAnyway={() => undefined}
      />
    );

    const mine = countAnimalUsage(
      { ...base, ledgerEntries: [money, otherAnimal] },
      's1'
    );
    expect(mine.ledgerEntries).toBe(1);
    render(dialog(mine));
    expect(screen.getByText('Expense records: 1')).toBeTruthy();
    cleanup();

    // A false zero would hide the truth as surely as an invented number, so the row is absent.
    render(dialog(countAnimalUsage({ ...base, ledgerEntries: [otherAnimal] }, 's1')));
    expect(screen.queryByText(/Expense records/)).toBeNull();
    cleanup();
  });

  it('asks for the keeper’s own backup on the delete step and never mentions an internal one', () => {
    const usage = countAnimalUsage(usedSireSnapshot(), 's1');
    render(
      <DeleteAnimalDialog
        animalName="Bramble"
        usage={usage}
        onKeep={() => undefined}
        onArchive={() => undefined}
        onDeleteAnyway={() => undefined}
      />
    );

    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 1]);

    expect(screen.getByText(/Take your own backup/i)).toBeTruthy();
    expect(screen.queryByText(/internal backup/i)).toBeNull();
    expect(screen.queryByText(/we (?:have )?(?:took|made) a backup/i)).toBeNull();
  });
});

describe('DEF-DEL-INUSE check: delete-keeps-stub', () => {
  it('keeps the sire name and GC number in both breedings and in the offspring pedigree', async () => {
    const { state, deps } = harness(usedSireSnapshot());

    await deleteAnimalsBatchAction(deps, ['s1']);

    const b1 = state.breedings.find((b) => b.id === 'b1')!;
    const b2 = state.breedings.find((b) => b.id === 'b2')!;
    expect(b1.sireName).toBe('Bramble');
    expect(b2.sireName).toBe('Bramble');

    const offspring = state.animals.find((a) => a.id === 'o1')!;
    const html = generateFormalPedigreeHtml(
      offspring,
      state.animals,
      state.speciesProfiles,
      state.settings,
      3
    );
    expect(html).toContain('Bramble');
    expect(html).toContain('4421');
    const stub = state.animals.find((a) => a.id === 's1');
    expect(stub?.archived).toBe(true);
    expect(stub?.legsCount).toBe(0);
  });
});

describe('DEF-DEL-INUSE check: delete-stub-no-invention', () => {
  it('shows blank for a colour and tattoo that were never entered', async () => {
    const snapshot = usedSireSnapshot();
    snapshot.animals = snapshot.animals.map((a) =>
      a.id === 's1' ? { ...a, variety: '', tattoo: '' } : a
    );
    const { state, deps } = harness(snapshot);

    await deleteAnimalsBatchAction(deps, ['s1']);

    const stub = state.animals.find((a) => a.id === 's1')!;
    expect(stub.variety).toBe('');
    expect(stub.tattoo).toBe('');
    expect(stub.notes).toBe('');
    const offspring = state.animals.find((a) => a.id === 'o1')!;
    const html = generateFormalPedigreeHtml(
      offspring,
      state.animals,
      state.speciesProfiles,
      state.settings,
      3
    );
    expect(html).not.toContain('Chestnut');
  });
});
