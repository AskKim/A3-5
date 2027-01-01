/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the sample herd's species profile, family tree, animals and cages for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * First half of the sample herd builder, split out of `buildSampleDataForSpecies.ts`: profile and
 * seed spec setup, the age ladder, animals, cages, and archived ancestors.
 */

import { parseGenotypeString } from '../geneticsEngine';
import {
  addDaysIso,
  Animal,
  CageLocation,
  buildSampleSpeciesMemo,
  isSameSpecies,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  resolveSpeciesProfile,
  SpeciesProfile,
  todayDateIso,
} from '../models';
import { SLUG_NON_ALNUM_PATTERN } from '../inputSanitization';
import { SECOND_BREED_BY_SPECIES, SPECIES_SEED_SPECS, seedId } from './seedSpecs';
import type { SeedFamilySpec } from './seedSpecs';
import { attachSampleAncestors } from './sampleAncestors';
import type { SampleAncestorDeps, SampleAnimalParams } from './sampleAncestors';

export interface SampleSpeciesHerd {
  ts: string;
  today: string;
  speciesProfile: SpeciesProfile;
  spec: SeedFamilySpec;
  codePrefix: string;
  secondBreed: string;
  slug: string;
  gestationDays: number;
  sireId: string;
  damId: string;
  jrFemaleId: string;
  jrMaleId: string;
  altSireId: string;
  crossFemaleId: string;
  animals: Animal[];
  cages: CageLocation[];
}

