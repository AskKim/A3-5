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
import { SafetyBackupFailedError } from '../../storage/storageProtection';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  buildEmptyShellSnapshot,
  isAnimalAvailableForBreeding,
  isDeletedAnimalStub,
  type Animal,
  type AnimalPhoto,
  type BreedingRecord,
  type LedgerEntry,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { countAnimalUsage } from '../../domain/animalUsage';
import { generateFormalPedigreeHtml } from '../../domain/syncExportBuilders';
import { generateBreedingCertificateHtml } from '../../domain/alternativeCertificates';
import {
  analyzePedigreeTree,
  evaluateAnimalArbaRegistration,
} from '../../domain/pedigreeAnalysis';
import { buildPedigreeSlots, buildSpeciesHerdMap } from '../../domain/pedigreeCalculator';
import {
  exportWorkspaceBackupJson,
  mergeWorkspaceSnapshots,
  parseWorkspaceBackupJson,
} from '../../domain/syncAndExports';
import {
  deserializeVaultBackupPayload,
  serializeCompressedVaultBackupZip,
} from '../../domain/backupVault';
import { makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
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
    replaceAnimalsWithStubsBatch: vi.fn(async (stubs: Animal[]) => {
      const gone = new Set(stubs.map((a) => a.id));
      state.animals = [...state.animals.filter((a) => !gone.has(a.id)), ...stubs];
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
  it('keeps every breeding link on the marker it leaves, so no row points at a record that is gone', async () => {
    const { state, deps } = harness(usedSireSnapshot());

    await deleteAnimalsBatchAction(deps, ['s1']);

    const stub = state.animals.find((a) => a.id === 's1')!;
    expect(isDeletedAnimalStub(stub)).toBe(true);
    const known = idsOf(state);
    for (const row of state.breedings) {
      if (row.sireId) expect(known.has(row.sireId)).toBe(true);
      if (row.damId) expect(known.has(row.damId)).toBe(true);
    }
    const b1 = state.breedings.find((b) => b.id === 'b1')!;
    const b2 = state.breedings.find((b) => b.id === 'b2')!;
    expect(b1.sireId).toBe('s1');
    expect(b2.sireId).toBe('s1');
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
    const deleteCall = (deps.adapter.replaceAnimalsWithStubsBatch as unknown as ReturnType<typeof vi.fn>)
      .mock.invocationCallOrder[0];
    expect(backup.mock.invocationCallOrder[0]).toBeLessThan(deleteCall);
  });

  it('stops the delete when the safety copy fails and says so plainly', async () => {
    const { state, deps } = harness(usedSireSnapshot());
    // The real safety save throws this typed error when zero copies land (see
    // safetyBackupGating.test.ts, which proves it against failing IndexedDB).
    deps.saveSafetyRollingBackup = vi.fn(async () => {
      throw new SafetyBackupFailedError();
    });

    await deleteAnimalsBatchAction(deps, ['s1']);

    expect(state.animals.some((a) => a.id === 's1')).toBe(true);
    expect(deps.adapter.replaceAnimalsWithStubsBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('The Backup Copy failed, so nothing was deleted. Export a backup first.');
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
  it('shows the exact use counts, with Keep first and Delete its details small and last', () => {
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
    expect(buttons[buttons.length - 1].textContent).toContain('Delete its details');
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

  it('counts linked open chores, says they stay in Tasks, and reports them in the toast', async () => {
    const base = usedSireSnapshot();
    const withChore: WorkspaceSnapshot = {
      ...base,
      tasks: [
        {
          id: 't1',
          species: 'Rabbit',
          title: 'Bramble health check',
          category: 'Health',
          priority: 'Normal',
          dueDateIso: '2026-03-05',
          startDateIso: '',
          linkedAnimalId: 's1',
          linkedAnimalName: 'Bramble',
          linkedBreedingId: '',
          completed: false,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    };
    const usage = countAnimalUsage(withChore, 's1');
    expect(usage.openTasks).toBe(1);

    render(
      <DeleteAnimalDialog
        animalName="Bramble"
        usage={usage}
        onKeep={() => undefined}
        onArchive={() => undefined}
        onDeleteAnyway={() => undefined}
      />
    );
    expect(screen.getByText('Open tasks: 1')).toBeTruthy();
    expect(screen.getByText(/open tasks stay in Tasks, marked Archived/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
    expect(screen.getByRole('alert').textContent).toMatch(
      /open tasks stay in Tasks, marked Archived/i
    );
    cleanup();

    const { deps } = harness(withChore);
    await deleteAnimalsBatchAction(deps, ['s1']);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('1 open task stays in Tasks, marked Archived.')
    );
  });

  it('pins what Delete keeps and clears in the confirmation sentence', () => {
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

    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
    expect(screen.getByRole('alert').textContent).toContain(
      "Delete clears Bramble's details: its photos, care logs and wool harvests are removed; its weights, notes, cage, breeder, owner, genotype and legs are cleared. A deleted marker stays in Archived with the name, ID, tattoo, birth date, registration number, GC number, breed, color, sex and parent links, so offspring and breeding rows still link to it. Restore to Active brings the marker back without the cleared details. Open tasks stay in Tasks, marked Archived."
    );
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

  it('moves focus to Keep it when the delete confirmation step opens', () => {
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

    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));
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

describe('DEF-DEL-CERT check: delete-breeding-cert', () => {
  it('prints the deleted sire with his name, id and a deleted line, not a blank card', async () => {
    const { state, deps } = harness(usedSireSnapshot());

    await deleteAnimalsBatchAction(deps, ['s1']);

    const b1 = state.breedings.find((b) => b.id === 'b1')!;
    const byId = new Map(state.animals.map((a) => [a.id, a]));
    const html = generateBreedingCertificateHtml(
      b1,
      byId.get(b1.sireId),
      byId.get(b1.damId),
      makeSpeciesProfile('Rabbit'),
      makeSettings({ workspaceName: 'Meadowbrook Rabbitry' })
    );
    const sireCard = html.slice(html.indexOf('animal-card sire'), html.indexOf('animal-card dam'));

    expect(sireCard).toContain('Bramble');
    expect(sireCard).toContain('Deleted');
    expect(sireCard).toContain('ID: s1');
    // The fields the marker keeps still print.
    expect(sireCard).toContain('T-77');
    expect(sireCard).toContain('REG-9');
    expect(sireCard).toContain('4421');
    // The old blank card is gone.
    expect(sireCard).not.toContain('Unmarked');
    expect(sireCard).not.toContain('Unregistered');
  });
});

describe('DEF-DEL-STUB check: delete-stub-not-incomplete', () => {
  it('raises no missing-field warning, no ARBA blocker and no red slot for the marker', async () => {
    const snapshot = usedSireSnapshot();
    snapshot.animals = snapshot.animals.map((a) => ({ ...a, weightGrams: 4650 }));
    const { state, deps } = harness(snapshot);

    await deleteAnimalsBatchAction(deps, ['s1']);

    const stub = state.animals.find((a) => a.id === 's1')!;
    expect(stub.weightGrams).toBe(0);
    expect(
      evaluateAnimalArbaRegistration(stub, {
        isSubject: false,
        subjectBreed: 'Angora',
        speciesName: 'Rabbit',
      })
    ).toMatchObject({ isApplicable: false, isBlocking: false, deficiencies: [] });

    const offspring = state.animals.find((a) => a.id === 'o1')!;
    const slots = buildPedigreeSlots(offspring, buildSpeciesHerdMap(state.animals, 'Rabbit'), 3);
    const stubSlot = slots.find((slot) => slot.animal?.id === 's1')!;
    const analysis = analyzePedigreeTree(offspring, slots, 'Rabbit');
    const status = analysis.registrationBySlotKey.get(
      `${stubSlot.generation}:${stubSlot.slotIndex}`
    )!;

    // The canvas draws a red slot only when this status is blocking, so false means no red slot.
    expect(status.isApplicable).toBe(false);
    expect(status.isBlocking).toBe(false);
    expect(status.deficiencies.map((d) => d.code)).not.toContain('missing_weight');
  });
});

describe('DEF-DEL-INUSE check: delete-confirm-copy', () => {
  it('tells the truth: details are cleared and a deleted marker stays in Archived, never permanent', () => {
    render(
      <DeleteAnimalDialog
        animalName="Bramble"
        usage={countAnimalUsage(usedSireSnapshot(), 's1')}
        onKeep={() => undefined}
        onArchive={() => undefined}
        onDeleteAnyway={() => undefined}
      />
    );

    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 1]);

    const confirm = screen.getByRole('alert').textContent ?? '';
    expect(confirm).not.toMatch(/for good/i);
    expect(confirm).not.toMatch(/permanent/i);
    expect(confirm).toContain("clears Bramble's details");
    expect(confirm).toContain('A deleted marker stays in Archived');
    expect(confirm).toContain('Restore to Active brings the marker back without the cleared details');
  });

  it('names what the marker keeps and what the delete loses', () => {
    render(
      <DeleteAnimalDialog
        animalName="Bramble"
        usage={countAnimalUsage(usedSireSnapshot(), 's1')}
        onKeep={() => undefined}
        onArchive={() => undefined}
        onDeleteAnyway={() => undefined}
      />
    );

    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 1]);

    const confirm = screen.getByRole('alert').textContent ?? '';
    expect(confirm).toContain('photos');
    expect(confirm).toContain('weights');
    expect(confirm).toContain('breeding rows');
    expect(confirm).toContain('name, ID, tattoo, birth date, registration number, GC number, breed, color, sex and parent links');
    expect(confirm).toContain('offspring');
    expect(confirm).not.toContain('keep only the name');
  });
});

/** The sire card only, cut out of the certificate so the dam cannot answer for it. */
const sireCardOf = (html: string): string =>
  html.slice(html.indexOf('animal-card sire'), html.indexOf('animal-card dam'));

/**
 * The point of every restore check, in one place: the animal a breeding row points at comes back
 * as deleted-and-kept — one row, the marker, with its name, its id and its date — never as an
 * unknown animal and never as a live one, and the certificate and pedigree read it right.
 */
function expectMarkerReadsRight(restored: WorkspaceSnapshot): void {
  const rowsForId = restored.animals.filter((a) => a.id === 's1');
  expect(rowsForId).toHaveLength(1);
  const marker = rowsForId[0];
  expect(isDeletedAnimalStub(marker)).toBe(true);
  expect(marker.archived).toBe(true);
  expect(marker.deletedAtIso).toBe('2026-03-01T00:00:00.000Z');
  expect(marker.name).toBe('Bramble');

  const row = restored.breedings.find((b) => b.id === 'b1')!;
  expect(row.sireId).toBe('s1');
  expect(row.sireName).toBe('Bramble');

  const byId = new Map(restored.animals.map((a) => [a.id, a]));
  const html = generateBreedingCertificateHtml(
    row,
    byId.get(row.sireId),
    byId.get(row.damId),
    makeSpeciesProfile('Rabbit'),
    makeSettings({ workspaceName: 'Meadowbrook Rabbitry' })
  );
  const card = sireCardOf(html);
  expect(card).toContain('Bramble');
  expect(card).toContain('Deleted');
  expect(card).toContain('ID: s1');

  const offspring = restored.animals.find((a) => a.id === 'o1')!;
  const slots = buildPedigreeSlots(offspring, buildSpeciesHerdMap(restored.animals, 'Rabbit'), 3);
  const markerSlot = slots.find((slot) => slot.animal?.id === 's1')!;
  const analysis = analyzePedigreeTree(offspring, slots, 'Rabbit');
  const status = analysis.registrationBySlotKey.get(
    `${markerSlot.generation}:${markerSlot.slotIndex}`
  )!;
  expect(status.isBlocking).toBe(false);
  expect(status.deficiencies.map((d) => d.code)).not.toContain('missing_weight');
}

describe('DEF-DEL-INUSE check: delete-marker-survives-restore', () => {
  it('keeps the deleted marker, its name, its id and its date through a backup and a restore', async () => {
    const snapshot = usedSireSnapshot();
    snapshot.animals = snapshot.animals.map((a) => ({ ...a, weightGrams: 4650 }));
    const { state, deps } = harness(snapshot);
    await deleteAnimalsBatchAction(deps, ['s1']);

    // The same two calls the Backups screen makes: export the file, then read it back.
    const restored = parseWorkspaceBackupJson(exportWorkspaceBackupJson(state), state.settings);

    const marker = restored.animals.find((a) => a.id === 's1')!;
    expect(isDeletedAnimalStub(marker)).toBe(true);
    expect(marker.deletedAtIso).toBe('2026-03-01T00:00:00.000Z');
    expect(marker.name).toBe('Bramble');
    const row = restored.breedings.find((b) => b.id === 'b1')!;
    expect(row.sireId).toBe('s1');
    expect(row.sireName).toBe('Bramble');

    const byId = new Map(restored.animals.map((a) => [a.id, a]));
    const html = generateBreedingCertificateHtml(
      row,
      byId.get(row.sireId),
      byId.get(row.damId),
      makeSpeciesProfile('Rabbit'),
      makeSettings({ workspaceName: 'Meadowbrook Rabbitry' })
    );
    const sireCard = sireCardOf(html);
    expect(sireCard).toContain('Bramble');
    expect(sireCard).toContain('Deleted');
    expect(sireCard).toContain('ID: s1');

    const offspring = restored.animals.find((a) => a.id === 'o1')!;
    const slots = buildPedigreeSlots(offspring, buildSpeciesHerdMap(restored.animals, 'Rabbit'), 3);
    const markerSlot = slots.find((slot) => slot.animal?.id === 's1')!;
    const analysis = analyzePedigreeTree(offspring, slots, 'Rabbit');
    const status = analysis.registrationBySlotKey.get(
      `${markerSlot.generation}:${markerSlot.slotIndex}`
    )!;
    expect(status.isBlocking).toBe(false);
    expect(status.deficiencies.map((d) => d.code)).not.toContain('missing_weight');
  });
});

describe('DEF-DEL-INUSE check: delete-marker-survives-vault-zip', () => {
  it('keeps the deleted marker through a compressed vault backup and its restore', async () => {
    const { state, deps } = harness(usedSireSnapshot());
    await deleteAnimalsBatchAction(deps, ['s1']);

    // The two calls the vault makes: write the compressed file, then read it back.
    const { zipBytes } = serializeCompressedVaultBackupZip(state, { kind: 'manual' });
    const restored = deserializeVaultBackupPayload(
      zipBytes,
      state.settings,
      'manual-vault.vault.zip'
    ).snapshot;

    expectMarkerReadsRight(restored);
  });
});

describe('DEF-DEL-INUSE check: delete-marker-survives-merge', () => {
  it('folds a backup into a barn that still has the live animal and keeps the marker', async () => {
    const { state, deps } = harness(usedSireSnapshot());
    await deleteAnimalsBatchAction(deps, ['s1']);

    // The keeper takes a backup after the delete, then folds it into the barn that still holds
    // the live copy. The file is read first, the same way the import screen reads it.
    const file = parseWorkspaceBackupJson(exportWorkspaceBackupJson(state), state.settings);
    const intoLiveBarn = mergeWorkspaceSnapshots(usedSireSnapshot(), file);

    expect(intoLiveBarn.animalsUpdated).toBe(1);
    expectMarkerReadsRight(intoLiveBarn.snapshot);

    // The same file folded into an empty barn must still land as a marker, not a live animal.
    const intoEmptyBarn = mergeWorkspaceSnapshots(buildEmptyShellSnapshot(), file);
    expectMarkerReadsRight(intoEmptyBarn.snapshot);
  });
});

describe('DEF-DEL-CERT check: delete-cert-no-breeder-nag', () => {
  it('asks for no breeder name on a deleted parent, and still asks for a live one', async () => {
    const snapshot = usedSireSnapshot();
    snapshot.animals = snapshot.animals.map((a) =>
      a.id === 'd1' ? { ...a, breederName: 'Willow Farm' } : a
    );
    const { state, deps } = harness(snapshot);
    await deleteAnimalsBatchAction(deps, ['s1']);

    const row = state.breedings.find((b) => b.id === 'b1')!;
    const byId = new Map(state.animals.map((a) => [a.id, a]));
    const marker = byId.get('s1')!;
    const dam = byId.get('d1')!;
    const cert = (sire: typeof marker): string =>
      generateBreedingCertificateHtml(
        row,
        sire,
        dam,
        makeSpeciesProfile('Rabbit'),
        makeSettings({ workspaceName: 'Meadowbrook Rabbitry' })
      );

    const deletedParentHtml = cert(marker);
    expect(deletedParentHtml).not.toContain('Breeder name is not set');
    expect(sireCardOf(deletedParentHtml)).not.toContain('not set');
    expect(sireCardOf(deletedParentHtml)).not.toContain('Breeder:');

    // The prompt is still there for a live parent that really has no breeder name.
    const liveSire = { ...marker, deletedAtIso: undefined, breederName: '' };
    expect(cert(liveSire)).toContain('Breeder name is not set');
  });
});
