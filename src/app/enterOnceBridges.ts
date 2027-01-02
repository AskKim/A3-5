/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One shared set of "enter once" handoff shapes so a module can pass a contact,
 * a money line or a mileage trip to another module without copying the same form fields again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure app-layer bridge seam for IDEA-256 (T4-00c). It owns no UI and writes nothing: it turns a
 * saved breeding fee, a show expense or trip, a feed receipt and the workspace contacts into plain
 * handoff objects that future module integrations and plugins can reuse. Economics, Shows and Feed
 * keep their own screens and buttons; this seam only documents and builds the shared payloads.
 */
import {
  DEFAULT_IRS_MILEAGE_RATE_CENTS,
  todayDateIso,
  type BreedingRecord,
  type FeedBatch,
  type LedgerCategory,
  type LedgerEntryType,
  type MileageLog,
  type ShowEvent,
  type WorkspaceSettings,
} from '../domain/models';
import { buildMileageDraftFromShow } from '../domain/favoriteTrips';

/** The module that offered a handoff line. */
export type EnterOnceBridgeSource = 'breeding' | 'shows' | 'feed';

/** The four shared people a keeper enters once and reuses across printed pages and plugins. */
export type SharedContactRole = 'owner' | 'vet' | 'emergency' | 'sitter';

/** One trimmed, clearly labeled contact line. `isSet` is false when nothing is filled in yet. */
export interface SharedContact {
  readonly role: SharedContactRole;
  readonly label: string;
  readonly name: string;
  readonly phone: string;
  readonly email: string;
  readonly address: string;
  readonly notes: string;
  readonly isSet: boolean;
}

type SharedContactSettings = Pick<
  WorkspaceSettings,
  | 'breederName'
  | 'breederPhone'
  | 'breederEmail'
  | 'breederAddress'
  | 'vetContact'
  | 'emergencyContact'
  | 'backupSitterContact'
>;

/** A ledger entry payload ready to prefill the Economics ledger form. */
export interface LedgerHandoff {
  readonly source: EnterOnceBridgeSource;
  readonly sourceId: string;
  readonly species: string;
  readonly dateIso: string;
  readonly entryType: LedgerEntryType;
  readonly category: LedgerCategory;
  readonly amountCents: number;
  readonly title: string;
  readonly vendorOrParty: string;
  readonly linkedAnimalId?: string;
  readonly linkedBreedingId?: string;
  readonly linkedFeedBatchId?: string;
  readonly notes: string;
}

/** The editable mileage fields, without a generated id or save timestamps. */
export type MileageHandoffDraft = Omit<MileageLog, 'id' | 'createdAt' | 'updatedAt' | '_rev'>;

/** A mileage trip payload ready to prefill the Mileage & Tax form. */
export interface MileageHandoff {
  readonly source: 'shows';
  readonly sourceId: string;
  readonly draft: MileageHandoffDraft;
}

/** Everything the shared seam can offer in one pass. */
export interface EnterOnceHandoffSet {
  readonly contacts: readonly SharedContact[];
  readonly ledger: readonly LedgerHandoff[];
  readonly mileage: readonly MileageHandoff[];
}

/** The records a caller may hand in to build the shared handoff set. */
export interface EnterOnceHandoffSources {
  readonly settings?: SharedContactSettings | null;
  readonly breeding?: BreedingFeeSource | null;
  readonly show?: ShowEvent | null;
  readonly showExpenseCents?: number;
  readonly feedBatch?: FeedReceiptSource | null;
}

const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function handoffDate(preferred: string | undefined, fallback: string | undefined): string {
  const first = text(preferred);
  if (YMD_PATTERN.test(first)) return first;
  const second = text(fallback);
  if (YMD_PATTERN.test(second)) return second;
  return todayDateIso();
}

