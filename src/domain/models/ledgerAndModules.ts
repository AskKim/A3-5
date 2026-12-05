/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ledger, processing, youth, wool, mileage, journal, judge, and WorkspaceSnapshot shapes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module record types and WorkspaceSnapshot aggregate (zero DOM dependencies).
 */

import type {
  AnimalStatus,
  CareLogType,
  OwnershipType,
  ServiceFeeDirection,
  TaskCategory,
  TaskPriority,
} from './primitives';
import type { SpeciesProfile, WorkspaceSettings } from './settingsAndSpecies';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CageLocation,
  CareLog,
  FeedAllocation,
  FeedBatch,
  ShowEvent,
  WorkspaceTask,
} from './herdRecords';

export type LedgerEntryType = 'expense' | 'income';

/** Ledger bucket a transaction is filed under. */
export type LedgerCategory =
  | 'feed'
  | 'bedding'
  | 'vet'
  | 'equipment'
  | 'processing'
  | 'show_entry'
  | 'supplies'
  | 'animal_sale'
  | 'stud_fee'
  | 'meat_pelt_sale'
  | 'grant_sponsor'
  | 'other';

/** Ledger categories with labels and their default direction. */
export const LEDGER_CATEGORY_OPTIONS: ReadonlyArray<{
  value: LedgerCategory;
  label: string;
  defaultType: LedgerEntryType;
}> = [
  { value: 'feed', label: 'Feed & Supplements', defaultType: 'expense' },
  { value: 'bedding', label: 'Bedding & Litter', defaultType: 'expense' },
  { value: 'vet', label: 'Veterinary & Medication', defaultType: 'expense' },
  { value: 'equipment', label: 'Cages, Hutches & Equipment', defaultType: 'expense' },
  { value: 'processing', label: 'Butcher & Pelt Processing', defaultType: 'expense' },
  { value: 'show_entry', label: 'Show Entries & Travel', defaultType: 'expense' },
  { value: 'supplies', label: 'Supplies & Tattoos', defaultType: 'expense' },
  { value: 'animal_sale', label: 'Animal / Offspring Sale', defaultType: 'income' },
  { value: 'stud_fee', label: 'Stud / Service Fee', defaultType: 'income' },
  { value: 'meat_pelt_sale', label: 'Meat & Pelt Sale', defaultType: 'income' },
  { value: 'grant_sponsor', label: 'Fair Premium / Grant / Sponsor', defaultType: 'income' },
  { value: 'other', label: 'Other Income / Expense', defaultType: 'expense' },
];

/** Coerces stored text to income or expense. */
export function normalizeLedgerEntryType(
  raw: unknown,
  fallback: LedgerEntryType = 'expense'
): LedgerEntryType {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'income' || clean === 'revenue' || clean === 'sale') return 'income';
  if (clean === 'expense' || clean === 'cost') return 'expense';
  return fallback;
}

/** Matches a stored category by keyword, else the fallback. */
export function normalizeLedgerCategory(
  raw: unknown,
  fallback: LedgerCategory = 'other'
): LedgerCategory {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  const valid = new Set<LedgerCategory>(LEDGER_CATEGORY_OPTIONS.map((o) => o.value));
  if (valid.has(clean as LedgerCategory)) {
    return clean as LedgerCategory;
  }
  if (clean.includes('feed')) return 'feed';
  if (clean.includes('bed')) return 'bedding';
  if (clean.includes('vet') || clean.includes('med')) return 'vet';
  if (clean.includes('equip') || clean.includes('cage') || clean.includes('hutch')) return 'equipment';
  if (clean.includes('process') || clean.includes('butcher')) return 'processing';
  if (clean.includes('show')) return 'show_entry';
  if (clean.includes('suppl')) return 'supplies';
  if (clean.includes('meat') || clean.includes('pelt')) return 'meat_pelt_sale';
  if (clean.includes('stud')) return 'stud_fee';
  if (clean.includes('grant') || clean.includes('premium')) return 'grant_sponsor';
  if (clean.includes('sale')) return 'animal_sale';
  return fallback;
}

