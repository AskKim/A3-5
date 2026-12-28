import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { arbaBreedsForSpecies, suggestVarietiesForBreed } from '../arbaBreeds';
import {
  evaluateSpeciesArrivingBabiesAlert,
  evaluateSpeciesDueTasksAlert,
} from '../alerts';
import {
  inferHiddenAlleles,
} from '../genetics/alleleInference';

import { countAllSpeciesRecords, isAnimalArchived, isSampleTestingId, PREDEFINED_SPECIES_PRESETS, todayDateIso } from '../models';
import { buildPedigreeSlots, buildSpeciesHerdMap, calculateAnimalCoi } from '../pedigreeCalculator';
import { buildFullPredefinedSampleSnapshot, buildSampleDataForSpecies } from '../sampleData';
import { purgeSpeciesTestingDataPure } from '../sampleDataPurge';

describe('sampleData 6-generation pedigree seeding', () => {
  it('gives about half of active animals a full 6-gen pedigree across all predefined species using inactive ancestors', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();

    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      const herdById = buildSpeciesHerdMap(snapshot.animals, preset.name);
      const speciesAnimals = Array.from(herdById.values());
      const activeAnimals = speciesAnimals.filter((a) => !isAnimalArchived(a));
      const inactiveAnimals = speciesAnimals.filter((a) => isAnimalArchived(a));

      // Herds that linebreed on a shared grandsire keep one fewer active animal, so 11 or 12.
      expect(activeAnimals.length).toBeGreaterThanOrEqual(11);
      expect(activeAnimals.length).toBeLessThanOrEqual(12);
      expect(inactiveAnimals.length).toBeGreaterThan(100);

      // Three breed groups and one crossbred animal per species, so breed views can be tried
      // without hand-editing a row.
      const breeds = new Set(activeAnimals.map((a) => a.breed));
      expect(breeds.size).toBeGreaterThanOrEqual(3);
      // Two crossbred animals, and two different labels: the first cross names both breeds once,
      // the back-cross to the second breed keeps its pairing order in brackets so it can never be
      // read as the same cross the doe already carries.
      const crossFemale = activeAnimals.find((a) => a.id.endsWith('-cross-female'));
      const crossMale = activeAnimals.find((a) => a.id.endsWith('-cross-male'));
      expect(crossFemale).toBeDefined();
      expect(crossMale).toBeDefined();
      const firstCrossParts = crossFemale!.breed.split('×').map((part) => part.trim());
      expect(firstCrossParts).toHaveLength(2);
      expect(crossMale!.breed).toBe(
        `${firstCrossParts[1]} × (${firstCrossParts[0]} × ${firstCrossParts[1]})`
      );
      expect(crossMale!.breed).not.toBe(crossFemale!.breed);
      expect(crossMale!.sireId).not.toBe('');
      expect(crossMale!.damId).not.toBe('');
      expect(crossFemale!.sireId).not.toBe('');
      expect(crossFemale!.damId).not.toBe('');

      // The linebred prospect carries the same ancestors twice.
      const linebred = activeAnimals.find((a) => a.name.endsWith('Onyx'));
      expect(linebred).toBeDefined();
      const linebredAncestors = buildPedigreeSlots(linebred!, herdById, 6)
        .filter((slot) => slot.generation > 0 && slot.animal !== null)
        .map((slot) => slot.animal!.id);
      expect(linebredAncestors).toHaveLength(126);
      expect(new Set(linebredAncestors).size).toBeLessThan(linebredAncestors.length);

      const fullSixGenActive = activeAnimals.filter((a) => {
        const slots = buildPedigreeSlots(a, herdById, 6);
        const filledAncestors = slots.filter((s) => s.generation > 0 && s.animal !== null).length;
        return filledAncestors === 126;
      });

      const ratio = fullSixGenActive.length / activeAnimals.length;
      expect(ratio).toBeGreaterThanOrEqual(0.5);
      expect(ratio).toBeLessThanOrEqual(0.85);
      expect(fullSixGenActive.length).toBe(9);

      // Every generated animal must carry a seed- ID so Delete Testing Data removes it cleanly
      expect(speciesAnimals.every((a) => isSampleTestingId(a.id))).toBe(true);
    }
  });

  it('puts every penned animal in a pen the sample data also creates', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();

    // A pen label with no CageLocation leaves the herd, bench and feed screens pointing at a pen
    // that does not exist, which is exactly what the second-breed and crossbred rows used to do.
    for (const animal of snapshot.animals) {
      if (!animal.cageLocation) continue;
      expect(
        snapshot.cages.some(
          (cage) => cage.species === animal.species && cage.label === animal.cageLocation
        ),
        `${animal.id} sits in ${animal.cageLocation}, which no cage record has`
      ).toBe(true);
    }
  });

  it('keeps Rabbit 12.5% COI and produces zero genetic conflicts on seeded animals', () => {
    const bundle = buildSampleDataForSpecies('Rabbit');
    expect(bundle).not.toBeNull();
    const herdById = buildSpeciesHerdMap(bundle!.animals, 'Rabbit');
    const jrFemale = bundle!.animals.find((a) => a.id === 'seed-rabbit-jr-female')!;
    const coi = calculateAnimalCoi(jrFemale, herdById);
    expect(coi.coiPercent).toBeCloseTo(12.5, 2);

    // The second breed line, the crossbred pair and the litters are real seeded records.
    expect(bundle!.animals.some((a) => a.breed === 'Californian')).toBe(true);
    const crossFemale = bundle!.animals.find((a) => a.id === 'seed-rabbit-cross-female')!;
    expect(crossFemale.breed).toBe('New Zealand × Californian');
    expect(crossFemale.genotypeRaw).not.toBe('');
    const linebredProspect = bundle!.animals.find((a) => a.id === 'seed-rabbit-linebred-prospect')!;
    expect(calculateAnimalCoi(linebredProspect, herdById).coiPercent).toBeGreaterThan(0);

    const bornLitter = bundle!.breedings.find((b) => b.id === 'seed-rabbit-litter-born')!;
    expect(bornLitter.status).toBe('Born');
    expect(bornLitter.offspringCreated).toBe(false);
    expect(bornLitter.liveCount).toBeGreaterThan(0);
    expect(bornLitter.litterWeightMilestones?.length).toBeGreaterThan(0);
    expect(
      bundle!.breedings.some((b) => b.status === 'Weaned' && b.offspringCreated && b.weanedCount > 0)
    ).toBe(true);

    for (const animal of bundle!.animals) {
      const genetics = inferHiddenAlleles(animal, herdById, bundle!.animals);
      expect(genetics.conflicts).toEqual([]);
    }
  });

  it('SAMPLE-BREED-VARIETY-1: uses real ARBA varieties for every seeded breed and keeps sample counts and ids stable', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const expectedIdHashes: Record<string, { count: number; hash: string }> = {
      Rabbit: {
        count: 293,
        hash: 'c384ad38b01de5718e4c9ea3b63e0285c299371a51c4c12337050312439c1927',
      },
      'Guinea Pig': {
        count: 324,
        hash: 'f525ad0585eed65633fe7b45913da878f8352a7177a142a2579533c8d7e2bea6',
      },
    };
    const impossible: string[] = [];
    for (const [speciesName, expected] of Object.entries(expectedIdHashes)) {
      const animals = snapshot.animals.filter((a) => a.species === speciesName);
      expect(animals).toHaveLength(expected.count);
      const idHash = createHash('sha256')
        .update(animals.map((a) => a.id).join('|'))
        .digest('hex');
      expect(idHash).toBe(expected.hash);

      const table = arbaBreedsForSpecies(speciesName);
      expect(Object.keys(table).length).toBeGreaterThan(0);
      for (const animal of animals) {
        // Crossbreed labels are not ARBA breeds; only pure breeds have a fixed variety list.
        if (!table[animal.breed]) continue;
        const valid = suggestVarietiesForBreed(speciesName, animal.breed);
        if (!valid.includes(animal.variety)) {
          impossible.push(`${animal.id}: ${animal.breed} / ${animal.variety}`);
        }
      }
    }
    expect(impossible).toEqual([]);

    const rabbit = buildSampleDataForSpecies('Rabbit')!;
    expect(
      rabbit.animals
        .filter((a) => a.breed === 'Californian')
        .every((a) => a.variety === 'Standard')
    ).toBe(true);
  });

  it('supports custom species sample data with full 6-gen pedigrees and clean testing-data purge', () => {
    const bundle = buildSampleDataForSpecies('Quail');
    expect(bundle).not.toBeNull();
    const herdById = buildSpeciesHerdMap(bundle!.animals, 'Quail');
    const active = bundle!.animals.filter((a) => !isAnimalArchived(a));
    const fullCount = active.filter((a) => {
      const slots = buildPedigreeSlots(a, herdById, 6);
      return slots.filter((s) => s.generation > 0 && s.animal !== null).length === 126;
    }).length;
    expect(fullCount).toBe(9);
    expect(active.length).toBe(12);

    const base = buildFullPredefinedSampleSnapshot();
    const purged = purgeSpeciesTestingDataPure(base, 'Rabbit');
    expect(countAllSpeciesRecords(purged.nextSnapshot, 'Rabbit')).toBe(0);
    expect(countAllSpeciesRecords(purged.nextSnapshot, 'Goat')).toBeGreaterThan(0);
  });

  it('seeds a dynamic overdue task and due-soon pregnancy per species so restoring sample data always triggers alerts', () => {
    const today = todayDateIso();
    const snapshot = buildFullPredefinedSampleSnapshot(undefined, today);

    for (const profile of snapshot.speciesProfiles) {
      const dueAlert = evaluateSpeciesDueTasksAlert(snapshot.tasks, profile.name, {
        todayIso: today,
      });
      expect(dueAlert.shouldShow).toBe(true);
      expect(dueAlert.overdueCount).toBeGreaterThanOrEqual(1);
      expect(dueAlert.tasks.every((t) => isSampleTestingId(t.id))).toBe(true);

      const arrivalAlert = evaluateSpeciesArrivingBabiesAlert(snapshot.breedings, profile, {
        todayIso: today,
      });
      expect(arrivalAlert.shouldShow).toBe(true);
      expect(arrivalAlert.items.length).toBeGreaterThanOrEqual(1);
      expect(isSampleTestingId(arrivalAlert.items[0].breeding.id)).toBe(true);
    }

    // Simulate restoring sample data years later when old dates would otherwise have become stale/past
    const futureRestoreDate = '2029-07-04';
    const restoredLater = buildFullPredefinedSampleSnapshot(undefined, futureRestoreDate);
    for (const profile of restoredLater.speciesProfiles) {
      const dueAlert = evaluateSpeciesDueTasksAlert(restoredLater.tasks, profile.name, {
        todayIso: futureRestoreDate,
      });
      expect(dueAlert.shouldShow).toBe(true);
      expect(dueAlert.overdueCount).toBeGreaterThanOrEqual(1);

      const arrivalAlert = evaluateSpeciesArrivingBabiesAlert(restoredLater.breedings, profile, {
        todayIso: futureRestoreDate,
      });
      expect(arrivalAlert.shouldShow).toBe(true);
      expect(arrivalAlert.items[0].daysUntilDue).toBeGreaterThanOrEqual(0);
      expect(arrivalAlert.items[0].daysUntilDue).toBeLessThanOrEqual(arrivalAlert.windowDays);
    }

    // Custom species sample data also carries both dynamic alerts
    const customBundle = buildSampleDataForSpecies('Quail', undefined, futureRestoreDate)!;
    const customDue = evaluateSpeciesDueTasksAlert(customBundle.tasks, 'Quail', {
      todayIso: futureRestoreDate,
    });
    const customArrival = evaluateSpeciesArrivingBabiesAlert(
      customBundle.breedings,
      customBundle.speciesProfile,
      { todayIso: futureRestoreDate }
    );
    expect(customDue.shouldShow).toBe(true);
    expect(customDue.overdueCount).toBeGreaterThanOrEqual(1);
    expect(customArrival.shouldShow).toBe(true);
    expect(customArrival.items.length).toBeGreaterThanOrEqual(1);
  });

  it('names the real controls in the born-litter sample note', () => {
    const bundle = buildSampleDataForSpecies('Rabbit')!;
    const born = bundle.breedings.find((b) => b.status === 'Born')!;
    expect(born.notes).toContain('Press Record births / counts');
    expect(born.notes).toContain('Add these kits to the herd');
    expect(born.notes).not.toContain('use Add kits to herd');
  });

  it('seeds a photo, a wool harvest, a fostered kit and a second growth line on the records that own them', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();

    // One photo per species, on a real seeded animal, as a raster the archive export can write.
    expect(snapshot.animalPhotos).toHaveLength(PREDEFINED_SPECIES_PRESETS.length);
    for (const photo of snapshot.animalPhotos) {
      const owner = snapshot.animals.find((a) => a.id === photo.animalId);
      expect(owner, `${photo.id} points at ${photo.animalId}`).toBeDefined();
      expect(owner!.species).toBe(photo.species);
      expect(photo.isPrimary).toBe(true);
      expect(photo.dataUrl.startsWith('data:image/png;base64,')).toBe(true);
      expect(isSampleTestingId(photo.id)).toBe(true);
    }

    // A fleece only where a fleece is real, clipped from an animal of that species.
    expect(snapshot.woolHarvests).toHaveLength(1);
    const wool = snapshot.woolHarvests![0];
    expect(wool.species).toBe('Alpaca');
    const fleeceOwner = snapshot.animals.find((a) => a.id === wool.animalId)!;
    expect(fleeceOwner.species).toBe('Alpaca');
    expect(wool.harvestDateIso > fleeceOwner.birthDateIso).toBe(true);
    expect(wool.primeWeightGrams).toBeGreaterThan(wool.gradeWeightGrams);
    expect(isSampleTestingId(wool.id)).toBe(true);

    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      const bundle = buildSampleDataForSpecies(preset.name)!;

      // The born litter records the one kit fostered out, so the count on the row is not a guess.
      const born = bundle.breedings.find((b) => b.status === 'Born')!;
      expect(born.fosteredCount).toBe(1);
      expect(born.notes).toContain('fostered');

      // A second growth line on the junior male, dated after his birth and in order.
      const jrMale = bundle.animals.find((a) => a.id.endsWith('-jr-male'))!;
      const weighIns = bundle.careLogs
        .filter((log) => log.animalId === jrMale.id)
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
      expect(weighIns).toHaveLength(2);
      expect(weighIns[0].dateIso > jrMale.birthDateIso).toBe(true);
      expect(weighIns[1].dateIso > weighIns[0].dateIso).toBe(true);
      expect(weighIns[1].weightGrams).toBe(jrMale.weightGrams);
    }

    // Feed rows follow the module switch, and the purge clears them like the rest of the set.
    expect(snapshot.feedBatches).toHaveLength(0);
    expect(snapshot.feedAllocations).toHaveLength(0);
    const withFeed = buildFullPredefinedSampleSnapshot(undefined, undefined, { includeFeed: true });
    expect(withFeed.feedBatches).toHaveLength(PREDEFINED_SPECIES_PRESETS.length);
    expect(withFeed.feedAllocations).toHaveLength(PREDEFINED_SPECIES_PRESETS.length);
    expect(isSampleTestingId(withFeed.feedBatches[0].id)).toBe(true);
    const purgedFeed = purgeSpeciesTestingDataPure(withFeed, 'Rabbit');
    expect(purgedFeed.nextSnapshot.feedBatches.some((f) => f.species === 'Rabbit')).toBe(false);
    expect(purgedFeed.nextSnapshot.feedAllocations.some((a) => a.species === 'Rabbit')).toBe(false);

    // Shelving the set takes the photo and the fleece with it, so a re-import starts clean.
    const purged = purgeSpeciesTestingDataPure(snapshot, 'Alpaca');
    expect(purged.nextSnapshot.animalPhotos.some((p) => p.species === 'Alpaca')).toBe(false);
    expect(purged.nextSnapshot.woolHarvests).toEqual([]);
  });
});

