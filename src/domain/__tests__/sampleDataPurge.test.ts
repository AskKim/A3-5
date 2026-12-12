/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These are the three "delete" buttons in the species settings — remove the
 * example data, remove my own records, or wipe the species entirely. Getting one wrong erases a
 * breeder's real animals or leaves the sample herd behind, so each test populates every kind of
 * record, purges, and checks exactly which rows survived.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `purgeSpeciesTestingDataPure`, `purgeSpeciesNonTestingDataPure` and `purgeAllSpeciesRecordsPure`
 * in `src/domain/sampleData.ts`. Every purge walks the same snapshot collections, so the fixture
 * gives each collection three rows — a seeded Rabbit row (`seed-…`), a live Rabbit row the owner
 * typed, and a seeded Goat row — then each purge is asserted on the ids that remain, the parent
 * links it clears, the show entries it filters, and the record counts it reports.
 */

import { describe, expect, it } from 'vitest';
import { countEditedSampleAnimals } from '../models';
import type {
  AnimalPhoto,
  AnimalReservation,
  ClientContact,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  ShowEvent,
  WaitlistEntry,
  WorkspaceSnapshot,
  WoolHarvest,
  YouthProjectBook,
} from '../models';
import {
  buildFullPredefinedSampleSnapshot,
  countAllSpeciesRecords,
  countSpeciesTestingRecords,
  isSampleTestingId,
  purgeAllSpeciesRecordsPure,
  purgeSpeciesNonTestingDataPure,
  purgeSpeciesTestingDataPure,
} from '../sampleData';

const TS = '2026-12-02T09:00:00.000Z';
const DAY = '2026-12-02';

