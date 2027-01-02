/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the two invented mock rabbitry backups are valid, restore cleanly, and regenerate byte-for-byte.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exercises `docs/fixtures/mock-herds/` through the real JSON reader, pre-restore inspector, replace
 * restore, data health analyzer and export round-trip. It also checks referential integrity, parent
 * sex/age rules, unique ids/tattoos, Rabbit-only species, compact JSON and deterministic regeneration.
 */

import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  generateMockHerdFiles,
  MOCK_HERD_SPECS,
} from '../../../scripts/generate-mock-herds';
import { installImportedSnapshot } from '../../hooks/workspaceStore/backupImportController';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import { parseBackupArchiveInput } from '../backupArchive';
import { hasNonTestingWorkspaceData } from '../backupStatus';
import { analyzeWorkspaceDataHealth } from '../dataHealthCheck';
import { addDaysIso, type Animal, type AnimalPhoto, type WorkspaceSnapshot } from '../models';
import { exportWorkspaceBackupJson } from '../syncAndExports';
import { makeEmptySnapshot, makeSettings } from './testFixtures';

const TODAY = '2026-12-17';
const FIXTURE_DIR = path.join(process.cwd(), 'docs/fixtures/mock-herds');

const EXPECTED_COUNTS: Record<
  string,
  {
    animals: number;
    breedings: number;
    tasks: number;
    careLogs: number;
    cages: number;
    shows: number;
    photos: number;
    bytes: number;
    breeds: number;
  }
> = {
  'meadowbrook-rabbitry-small.json': {
    animals: 150,
    breedings: 43,
    tasks: 183,
    careLogs: 497,
    cages: 136,
    shows: 4,
    photos: 5,
    bytes: 439713,
    breeds: 6,
  },
  'willow-bend-rabbitry-200.json': {
    animals: 200,
    breedings: 62,
    tasks: 259,
    careLogs: 495,
    cages: 190,
    shows: 4,
    photos: 5,
    bytes: 537446,
    breeds: 8,
  },
  'stonebridge-rabbitry-large.json': {
    animals: 1500,
    breedings: 408,
    tasks: 1641,
    careLogs: 3552,
    cages: 1324,
    shows: 4,
    photos: 4,
    bytes: 3716370,
    breeds: 12,
  },
};

function daysBetween(startIso: string, endIso: string): number {
  return Math.round((Date.parse(endIso) - Date.parse(startIso)) / 86400000);
}

function decodeDataUrl(dataUrl: string): Buffer {
  const marker = ';base64,';
  const index = dataUrl.indexOf(marker);
  return Buffer.from(dataUrl.slice(index + marker.length), 'base64');
}

function makePorts(landed: { snapshot: WorkspaceSnapshot | null }) {
  return {
    snapshotRef: { current: makeEmptySnapshot({ animals: [] }) },
    saveSafetyRollingBackup: async () => undefined,
    clearPhotoCache: () => {},
    replaceSnapshot: async (next: WorkspaceSnapshot) => {
      landed.snapshot = next;
    },
    clearLocalSyncAndBackupReminderState: async () => undefined,
    clearWipedRecoveryContext: () => {},
    reloadFromAdapter: async () => undefined,
    setImportConflictAlert: () => {},
    logDiagnosticEvent: () => {},
  };
}

type ParsedFixture = ReturnType<typeof parseBackupArchiveInput>;
type FixtureFile = {
  spec: (typeof MOCK_HERD_SPECS)[number];
  json: string;
  snapshot: WorkspaceSnapshot;
};

let generated: FixtureFile[] = [];
const parsedByKey = new Map<string, ParsedFixture>();

beforeAll(() => {
  // Read the committed fixtures once and share the parsed snapshot with both tests for that herd.
  // The regeneration test still builds one fresh set and compares its JSON byte-for-byte.
  generated = MOCK_HERD_SPECS.map((spec) => {
    const committed = fs.readFileSync(path.join(FIXTURE_DIR, spec.fileName), 'utf8');
    const parsed = parseBackupArchiveInput(
      new Uint8Array(Buffer.from(committed, 'utf8')),
      spec.fileName,
      makeSettings()
    );
    parsedByKey.set(spec.key, parsed);
    return {
      spec,
      json: committed,
      snapshot: parsed.kind === 'full_snapshot' ? parsed.snapshot : makeEmptySnapshot(),
    };
  });
});