/**
 * General workspace income or expense entry with optional animal, litter, feed lot, or 4-H/FFA project
 * linkage and optional compressed receipt photo attachment.
 */
export interface LedgerEntry {
  id: string;
  species: string;
  dateIso: string; // YYYY-MM-DD
  entryType: LedgerEntryType;
  category: LedgerCategory;
  amountCents: number;
  title: string;
  vendorOrParty: string;
  linkedAnimalId?: string;
  linkedBreedingId?: string;
  linkedFeedBatchId?: string;
  linkedProjectId?: string;
  receiptPhotoDataUrl?: string;
  receiptPhotoThumbnailDataUrl?: string;
  receiptPhotoMimeType?: string;
  receiptPhotoBytes?: number;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Status of a meat and pelt processing log. */
export type ProcessingStatus = 'Scheduled' | 'Processed' | 'Cancelled';

/** Pelt quality grade. */
export type PeltGrade = '' | 'Prime' | 'No. 1' | 'No. 2' | 'No. 3' | 'Cull' | 'Not Saved';

/** Pelt grades with UI labels. */
export const PELT_GRADE_OPTIONS: ReadonlyArray<{ value: PeltGrade; label: string }> = [
  { value: '', label: 'Unspecified' },
  { value: 'Prime', label: 'Prime (Dense, Even Fur)' },
  { value: 'No. 1', label: 'No. 1 (Clean, Minor Flaws)' },
  { value: 'No. 2', label: 'No. 2 (Moderate Molt / Guard Hair)' },
  { value: 'No. 3', label: 'No. 3 (Heavy Molt / Craft Grade)' },
  { value: 'Cull', label: 'Cull / Damaged' },
  { value: 'Not Saved', label: 'Not Saved' },
];

/** Coerces stored processing text, including harvested and planned. */
export function normalizeProcessingStatus(
  raw: unknown,
  fallback: ProcessingStatus = 'Processed'
): ProcessingStatus {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'scheduled' || clean === 'planned') return 'Scheduled';
  if (clean === 'cancelled' || clean === 'canceled') return 'Cancelled';
  if (clean === 'processed' || clean === 'harvested' || clean === 'completed') return 'Processed';
  return fallback;
}

/** Coerces stored pelt grades, including numeric forms. */
export function normalizePeltGrade(raw: unknown): PeltGrade {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().toLowerCase();
  if (clean === 'prime') return 'Prime';
  if (clean === 'no. 1' || clean === 'no 1' || clean === '1' || clean === 'grade 1') return 'No. 1';
  if (clean === 'no. 2' || clean === 'no 2' || clean === '2' || clean === 'grade 2') return 'No. 2';
  if (clean === 'no. 3' || clean === 'no 3' || clean === '3' || clean === 'grade 3') return 'No. 3';
  if (clean === 'cull') return 'Cull';
  if (clean === 'not saved' || clean === 'none' || clean === 'discarded') return 'Not Saved';
  return '';
}

/**
 * Meat & Pelt processing log supporting scheduled butcher dates, harvest dates,
 * live-to-dressed carcass yield percentages, and pelt grading.
 */