/** One typed row of every snapshot collection, so no purge branch can hide behind an empty array. */
function populate(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  const seedRabbitAnimals = snapshot.animals.filter(
    (a) => a.species === 'Rabbit' && isSampleTestingId(a.id)
  );
  const [seedParentA, seedParentB] = seedRabbitAnimals;
  const seedAnimal = seedRabbitAnimals[0];
  const liveAnimal = {
    ...seedAnimal,
    id: 'live-rabbit-1',
    name: 'Live Rabbit One',
    sireId: seedParentA.id,
    damId: seedParentB.id,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const seedCage = snapshot.cages.find((c) => c.species === 'Rabbit')!;
  const seedBreeding = snapshot.breedings.find((b) => b.species === 'Rabbit')!;
  const seedTask = snapshot.tasks.find((t) => t.species === 'Rabbit')!;
  const seedCareLog = snapshot.careLogs.find((l) => l.species === 'Rabbit')!;
  const seedShow = snapshot.shows.find((s) => s.species === 'Rabbit')!;

  const photos: AnimalPhoto[] = [
    {
      id: 'seed-rabbit-photo',
      species: 'Rabbit',
      animalId: seedAnimal.id,
      isPrimary: false,
      sortOrder: 0,
      caption: 'Seed photo',
      originalFileName: 'seed.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 100,
      storedBytes: 80,
      thumbnailDataUrl: 'data:image/jpeg;base64,AA==',
      dataUrl: 'data:image/jpeg;base64,AA==',
      createdAt: TS,
      updatedAt: TS,
    },
    {
      id: 'live-rabbit-photo',
      species: 'Rabbit',
      animalId: liveAnimal.id,
      isPrimary: true,
      sortOrder: 1,
      caption: 'Live photo',
      originalFileName: 'live.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 100,
      storedBytes: 80,
      thumbnailDataUrl: 'data:image/jpeg;base64,AA==',
      dataUrl: 'data:image/jpeg;base64,AA==',
      createdAt: TS,
      updatedAt: TS,
    },
  ];

  const ledger = (id: string, species: string): LedgerEntry => ({
    id,
    species,
    dateIso: DAY,
    entryType: 'expense',
    category: 'feed',
    amountCents: 1000,
    title: 'Feed',
    vendorOrParty: 'Co-op',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const processing = (id: string, species: string): ProcessingLog => ({
    id,
    species,
    title: 'Processing',
    scheduledDateIso: DAY,
    harvestDateIso: '',
    status: 'Scheduled',
    animalCount: 1,
    liveWeightGrams: 1000,
    dressedWeightGrams: 500,
    peltCount: 1,
    peltGrade: '',
    peltColorNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const youth = (id: string, species: string): YouthProjectBook => ({
    id,
    species,
    organization: '4-H',
    projectTitle: 'Project',
    memberName: 'Member',
    clubOrChapter: 'Club',
    leaderOrAdvisor: 'Leader',
    projectYear: '2026',
    startDateIso: DAY,
    endDateIso: '',
    status: 'Active',
    linkedAnimalIds: [],
    linkedBreedingIds: [],
    startingInventoryValueCents: 0,
    endingInventoryValueCents: 0,
    feedLogs: [],
    goalsAndReflection: '',
    showAndCommunityNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const client = (id: string, species: string): ClientContact => ({
    id,
    species,
    fullName: 'Buyer',
    ranchOrHerdName: '',
    email: '',
    phone: '',
    preferredContact: 'sms',
    clientKind: 'pet_buyer',
    cityState: '',
    shippingAddress: '',
    tags: [],
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const waitlist = (id: string, species: string): WaitlistEntry => ({
    id,
    species,
    clientId: 'client-1',
    clientName: 'Buyer',
    priorityRank: 1,
    status: 'Active',
    intent: 'Any',
    desiredBreed: '',
    desiredVariety: '',
    preferredSex: 'Any',
    requestedByDateIso: '',
    inquiryDateIso: DAY,
    followUpDateIso: '',
    lastContactedDateIso: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const reservation = (id: string, species: string): AnimalReservation => ({
    id,
    species,
    agreementNumber: 'A-1',
    clientId: 'client-1',
    clientName: 'Buyer',
    itemLabel: 'Junior doe',
    status: 'Pending Deposit',
    reservedDateIso: DAY,
    holdExpiresDateIso: '',
    totalPriceCents: 10000,
    depositRequiredCents: 2000,
    depositPaidCents: 0,
    depositDueDateIso: '',
    depositPaidDateIso: '',
    pickupScheduledDateIso: '',
    completedDateIso: '',
    balanceReminderDateIso: '',
    paymentMethod: '',
    termsSummary: '',
    healthGuaranteeNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const wool = (id: string, species: string, animalId: string): WoolHarvest => ({
    id,
    species,
    animalId,
    harvestDateIso: DAY,
    primeWeightGrams: 100,
    gradeWeightGrams: 50,
    harvestMethod: 'Shear',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const mileage = (id: string, species: string): MileageLog => ({
    id,
    species,
    dateIso: DAY,
    purpose: 'Show Travel',
    origin: 'Home',
    destination: 'Fairgrounds',
    roundTrip: true,
    miles: 40,
    rateCentsPerMile: 70,
    taxDeductible: true,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const journal = (id: string, species: string): JournalEntry => ({
    id,
    species,
    entryDateIso: DAY,
    title: 'Note',
    body: '',
    colorCategory: 'sage',
    starRating: 3,
    tags: [],
    pinned: false,
    createdAt: TS,
    updatedAt: TS,
  });
  const judgeClub = (id: string, species: string): JudgeClubContact => ({
    id,
    species,
    clubName: 'Club',
    sanctioningBody: 'ARBA',
    contactPerson: 'Person',
    roleTitle: 'Secretary',
    email: '',
    phone: '',
    cityState: '',
    venueName: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const judgeAssignment = (id: string, species: string): JudgeAssignment => ({
    id,
    species,
    showName: 'Show',
    clubName: 'Club',
    sanctioningBody: 'ARBA',
    showDateIso: DAY,
    endDateIso: '',
    location: '',
    venueAddress: '',
    assignmentRole: 'Judge',
    breedsAssigned: '',
    bidStatus: 'Inquiry',
    bidSubmittedDateIso: '',
    bidResponseDueIso: '',
    contractStatus: 'Not Sent',
    contractNumber: '',
    contractSignedDateIso: '',
    judgingFeeCents: 0,
    perDiemCents: 0,
    hotelProvided: false,
    mileageReimbursementRateCents: 0,
    estimatedMiles: 0,
    actualMiles: 0,
    feePaid: false,
    feePaidDateIso: '',
    contractTermsSummary: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });
  const judgeExpense = (id: string, species: string): JudgeExpense => ({
    id,
    species,
    dateIso: DAY,
    category: 'Lodging / Hotel',
    description: 'Room',
    vendor: 'Hotel',
    amountCents: 5000,
    reimbursable: true,
    reimbursed: false,
    reimbursedDateIso: '',
    taxDeductible: true,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  });

  const liveShow: ShowEvent = {
    ...seedShow,
    id: 'live-rabbit-show',
    enteredAnimalIds: [seedAnimal.id, liveAnimal.id],
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const seededShow: ShowEvent = {
    ...seedShow,
    id: 'seed-rabbit-show-extra',
    enteredAnimalIds: [seedAnimal.id, liveAnimal.id],
  };

  return {
    ...snapshot,
    animals: [...snapshot.animals, liveAnimal],
    animalPhotos: photos,
    cages: [
      ...snapshot.cages,
      { ...seedCage, id: 'live-rabbit-cage', label: 'Live cage' },
      { ...seedCage, id: 'seed-goat-cage', species: 'Goat' },
    ],
    breedings: [
      ...snapshot.breedings,
      { ...seedBreeding, id: 'live-rabbit-breeding' },
      { ...seedBreeding, id: 'seed-goat-breeding', species: 'Goat' },
    ],
    tasks: [
      ...snapshot.tasks,
      {
        ...seedTask,
        id: 'live-rabbit-task',
        linkedAnimalId: liveAnimal.id,
        linkedBreedingId: '',
      },
      { ...seedTask, id: 'seed-goat-task', species: 'Goat' },
    ],
    careLogs: [
      ...snapshot.careLogs,
      { ...seedCareLog, id: 'live-rabbit-care', animalId: liveAnimal.id },
      { ...seedCareLog, id: 'seed-goat-care', species: 'Goat', animalId: 'seed-goat-animal' },
    ],
    shows: [...snapshot.shows, seededShow, liveShow],
    feedBatches: [
      ...snapshot.feedBatches,
      { ...snapshot.feedBatches[0], id: 'live-rabbit-batch' },
      { ...snapshot.feedBatches[0], id: 'seed-goat-batch', species: 'Goat' },
    ],
    feedAllocations: [
      ...snapshot.feedAllocations,
      { ...snapshot.feedAllocations[0], id: 'live-rabbit-allocation', feedBatchId: 'live-rabbit-batch' },
      { ...snapshot.feedAllocations[0], id: 'seed-goat-allocation', species: 'Goat' },
    ],
    ledgerEntries: [
      ledger('seed-rabbit-ledger', 'Rabbit'),
      ledger('live-rabbit-ledger', 'Rabbit'),
      ledger('seed-goat-ledger', 'Goat'),
    ],
    processingLogs: [
      processing('seed-rabbit-processing', 'Rabbit'),
      processing('live-rabbit-processing', 'Rabbit'),
      processing('seed-goat-processing', 'Goat'),
    ],
    youthProjectBooks: [
      youth('seed-rabbit-youth', 'Rabbit'),
      youth('live-rabbit-youth', 'Rabbit'),
      youth('seed-goat-youth', 'Goat'),
    ],
    clientContacts: [
      client('seed-rabbit-client', 'Rabbit'),
      client('live-rabbit-client', 'Rabbit'),
      client('seed-goat-client', 'Goat'),
    ],
    waitlistEntries: [
      waitlist('seed-rabbit-waitlist', 'Rabbit'),
      waitlist('live-rabbit-waitlist', 'Rabbit'),
      waitlist('seed-goat-waitlist', 'Goat'),
    ],
    animalReservations: [
      reservation('seed-rabbit-reservation', 'Rabbit'),
      reservation('live-rabbit-reservation', 'Rabbit'),
      reservation('seed-goat-reservation', 'Goat'),
    ],
    woolHarvests: [
      wool('seed-rabbit-wool', 'Rabbit', seedAnimal.id),
      wool('live-rabbit-wool', 'Rabbit', liveAnimal.id),
      wool('seed-goat-wool', 'Goat', 'seed-goat-animal'),
    ],
    mileageLogs: [
      mileage('seed-rabbit-mileage', 'Rabbit'),
      mileage('live-rabbit-mileage', 'Rabbit'),
      mileage('seed-goat-mileage', 'Goat'),
    ],
    journalEntries: [
      journal('seed-rabbit-journal', 'Rabbit'),
      journal('live-rabbit-journal', 'Rabbit'),
      journal('seed-goat-journal', 'Goat'),
    ],
    judgeClubs: [
      judgeClub('seed-rabbit-club', 'Rabbit'),
      judgeClub('live-rabbit-club', 'Rabbit'),
      judgeClub('seed-goat-club', 'Goat'),
    ],
    judgeAssignments: [
      judgeAssignment('seed-rabbit-assignment', 'Rabbit'),
      judgeAssignment('live-rabbit-assignment', 'Rabbit'),
      judgeAssignment('seed-goat-assignment', 'Goat'),
    ],
    judgeExpenses: [
      judgeExpense('seed-rabbit-expense', 'Rabbit'),
      judgeExpense('live-rabbit-expense', 'Rabbit'),
      judgeExpense('seed-goat-expense', 'Goat'),
    ],
  };
}

/** Every entity the purge walks, flattened to the two fields the assertions care about. */
function rows(snapshot: WorkspaceSnapshot): Array<{ id: string; species: string }> {
  const collections = [
    snapshot.animals,
    snapshot.animalPhotos,
    snapshot.cages,
    snapshot.breedings,
    snapshot.tasks,
    snapshot.careLogs,
    snapshot.shows,
    snapshot.feedBatches,
    snapshot.feedAllocations,
    snapshot.ledgerEntries ?? [],
    snapshot.processingLogs ?? [],
    snapshot.youthProjectBooks ?? [],
    snapshot.clientContacts ?? [],
    snapshot.waitlistEntries ?? [],
    snapshot.animalReservations ?? [],
    snapshot.woolHarvests ?? [],
    snapshot.mileageLogs ?? [],
    snapshot.journalEntries ?? [],
    snapshot.judgeClubs ?? [],
    snapshot.judgeAssignments ?? [],
    snapshot.judgeExpenses ?? [],
  ];
  return collections.flatMap((rowsOfOne) =>
    rowsOfOne.map((row) => ({ id: row.id, species: row.species }))
  );
}

const rabbitIds = (snapshot: WorkspaceSnapshot): string[] =>
  rows(snapshot)
    .filter((r) => r.species === 'Rabbit')
    .map((r) => r.id)
    .sort();
const goatIds = (snapshot: WorkspaceSnapshot): string[] =>
  rows(snapshot)
    .filter((r) => r.species === 'Goat')
    .map((r) => r.id)
    .sort();

describe('sample data purges', () => {
  it('deletes only seeded Rabbit rows across every collection, keeping live Rabbit and all Goat rows', () => {
    const before = populate(buildFullPredefinedSampleSnapshot());
    const result = purgeSpeciesTestingDataPure(before, 'Rabbit');
    const after = result.nextSnapshot;

    const seededRabbitBefore = rabbitIds(before).filter((id) => isSampleTestingId(id));
    expect(seededRabbitBefore.length).toBeGreaterThan(20);

    expect(rabbitIds(after).filter((id) => isSampleTestingId(id))).toEqual([]);
    expect(rabbitIds(after)).toEqual(
      rabbitIds(before)
        .filter((id) => !isSampleTestingId(id))
        .sort()
    );
    expect(goatIds(after)).toEqual(goatIds(before));

    // Kept rows lose parents that the purge removed, and say they were edited.
    const keptAnimal = after.animals.find((a) => a.id === 'live-rabbit-1')!;
    expect(keptAnimal.sireId).toBe('');
    expect(keptAnimal.damId).toBe('');
    expect(keptAnimal.updatedAt).not.toBe('2026-01-01T00:00:00.000Z');

    // A surviving show loses the entries of the animals that went with the seed herd.
    const keptShow = after.shows.find((s) => s.id === 'live-rabbit-show')!;
    expect(keptShow.enteredAnimalIds).toEqual(['live-rabbit-1']);

    const removedRows = rows(before).length - rows(after).length;
    expect(result.removedTotalRecords).toBe(removedRows);
    expect(result.removedAnimals).toBe(
      before.animals.filter((a) => a.species === 'Rabbit' && isSampleTestingId(a.id)).length
    );
    expect(result.removedAnimalIds.size).toBe(result.removedAnimals);

    // Running it again is a no-op: nothing seeded is left to delete.
    const again = purgeSpeciesTestingDataPure(after, 'Rabbit');
    expect(again.removedAnimals).toBe(0);
    expect(again.removedTotalRecords).toBe(0);
  });

  it('keeps a sample animal the keeper has saved, and says how many it keeps', () => {
    const base = populate(buildFullPredefinedSampleSnapshot());
    const seedRabbit = base.animals.find(
      (a) => a.species === 'Rabbit' && isSampleTestingId(a.id)
    )!;
    // The keeper opens that sample animal and saves it: `updatedAt` moves past `createdAt`.
    const before: WorkspaceSnapshot = {
      ...base,
      animals: base.animals.map((a) =>
        a.id === seedRabbit.id ? { ...a, name: 'My Kept Rabbit', updatedAt: '2026-02-02T00:00:00.000Z' } : a
      ),
    };
    expect(countSpeciesTestingRecords(before, 'Rabbit')).toBe(
      countSpeciesTestingRecords(base, 'Rabbit') - 1
    );
    expect(countEditedSampleAnimals(before, 'Rabbit')).toBe(1);

    const result = purgeSpeciesTestingDataPure(before, 'Rabbit');
    const after = result.nextSnapshot;

    expect(result.keptEditedAnimals).toBe(1);
    expect(after.animals.find((a) => a.id === seedRabbit.id)?.name).toBe('My Kept Rabbit');
    expect(result.removedAnimals).toBe(
      before.animals.filter(
        (a) => a.species === 'Rabbit' && isSampleTestingId(a.id) && a.id !== seedRabbit.id
      ).length
    );
    // Nothing is left to remove for that animal, so a second run keeps it too.
    expect(purgeSpeciesTestingDataPure(after, 'Rabbit').keptEditedAnimals).toBe(1);
  });

  it('deletes only live Rabbit rows across every collection, keeping the sample herd and Goat rows', () => {
    const before = populate(buildFullPredefinedSampleSnapshot());
    const result = purgeSpeciesNonTestingDataPure(before, 'Rabbit');
    const after = result.nextSnapshot;

    expect(rabbitIds(after).filter((id) => !isSampleTestingId(id))).toEqual([]);
    expect(rabbitIds(after)).toEqual(
      rabbitIds(before)
        .filter((id) => isSampleTestingId(id))
        .sort()
    );
    expect(goatIds(after)).toEqual(goatIds(before));

    // A surviving seeded show loses the entries of the live animals it referenced.
    const keptShow = after.shows.find((s) => s.id === 'seed-rabbit-show-extra')!;
    expect(keptShow.enteredAnimalIds).toHaveLength(1);
    expect(keptShow.enteredAnimalIds[0]).not.toBe('live-rabbit-1');
    expect(keptShow.updatedAt).not.toBe('2026-01-01T00:00:00.000Z');

    const removedRows = rows(before).length - rows(after).length;
    expect(result.removedTotalRecords).toBe(removedRows);
    expect(result.removedAnimals).toBe(
      before.animals.filter((a) => a.species === 'Rabbit' && !isSampleTestingId(a.id)).length
    );
    expect(result.removedAnimalIds.has('live-rabbit-1')).toBe(true);

    const again = purgeSpeciesNonTestingDataPure(after, 'Rabbit');
    expect(again.removedAnimals).toBe(0);
    expect(again.removedTotalRecords).toBe(0);
  });

  it('wipes every Rabbit row when the species is deleted, keeping the profile and other species', () => {
    const before = populate(buildFullPredefinedSampleSnapshot());
    const goatBefore = goatIds(before);
    const result = purgeAllSpeciesRecordsPure(before, 'Rabbit');
    const after = result.nextSnapshot;

    expect(countAllSpeciesRecords(after, 'Rabbit')).toBe(0);
    expect(rabbitIds(after)).toEqual([]);
    expect(goatIds(after)).toEqual(goatBefore);
    expect(after.speciesProfiles.map((p) => p.name)).toEqual(
      before.speciesProfiles.map((p) => p.name)
    );

    const removedRows = rows(before).length - rows(after).length;
    expect(result.removedTotalRecords).toBe(removedRows);
    expect(result.removedAnimals).toBe(
      before.animals.filter((a) => a.species === 'Rabbit').length
    );
    expect(result.removedAnimalIds.size).toBe(result.removedAnimals);

    const again = purgeAllSpeciesRecordsPure(after, 'Rabbit');
    expect(again.removedAnimals).toBe(0);
    expect(again.removedTotalRecords).toBe(0);
  });

  it('reports nothing removed for a species that holds no records', () => {
    const before = populate(buildFullPredefinedSampleSnapshot());

    const testing = purgeSpeciesTestingDataPure(before, 'Unicorn');
    expect(testing.removedAnimals).toBe(0);
    expect(testing.removedTotalRecords).toBe(0);
    expect(testing.nextSnapshot.animals).toHaveLength(before.animals.length);

    const live = purgeSpeciesNonTestingDataPure(before, 'Unicorn');
    expect(live.removedAnimals).toBe(0);
    expect(live.nextSnapshot.shows).toHaveLength(before.shows.length);

    const all = purgeAllSpeciesRecordsPure(before, 'Unicorn');
    expect(all.removedAnimals).toBe(0);
    expect(all.removedTotalRecords).toBe(0);
    expect(all.nextSnapshot.cages).toHaveLength(before.cages.length);
  });
});
