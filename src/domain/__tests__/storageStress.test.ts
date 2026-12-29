/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Admin storage-stress generator: the same seed gives the same rows, the counts match the button,
 * and Clear removes only marked rows.
 */

import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  STORAGE_STRESS_GROWTH,
  STORAGE_STRESS_PRESETS,
  STRESS_ID_PREFIX,
  STRESS_SPECIES,
  STRESS_TAG,
  buildStorageStressDataset,
  buildStorageStressGrowthDataset,
  classifyStorageStressFailure,
  clearStorageStressRows,
  countClearableRows,
  countKeeperRowsInStressWorkspace,
  countStorageStressRows,
  findStorageStressPreset,
  formatDeviceLine,
  isStorageStressRowId,
  selectStorageStressIds,
  selectStorageStressWorkspace,
  estimateStorageStressGrowthBytes,
  estimateStorageStressRunBytes,
  storageStressGrowthBatches,
  storageStressGrowthCapReason,
  storageStressGrowthTotalRows,
} from '../storageStress';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

const small = () => buildStorageStressDataset('small');

describe('storage stress generator', () => {
  it('gives the same rows for the same seed', () => {
    const first = buildStorageStressDataset('small');
    const second = buildStorageStressDataset('small');
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(second?.animals).toEqual(first?.animals);
    expect(second?.breedings).toEqual(first?.breedings);
    expect(second?.photos).toEqual(first?.photos);
  });

  it('gives different rows for a different seed', () => {
    const seeded = buildStorageStressDataset('small', 999);
    expect(seeded?.animals[0]?.name).not.toEqual(small()?.animals[0]?.name);
  });

  it('writes the counts each button promises', () => {
    for (const preset of STORAGE_STRESS_PRESETS) {
      const dataset = buildStorageStressDataset(preset.id);
      expect(dataset).not.toBeNull();
      expect(dataset?.animals.length).toBe(preset.counts.animals);
      expect(dataset?.breedings.length).toBe(preset.counts.breedings);
      expect(dataset?.photos.length).toBe(preset.counts.photos);
      expect(dataset?.counts).toEqual(preset.counts);
      expect(countStorageStressRows(dataset!)).toBe(
        preset.counts.animals + preset.counts.breedings + preset.counts.photos + 1
      );
    }
  });

  it('counts rows the way Clear counts them, so the page never prints two totals', () => {
    for (const preset of STORAGE_STRESS_PRESETS) {
      const dataset = buildStorageStressDataset(preset.id)!;
      const marked = selectStorageStressIds(
        makeEmptySnapshot({
          animals: [...dataset.animals],
          breedings: [...dataset.breedings],
          animalPhotos: [...dataset.photos],
          speciesProfiles: [...makeEmptySnapshot().speciesProfiles, dataset.speciesProfile],
        })
      );
      const clearable =
        marked.animalIds.length + marked.breedingIds.length + marked.photoIds.length + marked.profileIds.length;
      expect(countStorageStressRows(dataset)).toBe(clearable);
    }
  });

  it('puts three weigh-ins in every breeding, so the weigh-in count is real', () => {
    const dataset = small();
    const weighIns = (dataset?.breedings ?? []).reduce(
      (total, row) => total + (row.litterWeightMilestones?.length ?? 0),
      0
    );
    expect(weighIns).toBe(dataset?.counts.weighIns);
  });

  it('marks every row with the id prefix and the stress species', () => {
    const dataset = small();
    for (const row of dataset?.animals ?? []) {
      expect(isStorageStressRowId(row.id)).toBe(true);
      expect(row.species).toBe(STRESS_SPECIES);
    }
    for (const row of dataset?.breedings ?? []) {
      expect(isStorageStressRowId(row.id)).toBe(true);
      expect(row.species).toBe(STRESS_SPECIES);
    }
    for (const row of dataset?.photos ?? []) {
      expect(isStorageStressRowId(row.id)).toBe(true);
      expect(row.species).toBe(STRESS_SPECIES);
    }
    expect(isStorageStressRowId(dataset?.speciesProfile.id ?? '')).toBe(true);
  });

  it('rejects an id this build does not carry', () => {
    expect(buildStorageStressDataset('huge')).toBeNull();
    expect(findStorageStressPreset('huge')).toBeNull();
  });
});