function makeSharedContact(
  role: SharedContactRole,
  label: string,
  fields: {
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
    notes?: string;
  }
): SharedContact {
  const name = text(fields.name);
  const phone = text(fields.phone);
  const email = text(fields.email);
  const address = text(fields.address);
  const notes = text(fields.notes);
  return {
    role,
    label,
    name,
    phone,
    email,
    address,
    notes,
    isSet: Boolean(name || phone || email || address || notes),
  };
}

/** Builds the four labeled contact lines: Owner, Vet, Emergency Contact and Backup Sitter. */
export function buildSharedContacts(settings: SharedContactSettings | null | undefined): SharedContact[] {
  const s: Partial<SharedContactSettings> = settings ?? {};
  return [
    makeSharedContact('owner', 'Owner', {
      name: s.breederName,
      phone: s.breederPhone,
      email: s.breederEmail,
      address: s.breederAddress,
    }),
    makeSharedContact('vet', 'Vet', s.vetContact ?? {}),
    makeSharedContact('emergency', 'Emergency Contact', s.emergencyContact ?? {}),
    makeSharedContact('sitter', 'Backup Sitter', s.backupSitterContact ?? {}),
  ];
}

type BreedingFeeSource = Pick<
  BreedingRecord,
  | 'id'
  | 'species'
  | 'sireId'
  | 'damId'
  | 'sireName'
  | 'damName'
  | 'bredDateIso'
  | 'serviceFeeCents'
  | 'serviceFeeDirection'
>;

/** Turns a saved breeding stud/service fee into a ledger handoff, or null when there is no fee. */
export function buildBreedingFeeHandoff(
  breeding: BreedingFeeSource,
  options?: { readonly dateIso?: string }
): LedgerHandoff | null {
  const cents = Math.round(Number(breeding.serviceFeeCents) || 0);
  if (cents <= 0) return null;
  const direction =
    breeding.serviceFeeDirection === 'paid'
      ? 'paid'
      : breeding.serviceFeeDirection === 'earned'
        ? 'earned'
        : null;
  if (!direction) return null;
  const sire = text(breeding.sireName) || 'Sire';
  const dam = text(breeding.damName) || 'Dam';
  const paid = direction === 'paid';
  return {
    source: 'breeding',
    sourceId: text(breeding.id),
    species: text(breeding.species),
    dateIso: handoffDate(options?.dateIso, breeding.bredDateIso),
    entryType: paid ? 'expense' : 'income',
    category: 'stud_fee',
    amountCents: cents,
    title: `Stud fee: ${sire} x ${dam}`,
    vendorOrParty: paid ? text(breeding.sireName) : text(breeding.damName),
    linkedBreedingId: text(breeding.id) || undefined,
    notes: paid ? 'Stud fee paid, from the breeding record.' : 'Stud fee earned, from the breeding record.',
  };
}

type ShowHandoffSource = Pick<
  ShowEvent,
  'id' | 'species' | 'name' | 'location' | 'eventDateIso'
>;

/** Turns a show cost into a show-entry ledger handoff, or null when the amount is not positive. */
export function buildShowExpenseHandoff(
  show: ShowHandoffSource,
  amountCents: number,
  options?: {
    readonly dateIso?: string;
    readonly title?: string;
    readonly vendorOrParty?: string;
    readonly notes?: string;
    readonly entryType?: LedgerEntryType;
    readonly linkedAnimalId?: string;
  }
): LedgerHandoff | null {
  const cents = Math.round(Number(amountCents) || 0);
  if (cents <= 0) return null;
  const showName = text(show.name) || 'Show';
  return {
    source: 'shows',
    sourceId: text(show.id),
    species: text(show.species),
    dateIso: handoffDate(options?.dateIso, show.eventDateIso),
    entryType: options?.entryType ?? 'expense',
    category: 'show_entry',
    amountCents: cents,
    title: text(options?.title) || `Show expense: ${showName}`,
    vendorOrParty: text(options?.vendorOrParty),
    ...(text(options?.linkedAnimalId) ? { linkedAnimalId: text(options?.linkedAnimalId) } : {}),
    notes: text(options?.notes) || `Show: ${showName}`,
  };
}