/**
 * A breeder reads the set as a real herd, so the dates have to survive arithmetic: a dam cannot be
 * bred before her first heat, a judged show cannot sit in the future, and a weight check titled
 * "6-Week" cannot be dated in week seven. These checks fail on a contradiction, not on style.
 */
describe('sampleData breeder-truth checks', () => {
  /** Age a breeder would accept at first conception, in days. Stated here independently of the seeder. */
  const FIRST_BREEDING_DAYS: Record<string, number> = {
    Rabbit: 150,
    Goat: 210,
    Sheep: 210,
    'Swine / Pig': 180,
    Cattle: 420,
    'Guinea Pig': 90,
    Chinchilla: 210,
    Ferret: 240,
    Alpaca: 640,
    Dog: 365,
    Cat: 300,
  };
  const daySpan = (fromIso: string, toIso: string) =>
    Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86400000);

  it('never breeds a dam or sire before the species first-breeding age, on any litter', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const byId = new Map(snapshot.animals.map((a) => [a.id, a]));
    expect(snapshot.breedings.length).toBeGreaterThan(0);

    for (const breeding of snapshot.breedings) {
      const minimum = FIRST_BREEDING_DAYS[breeding.species];
      expect(minimum, `no first-breeding age for ${breeding.species}`).toBeDefined();
      const dam = byId.get(breeding.damId)!;
      const sire = byId.get(breeding.sireId)!;
      expect(daySpan(dam.birthDateIso, breeding.bredDateIso)).toBeGreaterThanOrEqual(minimum);
      expect(daySpan(sire.birthDateIso, breeding.bredDateIso)).toBeGreaterThanOrEqual(minimum);
      // The due window is the bred date plus this species' own gestation, and the litter is not
      // claimed to arrive before it was conceived or after today.
      const profile = snapshot.speciesProfiles.find((p) => p.name === breeding.species)!;
      expect(breeding.expectedDueDateIso).toBe(
        addDays(breeding.bredDateIso, profile.gestationDays!)
      );
      if (breeding.actualBirthDateIso) {
        expect(breeding.actualBirthDateIso >= breeding.bredDateIso).toBe(true);
        expect(breeding.actualBirthDateIso <= todayDateIso()).toBe(true);
      }
    }
  });

  it('dates every judged result on a show that has already happened, and enters only real animals', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const today = todayDateIso();
    const animalIds = new Set(snapshot.animals.map((a) => a.id));
    const withResults = snapshot.shows.filter((s) => (s.results?.length ?? 0) > 0);
    const upcoming = snapshot.shows.filter((s) => (s.results?.length ?? 0) === 0);

    expect(withResults.length).toBe(PREDEFINED_SPECIES_PRESETS.length);
    expect(upcoming.length).toBe(PREDEFINED_SPECIES_PRESETS.length);
    for (const show of [...withResults, ...upcoming]) {
      expect(show.entryDeadlineIso <= show.eventDateIso).toBe(true);
      for (const id of show.enteredAnimalIds) expect(animalIds.has(id)).toBe(true);
      for (const result of show.results ?? []) expect(show.enteredAnimalIds).toContain(result.animalId);
    }
    // The results belong to a show in the past; the entries belong to one still to come. One row
    // cannot honestly be both.
    for (const show of withResults) expect(show.eventDateIso < today).toBe(true);
    for (const show of upcoming) expect(show.eventDateIso > today).toBe(true);
  });

  it('keeps care-log titles, feed amounts and litter counts arithmetically true', () => {
    const snapshot = buildFullPredefinedSampleSnapshot(undefined, undefined, { includeFeed: true });
    const byId = new Map(snapshot.animals.map((a) => [a.id, a]));

    for (const log of snapshot.careLogs) {
      const animal = byId.get(log.animalId)!;
      const ageAtLog = daySpan(animal.birthDateIso, log.dateIso);
      expect(ageAtLog).toBeGreaterThan(0);
      const weeks = /(\d+)-Week/.exec(log.title);
      if (weeks) expect(Math.abs(ageAtLog - Number(weeks[1]) * 7)).toBeLessThanOrEqual(3);
    }

    const cageById = new Map(snapshot.cages.map((c) => [c.id, c]));
    for (const batch of snapshot.feedBatches) {
      const allocated = snapshot.feedAllocations
        .filter((a) => a.feedBatchId === batch.id)
        .reduce((total, a) => total + a.quantity, 0);
      expect(allocated).toBeLessThanOrEqual(batch.totalQuantity);
      expect(batch.totalQuantity - allocated).toBeCloseTo(batch.remainingQuantity, 3);
      expect(batch.manufactureDateIso <= batch.purchaseDateIso).toBe(true);
    }
    for (const allocation of snapshot.feedAllocations) {
      const cage = cageById.get(allocation.targetId);
      expect(cage, `feed allocation points at a missing pen`).toBeDefined();
      const holder = snapshot.animals.find((a) => a.cageLocation === cage!.label);
      expect(holder?.status, 'feed goes to a pen with no active animal').toBe('Active');
    }

    // A litter may hold more kits than the herd has rows, but then the note has to say where they
    // went: an unexplained gap is the difference between a herd and a lost record.
    const bredLitters = snapshot.breedings.filter((b) => b.offspringCreated);
    expect(bredLitters.length).toBeGreaterThan(0);
    for (const litter of bredLitters) {
      const rows = snapshot.animals.filter(
        (a) => a.sireId === litter.sireId && a.damId === litter.damId && a.birthDateIso === litter.actualBirthDateIso
      );
      if (rows.length !== litter.weanedCount) {
        expect(litter.notes.toLowerCase()).toContain('pet homes');
      }
    }
  });
});

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