describe('storage stress photo payload', () => {
  it('writes each photo as 48 KiB of incompressible, distinct bytes, not one shared pattern', () => {
    const dataset = small()!;
    const first = dataset.photos[0]!;
    const second = dataset.photos[1]!;
    const firstText = first.dataUrl.split(',')[1] ?? '';
    const secondText = second.dataUrl.split(',')[1] ?? '';
    expect(Buffer.from(firstText, 'base64').length).toBe(48 * 1024);
    for (const text of [firstText, first.thumbnailDataUrl.split(',')[1] ?? '']) {
      const bytes = Buffer.from(text, 'base64');
      expect([...bytes.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xfe]);
      expect([...bytes.subarray(-2)]).toEqual([0xff, 0xd9]);
    }
    // A shared pattern would agree almost everywhere; random bytes agree only by chance at the head.
    let commonPrefix = 0;
    while (
      commonPrefix < firstText.length &&
      commonPrefix < secondText.length &&
      firstText[commonPrefix] === secondText[commonPrefix]
    ) {
      commonPrefix += 1;
    }
    expect(commonPrefix).toBeLessThan(64);
    // gzip of random base64 text stays above 70% of its size; the old repeating pattern was under 1%.
    const compressed = gzipSync(Buffer.from(firstText, 'utf8'));
    expect(compressed.length).toBeGreaterThan(firstText.length * 0.7);
    expect(first.thumbnailDataUrl).not.toBe(second.thumbnailDataUrl);
  });

  it('estimates the Detonate set at the database image it really stores, not a padded 189 MiB budget', () => {
    // Measured in desktop Chromium: the saved SQLite image was 112,414,720 bytes (107.2 MiB).
    const estimate = estimateStorageStressRunBytes('detonate');
    expect(estimate).toBeGreaterThan(100 * 1024 * 1024);
    expect(estimate).toBeLessThan(125 * 1024 * 1024);
  });
});