export function buildSampleSpeciesHerd(
  speciesName: string,
  speciesProfileOverride?: SpeciesProfile,
  referenceTodayIso?: string
): SampleSpeciesHerd {
  const ts = nowIsoUtc();
  const today = referenceTodayIso || todayDateIso();
  const matchedSpec = SPECIES_SEED_SPECS.find((s) => isSameSpecies(s.species, speciesName));
  const matchedPreset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, speciesName));
  const speciesSlug = speciesName.trim().toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
  const secondBreed =
    SECOND_BREED_BY_SPECIES[speciesSlug] ??
    matchedPreset?.exampleBreeds.find((breed) => !isSameSpecies(breed, matchedSpec?.breed ?? '')) ??
    `Heritage ${speciesName.trim()} Cross`;

  const speciesProfile: SpeciesProfile = speciesProfileOverride
    ? { ...speciesProfileOverride, updatedAt: ts }
    : matchedPreset
    ? { ...matchedPreset, createdAt: ts, updatedAt: ts }
    : resolveSpeciesProfile(speciesName, []);

  // The Memo Pad is an active screen. A short sample memo means it opens with something real to
  // read instead of a blank pad, and the text is plainly a sample note, not a claim about the herd.
  // `buildSampleSpeciesMemo` is shared with `hasNonTestingWorkspaceData`, which must not read this
  // seeded memo as the keeper's own data.
  speciesProfile.memoText = buildSampleSpeciesMemo(speciesProfile.name);
  speciesProfile.memoUpdatedAt = ts;

  const codePrefix = (speciesProfile.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3) || 'SP').toUpperCase();
  const spec: SeedFamilySpec = matchedSpec ?? {
    species: speciesProfile.name,
    breed: speciesProfile.exampleBreeds[0] || `Heritage ${speciesProfile.name}`,
    varietyA: 'Chestnut',
    varietyB: 'Black',
    tagPrefix: codePrefix,
    breederName: 'Heritage',
    cagePrefix: `Pen ${codePrefix}`,
    avgAdultGrams: 5400,
    juniorGrams: 2200,
    firstBreedingDays: Math.max(150, Math.round((speciesProfile.gestationDays || 31) * 1.8)),
    names: {
      pgs: `Foundation ${speciesProfile.maleLabel} Atlas`,
      pgd: `Foundation ${speciesProfile.femaleLabel} Willow`,
      mgs: `Outcross ${speciesProfile.maleLabel} Rowan`,
      mgd: `Outcross ${speciesProfile.femaleLabel} Clover`,
      sire: `Herd ${speciesProfile.maleLabel} Cedar`,
      dam: `Herd ${speciesProfile.femaleLabel} Meadow`,
      juniorFemale: `Keeper ${speciesProfile.offspringLabel} Hazel`,
      juniorMale: `Prospect ${speciesProfile.offspringLabel} Birch`,
    },
    showTitle: `${speciesProfile.name} Specialty Club Show`,
    showLocation: 'County Fairgrounds',
    sanctionBody: 'Specialty Club',
    shareGrandsireForLinebreeding: false,
  };

  const secondBreedVariety = spec.secondBreedVariety ?? spec.varietyB;
  const slug = spec.species.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');

  // Age ladder. Every mating in the set must be one a breeder would accept: a dam bred before her
  // first heat, or a cria calving at 70 days old, is a false record even when the dates add up.
  // The ages are derived from the species' own first-breeding age and gestation, so a 6-generation
  // alpaca pedigree is decades old while a rabbit one is a few years — which is how the two species
  // really read. `generationDays` is the least time between a parent's birth and its offspring's.
  const gestationDays = speciesProfile.gestationDays || 31;
  const generationDays = spec.firstBreedingDays + gestationDays;
  const jrDaysOld = 95; // the weaned litter behind the two juniors
  const crossLitterDaysOld = 88; // the crossbred pair's own litter
  const linebredDaysOld = 80; // the linebred prospect
  const damDaysOld = generationDays + jrDaysOld + 25;
  const crossFemaleDaysOld = generationDays + crossLitterDaysOld + 40;
  const linebredDamDaysOld = generationDays + linebredDaysOld + 40;
  const sireDaysOld = Math.max(damDaysOld, crossFemaleDaysOld + generationDays) + 20;
  const altDamDaysOld = Math.max(crossFemaleDaysOld, linebredDamDaysOld) + generationDays + 20;
  const altSireDaysOld = altDamDaysOld + 20;
  // Her own parents must have been old enough to conceive her: 60 days of margin, then a 40-day gap
  // between the pair so the sire and dam of one litter are not the same age to the day.
  const pgsDaysOld = sireDaysOld + generationDays + 60;
  const pgdDaysOld = pgsDaysOld - 40;
  const mgsDaysOld = damDaysOld + generationDays + 60;
  const mgdDaysOld = mgsDaysOld - 40;
  const altFoundationDaysOld = altSireDaysOld + generationDays + 60;

  const pgsId = seedId(slug, 'pgs');
  const pgdId = seedId(slug, 'pgd');
  const mgsId = spec.shareGrandsireForLinebreeding ? pgsId : seedId(slug, 'mgs');
  const mgdId = seedId(slug, 'mgd');
  const sireId = seedId(slug, 'sire');
  const damId = seedId(slug, 'dam');
  const jrFemaleId = seedId(slug, 'jr-female');
  const jrMaleId = seedId(slug, 'jr-male');

  const makeAnimal = (params: SampleAnimalParams): Animal => {
    const genoRaw = params.genoRaw || '';
    return {
      id: params.id,
      tattoo: `${spec.tagPrefix}-${params.idx}`,
      name: params.name.trim(),
      species: spec.species,
      breed: params.breed || spec.breed,
      variety: params.variety,
      sex: params.sex,
      status: params.status,
      archived: Boolean(params.archived),
      birthDateIso: addDaysIso(today, -params.daysOld),
      weightGrams: params.weightGrams,
      genotype: parseGenotypeString(genoRaw, spec.species),
      genotypeRaw: genoRaw,
      registrationNumber: params.regSuffix ? `REG-${spec.tagPrefix}-${params.regSuffix}` : '',
      grandChampionNumber: params.legs >= 3 ? `GC-${spec.tagPrefix}-${params.idx}` : '',
      legsCount: params.legs,
      cageLocation: params.cage,
      breederName: spec.breederName.trim(),
      ownerName: 'My Workspace',
      sireId: params.sireId || '',
      damId: params.damId || '',
      notes: params.notes,
      createdAt: ts,
      updatedAt: ts,
    };
  };

  const animals: Animal[] = [
    makeAnimal({
      id: pgsId,
      idx: '101',
      name: spec.names.pgs,
      sex: 'Male',
      status: 'Retired',
      archived: true,
      daysOld: pgsDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.02),
      variety: spec.varietyA,
      genoRaw: spec.genoPgs,
      cage: `${spec.cagePrefix}-01`,
      legs: 4,
      regSuffix: '8810',
      notes: `Foundation ${speciesProfile.maleLabel.toLowerCase()} known for deep type, strong bone, and calm temperament.`,
    }),
    makeAnimal({
      id: pgdId,
      idx: '102',
      name: spec.names.pgd,
      sex: 'Female',
      status: 'Retired',
      archived: true,
      daysOld: pgdDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.04),
      variety: spec.varietyA,
      genoRaw: spec.genoPgd,
      cage: `${spec.cagePrefix}-02`,
      legs: 3,
      regSuffix: '8814',
      notes: `Consistent maternal line with strong nursing instincts and even litter weights.`,
    }),
  ];

  if (!spec.shareGrandsireForLinebreeding) {
    animals.push(
      makeAnimal({
        id: mgsId,
        idx: '103',
        name: spec.names.mgs,
        sex: 'Male',
        status: 'Active',
        daysOld: mgsDaysOld,
        weightGrams: Math.round(spec.avgAdultGrams * 1.01),
        variety: spec.varietyB,
        genoRaw: spec.genoMgs,
        cage: `${spec.cagePrefix}-03`,
        legs: 2,
        regSuffix: '8902',
        notes: `Outcross maternal grandsire bringing vigor and topline balance.`,
      })
    );
  }

  animals.push(
    makeAnimal({
      id: mgdId,
      idx: '104',
      name: spec.names.mgd,
      sex: 'Female',
      status: 'Active',
      daysOld: mgdDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.03),
      variety: spec.varietyB,
      genoRaw: spec.genoMgd,
      cage: `${spec.cagePrefix}-04`,
      legs: 2,
      regSuffix: '8919',
      notes: `Reliable dam line with steady growth curve.`,
    }),
    makeAnimal({
      id: sireId,
      idx: '201',
      name: spec.names.sire,
      sex: 'Male',
      status: 'Active',
      daysOld: sireDaysOld,
      weightGrams: spec.avgAdultGrams,
      variety: spec.varietyA,
      genoRaw: spec.genoSire,
      sireId: pgsId,
      damId: pgdId,
      cage: `${spec.cagePrefix}-05`,
      legs: 3,
      regSuffix: '9201',
      notes: `Primary herd ${speciesProfile.maleLabel.toLowerCase()} with rich coat and balanced shoulders.`,
    }),
    makeAnimal({
      id: damId,
      idx: '202',
      name: spec.names.dam,
      sex: 'Female',
      status: 'Active',
      daysOld: damDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.05),
      variety: spec.varietyA,
      genoRaw: spec.genoDam,
      sireId: mgsId,
      damId: mgdId,
      cage: `${spec.cagePrefix}-06`,
      legs: 2,
      regSuffix: '9208',
      notes: `Attentive ${speciesProfile.femaleLabel.toLowerCase()} currently bred for upcoming ${speciesProfile.birthEventLabel.toLowerCase()}.`,
    }),
    makeAnimal({
      id: jrFemaleId,
      idx: '301',
      name: spec.names.juniorFemale,
      sex: 'Female',
      status: 'Junior',
      daysOld: 95,
      weightGrams: spec.juniorGrams,
      variety: spec.varietyA,
      genoRaw: spec.genoSubject,
      sireId: sireId,
      damId: damId,
      cage: `${spec.cagePrefix}-07`,
      legs: 1,
      regSuffix: '',
      notes: `Promising keeper ${speciesProfile.offspringLabel.toLowerCase()} retained for show string and replacement stock.`,
    }),
    makeAnimal({
      id: jrMaleId,
      idx: '302',
      name: spec.names.juniorMale,
      sex: 'Male',
      status: 'Junior',
      daysOld: 95,
      weightGrams: Math.round(spec.juniorGrams * 0.98),
      variety: spec.varietyB,
      genoRaw: spec.genoSubject,
      sireId: sireId,
      damId: damId,
      cage: `${spec.cagePrefix}-08`,
      legs: 0,
      regSuffix: '',
      notes: `Growing junior ${speciesProfile.maleLabel.toLowerCase()} prospect from previous litter.`,
    })
  );

  const cages: CageLocation[] = animals.map((a, idx) => ({
    id: seedId(slug, `cage-${idx + 1}`),
    species: spec.species,
    label: a.cageLocation,
    section: idx < 4 ? 'Foundation Row' : idx < 6 ? 'Breeding Row' : 'Grow-Out Row',
    capacity: idx >= 6 ? 2 : 1,
    notes: `Assigned to ${a.name} (${a.tattoo})`,
    createdAt: ts,
    updatedAt: ts,
  }));

  // Extend ancestral lineage with Retired/archived foundation animals so ~half of active
  // animals (jrFemale, jrMale, and sire) carry a complete 6-generation pedigree.
  const herdPrefixes = [
    'Oakridge',
    'Briarwood',
    'Suncrest',
    'Timberline',
    'Cloverdale',
    'Meadowlark',
    'Ironwood',
    'Redwood',
  ];
  const maleAncestorNames = [
    'Sovereign',
    'Cavalier',
    'Brigadier',
    'Vanguard',
    'Monarch',
    'Sterling',
    'Sentinel',
    'Marshal',
    'Ranger',
    'Noble',
    'Champion',
    'Warden',
    'Commodore',
    'Duke',
    'Major',
    'Baron',
  ];
  const femaleAncestorNames = [
    'Duchess',
    'Velvet',
    'Autumn',
    'Garnet',
    'Saffron',
    'Briar',
    'Celeste',
    'Dahlia',
    'Empress',
    'Magnolia',
    'Sorrel',
    'Camellia',
    'Heather',
    'Rosette',
    'Aurora',
    'Verbena',
  ];

  const animalById = new Map(animals.map((a) => [a.id, a]));
  const rabbitAncestorGeno = spec.genoPgs ? 'Aa Bb CC Dd ee ww' : '';

  const ancestorDeps: SampleAncestorDeps = {
    animals,
    animalById,
    makeAnimal,
    today,
    generationDays,
    slug,
    spec,
    herdPrefixes,
    maleAncestorNames,
    femaleAncestorNames,
    rabbitAncestorGeno,
  };

  attachSampleAncestors(ancestorDeps, { rootId: pgsId, branchKey: 'pgs', branchCode: 'P', depth: 5 });
  attachSampleAncestors(ancestorDeps, { rootId: pgdId, branchKey: 'pgd', branchCode: 'Q', depth: 5 });
  if (!spec.shareGrandsireForLinebreeding) {
    attachSampleAncestors(ancestorDeps, { rootId: mgsId, branchKey: 'mgs', branchCode: 'M', depth: 4 });
  }
  attachSampleAncestors(ancestorDeps, { rootId: mgdId, branchKey: 'mgd', branchCode: 'N', depth: 4 });

  // Second breed line, crossbred pair and a linebred pair. Together they give the sample herd
  // three breed groups, one animal whose pedigree repeats the same ancestors, and one animal bred
  // across two breeds — all without the owner editing a row. The second-breed foundations get five
  // generations of archived ancestors, so every added animal keeps a complete 6-generation pedigree.
  const crossBreed = `${spec.breed} × ${secondBreed}`;
  // A back-cross is not a first cross: the label keeps the pairing order in brackets, so
  // `B × (A × B)` cannot be read as the same `A × B` the crossbred doe already carries.
  const backCrossBreed = `${secondBreed} × (${spec.breed} × ${secondBreed})`;
  const crossGeno = slug === 'rabbit' ? 'Aa Bb CC Dd ee ww' : '';
  const altFoundationSireId = seedId(slug, 'alt-found-sire');
  const altFoundationDamId = seedId(slug, 'alt-found-dam');

  animals.push(
    makeAnimal({
      id: altFoundationSireId,
      idx: '401',
      name: `Foundation ${secondBreed} Atlas`,
      sex: 'Male',
      status: 'Retired',
      archived: true,
      daysOld: altFoundationDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.01),
      variety: secondBreedVariety,
      cage: '',
      legs: 2,
      regSuffix: '9401',
      breed: secondBreed,
      notes: `Archived foundation sire of the ${secondBreed} line.`,
    }),
    makeAnimal({
      id: altFoundationDamId,
      idx: '402',
      name: `Foundation ${secondBreed} Willow`,
      sex: 'Female',
      status: 'Retired',
      archived: true,
      daysOld: altFoundationDaysOld - 30,
      weightGrams: Math.round(spec.avgAdultGrams * 1.02),
      variety: secondBreedVariety,
      cage: '',
      legs: 2,
      regSuffix: '9402',
      breed: secondBreed,
      notes: `Archived foundation dam of the ${secondBreed} line.`,
    })
  );
  animalById.set(altFoundationSireId, animals[animals.length - 2]);
  animalById.set(altFoundationDamId, animals[animals.length - 1]);

  attachSampleAncestors(ancestorDeps, {
    rootId: altFoundationSireId,
    branchKey: 'alt-sire',
    branchCode: 'S',
    depth: 5,
  });
  attachSampleAncestors(ancestorDeps, {
    rootId: altFoundationDamId,
    branchKey: 'alt-dam',
    branchCode: 'T',
    depth: 5,
  });

  const altSireId = seedId(slug, 'alt-sire');
  const altDamId = seedId(slug, 'alt-dam');
  const crossFemaleId = seedId(slug, 'cross-female');
  const crossMaleId = seedId(slug, 'cross-male');
  const linebredDamId = seedId(slug, 'linebred-dam');
  const linebredProspectId = seedId(slug, 'linebred-prospect');

  animals.push(
    makeAnimal({
      id: altSireId,
      idx: '403',
      name: `${spec.breederName.trim()} Regent`,
      sex: 'Male',
      status: 'Active',
      daysOld: altSireDaysOld,
      weightGrams: spec.avgAdultGrams,
      variety: secondBreedVariety,
      cage: `${spec.cagePrefix}-09`,
      legs: 2,
      regSuffix: '9410',
      breed: secondBreed,
      sireId: altFoundationSireId,
      damId: altFoundationDamId,
      notes: `Herd sire of the ${secondBreed} line; throws strong topline and steady growth.`,
    }),
    makeAnimal({
      id: altDamId,
      idx: '404',
      name: `${spec.breederName.trim()} Tansy`,
      sex: 'Female',
      status: 'Active',
      daysOld: altDamDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 1.03),
      variety: secondBreedVariety,
      cage: `${spec.cagePrefix}-10`,
      legs: 1,
      regSuffix: '9411',
      breed: secondBreed,
      sireId: altFoundationSireId,
      damId: altFoundationDamId,
      notes: `Herd dam of the ${secondBreed} line and full sister to ${spec.breederName.trim()} Regent.`,
    }),
    makeAnimal({
      id: crossFemaleId,
      idx: '405',
      name: `${spec.breederName.trim()} Ember Cross`,
      sex: 'Female',
      status: 'Active',
      daysOld: crossFemaleDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 0.98),
      variety: spec.varietyA,
      genoRaw: crossGeno,
      cage: `${spec.cagePrefix}-11`,
      legs: 1,
      regSuffix: '9418',
      breed: crossBreed,
      sireId,
      damId: altDamId,
      notes: `First-generation cross of ${spec.breed} and ${secondBreed}; tests the crossbred breed view and its genotype record.`,
    }),
    makeAnimal({
      id: crossMaleId,
      idx: '406',
      name: `${spec.breederName.trim()} Cinder Cross`,
      sex: 'Male',
      status: 'Junior',
      daysOld: 88,
      weightGrams: Math.round(spec.juniorGrams * 1.02),
      variety: secondBreedVariety,
      genoRaw: crossGeno,
      cage: `${spec.cagePrefix}-12`,
      legs: 0,
      regSuffix: '',
      // He is a back-cross, not a first cross: his sire is pure second breed and his dam is the
      // `A × B` cross, so naming him `A × B` would overstate his first-breed share.
      breed: backCrossBreed,
      sireId: altSireId,
      damId: crossFemaleId,
      notes: `Second-generation cross (back to ${secondBreed}) grown out from the crossbred litter.`,
    }),
    makeAnimal({
      id: linebredDamId,
      idx: '407',
      name: `${spec.breederName.trim()} Ivy`,
      sex: 'Female',
      status: 'Active',
      daysOld: linebredDamDaysOld,
      weightGrams: Math.round(spec.avgAdultGrams * 0.99),
      variety: secondBreedVariety,
      cage: `${spec.cagePrefix}-13`,
      legs: 1,
      regSuffix: '9426',
      breed: secondBreed,
      sireId: altSireId,
      damId: altDamId,
      notes: `Linebred ${secondBreed} dam from a full-sibling pairing; her two grandparents repeat.`,
    }),
    makeAnimal({
      id: linebredProspectId,
      idx: '408',
      name: `${spec.breederName.trim()} Onyx`,
      sex: 'Male',
      status: 'Junior',
      daysOld: 80,
      weightGrams: Math.round(spec.juniorGrams * 0.96),
      variety: secondBreedVariety,
      genoRaw: crossGeno,
      cage: `${spec.cagePrefix}-14`,
      legs: 0,
      regSuffix: '',
      breed: secondBreed,
      sireId: altSireId,
      damId: linebredDamId,
      notes: 'Linebred prospect: his sire is also his maternal grandsire, so an ancestor appears twice.',
    })
  );

  const extraAnimalIds = [
    altSireId,
    altDamId,
    crossFemaleId,
    crossMaleId,
    linebredDamId,
    linebredProspectId,
  ];
  extraAnimalIds.forEach((id, offset) => {
    // `animalById` was built before these six were pushed, so it cannot see them: read the herd list
    // instead, or every second-breed, crossbred and linebred animal keeps a pen it never gets.
    const animal = animals.find((a) => a.id === id);
    if (!animal) return;
    cages.push({
      id: seedId(slug, `cage-extra-${offset + 1}`),
      species: spec.species,
      label: animal.cageLocation,
      section: offset < 2 ? 'Second Breed Row' : offset < 4 ? 'Crossbred Row' : 'Linebred Row',
      capacity: offset >= 4 ? 2 : 1,
      notes: `Assigned to ${animal.name} (${animal.tattoo})`,
      createdAt: ts,
      updatedAt: ts,
    });
  });

  return {
    ts,
    today,
    speciesProfile,
    spec,
    codePrefix,
    secondBreed,
    slug,
    gestationDays,
    sireId,
    damId,
    jrFemaleId,
    jrMaleId,
    altSireId,
    crossFemaleId,
    animals,
    cages,
  };
}
