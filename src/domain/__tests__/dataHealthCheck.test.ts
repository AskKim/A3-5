/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: This suite proves what the database health check tells a breeder about a
 * damaged workspace — the exact finding, how many records it affects, and what repair will and
 * will not touch — and that repair never deletes records while it unlinks, normalises or rebuilds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/dataHealthCheck.ts` sat at 75.4% lines / 59.4% branches. The existing
 * `animalConflictsAndHealth.test.ts` covers duplicate tattoos and parent-sex mismatches; this suite
 * takes the rest of the analysis codes (orphaned species, dangling/cross-species/cyclic parents,
 * negative numerics, photo primaries and orphans, invalid settings species, duplicate profiles) and
 * the whole repair pipeline (merge, rebuild hubs, unlink with a note, clamp numerics, normalise
 * cover photos, reset settings, sanitise the ledger/feed/client records, idempotence).
 *
 * Every assertion is on the public contract: `HealthReport.issues` entries carry a `code`, `count`,
 * severity and repair flag the screen renders, and `HealthRepairResult` carries the repaired
 * snapshot plus the sentences shown to the owner. Nothing here calls a private helper.
 */

import { describe, expect, it } from 'vitest';
import {
  analyzeWorkspaceDataHealth,
  repairWorkspaceDataHealth,
} from '../dataHealthCheck';
import {
  BreedingRecord,
  CareLog,
  FeedAllocation,
  FeedBatch,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  WoolHarvest,
  WorkspaceSnapshot,
} from '../models';
import { AnimalReservation, WaitlistEntry } from '../models/clientRecords';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

const TS = '2026-02-01T09:00:00.000Z';

function photo(id: string, animalId: string, overrides: { isPrimary?: boolean; sortOrder?: number } = {}) {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: overrides.isPrimary ?? false,
    sortOrder: overrides.sortOrder ?? 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 400,
    thumbnailDataUrl: 'data:image/jpeg;base64,t',
    dataUrl: 'data:image/jpeg;base64,f',
    createdAt: TS,
    updatedAt: TS,
  };
}

function breeding(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'breeding-1',
    species: 'Rabbit',
    sireId: 'sire',
    damId: 'dam',
    sireName: 'Animal sire',
    damName: 'Animal dam',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-02-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function careLog(overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'care-1',
    species: 'Rabbit',
    animalId: 'kit',
    dateIso: '2026-02-01',
    type: 'Weight Check',
    title: 'Cage-side weight',
    weightGrams: 1200,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function feedBatch(overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id: 'batch-1',
    species: 'Rabbit',
    brand: 'Meadowbrook',
    productName: 'Grower Pellets',
    lotNumber: '4291A-0814',
    millCode: 'M-12',
    manufactureDateIso: '2026-01-02',
    purchaseDateIso: '2026-01-05',
    bagCount: 4,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 200,
    remainingQuantity: 150,
    lowStockThreshold: 40,
    totalCostCents: 4200,
    supplierName: 'Co-op',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function feedAllocation(overrides: Partial<FeedAllocation> = {}): FeedAllocation {
  return {
    id: 'alloc-1',
    species: 'Rabbit',
    feedBatchId: 'batch-1',
    targetType: 'cage',
    targetId: 'R-1',
    targetLabel: 'Row 1',
    dateIso: '2026-01-06',
    quantity: 3,
    unit: 'cups',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function ledgerEntry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: 'ledger-1',
    species: 'Rabbit',
    dateIso: '2026-01-06',
    entryType: 'expense',
    category: 'feed',
    amountCents: 4200,
    title: 'Feed run',
    vendorOrParty: 'Co-op',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function processingLog(overrides: Partial<ProcessingLog> = {}): ProcessingLog {
  return {
    id: 'proc-1',
    species: 'Rabbit',
    title: 'Spring processing',
    scheduledDateIso: '2026-03-01',
    harvestDateIso: '',
    status: 'Scheduled',
    animalCount: 2,
    liveWeightGrams: 4000,
    dressedWeightGrams: 2200,
    peltCount: 2,
    peltGrade: 'Prime',
    peltColorNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function waitlistEntry(overrides: Partial<WaitlistEntry> = {}): WaitlistEntry {
  return {
    id: 'wait-1',
    species: 'Rabbit',
    clientId: 'client-1',
    clientName: 'Dana Reed',
    priorityRank: 2,
    status: 'Active',
    intent: 'Pet / Companion',
    desiredBreed: 'New Zealand',
    desiredVariety: 'Red',
    preferredSex: 'Any',
    requestedByDateIso: '',
    inquiryDateIso: '2026-01-10',
    followUpDateIso: '',
    lastContactedDateIso: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function reservation(overrides: Partial<AnimalReservation> = {}): AnimalReservation {
  return {
    id: 'res-1',
    species: 'Rabbit',
    agreementNumber: 'AGR-9',
    clientId: 'client-1',
    clientName: 'Dana Reed',
    itemLabel: 'Red doe kit',
    status: 'Deposit Paid',
    reservedDateIso: '2026-01-12',
    holdExpiresDateIso: '',
    totalPriceCents: 9000,
    depositRequiredCents: 2000,
    depositPaidCents: 2000,
    depositDueDateIso: '',
    depositPaidDateIso: '',
    pickupScheduledDateIso: '',
    completedDateIso: '',
    balanceReminderDateIso: '',
    paymentMethod: 'Cash',
    termsSummary: '',
    healthGuaranteeNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function woolHarvest(overrides: Partial<WoolHarvest> = {}): WoolHarvest {
  return {
    id: 'wool-1',
    species: 'Sheep',
    animalId: 'sheep-1',
    harvestDateIso: '2026-01-20',
    shearingIntervalDays: 180,
    primeWeightGrams: 1200,
    gradeWeightGrams: 300,
    harvestMethod: 'Shear',
    stapleLengthMm: 90,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function codes(snapshot: WorkspaceSnapshot): string[] {
  return analyzeWorkspaceDataHealth(snapshot).issues.map((issue) => issue.code).sort();
}

describe('workspace data health — what the analysis reports', () => {
  it('reports a clean workspace as healthy with nothing to repair', () => {
    const report = analyzeWorkspaceDataHealth(makeEmptySnapshot());

    expect(report.healthy).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.autoRepairableCount).toBe(0);
    expect(report.totalIssueCount).toBe(0);
    expect(report.scannedAtIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('flags duplicate species profiles case-insensitively and says a merge is safe', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), { ...makeSpeciesProfile('Rabbit'), id: 'rabbit-dup', name: 'rabbit' }],
    });

    const report = analyzeWorkspaceDataHealth(snapshot);
    const issue = report.issues.find((i) => i.code === 'DUPLICATE_SPECIES_PROFILE');

    expect(issue).toBeDefined();
    expect(issue?.severity).toBe('warn');
    expect(issue?.autoRepairable).toBe(true);
    expect(issue?.count).toBe(1);
    expect(issue?.title).toContain('Rabbit');
    expect(report.healthy).toBe(false);
    expect(report.autoRepairableCount).toBe(1);
  });

  it('flags records whose species has no profile, as an error the repair can fix', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('a1', { species: 'Goat' })],
      feedBatches: [feedBatch({ species: 'Goat' })],
    });

    const issue = analyzeWorkspaceDataHealth(snapshot).issues.find(
      (i) => i.code === 'ORPHANED_SPECIES'
    );

    expect(issue?.severity).toBe('error');
    expect(issue?.autoRepairable).toBe(true);
    expect(issue?.count).toBe(1);
    expect(issue?.title).toContain('Goat');
    expect(issue?.detail).toContain('visible again');
  });

  it('separates dangling, cross-species and circular parent links into their own findings', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('orphan', { sireId: 'deleted-buck' }),
        makeAnimal('rabbit-kit', { damId: 'sheep-dam' }),
        makeAnimal('sheep-dam', { species: 'Sheep', sex: 'Female' }),
        makeAnimal('loop-a', { sireId: 'loop-b' }),
        makeAnimal('loop-b', { sireId: 'loop-a' }),
        makeAnimal('self-parent', { damId: 'self-parent' }),
      ],
    });

    const report = analyzeWorkspaceDataHealth(snapshot);
    const dangling = report.issues.find((i) => i.code === 'DANGLING_PARENT_LINK');
    const cross = report.issues.find((i) => i.code === 'CROSS_SPECIES_PARENT_LINK');
    const cyclic = report.issues.find((i) => i.code === 'CYCLIC_PARENT_LINK');

    expect(dangling?.count).toBe(1);
    expect(dangling?.autoRepairable).toBe(true);
    expect(dangling?.title).toContain('1 dangling parent link');
    expect(cross?.severity).toBe('error');
    expect(cross?.count).toBe(1);
    expect(cyclic?.count).toBe(3); // loop-a, loop-b and the self-parented animal
    expect(cyclic?.severity).toBe('error');
  });

  it('counts an animal once for any negative or non-finite number it carries', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('neg-weight', { weightGrams: -5 }),
        makeAnimal('nan-legs', { legsCount: Number.NaN }),
        makeAnimal('neg-price', { salePriceCents: -100 }),
        makeAnimal('nan-cost', { purchaseCostCents: Number.POSITIVE_INFINITY }),
        makeAnimal('fine', {}),
      ],
    });

    const issue = analyzeWorkspaceDataHealth(snapshot).issues.find(
      (i) => i.code === 'NEGATIVE_NUMERIC_FIELD'
    );

    expect(issue?.count).toBe(4);
    expect(issue?.autoRepairable).toBe(true);
    expect(issue?.title).toContain('4 animal(s)');
  });

  it('flags galleries without exactly one cover photo and photos whose animal is gone', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1'), makeAnimal('a2')],
      animalPhotos: [
        photo('p1', 'a1', { sortOrder: 1 }),
        photo('p2', 'a1', { sortOrder: 2 }),
        photo('p3', 'a2', { isPrimary: true }),
        photo('ghost', 'deleted-animal'),
      ],
    });

    const report = analyzeWorkspaceDataHealth(snapshot);
    const primary = report.issues.find((i) => i.code === 'PHOTO_PRIMARY_MISMATCH');
    const orphan = report.issues.find((i) => i.code === 'ORPHANED_PHOTO');

    expect(primary?.count).toBe(1);
    expect(primary?.autoRepairable).toBe(true);
    expect(orphan?.count).toBe(1);
    expect(orphan?.autoRepairable).toBe(false);
    expect(orphan?.detail).toContain('zero data loss');
    expect(orphan?.detail).toContain('Complete Backup (.ZIP)');
    expect(orphan?.detail).not.toContain('Complete Archive');
  });

  it('reports a care log and a wool harvest kept after a sample purge, and repair keeps them', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1')],
      careLogs: [
        careLog({ id: 'kept-care', animalId: '', notes: 'Sample animal: Demo Doe (removed)' }),
      ],
      woolHarvests: [woolHarvest({ id: 'kept-wool', animalId: '' })],
    });

    const report = analyzeWorkspaceDataHealth(snapshot);
    const care = report.issues.find((i) => i.code === 'ORPHANED_CARE_LOG');
    const wool = report.issues.find((i) => i.code === 'ORPHANED_WOOL_HARVEST');
    expect(care?.count).toBe(1);
    expect(care?.autoRepairable).toBe(false);
    expect(wool?.count).toBe(1);
    expect(wool?.autoRepairable).toBe(false);

    const repaired = repairWorkspaceDataHealth(snapshot);
    expect(repaired.nextSnapshot.careLogs).toHaveLength(1);
    expect(repaired.nextSnapshot.careLogs[0].notes).toContain('Demo Doe');
    expect(repaired.nextSnapshot.woolHarvests).toHaveLength(1);
  });

  it('flags a default or pinned species that does not exist, counting each setting', () => {
    const snapshot = makeEmptySnapshot({
      settings: {
        ...makeEmptySnapshot().settings,
        defaultSpecies: 'Unicorn',
        pinnedLandingSpecies: 'Dragon',
      },
    });

    const issue = analyzeWorkspaceDataHealth(snapshot).issues.find(
      (i) => i.code === 'INVALID_SETTINGS_SPECIES'
    );

    expect(issue?.count).toBe(2);
    expect(issue?.autoRepairable).toBe(true);
  });

  it('ignores unusable rows instead of inventing findings for them', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [{ id: 'no-name' } as unknown as ReturnType<typeof makeSpeciesProfile>],
      animals: [{ id: '   ' } as unknown as ReturnType<typeof makeAnimal>],
    });

    const report = analyzeWorkspaceDataHealth(snapshot);

    expect(report.issues).toEqual([]);
    expect(report.healthy).toBe(true);
  });
});

describe('workspace data health — what repair changes and what it refuses to touch', () => {
  it('leaves a healthy workspace untouched', () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1'), makeAnimal('a2')] });

    const repaired = repairWorkspaceDataHealth(snapshot);

    expect(repaired.repairsApplied).toEqual([]);
    expect(repaired.reportBefore.healthy).toBe(true);
    expect(repaired.reportAfter.healthy).toBe(true);
    expect(repaired.nextSnapshot.animals.map((a) => a.id)).toEqual(['a1', 'a2']);
  });

  it('merges duplicate profiles and rebuilds the missing hub the records need', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), { ...makeSpeciesProfile('Rabbit'), id: 'rabbit-dup' }],
      animals: [makeAnimal('goat-1', { species: 'Goat' })],
    });

    const repaired = repairWorkspaceDataHealth(snapshot);
    const names = repaired.nextSnapshot.speciesProfiles.map((p) => p.name.toLowerCase());

    expect(names.filter((n) => n === 'rabbit')).toHaveLength(1);
    expect(names).toContain('goat');
    expect(repaired.repairsApplied).toContain('Merged duplicate "Rabbit" species profile.');
    expect(
      repaired.repairsApplied.some((line) => line.startsWith('Created missing "Goat" species hub'))
    ).toBe(true);
    expect(repaired.reportAfter.issues.map((i) => i.code)).not.toContain('ORPHANED_SPECIES');
  });

  it('unlinks broken parents but saves the old ids in the animal notes', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('orphan', { sireId: 'deleted-buck', name: 'Clover' }),
        makeAnimal('cross-kit', { damId: 'sheep-dam', name: 'Pip' }),
        makeAnimal('sheep-dam', { species: 'Sheep', sex: 'Female', name: 'Wooly' }),
        makeAnimal('loop-a', { sireId: 'loop-b', name: 'Loop A', sex: 'Male' }),
        makeAnimal('loop-b', { sireId: 'loop-a', name: 'Loop B', sex: 'Male' }),
      ],
    });

    const repaired = repairWorkspaceDataHealth(snapshot);
    const byId = new Map(repaired.nextSnapshot.animals.map((a) => [a.id, a]));

    expect(byId.get('orphan')?.sireId).toBe('');
    expect(byId.get('orphan')?.notes).toContain('unlinked missing sire ID deleted-buck');
    expect(byId.get('cross-kit')?.damId).toBe('');
    expect(byId.get('cross-kit')?.notes).toContain('unlinked cross-species dam "Wooly"');
    expect(repaired.repairsApplied).toContain(
      'Unlinked missing sire ID on "Clover" (saved ID in Memo Pad).'
    );
    expect(repaired.repairsApplied).toContain('Unlinked cross-species dam "Wooly" on "Pip".');
    expect(repaired.repairsApplied.some((line) => line.startsWith('Broke circular sire loop'))).toBe(
      true
    );
    expect(repaired.reportAfter.healthy).toBe(true);
    expect(repaired.reportBefore.healthy).toBe(false);
  });

  it('clamps negative numbers to zero and reports the weight and leg resets', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('a1', {
          name: 'Bramble',
          weightGrams: -1,
          legsCount: -3,
          salePriceCents: -200,
          purchaseCostCents: Number.NaN,
        }),
      ],
    });

    const repaired = repairWorkspaceDataHealth(snapshot);
    const animal = repaired.nextSnapshot.animals[0];

    expect(animal.weightGrams).toBe(0);
    expect(animal.legsCount).toBe(0);
    expect(animal.salePriceCents).toBe(0);
    expect(animal.purchaseCostCents).toBe(0);
    expect(repaired.repairsApplied).toContain('Reset invalid/negative weight on "Bramble" to 0.');
    expect(repaired.repairsApplied).toContain('Reset invalid/negative leg count on "Bramble" to 0.');
    expect(repaired.reportAfter.issues.map((i) => i.code)).not.toContain('NEGATIVE_NUMERIC_FIELD');
  });

  it('gives every gallery exactly one deterministic cover photo', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { name: 'Juniper' })],
      animalPhotos: [
        photo('p2', 'a1', { sortOrder: 2 }),
        photo('p1', 'a1', { sortOrder: 1 }),
        photo('p3', 'a1', { sortOrder: 1, isPrimary: true }),
        photo('p4', 'a1', { sortOrder: 1, isPrimary: true }),
      ],
    });

    const repaired = repairWorkspaceDataHealth(snapshot);
    const primaries = repaired.nextSnapshot.animalPhotos.filter((p) => p.isPrimary);

    expect(primaries).toHaveLength(1);
    expect(repaired.repairsApplied).toContain('Normalized Cover Photo selection for "Juniper".');
    expect(repaired.reportAfter.issues.map((i) => i.code)).not.toContain('PHOTO_PRIMARY_MISMATCH');
  });

  it('restores a valid default species and clears an invalid pinned one', () => {
    const base = makeEmptySnapshot();
    const snapshot = makeEmptySnapshot({
      settings: {
        ...base.settings,
        defaultSpecies: 'Unicorn',
        pinnedLandingSpecies: 'Dragon',
      },
    });

    const repaired = repairWorkspaceDataHealth(snapshot);

    expect(repaired.nextSnapshot.settings.defaultSpecies).toBe('Rabbit');
    expect(repaired.nextSnapshot.settings.pinnedLandingSpecies).toBe('');
    expect(repaired.repairsApplied).toContain('Set default species to "Rabbit".');
    expect(repaired.repairsApplied).toContain(
      'Cleared invalid startup pinned species (app will open safely on Home).'
    );
    expect(repaired.nextSnapshot.settings.updatedAt).not.toBe(base.settings.updatedAt);
  });

  it('sanitises the money, feed and processing records without deleting them', () => {
    const snapshot = makeEmptySnapshot({
      feedBatches: [feedBatch({ bagCount: -2, totalCostCents: -5, productName: 'Grower Pellets' })],
      feedAllocations: [feedAllocation({ quantity: -1, targetLabel: 'Row 1' })],
      ledgerEntries: [ledgerEntry({ amountCents: -9, title: 'Feed run' })],
      processingLogs: [processingLog({ animalCount: -4, liveWeightGrams: -1, title: 'Spring processing' })],
      waitlistEntries: [waitlistEntry({ priorityRank: 0, clientName: 'Dana Reed' })],
      animalReservations: [
        reservation({ totalPriceCents: -1, depositPaidCents: -1, agreementNumber: 'AGR-9' }),
      ],
      woolHarvests: [woolHarvest({ primeWeightGrams: -1, stapleLengthMm: -3 })],
    });

    const repaired = repairWorkspaceDataHealth(snapshot);
    const next = repaired.nextSnapshot;

    expect(next.feedBatches[0]).toMatchObject({ bagCount: 0, totalCostCents: 0 });
    expect(next.feedAllocations[0].quantity).toBe(0);
    expect(next.ledgerEntries?.[0].amountCents).toBe(0);
    expect(next.processingLogs?.[0]).toMatchObject({ animalCount: 1, liveWeightGrams: 0 });
    expect(next.waitlistEntries?.[0].priorityRank).toBe(1);
    expect(next.animalReservations?.[0]).toMatchObject({
      totalPriceCents: 0,
      depositPaidCents: 0,
    });
    expect(next.woolHarvests?.[0]).toMatchObject({ primeWeightGrams: 0, stapleLengthMm: 0 });

    expect(repaired.repairsApplied).toContain(
      'Normalized negative/invalid numeric quantity on feed batch "Grower Pellets".'
    );
    expect(repaired.repairsApplied).toContain(
      'Reset negative/invalid feed allocation quantity for "Row 1" to 0.'
    );
    expect(repaired.repairsApplied).toContain('Reset negative/invalid amount on ledger entry "Feed run" to 0.');
    expect(repaired.repairsApplied).toContain(
      'Normalized negative/invalid numeric weight or count on processing log "Spring processing".'
    );
    expect(repaired.repairsApplied).toContain('Normalized waitlist priority rank for "Dana Reed" to 1.');
    expect(repaired.repairsApplied).toContain(
      'Reset negative/invalid price or deposit field on reservation "AGR-9".'
    );
    expect(repaired.repairsApplied).toContain(
      'Reset negative/invalid fiber measurement on wool harvest "wool-1".'
    );
  });

  it('drops unreadable side records the normalisers reject, keeping the readable ones', () => {
    const snapshot = makeEmptySnapshot({
      mileageLogs: [null, undefined] as unknown as MileageLog[],
      journalEntries: [null] as unknown as WorkspaceSnapshot['journalEntries'],
    });

    const repaired = repairWorkspaceDataHealth(snapshot);

    expect(repaired.nextSnapshot.mileageLogs).toEqual([]);
    expect(repaired.nextSnapshot.journalEntries).toEqual([]);
  });

  it('does not duplicate the saved-id note when the same snapshot is repaired twice', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('orphan', { sireId: 'deleted-buck', name: 'Clover' })],
    });

    const first = repairWorkspaceDataHealth(snapshot);
    const second = repairWorkspaceDataHealth(first.nextSnapshot);
    const notes = second.nextSnapshot.animals[0].notes ?? '';

    expect(first.nextSnapshot.animals[0].notes).toContain('unlinked missing sire ID deleted-buck');
    expect(second.repairsApplied).toEqual([]);
    expect(notes.match(/unlinked missing sire ID deleted-buck/g)).toHaveLength(1);
  });

  it('stays non-destructive for the findings it refuses to auto-repair', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { tattoo: 'DUP-1' }), makeAnimal('a2', { tattoo: 'DUP-1' })],
      animalPhotos: [photo('ghost', 'deleted-animal')],
    });

    const repaired = repairWorkspaceDataHealth(snapshot);
    const remaining = repaired.reportAfter.issues.map((i) => i.code).sort();

    expect(codes(snapshot)).toEqual(['DUPLICATE_SPECIES_TATTOO', 'ORPHANED_PHOTO']);
    expect(remaining).toEqual(['DUPLICATE_SPECIES_TATTOO', 'ORPHANED_PHOTO']);
    expect(repaired.nextSnapshot.animals).toHaveLength(2);
    expect(repaired.nextSnapshot.animalPhotos).toHaveLength(1);
    expect(repaired.repairsApplied).toEqual([]);
  });

  it('reports a breeding row with no sire or dam and keeps the row for the breeder', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('sire', { sex: 'Male' }), makeAnimal('dam', { sex: 'Female' })],
      breedings: [breeding({ sireId: '', damId: 'dam' })],
    });

    expect(codes(snapshot)).toContain('BREEDING_MISSING_PARENT');
    const issue = analyzeWorkspaceDataHealth(snapshot).issues.find(
      (i) => i.code === 'BREEDING_MISSING_PARENT'
    )!;
    expect(issue.count).toBe(1);
    expect(issue.severity).toBe('warn');
    expect(issue.autoRepairable).toBe(false);

    const repaired = repairWorkspaceDataHealth(snapshot);
    expect(repaired.nextSnapshot.breedings).toHaveLength(1);
    expect(repaired.repairsApplied).toEqual([]);

    // Near miss: a pairing with both parents present stays silent.
    expect(
      codes(makeEmptySnapshot({ animals: snapshot.animals, breedings: [breeding()] }))
    ).not.toContain('BREEDING_MISSING_PARENT');
  });

  it('reports an open breeding whose sire or dam is archived, not a finished one', () => {
    const archivedSire = makeAnimal('old-sire', { sex: 'Male', status: 'Archived' });
    const retiredSire = makeAnimal('ret-sire', { sex: 'Male', status: 'Retired' });
    const dam = makeAnimal('dam', { sex: 'Female' });
    const snapshot = makeEmptySnapshot({
      animals: [archivedSire, retiredSire, dam],
      breedings: [breeding({ sireId: 'old-sire', status: 'Bred' })],
    });

    expect(codes(snapshot)).toContain('BREEDING_PARENT_ARCHIVED');
    const issue = analyzeWorkspaceDataHealth(snapshot).issues.find(
      (i) => i.code === 'BREEDING_PARENT_ARCHIVED'
    )!;
    expect(issue.count).toBe(1);
    expect(issue.autoRepairable).toBe(false);

    // Near miss: a finished litter keeps its history when a parent is later archived.
    expect(
      codes(
        makeEmptySnapshot({
          animals: [archivedSire, dam],
          breedings: [breeding({ sireId: 'old-sire', status: 'Weaned', liveCount: 4 })],
        })
      )
    ).not.toContain('BREEDING_PARENT_ARCHIVED');

    // A retired parent is still in the herd until it is archived.
    expect(
      codes(
        makeEmptySnapshot({
          animals: [retiredSire, dam],
          breedings: [breeding({ sireId: 'ret-sire', status: 'Bred' })],
        })
      )
    ).not.toContain('BREEDING_PARENT_ARCHIVED');
  });

  it('reports a care log dated before the animal was born', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('kit', { sex: 'Female', birthDateIso: '2026-01-20' })],
      careLogs: [careLog({ dateIso: '2026-01-10' })],
    });

    expect(codes(snapshot)).toContain('CARE_LOG_BEFORE_BIRTH');
    const issue = analyzeWorkspaceDataHealth(snapshot).issues.find(
      (i) => i.code === 'CARE_LOG_BEFORE_BIRTH'
    )!;
    expect(issue.count).toBe(1);
    expect(issue.autoRepairable).toBe(false);
    expect(repairWorkspaceDataHealth(snapshot).nextSnapshot.careLogs).toHaveLength(1);

    // Near miss: a birth-day weigh-in is not before the birth.
    expect(
      codes(
        makeEmptySnapshot({
          animals: snapshot.animals,
          careLogs: [careLog({ dateIso: '2026-01-20' })],
        })
      )
    ).not.toContain('CARE_LOG_BEFORE_BIRTH');
  });
});

describe('PRE-BIRTH-DATE-RESTORE-1 — data health names the bad dates', () => {
  it('PRE-BIRTH-DATE-RESTORE-1: reports a kindling before the dam birth and names both dates', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('sire', { name: 'Buck', sex: 'Male', birthDateIso: '2025-01-01' }),
        makeAnimal('dam', { name: 'Daisy', sex: 'Female', birthDateIso: '2026-06-01' }),
      ],
      breedings: [
        breeding({
          sireId: 'sire',
          damId: 'dam',
          actualBirthDateIso: '2026-05-01',
          status: 'Born',
        }),
      ],
    });

    const issue = analyzeWorkspaceDataHealth(snapshot).issues.find(
      (i) => i.code === 'KINDLING_BEFORE_DAM_BIRTH'
    );

    expect(issue?.count).toBe(1);
    expect(issue?.autoRepairable).toBe(false);
    expect(issue?.examples).toEqual([
      'Kindling 2026-05-01 for dam Daisy (born 2026-06-01).',
    ]);
    expect(repairWorkspaceDataHealth(snapshot).nextSnapshot.breedings).toHaveLength(1);
  });

  it('PRE-BIRTH-DATE-RESTORE-1: names a care log and a kit date that fall before birth', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('sire', { name: 'Buck', sex: 'Male', birthDateIso: '2025-01-01' }),
        makeAnimal('dam', { name: 'Daisy', sex: 'Female', birthDateIso: '2026-07-01' }),
        makeAnimal('kit', {
          name: 'Early Kit',
          sex: 'Male',
          birthDateIso: '2026-06-01',
          sireId: 'sire',
          damId: 'dam',
        }),
      ],
      careLogs: [careLog({ animalId: 'kit', dateIso: '2026-05-01' })],
    });

    const report = analyzeWorkspaceDataHealth(snapshot);
    const care = report.issues.find((i) => i.code === 'CARE_LOG_BEFORE_BIRTH');
    const parent = report.issues.find((i) => i.code === 'PARENT_BORN_AFTER_CHILD');

    expect(care?.examples).toEqual([
      'Weigh-in 2026-05-01 for Early Kit (Rabbit born 2026-06-01).',
    ]);
    expect(parent?.examples).toEqual([
      'Kit Early Kit born 2026-06-01 before its Dam Daisy born 2026-07-01.',
    ]);
  });
});
