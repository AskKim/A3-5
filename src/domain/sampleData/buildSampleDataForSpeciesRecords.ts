/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the sample herd's breedings, chores, care logs, shows, feed, photo and fleece for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Second half of the sample herd builder, split out of `buildSampleDataForSpecies.ts`: litters,
 * tasks, logs, shows, feed rows, photo and wool records.
 */

import {
  addDaysIso,
  AnimalPhoto,
  BreedingRecord,
  CareLog,
  FeedAllocation,
  FeedBatch,
  ShowEvent,
  WoolHarvest,
  WorkspaceTask,
} from '../models';
import { calculatePairingCoi } from '../pedigreeCalculator';
import { generateCascadedTasksForBreeding } from '../taskMaster';
import { seedId } from './seedSpecs';
import {
  SAMPLE_PHOTO_BYTES,
  SAMPLE_PHOTO_DATA_URL,
  SAMPLE_PHOTO_HEIGHT,
  SAMPLE_PHOTO_WIDTH,
} from './samplePhoto';
import type { SpeciesSeedBundle } from './sampleAncestors';
import type { SampleSpeciesHerd } from './buildSampleDataForSpeciesHerd';

export function buildSampleSpeciesRecords(ctx: SampleSpeciesHerd): SpeciesSeedBundle {
  const {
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
  } = ctx;

  const herdMap = new Map(animals.map((a) => [a.id, a]));
  const sire = herdMap.get(sireId);
  const dam = herdMap.get(damId);
  if (!sire || !dam) {
    throw new Error('Sample data is missing the active breeding parents.');
  }
  const projectedCoi = calculatePairingCoi(sire.id, dam.id, herdMap).coiPercent;

  // Set bred date so expected due date lands within the arriving-babies alert window
  // (e.g. 2 days from today) whenever sample data is built or restored.
  const arrivalLeadDays = Math.min(2, Math.max(0, speciesProfile.gestationDays - 1));
  const bredDaysAgo = Math.max(1, speciesProfile.gestationDays - arrivalLeadDays);
  const bredDateIso = addDaysIso(today, -bredDaysAgo);
  const expectedDueDateIso = addDaysIso(bredDateIso, speciesProfile.gestationDays);

  const activeBreeding: BreedingRecord = {
    id: seedId(slug, 'breeding-active'),
    species: spec.species,
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso,
    expectedDueDateIso,
    actualBirthDateIso: '',
    projectedCoiPercent: Math.round(projectedCoi * 100) / 100,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: `Repeat pairing of ${sire.tattoo} × ${dam.tattoo} following strong prior ${speciesProfile.offspringLabel.toLowerCase()} litter.`,
    createdAt: ts,
    updatedAt: ts,
  };

  // One finished litter behind the two 95-day-old juniors, and one Born litter with no animal rows
  // yet. The second is the row that proves "add offspring from litter" on real sample data; its
  // weigh-ins give the growth views a litter with milestones to chart.
  const completedLitterBornIso = addDaysIso(today, -95);
  const completedLitter: BreedingRecord = {
    id: seedId(slug, 'litter-completed'),
    species: spec.species,
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso: addDaysIso(completedLitterBornIso, -speciesProfile.gestationDays),
    expectedDueDateIso: completedLitterBornIso,
    actualBirthDateIso: completedLitterBornIso,
    projectedCoiPercent: activeBreeding.projectedCoiPercent,
    liveCount: 6,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 5,
    offspringCreated: true,
    status: 'Weaned',
    litterWeightMilestones: [
      {
        id: seedId(slug, 'litter-completed-w21'),
        ageDays: 21,
        dateIso: addDaysIso(completedLitterBornIso, 21),
        label: '21-Day Weigh-In',
        liveCount: 6,
        totalWeightGrams: Math.round(spec.juniorGrams * 0.64),
        avgWeightGrams: Math.round((spec.juniorGrams * 0.64) / 6),
        notes: 'Even litter; all six still nursing well.',
      },
    ],
    // Six live, five weaned, two keepers in the herd: the note names the other three, so the litter
    // count and the herd rows do not read as a lost record.
    notes: `Completed litter behind ${spec.names.juniorFemale} and ${spec.names.juniorMale}; one of six was lost before weaning and three weaned kits went to pet homes, so the herd holds the two keepers.`,
    createdAt: ts,
    updatedAt: ts,
  };

  const bornLitterBirthIso = addDaysIso(today, -12);
  const bornSire = herdMap.get(altSireId);
  const bornDam = herdMap.get(crossFemaleId);
  if (!bornSire || !bornDam) {
    throw new Error('Sample data is missing the born-litter parents.');
  }
  const bornLitter: BreedingRecord = {
    id: seedId(slug, 'litter-born'),
    species: spec.species,
    sireId: bornSire.id,
    damId: bornDam.id,
    sireName: bornSire.name,
    damName: bornDam.name,
    bredDateIso: addDaysIso(bornLitterBirthIso, -speciesProfile.gestationDays),
    expectedDueDateIso: bornLitterBirthIso,
    actualBirthDateIso: bornLitterBirthIso,
    projectedCoiPercent: Math.round(calculatePairingCoi(altSireId, crossFemaleId, herdMap).coiPercent * 100) / 100,
    liveCount: 5,
    stillbornCount: 1,
    fosteredCount: 1,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Born',
    litterWeightMilestones: [
      {
        id: seedId(slug, 'litter-born-w7'),
        ageDays: 7,
        dateIso: addDaysIso(bornLitterBirthIso, 7),
        label: '7-Day Weigh-In',
        liveCount: 5,
        totalWeightGrams: Math.round(spec.juniorGrams * 0.15),
        avgWeightGrams: Math.round((spec.juniorGrams * 0.15) / 5),
        notes: 'Five live kits weighed together.',
      },
      {
        id: seedId(slug, 'litter-born-w10'),
        ageDays: 10,
        dateIso: addDaysIso(bornLitterBirthIso, 10),
        label: '10-Day Weigh-In',
        liveCount: 5,
        totalWeightGrams: Math.round(spec.juniorGrams * 0.3),
        avgWeightGrams: Math.round((spec.juniorGrams * 0.3) / 5),
        notes: 'Eyes open; kits starting to sample feed.',
      },
    ],
    notes:
      'Born litter with no animal rows yet — one live kit was fostered onto a co-op dam. Press Record births / counts and tick Add these kits to the herd to test that flow.',
    createdAt: ts,
    updatedAt: ts,
  };

  const cascadedTasks = generateCascadedTasksForBreeding(activeBreeding, speciesProfile).map(
    (task, idx) => ({
      ...task,
      id: seedId(slug, `task-${idx + 1}`),
      completed: task.dueDateIso < today,
    })
  );

  const overdueTask: WorkspaceTask = {
    id: seedId(slug, 'task-overdue'),
    species: spec.species,
    title: `Pre-${speciesProfile.birthEventLabel} Health & Bedding Check: ${dam.name}`,
    category: 'Health',
    priority: 'High',
    dueDateIso: addDaysIso(today, -2),
    linkedAnimalId: dam.id,
    linkedAnimalName: dam.name,
    linkedBreedingId: activeBreeding.id,
    completed: false,
    createdAt: ts,
    updatedAt: ts,
  };

  const tasks: WorkspaceTask[] = [overdueTask, ...cascadedTasks];

  const careLogs: CareLog[] = [
    {
      id: seedId(slug, 'care-1'),
      species: spec.species,
      animalId: jrFemaleId,
      // Six weeks (42 days) after a birth 95 days ago: the title and the date agree.
      dateIso: addDaysIso(today, -53),
      type: 'Weight Check',
      title: '6-Week Weaning Weight',
      weightGrams: Math.round(spec.juniorGrams * 0.62),
      showLegEarned: false,
      notes: 'Clean transition onto grower ration.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-2'),
      species: spec.species,
      animalId: jrFemaleId,
      // Ten weeks (70 days) old.
      dateIso: addDaysIso(today, -25),
      type: 'Weight Check',
      title: '10-Week Growth Check',
      weightGrams: Math.round(spec.juniorGrams * 0.84),
      showLegEarned: false,
      notes: 'Steady topline and rich coat development.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-3'),
      species: spec.species,
      animalId: jrFemaleId,
      dateIso: addDaysIso(today, -3),
      type: 'Weight Check',
      title: 'Current Cage-Side Weight',
      weightGrams: spec.juniorGrams,
      showLegEarned: true,
      notes: 'Earned Best Junior Variety leg at club table show.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-4'),
      species: spec.species,
      animalId: crossFemaleId,
      dateIso: addDaysIso(today, -14),
      type: 'Weight Check',
      title: 'Crossbred Doe Weight Check',
      weightGrams: Math.round(spec.avgAdultGrams * 0.97),
      showLegEarned: false,
      notes: `First-generation ${spec.breed} × ${secondBreed} doe; growth track starts here.`,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-5'),
      species: spec.species,
      animalId: jrMaleId,
      dateIso: addDaysIso(today, -60),
      type: 'Weight Check',
      title: '5-Week Weaning Weight',
      weightGrams: Math.round(spec.juniorGrams * 0.58),
      showLegEarned: false,
      notes: 'Weaned early onto the same grower ration as his sister.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      // The breeding dam and sire carry adult weigh-ins, so their animal pages show a weight
      // history and not an empty journal. The weight equals the stored weight on the row.
      id: seedId(slug, 'care-7'),
      species: spec.species,
      animalId: damId,
      dateIso: addDaysIso(today, -7),
      type: 'Weight Check',
      title: 'Adult Weight at Rebreed Check',
      weightGrams: Math.round(spec.avgAdultGrams * 1.05),
      showLegEarned: false,
      notes: 'Condition good ahead of the due date; weight held through gestation.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-8'),
      species: spec.species,
      animalId: sireId,
      dateIso: addDaysIso(today, -19),
      type: 'Weight Check',
      title: 'Pre-Show Weight Check',
      weightGrams: spec.avgAdultGrams,
      showLegEarned: false,
      notes: 'Weighed before the last show of the season.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'care-6'),
      species: spec.species,
      animalId: jrMaleId,
      dateIso: addDaysIso(today, -8),
      type: 'Weight Check',
      title: 'Current Cage-Side Weight',
      weightGrams: Math.round(spec.juniorGrams * 0.98),
      showLegEarned: false,
      notes: 'Holding steady and a hair behind his sister; a second growth line for the chart.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // Two shows, because one row cannot be both an entered show and a judged one. The past show
  // carries results against its own date (the legs the herd holds), and the upcoming show carries
  // entries with no placements yet. The judge is named after the sanctioning body, not ARBA for
  // every species.
  const shows: ShowEvent[] = [
    {
      id: seedId(slug, 'show-results'),
      species: spec.species,
      name: spec.showTitle,
      location: spec.showLocation,
      sanctioningBody: spec.sanctionBody,
      eventDateIso: addDaysIso(today, -21),
      entryDeadlineIso: addDaysIso(today, -35),
      enteredAnimalIds: [sireId, crossFemaleId],
      results: [
        {
          animalId: sireId,
          classPlacement: '1st',
          awards: ['BOB', 'BOV'],
          judgeName: `Sample ${spec.sanctionBody} Judge`,
          judgeNotes: 'Best of breed on type and shoulder.',
          legsEarned: 1,
          eLegAttachments: [],
        },
        {
          animalId: crossFemaleId,
          classPlacement: '2nd',
          awards: ['BOSV'],
          judgeName: `Sample ${spec.sanctionBody} Judge`,
          judgeNotes: 'Best opposite variety on coat and topline.',
          legsEarned: 1,
          eLegAttachments: [],
        },
      ],
      notes: 'Ribbons and the judge\'s sheet are filed in the show binder.',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: seedId(slug, 'show-upcoming'),
      species: spec.species,
      name: spec.showTitle,
      location: spec.showLocation,
      sanctioningBody: spec.sanctionBody,
      eventDateIso: addDaysIso(today, 18),
      entryDeadlineIso: addDaysIso(today, 10),
      enteredAnimalIds: [sireId, jrFemaleId, crossFemaleId],
      results: [],
      notes: 'Entry filed; confirm tattoo legibility and travel carriers before the deadline.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const feedBatchId = seedId(slug, 'feed-1');
  const feedBatches: FeedBatch[] = [
    {
      id: feedBatchId,
      species: spec.species,
      brand: 'Purina Animal Nutrition',
      productName: `${spec.species} Complete Ration 16%`,
      lotNumber: `4291A-${codePrefix}01`,
      millCode: 'PLT-429',
      manufactureDateIso: addDaysIso(today, -18),
      purchaseDateIso: addDaysIso(today, -10),
      bagCount: 4,
      bagWeightValue: 50,
      bagWeightUnit: 'lbs',
      totalQuantity: 200,
      remainingQuantity: 150,
      lowStockThreshold: 50,
      totalCostCents: 9200,
      supplierName: 'Valley Farm & Feed Co-op',
      proteinPercent: 16,
      notes: 'Stored in airtight galvanized feed bin; sewn tag lot recorded.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const damCageRow = cages.find((c) => c.label === dam.cageLocation);
  const feedAllocations: FeedAllocation[] = [
    {
      id: seedId(slug, 'feed-alloc-1'),
      species: spec.species,
      feedBatchId,
      // The dam's pen, not the first pen in the list: the note names breeding stock, so the batch
      // must go where the breeding dam actually lives.
      targetType: 'cage',
      targetId: damCageRow?.id || cages[0]?.id || '',
      targetLabel: damCageRow?.label || `${spec.cagePrefix}-1`,
      dateIso: addDaysIso(today, -2),
      quantity: 50,
      unit: 'lbs',
      notes: 'Opened fresh bag for the breeding pen hopper.',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // One photo per species, on the retained junior female, so the animal gallery, herd cards and
  // the pedigree photo slot all have a picture to render. The file is a 96×128 PNG held inline as
  // a data URL: no binary ships in the repo, and archive export still finds a real raster to write.
  const animalPhotos: AnimalPhoto[] = [
    {
      id: seedId(slug, 'photo-1'),
      species: spec.species,
      animalId: jrFemaleId,
      isPrimary: true,
      sortOrder: 0,
      caption: `${spec.names.juniorFemale} — sample photo (placeholder image)`,
      originalFileName: `${slug}-sample-photo.png`,
      mimeType: 'image/png',
      width: SAMPLE_PHOTO_WIDTH,
      height: SAMPLE_PHOTO_HEIGHT,
      originalBytes: SAMPLE_PHOTO_BYTES,
      storedBytes: SAMPLE_PHOTO_BYTES,
      thumbnailDataUrl: SAMPLE_PHOTO_DATA_URL,
      dataUrl: SAMPLE_PHOTO_DATA_URL,
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // A clipped fleece on the herd dam for the one fiber species, dated inside the 90-day cycle so
  // the interval and prime/grade yield read as a real second clip of the season.
  const woolHarvests: WoolHarvest[] =
    slug === 'alpaca'
      ? [
          {
            id: seedId(slug, 'wool-1'),
            species: spec.species,
            animalId: damId,
            harvestDateIso: addDaysIso(today, -30),
            shearingIntervalDays: 90,
            primeWeightGrams: 1420,
            gradeWeightGrams: 310,
            harvestMethod: 'Shear',
            stapleLengthMm: 96,
            notes: 'Second 90-day clip of the season; blanket and skirt weighed separately.',
            createdAt: ts,
            updatedAt: ts,
          },
        ]
      : [];

  return {
    speciesProfile,
    animals,
    cages,
    breedings: [activeBreeding, completedLitter, bornLitter],
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    animalPhotos,
    woolHarvests,
  };
}