export interface ProcessingLog {
  id: string;
  species: string;
  title: string;
  linkedAnimalId?: string;
  linkedBreedingId?: string;
  scheduledDateIso: string; // YYYY-MM-DD or ""
  harvestDateIso: string; // YYYY-MM-DD or ""
  status: ProcessingStatus;
  animalCount: number;
  liveWeightGrams: number;
  dressedWeightGrams: number;
  dressOutPercent?: number;
  peltCount: number;
  peltGrade: PeltGrade;
  peltColorNotes: string;
  processingCostCents?: number;
  meatValueCents?: number;
  peltValueCents?: number;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Youth organisation a project book belongs to. */
export type YouthOrgType = '4-H' | 'FFA' | 'Other Youth';

/** Youth organisations with UI labels. */
export const YOUTH_ORG_OPTIONS: ReadonlyArray<{ value: YouthOrgType; label: string }> = [
  { value: '4-H', label: '4-H Youth Project' },
  { value: 'FFA', label: 'FFA SAE / Project' },
  { value: 'Other Youth', label: 'Other Youth Livestock Club' },
];

/** Coerces stored youth organisation text. */
export function normalizeYouthOrgType(
  raw: unknown,
  fallback: YouthOrgType = '4-H'
): YouthOrgType {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'ffa') return 'FFA';
  if (clean === '4-h' || clean === '4h') return '4-H';
  if (clean === 'other youth' || clean === 'other') return 'Other Youth';
  return fallback;
}

/** One feed purchase recorded in a youth project book. */
export interface YouthProjectFeedLogEntry {
  id: string;
  dateIso: string; // YYYY-MM-DD
  feedType: string;
  quantity: number;
  unit: string;
  costCents: number;
  linkedFeedBatchId?: string;
  notes?: string;
}

/** Cleans feed logs, de-duplicating ids and sorting newest first. */
export function normalizeYouthProjectFeedLogs(raw: unknown): YouthProjectFeedLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const out: YouthProjectFeedLogEntry[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const feedType = typeof obj.feedType === 'string' ? obj.feedType.trim().slice(0, 120) : '';
    const dateIso =
      typeof obj.dateIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateIso.trim())
        ? obj.dateIso.trim()
        : '';
    const qtyNum = Number(obj.quantity);
    const quantity = Number.isFinite(qtyNum) && qtyNum >= 0 ? Number(qtyNum.toFixed(2)) : 0;
    const costNum = Number(obj.costCents);
    const costCents = Number.isFinite(costNum) && costNum >= 0 ? Math.round(costNum) : 0;
    if (!feedType && quantity <= 0 && costCents <= 0) continue;
    const rawId =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 80)
        : `yfl-${i + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}-${i + 1}` : rawId;
    seenIds.add(id);
    const unit =
      typeof obj.unit === 'string' && obj.unit.trim() ? obj.unit.trim().slice(0, 24) : 'lbs';
    const linkedFeedBatchId =
      typeof obj.linkedFeedBatchId === 'string' && obj.linkedFeedBatchId.trim()
        ? obj.linkedFeedBatchId.trim()
        : undefined;
    const notes =
      typeof obj.notes === 'string' && obj.notes.trim()
        ? obj.notes.trim().slice(0, 300)
        : undefined;
    out.push({
      id,
      dateIso,
      feedType: feedType || 'Project Feed',
      quantity,
      unit,
      costCents,
      ...(linkedFeedBatchId ? { linkedFeedBatchId } : {}),
      ...(notes ? { notes } : {}),
    });
  }
  return out.sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''));
}

/**
 * 4-H / FFA Youth Project Record Book tracking member details, enrolled animals/litters,
 * project-specific feed logs, inventory valuation, learning goals, and printable completion reports.
 */