describe('mock herd fixture regeneration', () => {
  it('writes compact JSON that is byte-identical to a fresh generation and the committed file', () => {
    const again = generateMockHerdFiles();
    expect(again).toHaveLength(MOCK_HERD_SPECS.length);
    for (const spec of MOCK_HERD_SPECS) {
      const file = generated.find((entry) => entry.spec.key === spec.key);
      const second = again.find((entry) => entry.spec.key === spec.key);
      expect(file).toBeDefined();
      expect(second).toBeDefined();
      if (!file || !second) continue;
      expect(second.json).toBe(file.json);
      const committed = fs.readFileSync(path.join(FIXTURE_DIR, spec.fileName), 'utf8');
      expect(committed).toBe(file.json);
      expect(JSON.stringify(JSON.parse(committed))).toBe(committed);
      expect(Buffer.byteLength(committed, 'utf8')).toBe(EXPECTED_COUNTS[spec.fileName].bytes);
      expect(committed).not.toMatch(/seed-|stress-|Storage Stress/i);
      expect(committed).not.toMatch(/\b(?:demo|sample)\b/i);
      expect(committed).not.toMatch(/@|https?:\/\//);
    }
  });
});

for (const spec of MOCK_HERD_SPECS) {
  describe(`${spec.workspaceName} mock herd (${spec.key})`, () => {
    it('passes the real reader, inspector, replace restore, data health and export round-trip', async () => {
      const file = generated.find((entry) => entry.spec.key === spec.key);
      expect(file).toBeDefined();
      if (!file) return;
      const expected = EXPECTED_COUNTS[spec.fileName];
      expect(expected).toBeDefined();
      if (!expected) return;

      const parsed = parsedByKey.get(spec.key);
      expect(parsed).toBeDefined();
      if (!parsed) return;
      expect(parsed.kind).toBe('full_snapshot');
      if (parsed.kind !== 'full_snapshot') return;
      expect(parsed.sourceFormat).toBe('json');
      expect(parsed.declaredSchemaVersion).toBe(6);
      expect(parsed.readWarnings).toEqual([]);
      expect(parsed.snapshot.animals).toHaveLength(expected.animals);

      const inspection = inspectParsedArchiveBeforeRestorePure(parsed, null);
      expect(inspection.workspaceName).toBe(spec.workspaceName);
      expect(inspection.animalCount).toBe(expected.animals);
      expect(inspection.breedingCount).toBe(expected.breedings);
      expect(inspection.taskCount).toBe(expected.tasks);
      expect(inspection.careLogCount).toBe(expected.careLogs);
      expect(inspection.cageCount).toBe(expected.cages);
      expect(inspection.showCount).toBe(expected.shows);
      expect(inspection.photoCount).toBe(expected.photos);
      expect(inspection.duplicateTattooCount).toBe(0);
      expect(inspection.parentSexMismatchCount).toBe(0);
      expect(inspection.healthIssueCount).toBe(0);
      expect(inspection.speciesBreakdown).toHaveLength(1);
      expect(inspection.speciesBreakdown[0]).toMatchObject({
        species: 'Rabbit',
        animalCount: expected.animals,
        photoCount: expected.photos,
      });

      const health = analyzeWorkspaceDataHealth(parsed.snapshot);
      expect(health.healthy).toBe(true);
      expect(health.issues).toEqual([]);
      expect(hasNonTestingWorkspaceData(parsed.snapshot)).toBe(true);

      const landed: { snapshot: WorkspaceSnapshot | null } = { snapshot: null };
      await installImportedSnapshot(makePorts(landed), {
        mode: 'replace',
        incoming: parsed.snapshot,
        safetyNote: 'test mock herd restore',
        restore: { fileName: spec.fileName, format: 'json' },
      });
      expect(landed.snapshot).not.toBeNull();
      const restored = landed.snapshot as WorkspaceSnapshot;
      expect(restored.settings.workspaceName).toBe(spec.workspaceName);
      expect(restored.animals).toHaveLength(expected.animals);
      expect(restored.breedings).toHaveLength(expected.breedings);
      expect(restored.tasks).toHaveLength(expected.tasks);
      expect(restored.careLogs).toHaveLength(expected.careLogs);
      expect(restored.cages).toHaveLength(expected.cages);
      expect(restored.shows).toHaveLength(expected.shows);
      expect(restored.animalPhotos).toHaveLength(expected.photos);
      expect(analyzeWorkspaceDataHealth(restored).healthy).toBe(true);
      expect(hasNonTestingWorkspaceData(restored)).toBe(true);

      const exported = exportWorkspaceBackupJson(restored);
      const roundTrip = parseBackupArchiveInput(
        new TextEncoder().encode(exported),
        `${spec.fileName.replace(/\.json$/, '')}-roundtrip.json`,
        makeSettings()
      );
      expect(roundTrip.kind).toBe('full_snapshot');
      if (roundTrip.kind !== 'full_snapshot') return;
      expect(roundTrip.readWarnings).toEqual([]);
      const roundTripInspection = inspectParsedArchiveBeforeRestorePure(roundTrip, null);
      expect(roundTripInspection.healthIssueCount).toBe(0);
      expect(roundTripInspection.duplicateTattooCount).toBe(0);
      expect(roundTripInspection.parentSexMismatchCount).toBe(0);
      expect(roundTripInspection.animalCount).toBe(expected.animals);
      expect(roundTripInspection.breedingCount).toBe(expected.breedings);
      expect(roundTripInspection.taskCount).toBe(expected.tasks);
      expect(roundTripInspection.careLogCount).toBe(expected.careLogs);
      expect(roundTripInspection.cageCount).toBe(expected.cages);
      expect(roundTripInspection.showCount).toBe(expected.shows);
      expect(roundTripInspection.photoCount).toBe(expected.photos);
      expect(analyzeWorkspaceDataHealth(roundTrip.snapshot).healthy).toBe(true);

      const originalById = new Map(restored.animals.map((animal) => [animal.id, animal]));
      expect(roundTrip.snapshot.animals).toHaveLength(expected.animals);
      for (const animal of roundTrip.snapshot.animals) {
        const original = originalById.get(animal.id);
        expect(original).toBeDefined();
        if (!original) continue;
        expect(animal.sireId).toBe(original.sireId);
        expect(animal.damId).toBe(original.damId);
        expect(animal.tattoo).toBe(original.tattoo);
        expect(animal.status).toBe(original.status);
        expect(animal.cageLocation).toBe(original.cageLocation);
      }
      for (const originalPhoto of restored.animalPhotos) {
        const roundTripPhoto = roundTrip.snapshot.animalPhotos.find(
          (photo) => photo.id === originalPhoto.id
        );
        expect(roundTripPhoto).toBeDefined();
        if (!roundTripPhoto) continue;
        expect(roundTripPhoto.dataUrl).toBe(originalPhoto.dataUrl);
        expect(roundTripPhoto.isPrimary).toBe(originalPhoto.isPrimary);
        expect(roundTripPhoto.animalId).toBe(originalPhoto.animalId);
      }
    });

    it('keeps every reference, parent rule, status, cage, photo and show internally consistent', () => {
      const file = generated.find((entry) => entry.spec.key === spec.key);
      expect(file).toBeDefined();
      if (!file) return;
      const expected = EXPECTED_COUNTS[spec.fileName];
      expect(expected).toBeDefined();
      if (!expected) return;

      const snapshot = file.snapshot;
      expect(snapshot.animals).toHaveLength(expected.animals);
      expect(snapshot.breedings).toHaveLength(expected.breedings);
      expect(snapshot.tasks).toHaveLength(expected.tasks);
      expect(snapshot.careLogs).toHaveLength(expected.careLogs);
      expect(snapshot.cages).toHaveLength(expected.cages);
      expect(snapshot.shows).toHaveLength(expected.shows);
      expect(snapshot.animalPhotos).toHaveLength(expected.photos);

      expect(snapshot.settings.workspaceName).toBe(spec.workspaceName);
      expect(snapshot.settings.breederName).toBe(spec.rabbitry);
      expect(snapshot.settings.defaultSpecies).toBe('Rabbit');
      expect(snapshot.settings.pinnedLandingSpecies).toBe('Rabbit');
      expect(snapshot.settings.breederEmail).toBeUndefined();
      expect(snapshot.settings.breederPhone).toBeUndefined();
      expect(snapshot.settings.breederAddress).toBeUndefined();
      expect(snapshot.speciesProfiles).toHaveLength(1);
      expect(snapshot.speciesProfiles[0].name).toBe('Rabbit');
      expect(snapshot.speciesProfiles[0].memoText).not.toContain('Sample');

      const allCollections: Array<{ name: string; ids: string[] }> = [
        { name: 'animals', ids: snapshot.animals.map((animal) => animal.id) },
        { name: 'photos', ids: snapshot.animalPhotos.map((photo) => photo.id) },
        { name: 'cages', ids: snapshot.cages.map((cage) => cage.id) },
        { name: 'breedings', ids: snapshot.breedings.map((breeding) => breeding.id) },
        { name: 'tasks', ids: snapshot.tasks.map((task) => task.id) },
        { name: 'careLogs', ids: snapshot.careLogs.map((log) => log.id) },
        { name: 'shows', ids: snapshot.shows.map((show) => show.id) },
        { name: 'speciesProfiles', ids: snapshot.speciesProfiles.map((profile) => profile.id) },
      ];
      const allIds: string[] = [];
      for (const collection of allCollections) {
        expect(collection.ids.length).toBeGreaterThan(0);
        expect(new Set(collection.ids).size).toBe(collection.ids.length);
        for (const id of collection.ids) {
          expect(id.length).toBeGreaterThan(0);
          expect(id.startsWith('seed-')).toBe(false);
          expect(id.startsWith('stress-')).toBe(false);
          allIds.push(id);
        }
      }
      expect(new Set(allIds).size).toBe(allIds.length);

      const animalById = new Map(snapshot.animals.map((animal) => [animal.id, animal]));
      const breedingIds = new Set(snapshot.breedings.map((breeding) => breeding.id));
      const cageLabels = new Map(snapshot.cages.map((cage) => [cage.label, cage]));
      expect(cageLabels.size).toBe(snapshot.cages.length);

      const tattoos = snapshot.animals.map((animal) => animal.tattoo);
      expect(new Set(tattoos).size).toBe(tattoos.length);
      expect(tattoos.every((tattoo) => tattoo.length > 0)).toBe(true);
      expect(new Set(snapshot.animals.map((animal) => animal.breed)).size).toBe(expected.breeds);

      for (const animal of snapshot.animals) {
        expect(animal.species).toBe('Rabbit');
        expect(animal.name.startsWith(`${spec.rabbitry} `)).toBe(true);
        expect(animal.tattoo.startsWith(`${spec.tagPrefix}-`)).toBe(true);
        expect(animal.breederName).toBe(spec.rabbitry);
        expect(animal.ownerName).toBe(spec.rabbitry);
        expect(animal.weightGrams).toBeGreaterThan(0);
        expect(animal.birthDateIso <= TODAY).toBe(true);
        expect(animal.cageLocation.length).toBeGreaterThan(0);
        expect(cageLabels.get(animal.cageLocation)?.species).toBe('Rabbit');
        if (animal.status === 'Sold') {
          expect(animal.soldDateIso).toBeDefined();
          expect(animal.salePriceCents).toBeGreaterThan(0);
          expect(animal.buyerName).toBeTruthy();
          expect((animal.soldDateIso ?? '') >= animal.birthDateIso).toBe(true);
          expect((animal.soldDateIso ?? '') <= TODAY).toBe(true);
        }
        for (const [parentId, requiredSex] of [
          [animal.sireId, 'Male'],
          [animal.damId, 'Female'],
        ] as const) {
          if (!parentId) continue;
          const parent = animalById.get(parentId);
          expect(parent).toBeDefined();
          if (!parent) continue;
          expect(parent.species).toBe('Rabbit');
          expect(parent.sex).toBe(requiredSex);
          expect(parent.birthDateIso < animal.birthDateIso).toBe(true);
          expect(daysBetween(parent.birthDateIso, animal.birthDateIso)).toBeGreaterThanOrEqual(150);
        }
      }

      const statuses = new Set(snapshot.animals.map((animal) => animal.status));
      expect(statuses).toEqual(
        new Set(['Active', 'Junior', 'Kit', 'Sold', 'Retired', 'Archived'])
      );
      expect(snapshot.animals.filter((animal) => animal.sireId && animal.damId).length).toBeGreaterThan(
        expected.animals * 0.7
      );
      expect(
        snapshot.animals.some((animal) => animal.breed === 'New Zealand Red') &&
          snapshot.animals.some((animal) => animal.breed === 'Californian') &&
          snapshot.animals.some((animal) => animal.breed === 'Mini Rex') &&
          snapshot.animals.some((animal) => animal.breed === 'Holland Lop')
      ).toBe(true);

      const depthCache = new Map<string, number>();
      const depthOf = (animal: Animal): number => {
        const cached = depthCache.get(animal.id);
        if (cached !== undefined) return cached;
        const parentIds = [animal.sireId, animal.damId].filter(Boolean);
        const depth =
          parentIds.length === 0
            ? 0
            : 1 + Math.max(...parentIds.map((id) => depthOf(animalById.get(id) as Animal)));
        depthCache.set(animal.id, depth);
        return depth;
      };
      expect(Math.max(...snapshot.animals.map(depthOf))).toBeGreaterThanOrEqual(4);

      const breedingStatuses = new Set(snapshot.breedings.map((breeding) => breeding.status));
      expect(breedingStatuses).toEqual(
        new Set(['Planned', 'Bred', 'Palpated Positive', 'Born', 'Weaned', 'Missed'])
      );
      let littersWithKits = 0;
      for (const breeding of snapshot.breedings) {
        expect(breeding.species).toBe('Rabbit');
        const sire = animalById.get(breeding.sireId);
        const dam = animalById.get(breeding.damId);
        expect(sire).toBeDefined();
        expect(dam).toBeDefined();
        if (!sire || !dam) continue;
        expect(sire.sex).toBe('Male');
        expect(dam.sex).toBe('Female');
        expect(breeding.sireName).toBe(sire.name);
        expect(breeding.damName).toBe(dam.name);
        expect(breeding.expectedDueDateIso).toBe(addDaysIso(breeding.bredDateIso, 31));
        expect(daysBetween(sire.birthDateIso, breeding.bredDateIso)).toBeGreaterThanOrEqual(150);
        expect(daysBetween(dam.birthDateIso, breeding.bredDateIso)).toBeGreaterThanOrEqual(150);
        if (['Born', 'Weaned', 'Missed'].includes(breeding.status)) {
          // Finished pairings may keep an archived parent in their history.
        } else {
          expect(sire.archived).toBe(false);
          expect(dam.archived).toBe(false);
        }
        if (breeding.actualBirthDateIso) {
          littersWithKits += 1;
          expect(Math.abs(daysBetween(breeding.expectedDueDateIso, breeding.actualBirthDateIso))).toBeLessThanOrEqual(1);
          expect(breeding.liveCount).toBeGreaterThan(0);
          const kits = snapshot.animals.filter(
            (animal) =>
              animal.sireId === breeding.sireId &&
              animal.damId === breeding.damId &&
              animal.birthDateIso === breeding.actualBirthDateIso
          );
          expect(kits.length).toBe(breeding.liveCount);
          expect(breeding.offspringCreated).toBe(true);
        } else {
          expect(breeding.liveCount).toBe(0);
          expect(breeding.offspringCreated).toBe(false);
        }
        if (breeding.status === 'Weaned') {
          expect(breeding.weanedCount).toBe(breeding.liveCount);
          expect(breeding.weanedDateIso).toBe(addDaysIso(breeding.actualBirthDateIso, 42));
        }
        if (breeding.status === 'Born') {
          expect(breeding.weanedCount).toBe(0);
          expect(breeding.weanedDateIso).toBe('');
        }
      }
      expect(littersWithKits).toBeGreaterThan(expected.breedings * 0.8);

      const validCategories = new Set([
        'Care',
        'Palpation',
        'Nestbox',
        'Birth Check',
        'Weaning',
        'Rebreed',
        'Health',
        'Show Prep',
        'Other',
      ]);
      for (const task of snapshot.tasks) {
        expect(task.species).toBe('Rabbit');
        expect(validCategories.has(task.category)).toBe(true);
        expect(['High', 'Normal', 'Low']).toContain(task.priority);
        expect(task.dueDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (task.linkedAnimalId) {
          const linked = animalById.get(task.linkedAnimalId);
          expect(linked).toBeDefined();
          if (linked) expect(task.linkedAnimalName).toBe(linked.name);
        }
        if (task.linkedBreedingId) {
          expect(breedingIds.has(task.linkedBreedingId)).toBe(true);
        }
        if (task.completed) expect(task.dueDateIso <= TODAY).toBe(true);
        else expect(task.dueDateIso >= TODAY).toBe(true);
      }
      expect(snapshot.tasks.some((task) => task.completed)).toBe(true);
      expect(snapshot.tasks.some((task) => !task.completed)).toBe(true);

      const validCareTypes = new Set([
        'Weight Check',
        'Show / Leg',
        'Palpation',
        'Ultrasound',
        'Health / Vet',
        'Health Score / BCS',
        'Grooming & Hoof',
        'Journal Note',
      ]);
      for (const log of snapshot.careLogs) {
        expect(log.species).toBe('Rabbit');
        expect(validCareTypes.has(log.type)).toBe(true);
        const animal = animalById.get(log.animalId);
        expect(animal).toBeDefined();
        if (!animal) continue;
        expect(log.dateIso >= animal.birthDateIso).toBe(true);
        expect(log.dateIso <= TODAY).toBe(true);
        expect(log.weightGrams).toBeGreaterThan(0);
        if (log.showLegEarned) expect(log.type).toBe('Show / Leg');
      }
      expect(snapshot.careLogs.filter((log) => log.type === 'Weight Check').length).toBeGreaterThan(
        expected.animals
      );
      expect(snapshot.careLogs.some((log) => log.showLegEarned)).toBe(true);

      for (const cage of snapshot.cages) {
        expect(cage.species).toBe('Rabbit');
        expect(cage.label.length).toBeGreaterThan(0);
        expect(cage.capacity).toBeGreaterThanOrEqual(1);
      }

      const legsByAnimal = new Map<string, number>();
      for (const show of snapshot.shows) {
        expect(show.species).toBe('Rabbit');
        expect(show.enteredAnimalIds.length).toBeGreaterThan(0);
        for (const enteredId of show.enteredAnimalIds) {
          expect(animalById.has(enteredId)).toBe(true);
        }
        expect(show.entryDeadlineIso < show.eventDateIso).toBe(true);
        const results = show.results ?? [];
        for (const result of results) {
          expect(show.enteredAnimalIds).toContain(result.animalId);
          const animal = animalById.get(result.animalId);
          expect(animal).toBeDefined();
          if (!animal) continue;
          expect(animal.birthDateIso <= show.eventDateIso).toBe(true);
          expect(result.legsEarned).toBeGreaterThanOrEqual(0);
          expect(result.eLegAttachments).toEqual([]);
          legsByAnimal.set(
            result.animalId,
            (legsByAnimal.get(result.animalId) ?? 0) + result.legsEarned
          );
        }
        if (results.length > 0) expect(show.eventDateIso <= TODAY).toBe(true);
        else expect(show.eventDateIso > TODAY).toBe(true);
      }
      for (const animal of snapshot.animals) {
        const expectedLegs = legsByAnimal.get(animal.id) ?? 0;
        expect(animal.legsCount).toBe(expectedLegs);
        expect(Boolean(animal.grandChampionNumber)).toBe(expectedLegs >= 3);
      }
      expect(snapshot.shows.some((show) => (show.results ?? []).length > 0)).toBe(true);
      expect(snapshot.shows.some((show) => show.eventDateIso > TODAY)).toBe(true);
      expect(snapshot.animals.some((animal) => animal.legsCount > 0)).toBe(true);

      const photosByAnimal = new Map<string, AnimalPhoto[]>();
      for (const photo of snapshot.animalPhotos) {
        const animal = animalById.get(photo.animalId);
        expect(animal).toBeDefined();
        if (!animal) continue;
        expect(photo.species).toBe('Rabbit');
        expect(photo.mimeType).toBe('image/png');
        expect(photo.dataUrl.startsWith('data:image/png;base64,')).toBe(true);
        expect(photo.thumbnailDataUrl).toBe(photo.dataUrl);
        const decoded = decodeDataUrl(photo.dataUrl);
        expect(decoded.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
        expect(photo.storedBytes).toBe(decoded.byteLength);
        expect(photo.originalBytes).toBe(decoded.byteLength);
        expect(photo.width).toBeGreaterThan(0);
        expect(photo.height).toBeGreaterThan(0);
        expect(photo.originalFileName.endsWith('.png')).toBe(true);
        const list = photosByAnimal.get(photo.animalId) ?? [];
        list.push(photo);
        photosByAnimal.set(photo.animalId, list);
      }
      for (const list of photosByAnimal.values()) {
        expect(list.filter((photo) => photo.isPrimary).length).toBe(1);
        expect(new Set(list.map((photo) => photo.sortOrder)).size).toBe(list.length);
      }
      expect(snapshot.animalPhotos.length).toBeGreaterThanOrEqual(4);
    });
  });
}
