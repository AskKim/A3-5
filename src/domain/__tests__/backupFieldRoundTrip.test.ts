/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A backup must bring back every field an animal, a litter or any other
 * record has, not only the fields someone remembered to list. The reader used to rebuild each
 * record from a hand-written list, so a field it did not know about vanished on the way back with
 * no warning. This check builds one of every snapshot record with every field set, sends them
 * through the compressed vault backup, and names any field that comes back missing or changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The field list is read from each type's own source model file, not typed by hand, so a field
 * added to a snapshot record type fails this check until the reader keeps it.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildEmptyShellSnapshot,
  type Animal,
  type AnimalPhoto,
  type AnimalReservation,
  type BreedingRecord,
  type CageLocation,
  type CareLog,
  type ClientContact,
  type FeedAllocation,
  type FeedBatch,
  type JournalEntry,
  type JudgeAssignment,
  type JudgeClubContact,
  type JudgeExpense,
  type LedgerEntry,
  type MileageLog,
  type ProcessingLog,
  type ShowEvent,
  type SpeciesProfile,
  type WaitlistEntry,
  type WoolHarvest,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
  type WorkspaceTask,
  type YouthProjectBook,
} from '../models';
import { deserializeVaultBackupPayload, serializeCompressedVaultBackupZip } from '../backupVault';

/** Model files that hold the snapshot record interfaces, read once. */
const MODEL_SOURCES: Record<string, string> = {
  'herdRecords.ts': readFileSync(new URL('../models/herdRecords.ts', import.meta.url), 'utf8'),
  'ledgerAndModules.ts': readFileSync(
    new URL('../models/ledgerAndModules.ts', import.meta.url),
    'utf8'
  ),
  'clientRecords.ts': readFileSync(new URL('../models/clientRecords.ts', import.meta.url), 'utf8'),
  'settingsAndSpecies.ts': readFileSync(
    new URL('../models/settingsAndSpecies.ts', import.meta.url),
    'utf8'
  ),
};