export interface YouthProjectBook {
  id: string;
  species: string;
  organization: YouthOrgType;
  projectTitle: string;
  memberName: string;
  clubOrChapter: string;
  leaderOrAdvisor: string;
  projectYear: string;
  startDateIso: string; // YYYY-MM-DD
  endDateIso: string; // YYYY-MM-DD or ""
  status: 'Active' | 'Completed';
  linkedAnimalIds: string[];
  linkedBreedingIds: string[];
  startingInventoryValueCents: number;
  endingInventoryValueCents: number;
  feedLogs: YouthProjectFeedLogEntry[];
  goalsAndReflection: string;
  showAndCommunityNotes: string;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** How a client prefers to be contacted. */
import {
  AnimalReservation,
  ClientContact,
  WaitlistEntry,
} from './clientRecords';
export {
  CLIENT_KINDS,
  PREFERRED_CONTACT_METHODS,
  RESERVATION_STATUSES,
  WAITLIST_INTENTS,
  WAITLIST_STATUSES,
  normalizeClientKind,
  normalizePreferredContactMethod,
  normalizeReservationStatus,
  normalizeWaitlistIntent,
  normalizeWaitlistStatus,
} from './clientRecords';
export type {
  AnimalReservation,
  ClientContact,
  ClientKind,
  PreferredContactMethod,
  ReservationStatus,
  WaitlistEntry,
  WaitlistIntent,
  WaitlistStatus,
} from './clientRecords';

/** How wool was collected. */
export type WoolHarvestMethod = 'Shear' | 'Pluck' | 'Brush / Comb' | 'Other';

/** All wool harvest methods. */
export const WOOL_HARVEST_METHODS: ReadonlyArray<WoolHarvestMethod> = [
  'Shear',
  'Pluck',
  'Brush / Comb',
  'Other',
];

/** Coerces stored harvest methods, including clipped and combed. */
export function normalizeWoolHarvestMethod(
  raw: unknown,
  fallback: WoolHarvestMethod = 'Shear'
): WoolHarvestMethod {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'shear' || clean === 'clipped' || clean === 'clip' || clean === 'sheared') {
    return 'Shear';
  }
  if (clean === 'pluck' || clean === 'plucked') return 'Pluck';
  if (clean === 'brush / comb' || clean === 'brush' || clean === 'comb' || clean === 'combed') {
    return 'Brush / Comb';
  }
  if (clean === 'other') return 'Other';
  return fallback;
}

/**
 * Official 100-point 7-position IAGARB German Angora evaluation breakdown:
 * Weight (20), Body Type (20), Wool Density & Length (15), Wool Uniformity (15),
 * Wool Texture (15), Furnishings (10), Condition (5).
 */
export interface IagarbScorecard {
  weightPts: number;
  bodyTypePts: number;
  densityLengthPts: number;
  uniformityPts: number;
  texturePts: number;
  furnishingsPts: number;
  conditionPts: number;
  totalPts: number;
  evaluatorName: string;
  evaluationDateIso: string; // YYYY-MM-DD or ""
}

/**
 * Per-animal wool/fiber harvest record supporting prime vs. grade yields,
 * shearing cycle interval tracking (e.g., 90-day IAGARB performance test),
 * and optional IAGARB German Angora 7-position judging scorecard.
 */
export interface WoolHarvest {
  id: string;
  species: string;
  animalId: string;
  harvestDateIso: string; // YYYY-MM-DD
  shearingIntervalDays?: number;
  primeWeightGrams: number;
  gradeWeightGrams: number;
  harvestMethod: WoolHarvestMethod;
  stapleLengthMm?: number;
  iagarbScore?: IagarbScorecard;
  witnessedBy?: string;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Why a trip was driven. */
export type MileageTripPurpose =
  | 'Show Travel'
  | 'Feed & Supply Run'
  | 'Veterinary'
  | 'Delivery / Pickup'
  | 'Breeding Service'
  | 'Maintenance'
  | 'Other';

/** All mileage purposes. */
export const MILEAGE_TRIP_PURPOSES: ReadonlyArray<MileageTripPurpose> = [
  'Show Travel',
  'Feed & Supply Run',
  'Veterinary',
  'Delivery / Pickup',
  'Breeding Service',
  'Maintenance',
  'Other',
];

/** Default IRS business standard mileage rate in integer cents per mile ($0.70/mi). */
export const DEFAULT_IRS_MILEAGE_RATE_CENTS = 70;

/** Matches a stored purpose by keyword, else the fallback. */
export function normalizeMileageTripPurpose(
  raw: unknown,
  fallback: MileageTripPurpose = 'Show Travel'
): MileageTripPurpose {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean.includes('show') || clean.includes('fair') || clean.includes('convention')) {
    return 'Show Travel';
  }
  if (clean.includes('feed') || clean.includes('hay') || clean.includes('suppl')) {
    return 'Feed & Supply Run';
  }
  if (clean.includes('vet') || clean.includes('clinic') || clean.includes('med')) {
    return 'Veterinary';
  }
  if (clean.includes('deliver') || clean.includes('pickup') || clean.includes('transport') || clean.includes('sale')) {
    return 'Delivery / Pickup';
  }
  if (clean.includes('breed') || clean.includes('stud')) {
    return 'Breeding Service';
  }
  if (clean.includes('maint') || clean.includes('repair') || clean.includes('build')) {
    return 'Maintenance';
  }
  if (clean === 'other') return 'Other';
  return fallback;
}

