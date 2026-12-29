/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * One valid row per workspace collection, shared by the SQLite collection suite and the JSON
 * fallback suite so both exercise the same shapes. Each builder takes its own id; overrides are
 * accepted where a caller needs one field changed.
 */

import type {
  AnimalPhoto,
  AnimalReservation,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  ShowEvent,
  WaitlistEntry,
  WoolHarvest,
  WorkspaceTask,
  YouthProjectBook,
} from '../../../domain/models';

export const TS = '2026-06-01T12:00:00.000Z';
export const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
export const FULL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

export function makePhoto(id: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId: 'a-1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 68,
    storedBytes: 68,
    thumbnailDataUrl: THUMB,
    dataUrl: FULL,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

export function makeCage(id: string): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label: 'R-1',
    section: 'Barn',
    capacity: 2,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeBreeding(id: string): BreedingRecord {
  return {
    id,
    species: 'Rabbit',
    sireId: 'a-1',
    damId: 'a-2',
    sireName: 'Sire',
    damName: 'Dam',
    bredDateIso: '2026-02-01',
    expectedDueDateIso: '2026-03-04',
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
  };
}

export function makeTask(id: string): WorkspaceTask {
  return {
    id,
    species: 'Rabbit',
    title: 'Clean nestbox',
    category: 'Nestbox',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeCareLog(id: string): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId: 'a-1',
    dateIso: '2026-02-02',
    type: 'Weight Check',
    title: 'Weight check',
    weightGrams: 4000,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeShow(id: string): ShowEvent {
  return {
    id,
    species: 'Rabbit',
    name: 'Spring Show',
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-04-01',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeFeedBatch(id: string, overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: 'Purina',
    productName: 'Complete',
    lotNumber: 'L-1',
    millCode: '7',
    manufactureDateIso: '',
    purchaseDateIso: '2026-02-01',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 90,
    lowStockThreshold: 10,
    supplierName: 'Feed Co',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

export function makeAllocation(id: string): FeedAllocation {
  return {
    id,
    species: 'Rabbit',
    feedBatchId: 'batch-1',
    targetType: 'general',
    targetId: '',
    targetLabel: 'General Facility',
    dateIso: '2026-02-10',
    quantity: 5,
    unit: 'lbs',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeLedgerEntry(id: string): LedgerEntry {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-02-01',
    entryType: 'income',
    category: 'animal_sale',
    amountCents: 5000,
    title: 'Sale',
    vendorOrParty: 'Buyer',
    receiptPhotoDataUrl: FULL,
    receiptPhotoThumbnailDataUrl: THUMB,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeProcessingLog(id: string): ProcessingLog {
  return {
    id,
    species: 'Rabbit',
    title: 'Batch',
    scheduledDateIso: '',
    harvestDateIso: '',
    status: 'Processed',
    animalCount: 2,
    liveWeightGrams: 4000,
    dressedWeightGrams: 2000,
    peltCount: 2,
    peltGrade: 'Prime',
    peltColorNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeYouthBook(id: string): YouthProjectBook {
  return {
    id,
    species: 'Rabbit',
    organization: '4-H',
    projectTitle: 'Meat Pen',
    memberName: 'Ada',
    clubOrChapter: '',
    leaderOrAdvisor: '',
    projectYear: '2026',
    startDateIso: '2026-01-01',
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
  };
}

export function makeClient(id: string): ClientContact {
  return {
    id,
    species: 'Rabbit',
    fullName: 'Ada Lovelace',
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
  };
}

export function makeWaitlist(id: string): WaitlistEntry {
  return {
    id,
    species: 'Rabbit',
    clientId: 'client-1',
    clientName: 'Ada Lovelace',
    priorityRank: 1,
    status: 'Active',
    intent: 'Show / Breeding',
    desiredBreed: '',
    desiredVariety: '',
    preferredSex: 'Any',
    requestedByDateIso: '',
    inquiryDateIso: '2026-02-01',
    followUpDateIso: '',
    lastContactedDateIso: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeReservation(id: string): AnimalReservation {
  return {
    id,
    species: 'Rabbit',
    agreementNumber: 'SA-0001',
    clientId: 'client-1',
    clientName: 'Ada Lovelace',
    itemLabel: 'Reserved Animal / Pick',
    status: 'Deposit Paid',
    reservedDateIso: '2026-02-01',
    holdExpiresDateIso: '',
    totalPriceCents: 6000,
    depositRequiredCents: 5000,
    depositPaidCents: 5000,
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
  };
}

export function makeWool(id: string): WoolHarvest {
  return {
    id,
    species: 'Rabbit',
    animalId: 'a-1',
    harvestDateIso: '2026-02-01',
    primeWeightGrams: 100,
    gradeWeightGrams: 20,
    harvestMethod: 'Shear',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeMileage(id: string): MileageLog {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-02-01',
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
  };
}

export function makeJournal(id: string): JournalEntry {
  return {
    id,
    species: 'Rabbit',
    entryDateIso: '2026-02-01',
    title: 'Note',
    body: '',
    colorCategory: 'sage',
    starRating: 0,
    tags: [],
    pinned: false,
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeJudgeClub(id: string): JudgeClubContact {
  return {
    id,
    species: 'Rabbit',
    clubName: 'River Valley',
    sanctioningBody: 'ARBA',
    contactPerson: '',
    roleTitle: '',
    email: '',
    phone: '',
    cityState: '',
    venueName: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeJudgeAssignment(id: string): JudgeAssignment {
  return {
    id,
    species: 'Rabbit',
    showName: 'Spring Show',
    clubName: '',
    sanctioningBody: 'ARBA',
    showDateIso: '2026-04-01',
    endDateIso: '',
    location: '',
    venueAddress: '',
    assignmentRole: '',
    breedsAssigned: '',
    bidStatus: 'Bid Submitted',
    bidSubmittedDateIso: '',
    bidResponseDueIso: '',
    contractStatus: 'Not Sent',
    contractNumber: '',
    contractSignedDateIso: '',
    judgingFeeCents: 0,
    perDiemCents: 0,
    hotelProvided: false,
    mileageReimbursementRateCents: 70,
    estimatedMiles: 0,
    actualMiles: 0,
    feePaid: false,
    feePaidDateIso: '',
    contractTermsSummary: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

export function makeJudgeExpense(id: string): JudgeExpense {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-02-01',
    category: 'Lodging / Hotel',
    description: 'Hotel',
    vendor: '',
    amountCents: 1500,
    reimbursable: false,
    reimbursed: false,
    reimbursedDateIso: '',
    taxDeductible: true,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}