describe('storage stress clear', () => {
  const dataset = small()!;

  function snapshotWithKeeperRows() {
    const keeperRabbit = makeAnimal('keeper-rabbit');
    const keeperStressSpecies = makeAnimal('keeper-stress-species', { species: STRESS_SPECIES });
    return makeEmptySnapshot({
      animals: [keeperRabbit, keeperStressSpecies, ...dataset.animals],
      animalPhotos: [...dataset.photos],
      breedings: [...dataset.breedings],
      speciesProfiles: [makeSpeciesProfile('Rabbit'), dataset.speciesProfile],
    });
  }

  it('selects only the marked ids', () => {
    const ids = selectStorageStressIds(snapshotWithKeeperRows());
    expect(ids.animalIds).toEqual(dataset.animals.map((row) => row.id));
    expect(ids.breedingIds).toEqual(dataset.breedings.map((row) => row.id));
    expect(ids.photoIds).toEqual(dataset.photos.map((row) => row.id));
    expect(ids.profileIds).toEqual([dataset.speciesProfile.id]);
  });

  it('removes exactly the marked rows and keeps every keeper row', () => {
    const cleared = clearStorageStressRows(snapshotWithKeeperRows());
    expect(cleared.animals.map((row) => row.id)).toEqual([
      'keeper-rabbit',
      'keeper-stress-species',
    ]);
    expect(cleared.breedings).toEqual([]);
    expect(cleared.animalPhotos).toEqual([]);
    expect(cleared.speciesProfiles.map((row) => row.name)).toEqual(['Rabbit']);
  });

  it('counts keeper rows in the stress species and ignores marked ones', () => {
    expect(countKeeperRowsInStressWorkspace(snapshotWithKeeperRows())).toBe(1);
    expect(
      countKeeperRowsInStressWorkspace(makeEmptySnapshot({ animals: [...dataset.animals] }))
    ).toBe(0);
  });

  it('keeps a restored Rabbit animal whose id starts with stress- out of Clear', () => {
    const keeper = makeAnimal('stress-a-999999', {
      species: 'Rabbit',
      name: 'Walk Sire',
      notes: 'Keeper notes',
    });
    const snapshot = makeEmptySnapshot({
      animals: [keeper, ...dataset.animals],
      breedings: [...dataset.breedings],
      animalPhotos: [...dataset.photos],
      speciesProfiles: [makeSpeciesProfile('Rabbit'), dataset.speciesProfile],
    });
    const marked = selectStorageStressIds(snapshot);
    expect(marked.animalIds).toHaveLength(dataset.animals.length);
    expect(marked.animalIds).not.toContain(keeper.id);
    const cleared = clearStorageStressRows(snapshot);
    expect(cleared.animals.map((row) => row.id)).toEqual([keeper.id]);
  });

  it('keeps keeper breeding, photo and species profile rows whose ids start with stress-', () => {
    const keeperBreeding = {
      id: 'stress-b-99999',
      species: 'Rabbit',
      notes: 'Keeper notes',
    } as unknown as Parameters<typeof clearStorageStressRows>[0]['breedings'][number];
    const keeperPhoto = {
      id: 'stress-p-99999',
      species: 'Rabbit',
      caption: 'Keeper photo',
    } as unknown as NonNullable<Parameters<typeof clearStorageStressRows>[0]['animalPhotos']>[number];
    const keeperProfile = { ...makeSpeciesProfile('Rabbit'), id: 'stress-species-keeper' };
    const snapshot = makeEmptySnapshot({
      breedings: [keeperBreeding],
      animalPhotos: [keeperPhoto],
      speciesProfiles: [keeperProfile, dataset.speciesProfile],
    });
    const marked = selectStorageStressIds(snapshot);
    expect(marked.breedingIds).toEqual([]);
    expect(marked.photoIds).toEqual([]);
    expect(marked.profileIds).toEqual([dataset.speciesProfile.id]);
    const cleared = clearStorageStressRows(snapshot);
    expect(cleared.breedings.map((row) => row.id)).toEqual([keeperBreeding.id]);
    expect((cleared.animalPhotos ?? []).map((row) => row.id)).toEqual([keeperPhoto.id]);
    expect(cleared.speciesProfiles.map((row) => row.id)).toEqual([keeperProfile.id]);
  });

  it('keeps a row inside Storage Stress that does not carry the generated tag', () => {
    const keeper = makeAnimal('stress-a-000001', {
      species: STRESS_SPECIES,
      notes: 'Keeper notes',
    });
    const snapshot = makeEmptySnapshot({ animals: [keeper] });
    expect(selectStorageStressIds(snapshot).animalIds).toEqual([]);
    expect(clearStorageStressRows(snapshot).animals.map((row) => row.id)).toEqual([keeper.id]);
    expect(countKeeperRowsInStressWorkspace(snapshot)).toBe(1);
  });

  it('exports only the stress workspace', () => {
    const stressOnly = selectStorageStressWorkspace(snapshotWithKeeperRows());
    expect(stressOnly.animals).toHaveLength(dataset.animals.length);
    expect(stressOnly.breedings).toHaveLength(dataset.breedings.length);
    expect(stressOnly.animalPhotos).toHaveLength(dataset.photos.length);
    expect(stressOnly.animals.every((row) => row.id.startsWith(STRESS_ID_PREFIX))).toBe(true);
  });
});

describe('storage stress clear count', () => {
  it('counts the rows a run just wrote, which the snapshot loaded at open does not hold', () => {
    expect(
      countClearableRows({ snapshotMarkedCount: 0, rowsWrittenByThisPage: 361, cleared: false })
    ).toBe(361);
  });

  it('keeps the rows the snapshot already held at open', () => {
    expect(
      countClearableRows({ snapshotMarkedCount: 361, rowsWrittenByThisPage: 0, cleared: false })
    ).toBe(361);
  });

  it('falls to zero after a Clear, so the button says there is nothing left', () => {
    expect(
      countClearableRows({ snapshotMarkedCount: 361, rowsWrittenByThisPage: 361, cleared: true })
    ).toBe(0);
  });
});