/**
 * Workspace & livestock travel mileage entry for annual tax-ready reporting.
 */
export interface MileageLog {
  id: string;
  species: string;
  dateIso: string; // YYYY-MM-DD
  purpose: MileageTripPurpose;
  origin: string;
  destination: string;
  roundTrip: boolean;
  miles: number;
  odometerStart?: number;
  odometerEnd?: number;
  rateCentsPerMile: number;
  parkingAndTollsCents?: number;
  linkedShowId?: string;
  linkedClientId?: string;
  vehicleLabel?: string;
  taxDeductible: boolean;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Colour category of a journal entry. */
export type JournalColorCategory =
  | 'sage'
  | 'terracotta'
  | 'amber'
  | 'sky'
  | 'plum'
  | 'slate';

/** Display metadata for a journal category. */
export interface JournalCategoryMeta {
  id: JournalColorCategory;
  label: string;
  hexAccent: string;
}

/** Journal categories with labels and accent colours. */
export const JOURNAL_COLOR_CATEGORIES: ReadonlyArray<JournalCategoryMeta> = [
  { id: 'sage', label: 'Daily Operations', hexAccent: '#4F6D54' },
  { id: 'terracotta', label: 'Breeding & Litters', hexAccent: '#B85D43' },
  { id: 'amber', label: 'Shows & Milestones', hexAccent: '#C28127' },
  { id: 'sky', label: 'Weather & Observations', hexAccent: '#3B7EA1' },
  { id: 'plum', label: 'Health & Care', hexAccent: '#7B548B' },
  { id: 'slate', label: 'Personal & Ideas', hexAccent: '#5C6773' },
];

/** Star rating on a journal entry. */
export type JournalStarRating = 0 | 1 | 2 | 3 | 4 | 5;

/** Coerces a stored journal category id, else the fallback. */
export function normalizeJournalColorCategory(
  raw: unknown,
  fallback: JournalColorCategory = 'sage'
): JournalColorCategory {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (
    clean === 'sage' ||
    clean === 'terracotta' ||
    clean === 'amber' ||
    clean === 'sky' ||
    clean === 'plum' ||
    clean === 'slate'
  ) {
    return clean;
  }
  return fallback;
}

/** Clamps any value to a whole 0-5 star rating. */
export function normalizeJournalStarRating(raw: unknown): JournalStarRating {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  const rounded = Math.round(n);
  if (rounded <= 0) return 0;
  if (rounded >= 5) return 5;
  return rounded as JournalStarRating;
}

/**
 * Date-organized Personal Journal entry supporting safe rich-text AST notes,
 * color categories, 0–5 star ratings, tags, and animal cross-links.
 */
export interface JournalEntry {
  id: string;
  species: string;
  entryDateIso: string; // YYYY-MM-DD
  title: string;
  body: string;
  colorCategory: JournalColorCategory;
  starRating: JournalStarRating;
  tags: string[];
  pinned: boolean;
  linkedAnimalIds?: string[];
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Where a judging bid stands. */
export type JudgeBidStatus =
  | 'Inquiry'
  | 'Bid Submitted'
  | 'Bid Accepted'
  | 'Contracted'
  | 'Completed'
  | 'Declined'
  | 'Cancelled';

/** All bid statuses, in workflow order. */
export const JUDGE_BID_STATUSES: ReadonlyArray<JudgeBidStatus> = [
  'Inquiry',
  'Bid Submitted',
  'Bid Accepted',
  'Contracted',
  'Completed',
  'Declined',
  'Cancelled',
];

/** Coerces stored bid text, including booked and passed. */
export function normalizeJudgeBidStatus(
  raw: unknown,
  fallback: JudgeBidStatus = 'Bid Submitted'
): JudgeBidStatus {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'inquiry' || clean === 'open' || clean === 'lead') return 'Inquiry';
  if (clean === 'bid submitted' || clean === 'submitted' || clean === 'bid sent' || clean === 'pending') {
    return 'Bid Submitted';
  }
  if (clean === 'bid accepted' || clean === 'accepted' || clean === 'confirmed') {
    return 'Bid Accepted';
  }
  if (clean === 'contracted' || clean === 'booked' || clean === 'signed') return 'Contracted';
  if (clean === 'completed' || clean === 'judged' || clean === 'done') return 'Completed';
  if (clean === 'declined' || clean === 'passed' || clean === 'rejected') return 'Declined';
  if (clean === 'cancelled' || clean === 'canceled') return 'Cancelled';
  return fallback;
}

/** Contract progress for a judging assignment. */
export type JudgeContractStatus =
  | 'Not Sent'
  | 'Draft'
  | 'Sent to Club'
  | 'Signed by Both'
  | 'Completed'
  | 'Void';

/** All contract statuses, in workflow order. */
export const JUDGE_CONTRACT_STATUSES: ReadonlyArray<JudgeContractStatus> = [
  'Not Sent',
  'Draft',
  'Sent to Club',
  'Signed by Both',
  'Completed',
  'Void',
];

/** Coerces stored contract text, including signed and void. */
export function normalizeJudgeContractStatus(
  raw: unknown,
  fallback: JudgeContractStatus = 'Not Sent'
): JudgeContractStatus {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'not sent' || clean === 'none' || clean === 'pending') return 'Not Sent';
  if (clean === 'draft') return 'Draft';
  if (clean === 'sent to club' || clean === 'sent' || clean === 'awaiting signature') {
    return 'Sent to Club';
  }
  if (clean === 'signed by both' || clean === 'signed' || clean === 'executed') {
    return 'Signed by Both';
  }
  if (clean === 'completed' || clean === 'fulfilled') return 'Completed';
  if (clean === 'void' || clean === 'cancelled' || clean === 'canceled') return 'Void';
  return fallback;
}