/** Field names of one interface, read from the interface body in its model source. */
function fieldsOf(sourceFile: string, interfaceName: string): string[] {
  const modelSource = MODEL_SOURCES[sourceFile];
  if (!modelSource) throw new Error(`no model source loaded for ${sourceFile}`);
  const marker = `export interface ${interfaceName} `;
  const start = modelSource.indexOf(marker);
  if (start < 0) throw new Error(`${sourceFile} has no interface ${interfaceName}`);
  const open = modelSource.indexOf('{', start);
  let depth = 0;
  let end = -1;
  for (let i = open; i < modelSource.length; i += 1) {
    if (modelSource[i] === '{') depth += 1;
    else if (modelSource[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const body = modelSource
    .slice(open + 1, end)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  const names: string[] = [];
  let member = '';
  depth = 0;
  const take = (): void => {
    const match = /^([A-Za-z_$][\w$]*)\s*[?:]/.exec(member.trim());
    member = '';
    if (match) names.push(match[1]);
  };
  for (const ch of body) {
    if (ch === '{' || ch === '(' || ch === '[') depth += 1;
    else if (ch === '}' || ch === ')' || ch === ']') depth -= 1;
    if (ch === ';' && depth === 0) {
      take();
      continue;
    }
    member += ch;
  }
  take();
  return names;
}

/**
 * `_rev` is the sync counter, not record content: the store assigns it on write and the SQLite rows
 * carry none (`docs/agent/rules/BROWSER_EVIDENCE.md`). Copying it back from a file would fight the
 * counter, so it is the one field this round trip does not compare. Every other field must match,
 * including one added later.
 */
const NOT_RECORD_CONTENT = new Set(['_rev']);

/** One pixel of PNG data, the smallest data URL the raster sanitizer keeps. */
const SAMPLE_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';

/** One animal with every field the type permits set. */
function everyFieldAnimal(): Animal {
  return {
    id: 'animal-every-field',
    tattoo: 'TAT-0001',
    name: 'Every Field',
    species: 'Rabbit',
    breed: 'Angora',
    variety: 'Chestnut',
    sex: 'Female',
    status: 'Archived',
    archived: true,
    deletedAtIso: '2026-04-01T10:20:30.000Z',
    needsAttention: true,
    ignoredConflicts: ['parent_sex_mismatch'],
    needsFixLater: true,
    pedigreePending: true,
    pedigreeRequestedDate: '2026-01-15',
    birthDateIso: '2024-02-29',
    weanedDateIso: '2024-06-01',
    weightGrams: 3210,
    genotype: [{ locus: 'C', allele1: 'C', allele2: 'c' }],
    genotypeRaw: 'C/c',
    rufusLevel: 'High',
    suspectedCarrierOf: ['dilute'],
    confirmedCarrierOf: ['harlequin'],
    clearedCarrierOf: [
      {
        trait: 'wool',
        proofType: 'dna_tested',
        testBreedingCount: 2,
        note: 'Tested clear',
        recordedAt: '2026-05-06',
      },
    ],
    registrationNumber: 'REG-1234',
    grandChampionNumber: 'GC-5678',
    legsCount: 3,
    cageLocation: 'Row 2',
    breederName: 'Willow Farm',
    ownerName: 'Meadowbrook',
    ownershipType: 'Outside',
    ownershipArrangement: 'leased',
    ownershipPartnerName: 'Meadow Ranch',
    ownershipReturnDateIso: '2026-10-01',
    ownershipAttributionLine: 'Owned by Meadowbrook / Leased to Meadow Ranch',
    culled: true,
    cullKind: 'Hard',
    cullDateIso: '2026-05-01',
    cullReason: 'Reason text',
    deceasedDateIso: '2026-05-02',
    deathCause: 'Cause text',
    soldDateIso: '2026-05-03',
    salePriceCents: 12000,
    purchaseCostCents: 8000,
    buyerName: 'Buyer Name',
    // The reader itself keeps `forSale` off for an archived animal, so the sample holds the value
    // the reader must return rather than one it must override.
    forSale: false,
    askingPriceCents: 15000,
    saleNotes: 'Sale note',
    sireId: 'p1',
    damId: 'd1',
    notes: 'Notes text',
    importShowName: 'County Fair',
    importShowAward: 'Best of Breed',
    importBatchId: 'batch-001',
    customFields: { 'field-1': 'Sample value' },
    offloadedColdKey: 'cold-2026',
    offloadedAtIso: '2026-05-04T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One litter with every field the type permits set. */
function everyFieldBreeding(): BreedingRecord {
  return {
    id: 'breeding-every-field',
    species: 'Rabbit',
    sireId: 'animal-every-field',
    damId: 'dam-every-field',
    sireName: 'Every Field',
    damName: 'Every Dam',
    bredDateIso: '2026-01-10',
    expectedDueDateIso: '2026-02-10',
    actualBirthDateIso: '2026-02-09',
    projectedCoiPercent: 12.5,
    liveCount: 6,
    stillbornCount: 1,
    fosteredCount: 2,
    weanedCount: 5,
    weanedDateIso: '2026-04-02',
    offspringCreated: true,
    status: 'Weaned',
    serviceFeeCents: 4500,
    serviceFeeDirection: 'paid',
    ultrasoundDateIso: '2026-01-25',
    ultrasoundResult: 'Positive',
    ultrasoundFetalCount: 7,
    ultrasoundProjectedDueIso: '2026-02-11',
    palpationResult: 'Unsure',
    palpationDateIso: '2026-01-20',
    litterWeightMilestones: [
      {
        id: 'lwm-1',
        ageDays: 21,
        dateIso: '2026-03-02',
        label: '21 days',
        liveCount: 6,
        totalWeightGrams: 3000,
        avgWeightGrams: 500,
      },
    ],
    notes: 'Litter notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One photo with every field set. */
function everyFieldAnimalPhoto(): AnimalPhoto {
  return {
    id: 'photo-every-field',
    species: 'Rabbit',
    animalId: 'animal-every-field',
    isPrimary: true,
    sortOrder: 1,
    caption: 'Profile photo',
    originalFileName: 'photo.png',
    mimeType: 'image/png',
    width: 640,
    height: 480,
    originalBytes: 2048,
    storedBytes: 1024,
    thumbnailDataUrl: SAMPLE_DATA_URL,
    dataUrl: SAMPLE_DATA_URL,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One cage with every field set. */
function everyFieldCage(): CageLocation {
  return {
    id: 'cage-every-field',
    species: 'Rabbit',
    label: 'Row 1 Hutch',
    section: 'Barn A',
    capacity: 4,
    notes: 'Cage notes',
    unitType: 'hutch',
    feedLotName: 'Lot A',
    feedStockRemaining: 12.5,
    feedStockUnit: 'lbs',
    dailyRationNote: 'One cup daily',
    feedLowThreshold: 2,
    maintenanceIntervalDays: 30,
    maintenanceTaskLabel: 'Clean hutch',
    lastMaintenanceDateIso: '2026-04-01',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One task with every field set. */
function everyFieldTask(): WorkspaceTask {
  return {
    id: 'task-every-field',
    species: 'Rabbit',
    title: 'Check water',
    category: 'Care',
    priority: 'High',
    startDateIso: '2026-06-01',
    dueDateIso: '2026-06-15',
    assigneeZone: 'Nursery',
    linkedAnimalId: 'animal-every-field',
    linkedAnimalName: 'Every Field',
    linkedBreedingId: 'breeding-every-field',
    completed: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One care log with every field set. */
function everyFieldCareLog(): CareLog {
  return {
    id: 'care-every-field',
    species: 'Rabbit',
    animalId: 'animal-every-field',
    dateIso: '2026-06-03',
    type: 'Health / Vet',
    title: 'Health check',
    weightGrams: 3210,
    showLegEarned: false,
    medicationName: 'Medicine',
    dosage: '1 ml',
    administrationRoute: 'Oral',
    withdrawalDays: 7,
    withdrawalClearDateIso: '2026-06-10',
    bodyConditionScore: 4.5,
    bodyConditionScale: 9,
    famachaScore: 3,
    fecalEggCount: 150,
    ultrasoundResult: 'Positive',
    ultrasoundFetalCount: 4,
    notes: 'Care notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One show with every field set. */
function everyFieldShow(): ShowEvent {
  return {
    id: 'show-every-field',
    species: 'Rabbit',
    name: 'County Fair',
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-07-01',
    entryDeadlineIso: '2026-06-01',
    enteredAnimalIds: ['animal-every-field'],
    results: [
      {
        animalId: 'animal-every-field',
        classPlacement: '1st',
        awards: ['BOB'],
        judgeName: 'Judge Name',
        judgeNotes: 'Judge notes',
        legsEarned: 1,
        pointsEarned: 5,
        legCertificateNumber: 'LEG-1',
        importShowName: 'County Fair',
        importShowAward: 'Best of Breed',
        awardNotes: 'Best of Breed',
        eLegAttachments: [
          {
            id: 'eleg-every-field',
            fileName: 'leg.png',
            mimeType: 'image/png',
            width: 32,
            height: 32,
            storedBytes: 128,
            thumbnailDataUrl: SAMPLE_DATA_URL,
            dataUrl: SAMPLE_DATA_URL,
            caption: 'Leg certificate',
            addedAtIso: '2026-07-01T00:00:00.000Z',
          },
        ],
      },
    ],
    notes: 'Show notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One feed batch with every field set. */
function everyFieldFeedBatch(): FeedBatch {
  return {
    id: 'feed-batch-every-field',
    species: 'Rabbit',
    brand: 'Brand Name',
    productName: 'Pellets',
    lotNumber: 'LOT-1',
    millCode: 'MILL-1',
    manufactureDateIso: '2026-02-01',
    purchaseDateIso: '2026-02-10',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 75,
    lowStockThreshold: 10,
    totalCostCents: 4500,
    supplierName: 'Feed Store',
    proteinPercent: 18.5,
    notes: 'Feed notes',
    tagPhotoDataUrl: SAMPLE_DATA_URL,
    tagPhotoThumbnailDataUrl: SAMPLE_DATA_URL,
    tagPhotoMimeType: 'image/png',
    tagPhotoBytes: 2048,
    tagPhotoCapturedDateIso: '2026-02-10',
    tagPhotoPurgedAtIso: '2026-03-01T00:00:00.000Z',
    tagPhotoBytesReclaimed: 1024,
    ocrRawText: 'Lot text',
    ocrConfidence: 88.5,
    ocrManualOverride: true,
    recallFlagged: true,
    recallNote: 'Recall note',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One feed allocation with every field set. */
function everyFieldFeedAllocation(): FeedAllocation {
  return {
    id: 'feed-allocation-every-field',
    species: 'Rabbit',
    feedBatchId: 'feed-batch-every-field',
    targetType: 'cage',
    targetId: 'cage-every-field',
    targetLabel: 'Row 1 Hutch',
    dateIso: '2026-06-05',
    quantity: 3.5,
    unit: 'lbs',
    notes: 'Allocation notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One ledger entry with every field set. */
function everyFieldLedgerEntry(): LedgerEntry {
  return {
    id: 'ledger-every-field',
    species: 'Rabbit',
    dateIso: '2026-06-06',
    entryType: 'income',
    category: 'feed',
    amountCents: 2500,
    title: 'Feed purchase',
    vendorOrParty: 'Feed Store',
    linkedAnimalId: 'animal-every-field',
    linkedBreedingId: 'breeding-every-field',
    linkedFeedBatchId: 'feed-batch-every-field',
    linkedProjectId: 'project-every-field',
    receiptPhotoDataUrl: SAMPLE_DATA_URL,
    receiptPhotoThumbnailDataUrl: SAMPLE_DATA_URL,
    receiptPhotoMimeType: 'image/png',
    receiptPhotoBytes: 1234,
    notes: 'Ledger notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One processing log with every field set. */
function everyFieldProcessingLog(): ProcessingLog {
  return {
    id: 'processing-every-field',
    species: 'Rabbit',
    title: 'Processing batch',
    linkedAnimalId: 'animal-every-field',
    linkedBreedingId: 'breeding-every-field',
    scheduledDateIso: '2026-06-10',
    harvestDateIso: '2026-06-11',
    status: 'Processed',
    animalCount: 2,
    liveWeightGrams: 2000,
    dressedWeightGrams: 1100,
    dressOutPercent: 55,
    peltCount: 1,
    peltGrade: 'Prime',
    peltColorNotes: 'White',
    processingCostCents: 3000,
    meatValueCents: 4000,
    peltValueCents: 2000,
    notes: 'Processing notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One youth project book with every field set. */
function everyFieldYouthProjectBook(): YouthProjectBook {
  return {
    id: 'project-every-field',
    species: 'Rabbit',
    organization: '4-H',
    projectTitle: 'Rabbit project',
    memberName: 'Member Name',
    clubOrChapter: 'Club Name',
    leaderOrAdvisor: 'Leader Name',
    projectYear: '2026',
    startDateIso: '2026-01-01',
    endDateIso: '2026-12-31',
    status: 'Completed',
    linkedAnimalIds: ['animal-every-field'],
    linkedBreedingIds: ['breeding-every-field'],
    startingInventoryValueCents: 10000,
    endingInventoryValueCents: 15000,
    feedLogs: [
      {
        id: 'yfl-1',
        dateIso: '2026-02-01',
        feedType: 'Pellets',
        quantity: 2.5,
        unit: 'lbs',
        costCents: 1200,
        linkedFeedBatchId: 'feed-batch-every-field',
        notes: 'Feed note',
      },
    ],
    goalsAndReflection: 'Goals text',
    showAndCommunityNotes: 'Show notes',
    notes: 'Project notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One client contact with every field set. */
function everyFieldClientContact(): ClientContact {
  return {
    id: 'client-every-field',
    species: 'Rabbit',
    fullName: 'Buyer Name',
    ranchOrHerdName: 'Buyer Farm',
    email: 'buyer@example.com',
    phone: '555-0100',
    preferredContact: 'email',
    clientKind: 'show_breeder',
    cityState: 'Sample City, ST',
    shippingAddress: '1 Farm Road',
    tags: ['buyer'],
    notes: 'Client notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One waitlist entry with every field set. */
function everyFieldWaitlistEntry(): WaitlistEntry {
  return {
    id: 'waitlist-every-field',
    species: 'Rabbit',
    clientId: 'client-every-field',
    clientName: 'Buyer Name',
    priorityRank: 2,
    status: 'Active',
    intent: 'Show / Breeding',
    desiredBreed: 'Angora',
    desiredVariety: 'Chestnut',
    preferredSex: 'Female',
    preferredBreedingId: 'breeding-every-field',
    requestedByDateIso: '2026-07-01',
    inquiryDateIso: '2026-06-01',
    followUpDateIso: '2026-06-15',
    lastContactedDateIso: '2026-06-10',
    maxBudgetCents: 25000,
    notes: 'Waitlist notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One reservation with every field set. */
function everyFieldAnimalReservation(): AnimalReservation {
  return {
    id: 'reservation-every-field',
    species: 'Rabbit',
    agreementNumber: 'AGR-1',
    clientId: 'client-every-field',
    clientName: 'Buyer Name',
    waitlistEntryId: 'waitlist-every-field',
    animalId: 'animal-every-field',
    breedingId: 'breeding-every-field',
    pickOrder: 1,
    itemLabel: 'One doe',
    status: 'Deposit Paid',
    reservedDateIso: '2026-06-01',
    holdExpiresDateIso: '2026-06-08',
    totalPriceCents: 20000,
    depositRequiredCents: 5000,
    depositPaidCents: 5000,
    depositDueDateIso: '2026-06-05',
    depositPaidDateIso: '2026-06-04',
    pickupScheduledDateIso: '2026-07-01',
    completedDateIso: '2026-07-02',
    balanceReminderDateIso: '2026-06-25',
    paymentMethod: 'Cash',
    ledgerEntryId: 'ledger-every-field',
    termsSummary: 'Terms text',
    healthGuaranteeNotes: 'Health notes',
    notes: 'Reservation notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One wool harvest with every field set. */
function everyFieldWoolHarvest(): WoolHarvest {
  return {
    id: 'wool-every-field',
    species: 'Rabbit',
    animalId: 'animal-every-field',
    harvestDateIso: '2026-05-01',
    shearingIntervalDays: 90,
    primeWeightGrams: 350,
    gradeWeightGrams: 50,
    harvestMethod: 'Shear',
    stapleLengthMm: 100,
    iagarbScore: {
      weightPts: 20,
      bodyTypePts: 20,
      densityLengthPts: 15,
      uniformityPts: 15,
      texturePts: 15,
      furnishingsPts: 10,
      conditionPts: 5,
      totalPts: 100,
      evaluatorName: 'Judge Name',
      evaluationDateIso: '2026-05-02',
    },
    witnessedBy: 'Witness Name',
    notes: 'Wool notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One mileage log with every field set. */
function everyFieldMileageLog(): MileageLog {
  return {
    id: 'mileage-every-field',
    species: 'Rabbit',
    dateIso: '2026-06-07',
    purpose: 'Show Travel',
    origin: 'Home Farm',
    destination: 'Fairgrounds',
    roundTrip: true,
    miles: 12.5,
    odometerStart: 1000,
    odometerEnd: 1012.5,
    rateCentsPerMile: 70,
    parkingAndTollsCents: 1500,
    linkedShowId: 'show-every-field',
    linkedClientId: 'client-every-field',
    vehicleLabel: 'Truck',
    taxDeductible: true,
    notes: 'Mileage notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One journal entry with every field set. */
function everyFieldJournalEntry(): JournalEntry {
  return {
    id: 'journal-every-field',
    species: 'Rabbit',
    entryDateIso: '2026-06-08',
    title: 'Journal title',
    body: 'Journal body text.',
    colorCategory: 'sky',
    starRating: 4,
    tags: ['health', 'care'],
    pinned: true,
    linkedAnimalIds: ['animal-every-field'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One judge club contact with every field set. */
function everyFieldJudgeClubContact(): JudgeClubContact {
  return {
    id: 'judge-club-every-field',
    species: 'Rabbit',
    clubName: 'Show Club',
    sanctioningBody: 'ARBA',
    contactPerson: 'Contact Person',
    roleTitle: 'Show Secretary',
    email: 'club@example.com',
    phone: '555-0200',
    cityState: 'Sample City, ST',
    venueName: 'Fairgrounds',
    notes: 'Club notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One judge assignment with every field set. */
function everyFieldJudgeAssignment(): JudgeAssignment {
  return {
    id: 'judge-assignment-every-field',
    species: 'Rabbit',
    showName: 'County Fair',
    clubId: 'judge-club-every-field',
    clubName: 'Show Club',
    sanctioningBody: 'ARBA',
    showDateIso: '2026-07-01',
    endDateIso: '2026-07-03',
    location: 'Fairgrounds',
    venueAddress: '1 Fair Road',
    assignmentRole: 'All-Breed Open',
    breedsAssigned: 'Angora',
    bidStatus: 'Contracted',
    bidSubmittedDateIso: '2026-05-01',
    bidResponseDueIso: '2026-05-15',
    contractStatus: 'Signed by Both',
    contractNumber: 'CON-1',
    contractSignedDateIso: '2026-05-20',
    judgingFeeCents: 50000,
    perDiemCents: 7500,
    hotelProvided: true,
    mileageReimbursementRateCents: 70,
    estimatedMiles: 120.5,
    actualMiles: 125.5,
    linkedMileageLogId: 'mileage-every-field',
    feePaid: true,
    feePaidDateIso: '2026-07-04',
    contractTermsSummary: 'Contract terms',
    notes: 'Assignment notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One judge expense with every field set. */
function everyFieldJudgeExpense(): JudgeExpense {
  return {
    id: 'judge-expense-every-field',
    species: 'Rabbit',
    assignmentId: 'judge-assignment-every-field',
    dateIso: '2026-07-02',
    category: 'Lodging / Hotel',
    description: 'Hotel stay',
    vendor: 'Hotel Name',
    amountCents: 12500,
    reimbursable: true,
    reimbursed: true,
    reimbursedDateIso: '2026-07-10',
    taxDeductible: true,
    notes: 'Expense notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One species profile with every field set. */
function everyFieldSpeciesProfile(): SpeciesProfile {
  return {
    id: 'species-every-field',
    name: 'Angora Rabbit',
    sortOrder: 1,
    defaultAnimalPrefix: 'AR',
    preferredUnit: 'lbs',
    memoText: 'Species memo.',
    memoUpdatedAt: '2026-01-03T00:00:00.000Z',
    gestationDays: 31,
    rebreedDaysAfterBirth: 28,
    weanDaysAfterBirth: 42,
    maturityDays: 180,
    juniorAgeMonths: 6,
    birthEventLabel: 'Kindling',
    maleLabel: 'Buck',
    femaleLabel: 'Doe',
    offspringLabel: 'Kit',
    exampleBreeds: ['Angora'],
    milestones: [
      {
        label: 'Nestbox check',
        relativeTo: 'BEFORE_BIRTH',
        daysOffset: -3,
        category: 'Nestbox',
        priority: 'High',
      },
    ],
    breedOverrides: [
      {
        breed: 'Angora',
        gestationDays: 31,
        weanDaysAfterBirth: 42,
        rebreedDaysAfterBirth: 28,
        maturityDays: 180,
        milestoneOverrides: [{ label: 'Nestbox check', daysOffset: 2 }],
      },
    ],
    targetWeightCurve: [{ ageDays: 30, weightGrams: 800, label: '30 days' }],
    crossbreed: {
      naming: 'cross-name',
      muttBreed: '',
      autoPromote: true,
      pedigreeDepth: 3,
    },
    earNumberUniqueness: 'Breed',
    recordStillbornOffspring: true,
    customFields: [{ id: 'field-1', label: 'Sample field', type: 'text' }],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** Workspace settings with every field set. */
function everyFieldSettings(): WorkspaceSettings {
  return {
    id: 'workspace_settings',
    workspaceName: 'Willow Farm',
    breederName: 'Kim',
    preferredUnit: 'lbs',
    currencyCode: 'USD',
    defaultSpecies: 'Rabbit',
    pinnedLandingSpecies: 'Rabbit',
    defaultGenerations: 4,
    pedigreePreviewGenerations: 4,
    themeMode: 'dark',
    customColors: {
      lightPrimary: '#2D5E3F',
      lightAccent: '#8C3F20',
      lightMale: '#366685',
      lightCanvas: '#F2E9DA',
      lightSurface: '#FAF5EB',
      darkPrimary: '#8DD6A3',
      darkAccent: '#783519',
      darkMale: '#88C0E6',
      darkCanvas: '#0F1611',
      darkSurface: '#172219',
    },
    imageOptimizationPreset: 'compact',
    workspaceNameOnboarded: true,
    setupCompletedAt: '2026-01-01T00:00:00.000Z',
    initialWorkspaceMode: 'empty',
    ignoredTaskIds: ['task-1'],
    dismissedTaskGroupKeys: { Rabbit: ['group-one'] },
    dismissedMemoAlertSignatures: { Rabbit: 'sig-one' },
    recurringChoreDays: { 'task-feed-rabbits': 7 },
    allSpeciesMemoText: 'All species note.',
    allSpeciesMemoUpdatedAt: '2026-01-02T00:00:00.000Z',
    speciesHubBlockOrder: { Rabbit: ['tasks', 'breedings'] },
    speciesHerdView: { Rabbit: 'by-breed' },
    includePhotoOnPedigree: true,
    breederLogoDataUrl: SAMPLE_DATA_URL,
    breederEmail: 'breeder@example.com',
    breederPhone: '555-0300',
    breederAddress: '1 Farm Road',
    breederLocation: 'Sample City, ST',
    breederZip: '62701',
    breederCountry: 'USA',
    breederWebsite: 'https://example.com',
    showcaseTagline: 'Breeder tagline',
    calendarSync: {
      autoAddNewTasks: true,
      includeBreedingTasks: true,
      includeManualTasks: true,
      reminderTimeLocal: '08:00',
      alarmEnabled: true,
      alarmMinutesBefore: 15,
      alarmMinutesBeforeList: [15, 5],
      includeAnimalPrefix: true,
      includeAnimalName: true,
      deliveryMode: 'google_calendar',
      googleCalendarId: 'primary',
      googleCalendarName: 'Primary Google Calendar',
      googleCalendarOAuthClientId: 'client-id-123',
    },
    calendarImport: {
      speciesCodes: { Rabbit: 'RAB' },
      identifierField: 'full',
      pairOrder: 'dam-first',
      titlesHaveNoSpeciesCode: true,
      defaultSpeciesName: 'Rabbit',
    },
    weatherForecast: {
      enabled: true,
      locationLabel: 'Home Farm',
      latitude: 44.5,
      longitude: -93.25,
      temperatureUnit: 'C',
      promptAnswered: true,
    },
    barnTemperatureLogs: [
      { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: 'Hot afternoon' },
    ],
    barnTemperatureAlertThresholds: { unit: '°F', highTemp: 85, lowTemp: 32 },
    autoOffloadRetiredToOpfs: true,
    feedTagPurgeWindowDays: 60,
    enableJudgeNotebook: true,
    showShowBreederTerms: false,
    lastBackupMeta: {
      exportedAtIso: '2026-12-01T10:00:00.000Z',
      format: 'json',
      fileName: 'backup.json',
    },
    lastRestoreMeta: {
      restoredAtIso: '2026-12-02T11:00:00.000Z',
      fileName: 'restore.zip',
      format: 'zip',
    },
    backupReminderSnoozedUntilMs: 1790000000000,
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** The sample record must set every field the type permits, or the check says which one it missed. */
function uncoveredFields(fields: string[], sample: object): string[] {
  return fields.filter((field) => !NOT_RECORD_CONTENT.has(field) && !(field in sample));
}

/** Field-by-field comparison; every difference is named. */
function differences(
  sample: Record<string, unknown>,
  restored: Record<string, unknown>,
  fields: string[]
): string[] {
  const problems: string[] = [];
  for (const field of fields) {
    // Skipped by name, with its reason: the store assigns `_rev` on write and SQLite rows carry
    // none, so copying it back from a file would fight the counter. Any other field must match.
    if (NOT_RECORD_CONTENT.has(field)) continue;
    if (!(field in restored)) {
      problems.push(`${field} is missing on the way back`);
      continue;
    }
    const before = JSON.stringify(sample[field]);
    const after = JSON.stringify(restored[field]);
    if (before !== after) problems.push(`${field} changed: ${before} -> ${after}`);
  }
  return problems;
}

/** Finds one restored row by id, or names the type when it is missing. */
function restoredById<T extends { id: string }>(
  rows: readonly T[] | undefined,
  id: string
): T | undefined {
  return (rows ?? []).find((row) => row.id === id);
}

describe('DEF-DEL-INUSE check: backup-keeps-every-field', () => {
  it('returns every field of every snapshot record type through the compressed vault', () => {
    const sampleAnimal = everyFieldAnimal();
    const sampleBreeding = everyFieldBreeding();
    const samplePhoto = everyFieldAnimalPhoto();
    const sampleCage = everyFieldCage();
    const sampleTask = everyFieldTask();
    const sampleCareLog = everyFieldCareLog();
    const sampleShow = everyFieldShow();
    const sampleFeedBatch = everyFieldFeedBatch();
    const sampleFeedAllocation = everyFieldFeedAllocation();
    const sampleLedgerEntry = everyFieldLedgerEntry();
    const sampleProcessingLog = everyFieldProcessingLog();
    const sampleYouthProjectBook = everyFieldYouthProjectBook();
    const sampleClientContact = everyFieldClientContact();
    const sampleWaitlistEntry = everyFieldWaitlistEntry();
    const sampleAnimalReservation = everyFieldAnimalReservation();
    const sampleWoolHarvest = everyFieldWoolHarvest();
    const sampleMileageLog = everyFieldMileageLog();
    const sampleJournalEntry = everyFieldJournalEntry();
    const sampleJudgeClubContact = everyFieldJudgeClubContact();
    const sampleJudgeAssignment = everyFieldJudgeAssignment();
    const sampleJudgeExpense = everyFieldJudgeExpense();
    const sampleSpeciesProfile = everyFieldSpeciesProfile();
    const sampleSettings = everyFieldSettings();

    const snapshot: WorkspaceSnapshot = {
      ...buildEmptyShellSnapshot(),
      settings: sampleSettings,
      speciesProfiles: [sampleSpeciesProfile],
      animals: [sampleAnimal],
      animalPhotos: [samplePhoto],
      cages: [sampleCage],
      breedings: [sampleBreeding],
      tasks: [sampleTask],
      careLogs: [sampleCareLog],
      shows: [sampleShow],
      feedBatches: [sampleFeedBatch],
      feedAllocations: [sampleFeedAllocation],
      ledgerEntries: [sampleLedgerEntry],
      processingLogs: [sampleProcessingLog],
      youthProjectBooks: [sampleYouthProjectBook],
      clientContacts: [sampleClientContact],
      waitlistEntries: [sampleWaitlistEntry],
      animalReservations: [sampleAnimalReservation],
      woolHarvests: [sampleWoolHarvest],
      mileageLogs: [sampleMileageLog],
      journalEntries: [sampleJournalEntry],
      judgeClubs: [sampleJudgeClubContact],
      judgeAssignments: [sampleJudgeAssignment],
      judgeExpenses: [sampleJudgeExpense],
    };

    const { zipBytes } = serializeCompressedVaultBackupZip(snapshot, { kind: 'manual' });
    const restored = deserializeVaultBackupPayload(
      zipBytes,
      snapshot.settings,
      'every-field.vault.zip'
    ).snapshot;

    const checks: {
      type: string;
      sourceFile: string;
      sample: object;
      restored: object | undefined;
    }[] = [
      {
        type: 'Animal',
        sourceFile: 'herdRecords.ts',
        sample: sampleAnimal,
        restored: restoredById(restored.animals, sampleAnimal.id),
      },
      {
        type: 'AnimalPhoto',
        sourceFile: 'herdRecords.ts',
        sample: samplePhoto,
        restored: restoredById(restored.animalPhotos, samplePhoto.id),
      },
      {
        type: 'CageLocation',
        sourceFile: 'herdRecords.ts',
        sample: sampleCage,
        restored: restoredById(restored.cages, sampleCage.id),
      },
      {
        type: 'BreedingRecord',
        sourceFile: 'herdRecords.ts',
        sample: sampleBreeding,
        restored: restoredById(restored.breedings, sampleBreeding.id),
      },
      {
        type: 'WorkspaceTask',
        sourceFile: 'herdRecords.ts',
        sample: sampleTask,
        restored: restoredById(restored.tasks, sampleTask.id),
      },
      {
        type: 'CareLog',
        sourceFile: 'herdRecords.ts',
        sample: sampleCareLog,
        restored: restoredById(restored.careLogs, sampleCareLog.id),
      },
      {
        type: 'ShowEvent',
        sourceFile: 'herdRecords.ts',
        sample: sampleShow,
        restored: restoredById(restored.shows, sampleShow.id),
      },
      {
        type: 'FeedBatch',
        sourceFile: 'herdRecords.ts',
        sample: sampleFeedBatch,
        restored: restoredById(restored.feedBatches, sampleFeedBatch.id),
      },
      {
        type: 'FeedAllocation',
        sourceFile: 'herdRecords.ts',
        sample: sampleFeedAllocation,
        restored: restoredById(restored.feedAllocations, sampleFeedAllocation.id),
      },
      {
        type: 'LedgerEntry',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleLedgerEntry,
        restored: restoredById(restored.ledgerEntries, sampleLedgerEntry.id),
      },
      {
        type: 'ProcessingLog',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleProcessingLog,
        restored: restoredById(restored.processingLogs, sampleProcessingLog.id),
      },
      {
        type: 'YouthProjectBook',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleYouthProjectBook,
        restored: restoredById(restored.youthProjectBooks, sampleYouthProjectBook.id),
      },
      {
        type: 'ClientContact',
        sourceFile: 'clientRecords.ts',
        sample: sampleClientContact,
        restored: restoredById(restored.clientContacts, sampleClientContact.id),
      },
      {
        type: 'WaitlistEntry',
        sourceFile: 'clientRecords.ts',
        sample: sampleWaitlistEntry,
        restored: restoredById(restored.waitlistEntries, sampleWaitlistEntry.id),
      },
      {
        type: 'AnimalReservation',
        sourceFile: 'clientRecords.ts',
        sample: sampleAnimalReservation,
        restored: restoredById(restored.animalReservations, sampleAnimalReservation.id),
      },
      {
        type: 'WoolHarvest',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleWoolHarvest,
        restored: restoredById(restored.woolHarvests, sampleWoolHarvest.id),
      },
      {
        type: 'MileageLog',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleMileageLog,
        restored: restoredById(restored.mileageLogs, sampleMileageLog.id),
      },
      {
        type: 'JournalEntry',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleJournalEntry,
        restored: restoredById(restored.journalEntries, sampleJournalEntry.id),
      },
      {
        type: 'JudgeClubContact',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleJudgeClubContact,
        restored: restoredById(restored.judgeClubs, sampleJudgeClubContact.id),
      },
      {
        type: 'JudgeAssignment',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleJudgeAssignment,
        restored: restoredById(restored.judgeAssignments, sampleJudgeAssignment.id),
      },
      {
        type: 'JudgeExpense',
        sourceFile: 'ledgerAndModules.ts',
        sample: sampleJudgeExpense,
        restored: restoredById(restored.judgeExpenses, sampleJudgeExpense.id),
      },
      {
        type: 'SpeciesProfile',
        sourceFile: 'settingsAndSpecies.ts',
        sample: sampleSpeciesProfile,
        restored: restoredById(restored.speciesProfiles, sampleSpeciesProfile.id),
      },
      {
        type: 'WorkspaceSettings',
        sourceFile: 'settingsAndSpecies.ts',
        sample: sampleSettings,
        restored: restored.settings,
      },
    ];

    for (const check of checks) {
      const fields = fieldsOf(check.sourceFile, check.type);
      // A field added to the type lands here first: the sample does not set it yet.
      expect(
        uncoveredFields(fields, check.sample),
        `${check.type} fields the sample does not set`
      ).toEqual([]);
      expect(check.restored, `${check.type} is missing from the restored snapshot`).toBeTruthy();
      if (!check.restored) continue;
      expect(
        differences(
          check.sample as unknown as Record<string, unknown>,
          check.restored as unknown as Record<string, unknown>,
          fields
        ),
        `${check.type} fields lost or changed by the backup`
      ).toEqual([]);
    }
  });
});