describe('storage stress device line', () => {
  it('keeps a form factor the tier label already names only once', () => {
    expect(
      formatDeviceLine(
        'Tier 5 · Desktop / Laptop',
        'Desktop/Laptop · ~16 GB browser RAM · 10 CPU threads · 4192 MB JS heap limit'
      )
    ).toBe('Tier 5 · Desktop / Laptop · ~16 GB browser RAM · 10 CPU threads · 4192 MB JS heap limit');
  });

  it('keeps a hardware summary that names no form factor the label names', () => {
    expect(formatDeviceLine('Tier 2 · Phone', '~3 GB browser RAM · 4 CPU threads')).toBe(
      'Tier 2 · Phone · ~3 GB browser RAM · 4 CPU threads'
    );
  });
});

describe('storage stress growth plan', () => {
  it('keeps the first ten batches and extends upward until the stated cap', () => {
    const batches = storageStressGrowthBatches();
    // The first ten schedule entries keep their exact sizes and order, so an earlier refusal
    // reports the same numbers it reported before the extension.
    expect(batches.slice(0, 10).map((batch) => [batch.round, batch.animals, batch.rows])).toEqual([
      [1, 200, 241],
      [2, 300, 361],
      [3, 450, 541],
      [4, 675, 812],
      [5, 1013, 1216],
      [6, 1520, 1825],
      [7, 2280, 2737],
      [8, 3420, 4105],
      [9, 5130, 6157],
      [10, 7695, 9236],
    ]);
    expect(batches.reduce((sum, batch) => sum + batch.rows, 0)).toBe(93031);
    expect(batches).toHaveLength(13);
    expect(batches[10]).toMatchObject({ round: 11, animals: 11543, rows: 13852 });
    expect(batches[11]).toMatchObject({ round: 12, animals: 17315, rows: 20780 });
    expect(batches[12]).toMatchObject({ round: 13, animals: 25973, rows: 31168 });
    expect(STORAGE_STRESS_GROWTH.capRows).toBe(100000);
    expect(STORAGE_STRESS_GROWTH.capBytesWritten).toBe(2 * 1024 ** 3);
    // The next 50% batch would take the total past the 100,000-row cap, so it is not scheduled.
    const nextAnimals = Math.round((batches[12]?.animals ?? 0) * 1.5);
    const nextRows = nextAnimals + 2 * Math.round(nextAnimals / 10) + 1;
    expect(93031 + nextRows).toBeGreaterThan(STORAGE_STRESS_GROWTH.capRows);
  });

  it('names which cap stops a run, rows or bytes written, or neither', () => {
    expect(
      storageStressGrowthCapReason({ rowsWritten: 93031, bytesWritten: 0, nextBatchRows: 46753 })
    ).toBe('rows');
    expect(
      storageStressGrowthCapReason({ rowsWritten: 50000, bytesWritten: 2 * 1024 ** 3 })
    ).toBe('bytes');
    expect(storageStressGrowthCapReason({ rowsWritten: 93031, bytesWritten: 0 })).toBeNull();
    expect(
      storageStressGrowthCapReason({ rowsWritten: 93031, bytesWritten: 0, nextBatchRows: 46753 })
    ).toBe('rows');
  });

  it('estimates the space the extended plan takes on disk sensibly', () => {
    const estimate = estimateStorageStressGrowthBytes();
    expect(estimate).toBeGreaterThan(0);
    // More rows than the old ten-batch plan, and still in a phone-sized range below 2 GiB.
    expect(estimate).toBeGreaterThan(100 * 1024 * 1024);
    expect(estimate).toBeLessThan(2 * 1024 ** 3);
    expect(estimateStorageStressGrowthBytes(storageStressGrowthBatches().slice(0, 2))).toBeLessThan(
      estimate
    );
  });

  it('starts at the smallest batch, grows every batch, and stops before the row cap', () => {
    const batches = storageStressGrowthBatches();
    expect(batches[0]?.animals).toBe(STORAGE_STRESS_GROWTH.startAnimals);
    expect(batches[0]?.animalsBefore).toBe(0);
    expect(batches[1]?.animals).toBe(300);
    for (let index = 1; index < batches.length; index += 1) {
      expect(batches[index]!.animals).toBeGreaterThan(batches[index - 1]!.animals);
      expect(batches[index]!.animalsBefore).toBe(
        batches[index - 1]!.animalsBefore + batches[index - 1]!.animals
      );
    }
  });

  it('counts each batch the way Clear counts its rows', () => {
    // Three batches keep the test small: every batch carries photo text of its own.
    for (const batch of storageStressGrowthBatches().slice(0, 3)) {
      const dataset = buildStorageStressGrowthDataset(batch);
      const marked = selectStorageStressIds(
        makeEmptySnapshot({
          animals: [...dataset.animals],
          breedings: [...dataset.breedings],
          animalPhotos: [...dataset.photos],
        })
      );
      expect(
        marked.animalIds.length + marked.breedingIds.length + marked.photoIds.length + 1
      ).toBe(batch.rows);
    }
  });

  it('gives every batch its own ids, so a later batch never overwrites an earlier one', () => {
    const ids = storageStressGrowthBatches()
      .slice(0, 3)
      .flatMap((batch) => buildStorageStressGrowthDataset(batch).animals.map((row) => row.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('totals the rows of every batch for the question before the press', () => {
    const total = storageStressGrowthBatches().reduce((sum, batch) => sum + batch.rows, 0);
    expect(storageStressGrowthTotalRows()).toBe(total);
  });

  it('removes every stress row at the new largest batch and keeps keeper rows', () => {
    const last = storageStressGrowthBatches().at(-1)!;
    expect(last).toMatchObject({ round: 13, animals: 25973, rows: 31168 });
    const sides = (last.rows - last.animals - 1) / 2;
    const animals = [
      makeAnimal('keeper-rabbit'),
      ...Array.from({ length: last.animals }, (_, index) =>
        makeAnimal(`stress-a-${index + 1}`, { species: STRESS_SPECIES, notes: STRESS_TAG })
      ),
    ];
    const breedings = Array.from({ length: sides }, (_, index) => ({
      id: `stress-b-${index + 1}`,
      species: STRESS_SPECIES,
      notes: STRESS_TAG,
    })) as unknown as Parameters<typeof clearStorageStressRows>[0]['breedings'];
    const photos = Array.from({ length: sides }, (_, index) => ({
      id: `stress-p-${index + 1}`,
      species: STRESS_SPECIES,
      caption: `${STRESS_TAG} photo ${index + 1}`,
    })) as unknown as NonNullable<Parameters<typeof clearStorageStressRows>[0]['animalPhotos']>;
    const snapshot = makeEmptySnapshot({
      animals,
      breedings,
      animalPhotos: photos,
      speciesProfiles: [
        makeSpeciesProfile('Rabbit'),
        { ...makeSpeciesProfile(STRESS_SPECIES), id: 'stress-species', memoText: STRESS_TAG },
      ],
    });
    const marked = selectStorageStressIds(snapshot);
    expect(
      marked.animalIds.length + marked.breedingIds.length + marked.photoIds.length + marked.profileIds.length
    ).toBe(last.rows);
    const cleared = clearStorageStressRows(snapshot);
    expect(cleared.animals).toHaveLength(1);
    expect(cleared.animals[0]?.id).toBe('keeper-rabbit');
    expect(cleared.breedings).toEqual([]);
    expect(cleared.animalPhotos).toEqual([]);
    expect(cleared.speciesProfiles.map((row) => row.name)).toEqual(['Rabbit']);
  });
});

describe('storage stress failure naming', () => {
  it('names a quota failure', () => {
    const error = new Error('The quota has been exceeded.');
    error.name = 'QuotaExceededError';
    expect(classifyStorageStressFailure(error).kind).toBe('quota');
  });

  it('names a refused contiguous block', () => {
    const failure = classifyStorageStressFailure(new RangeError('Invalid string length'));
    expect(failure.kind).toBe('contiguous');
    expect(failure.message).toBe('Invalid string length');
  });

  it('keeps the message of any other refused write', () => {
    const failure = classifyStorageStressFailure(new Error('database is locked'));
    expect(failure.kind).toBe('write');
    expect(failure.message).toBe('database is locked');
  });
});