/** Expense bucket for judge travel. */
export type JudgeExpenseCategory =
  | 'Flight / Airfare'
  | 'Lodging / Hotel'
  | 'Meals / Per Diem'
  | 'Rental Car / Fuel'
  | 'Tolls & Parking'
  | 'Supplies / Coat'
  | 'Sanction / License Fee'
  | 'Other';

/** All judge expense categories. */
export const JUDGE_EXPENSE_CATEGORIES: ReadonlyArray<JudgeExpenseCategory> = [
  'Flight / Airfare',
  'Lodging / Hotel',
  'Meals / Per Diem',
  'Rental Car / Fuel',
  'Tolls & Parking',
  'Supplies / Coat',
  'Sanction / License Fee',
  'Other',
];

/** Matches a stored expense category by keyword, else the fallback. */
export function normalizeJudgeExpenseCategory(
  raw: unknown,
  fallback: JudgeExpenseCategory = 'Other'
): JudgeExpenseCategory {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean.includes('flight') || clean.includes('air')) return 'Flight / Airfare';
  if (clean.includes('lodg') || clean.includes('hotel') || clean.includes('motel')) {
    return 'Lodging / Hotel';
  }
  if (clean.includes('meal') || clean.includes('food') || clean.includes('diem')) {
    return 'Meals / Per Diem';
  }
  if (clean.includes('rental') || clean.includes('fuel') || clean.includes('gas') || clean.includes('car')) {
    return 'Rental Car / Fuel';
  }
  if (clean.includes('toll') || clean.includes('park')) return 'Tolls & Parking';
  if (clean.includes('suppl') || clean.includes('coat') || clean.includes('equip')) {
    return 'Supplies / Coat';
  }
  if (clean.includes('sanction') || clean.includes('licens') || clean.includes('dues')) {
    return 'Sanction / License Fee';
  }
  if (clean === 'other') return 'Other';
  return fallback;
}