/** Turns a show into a mileage handoff by reusing the existing show-to-mileage draft rule. */
export function buildShowMileageHandoff(
  show: ShowEvent,
  options?: {
    readonly species?: string;
    readonly origin?: string;
    readonly vehicleLabel?: string;
    readonly rateCentsPerMile?: number;
    readonly todayIso?: string;
  }
): MileageHandoff {
  const draft = buildMileageDraftFromShow(show, options);
  const showId = text(show.id);
  return {
    source: 'shows',
    sourceId: showId,
    draft: {
      species: text(draft.species) || text(show.species) || 'Rabbit',
      dateIso: handoffDate(draft.dateIso, show.eventDateIso),
      purpose: draft.purpose ?? 'Show Travel',
      origin: text(draft.origin),
      destination: text(draft.destination) || text(show.location) || text(show.name) || 'Show',
      roundTrip: draft.roundTrip ?? true,
      miles: typeof draft.miles === 'number' && Number.isFinite(draft.miles) ? draft.miles : 0,
      rateCentsPerMile:
        typeof draft.rateCentsPerMile === 'number' && Number.isFinite(draft.rateCentsPerMile)
          ? draft.rateCentsPerMile
          : DEFAULT_IRS_MILEAGE_RATE_CENTS,
      taxDeductible: draft.taxDeductible ?? true,
      notes: text(draft.notes),
      ...(text(draft.linkedShowId) ? { linkedShowId: text(draft.linkedShowId) } : {}),
      ...(text(draft.vehicleLabel) ? { vehicleLabel: text(draft.vehicleLabel) } : {}),
    },
  };
}

type FeedReceiptSource = Pick<
  FeedBatch,
  | 'id'
  | 'species'
  | 'brand'
  | 'productName'
  | 'lotNumber'
  | 'purchaseDateIso'
  | 'totalCostCents'
  | 'supplierName'
>;

/** Turns a bought feed lot into a feed ledger handoff, or null when there is no cost to log. */
export function buildFeedReceiptHandoff(
  batch: FeedReceiptSource,
  options?: { readonly dateIso?: string; readonly amountCents?: number }
): LedgerHandoff | null {
  const raw = options?.amountCents ?? batch.totalCostCents;
  const cents = Math.round(Number(raw) || 0);
  if (cents <= 0) return null;
  const brand = text(batch.brand);
  const product = text(batch.productName);
  const item = [brand, product].filter(Boolean).join(' ').trim();
  const lot = text(batch.lotNumber);
  return {
    source: 'feed',
    sourceId: text(batch.id),
    species: text(batch.species),
    dateIso: handoffDate(options?.dateIso, batch.purchaseDateIso),
    entryType: 'expense',
    category: 'feed',
    amountCents: cents,
    title: item ? `Feed: ${item}` : 'Feed purchase',
    vendorOrParty: text(batch.supplierName),
    linkedFeedBatchId: text(batch.id) || undefined,
    notes: lot ? `Feed lot ${lot}` : '',
  };
}

/** Collects every handoff the supplied records can offer, in one clean object. */
export function collectEnterOnceHandoffs(sources: EnterOnceHandoffSources): EnterOnceHandoffSet {
  const ledger: LedgerHandoff[] = [];
  const mileage: MileageHandoff[] = [];
  if (sources.breeding) {
    const fee = buildBreedingFeeHandoff(sources.breeding);
    if (fee) ledger.push(fee);
  }
  if (sources.show) {
    const expense = buildShowExpenseHandoff(sources.show, sources.showExpenseCents ?? 0);
    if (expense) ledger.push(expense);
    mileage.push(buildShowMileageHandoff(sources.show));
  }
  if (sources.feedBatch) {
    const feed = buildFeedReceiptHandoff(sources.feedBatch);
    if (feed) ledger.push(feed);
  }
  return {
    contacts: buildSharedContacts(sources.settings),
    ledger,
    mileage,
  };
}