/**
 * Show club & secretary/superintendent contact record for The Judge's Notebook.
 */
export interface JudgeClubContact {
  id: string;
  species: string;
  clubName: string;
  sanctioningBody: string;
  contactPerson: string;
  roleTitle: string;
  email: string;
  phone: string;
  cityState: string;
  venueName: string;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Assigned show engagement, bid status, contract tracking, fee/mileage terms, and travel record
 * for show judges in The Judge's Notebook.
 */
export interface JudgeAssignment {
  id: string;
  species: string;
  showName: string;
  clubId?: string;
  clubName: string;
  sanctioningBody: string;
  showDateIso: string; // YYYY-MM-DD
  endDateIso: string; // YYYY-MM-DD or ""
  location: string;
  venueAddress: string;
  assignmentRole: string;
  breedsAssigned: string;
  bidStatus: JudgeBidStatus;
  bidSubmittedDateIso: string; // YYYY-MM-DD or ""
  bidResponseDueIso: string; // YYYY-MM-DD or ""
  contractStatus: JudgeContractStatus;
  contractNumber: string;
  contractSignedDateIso: string; // YYYY-MM-DD or ""
  judgingFeeCents: number;
  perDiemCents: number;
  hotelProvided: boolean;
  mileageReimbursementRateCents: number;
  estimatedMiles: number;
  actualMiles: number;
  linkedMileageLogId?: string;
  feePaid: boolean;
  feePaidDateIso: string; // YYYY-MM-DD or ""
  contractTermsSummary: string;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Travel & show-judging expense line item linked optionally to a `JudgeAssignment`.
 */
export interface JudgeExpense {
  id: string;
  species: string;
  assignmentId?: string;
  dateIso: string; // YYYY-MM-DD
  category: JudgeExpenseCategory;
  description: string;
  vendor: string;
  amountCents: number;
  reimbursable: boolean;
  reimbursed: boolean;
  reimbursedDateIso: string; // YYYY-MM-DD or ""
  taxDeductible: boolean;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Complete in-memory snapshot of the unencrypted local database.
 */
export interface WorkspaceSnapshot {
  settings: WorkspaceSettings;
  speciesProfiles: SpeciesProfile[];
  animals: Animal[];
  animalPhotos: AnimalPhoto[];
  cages: CageLocation[];
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  careLogs: CareLog[];
  shows: ShowEvent[];
  feedBatches: FeedBatch[];
  feedAllocations: FeedAllocation[];
  ledgerEntries?: LedgerEntry[];
  processingLogs?: ProcessingLog[];
  youthProjectBooks?: YouthProjectBook[];
  clientContacts?: ClientContact[];
  waitlistEntries?: WaitlistEntry[];
  animalReservations?: AnimalReservation[];
  woolHarvests?: WoolHarvest[];
  mileageLogs?: MileageLog[];
  journalEntries?: JournalEntry[];
  judgeClubs?: JudgeClubContact[];
  judgeAssignments?: JudgeAssignment[];
  judgeExpenses?: JudgeExpense[];
}

/** All animal statuses, in display order. */
