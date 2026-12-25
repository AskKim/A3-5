/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Core primitive types, locales, units, and shared record normalisers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript primitive types and normalisers (zero DOM dependencies).
 */

/**
 * Canonical application code & translation locale: English (United States).
 * Standardized as BCP 47 (`en-US`) so UI copy, formatting, and future translation
 * packs share one explicit regional baseline.
 */
/** Shared shape test for a strict `YYYY-MM-DD` calendar-date string. */
export const YMD_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const APP_LOCALE = 'en-US' as const;

/** Shared sessionStorage key: Home/Dashboard leave the species name; HerdScreen opens the register form once. */
export const FIRST_ANIMAL_DOOR_KEY = 'app.firstAnimalDoor.v1';

/** Shared sessionStorage key: the Dashboard leaves a breeding id; the breeding screen opens that pairing. */
export const EDIT_PAIRING_SESSION_KEY = 'pedigree:edit-pairing';
/** Language subtag of `APP_LOCALE`, for `lang` attributes and Intl calls. */
const APP_LANGUAGE_CODE = 'en' as const;
/** Region subtag of `APP_LOCALE`. */
const APP_REGION_CODE = 'US' as const;
/** The one locale the app is authored in. */
type SupportedAppLocale = typeof APP_LOCALE;

/** Human-readable description of the authored locale. */
interface AppLocaleMetadata {
  locale: SupportedAppLocale;
  baseLanguage: string;
  region: string;
  displayName: string;
}

/** The authored locale split into language, region and display name. */
export const APP_LOCALE_METADATA: AppLocaleMetadata = {
  locale: APP_LOCALE,
  baseLanguage: APP_LANGUAGE_CODE,
  region: APP_REGION_CODE,
  displayName: 'English (United States)',
};

/**
 * Normalizes a BCP 47 language tag (e.g., `"en_us"` -> `"en-US"`, `"EN"` -> `"en"`).
 * Returns `""` if the input is not a valid alphanumeric language tag.
 */
export function normalizeBcp47LanguageTag(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().replace(/_/g, '-');
  if (!clean) return '';
  const parts = clean.split('-').filter(Boolean);
  if (parts.length === 0 || parts.length > 4) return '';
  const lang = parts[0].toLowerCase();
  if (!/^[a-z]{2,3}$/.test(lang)) return '';

  const formattedParts: string[] = [lang];
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    if (!/^[a-zA-Z0-9]{2,8}$/.test(part)) return '';
    if (part.length === 2 && /^[a-zA-Z]{2}$/.test(part)) {
      formattedParts.push(part.toUpperCase());
    } else if (part.length === 4 && /^[a-zA-Z]{4}$/.test(part)) {
      formattedParts.push(part[0].toUpperCase() + part.slice(1).toLowerCase());
    } else {
      formattedParts.push(part.toLowerCase());
    }
  }
  return formattedParts.join('-');
}

/** Returns the language subtag of a BCP 47 tag, or `""` when it is invalid. */
export function extractBaseLanguageCode(tag: string): string {
  const normalized = normalizeBcp47LanguageTag(tag);
  if (!normalized) return '';
  return normalized.split('-')[0] ?? '';
}

/** Sex as stored on a record; species-specific words normalize into it. */
export type BiologicalSex = 'Male' | 'Female' | 'Unknown';

/** Data conflicts a breeder can dismiss on one animal. */
export type AnimalConflictKind = 'duplicate_tattoo' | 'parent_sex_mismatch';

/** Keeps only known conflict kinds, de-duplicated. */
export function normalizeIgnoredConflicts(raw: unknown): AnimalConflictKind[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<AnimalConflictKind>();
  for (const item of raw) {
    if (item === 'duplicate_tattoo' || item === 'parent_sex_mismatch') {
      seen.add(item);
    }
  }
  return Array.from(seen);
}

/** Lifecycle status of an animal record. */
export type AnimalStatus =
  | 'Kit'
  | 'Active'
  | 'Junior'
  | 'Retired'
  | 'Archived'
  | 'Sold'
  | 'Deceased';

/**
 * Why an animal carries the cull flag. `Soft` is removal by sale or retirement from breeding;
 * `Hard` is a terminal cull. The kind rides beside `Animal.culled`, never instead of it.
 */
export type CullKind = 'Soft' | 'Hard';

/** Breeding workflow state, from planned through weaned. */
export type BreedingStatus =
  | 'Planned'
  | 'Bred'
  | 'Palpated Positive'
  | 'Born'
  | 'Weaned'
  | 'Missed';

/** Category a scheduled task is filed under. */
export type TaskCategory =
  | 'Care'
  | 'Palpation'
  | 'Nestbox'
  | 'Birth Check'
  | 'Weaning'
  | 'Rebreed'
  | 'Health'
  | 'Show Prep'
  | 'Other';

/** Scheduling priority; High sorts first. */
export type TaskPriority = 'High' | 'Normal' | 'Low';

/** The event a milestone offset is measured from. */
export type MilestoneRelativeTo = 'AFTER_BRED' | 'BEFORE_BIRTH' | 'AFTER_BIRTH';

/** Supported weight entry and display units. */
export type WeightUnit = 'lbs_oz' | 'lbs_oz_hash' | 'lbs' | 'grams' | 'kg';

/** Selectable weight units with display labels. */
export const WEIGHT_UNIT_OPTIONS: ReadonlyArray<{ value: WeightUnit; label: string; shortLabel: string }> = [
  { value: 'lbs_oz', label: 'Pounds & Oz', shortLabel: 'Pounds & Oz' },
  { value: 'lbs_oz_hash', label: 'Pounds # Oz (7#6)', shortLabel: 'Pounds # Oz' },
  { value: 'lbs', label: 'Decimal Pounds', shortLabel: 'Decimal Pounds' },
  { value: 'kg', label: 'Kilograms (Metric)', shortLabel: 'kg' },
  { value: 'grams', label: 'Grams (Metric)', shortLabel: 'g' },
];

/** Coerces a stored value to a supported weight unit, else the fallback. */
export function normalizeWeightUnit(raw: unknown, fallback: WeightUnit = 'lbs_oz'): WeightUnit {
  if (raw === 'lbs_oz' || raw === 'lbs_oz_hash' || raw === 'lbs' || raw === 'grams' || raw === 'kg') {
    return raw;
  }
  return fallback;
}

/**
 * A weight that looks like the old pounds.ounces dot notation (`10.15`, `10.05`, `4.08#`, `4-8#`):
 * returns `[hashtag form it may have meant, isDashForm]`, or `null` for a plain decimal, metric or hashtag
 * value. A dot is always a decimal point now, so importers read these as decimal pounds and flag
 * them for the keeper instead of silently reinterpreting them as ounces. Lives here, beside the
 * unit list, so every import door shares one copy.
 */
export function ambiguousDotWeight(
  text: string,
  rawUnit?: string
): [string, boolean] | null {
  const unit = (rawUnit || '').toLowerCase();
  if (!/lb|pound/.test(unit) && /kg|gram|^g$|oz|ounce/.test(unit)) return null;
  const match = /^(\d+)([-.])(\d{1,2})\s*(#|lbs?|pounds?)?$/i.exec(text.trim());
  if (!match) return null;
  const dashForm = match[2] === '-';
  const ounces = Number(match[3]);
  return ounces < 16 && (dashForm ? match[4] === '#' : match[3].length > 1 && ounces > 0)
    ? [`${match[1]}#${ounces}`, dashForm]
    : null;
}

/** Kinds of per-animal care log entry. */
export type CareLogType =
  | 'Weight Check'
  | 'Show / Leg'
  | 'Palpation'
  | 'Ultrasound'
  | 'Health / Vet'
  | 'Health Score / BCS'
  | 'Grooming & Hoof'
  | 'Journal Note';

/** Whether a record is owned, a pedigree reference, or outside stock. */
export type OwnershipType = 'Owned' | 'Reference' | 'Outside';

/** Ownership options with UI labels. */
export const OWNERSHIP_TYPES: ReadonlyArray<{ value: OwnershipType; label: string }> = [
  { value: 'Owned', label: 'Owned in My Farm' },
  { value: 'Reference', label: 'Pedigree Reference' },
  { value: 'Outside', label: 'Outside Stock' },
];

/** Coerces free-text ownership to an `OwnershipType`. */
export function normalizeOwnershipType(
  raw: unknown,
  fallback: OwnershipType = 'Owned'
): OwnershipType {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'owned' || clean === 'in workspace' || clean === 'my workspace') return 'Owned';
  if (clean === 'reference' || clean === 'pedigree reference') return 'Reference';
  if (clean === 'outside' || clean === 'outside stock') return 'Outside';
  return fallback;
}

/** Whether a breeding service fee was earned, paid, or not charged. */
export type ServiceFeeDirection = 'earned' | 'paid' | 'none';

/** Coerces a stored value to a service-fee direction. */
export function normalizeServiceFeeDirection(raw: unknown): ServiceFeeDirection {
  if (raw === 'earned' || raw === 'paid' || raw === 'none') return raw;
  return 'none';
}

/** Pregnancy-check outcome recorded on a breeding. */
export type UltrasoundResult = '' | 'Positive' | 'Negative' | 'Inconclusive';

/** Ultrasound results with UI labels. */
export const ULTRASOUND_RESULTS: ReadonlyArray<{ value: UltrasoundResult; label: string }> = [
  { value: '', label: 'Not recorded' },
  { value: 'Positive', label: 'Positive (Pregnant)' },
  { value: 'Negative', label: 'Negative (Open)' },
  { value: 'Inconclusive', label: 'Inconclusive / Recheck' },
];

/** Coerces free-text pregnancy results, including `+` and `-`. */
export function normalizeUltrasoundResult(raw: unknown): UltrasoundResult {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().toLowerCase();
  if (clean === 'positive' || clean === 'pregnant' || clean === 'pos' || clean === '+') {
    return 'Positive';
  }
  if (clean === 'negative' || clean === 'open' || clean === 'neg' || clean === '-') {
    return 'Negative';
  }
  if (clean === 'inconclusive' || clean === 'recheck') {
    return 'Inconclusive';
  }
  return '';
}

/** Palpation (pregnancy by feel) outcome recorded on a breeding. */
export type PalpationResult = '' | 'Probably pregnant' | 'Probably not' | 'Unsure';

/** Palpation outcomes the keeper can choose, in the order shown. */
export const PALPATION_RESULTS: ReadonlyArray<{
  value: Exclude<PalpationResult, ''>;
  label: string;
}> = [
  { value: 'Probably pregnant', label: 'Probably pregnant' },
  { value: 'Probably not', label: 'Probably not' },
  { value: 'Unsure', label: 'Unsure' },
];

/** Coerces stored or imported palpation answers to a supported result, else '' when absent. */
export function normalizePalpationResult(raw: unknown): PalpationResult {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (clean === 'probably pregnant' || clean === 'probable pregnant') return 'Probably pregnant';
  if (clean === 'probably not' || clean === 'probably not pregnant') return 'Probably not';
  if (clean === 'unsure' || clean === 'uncertain') return 'Unsure';
  return '';
}

/** Validates an ISO-4217 three-letter code, else the fallback. */
export function normalizeCurrencyCode(raw: unknown, fallback = 'USD'): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(clean) ? clean : fallback;
}

/** Formats integer cents in the workspace's currency code. */
export function formatCurrencyCents(
  cents: number | undefined,
  currencyCode = 'USD'
): string {
  const safeCents = Number.isFinite(Number(cents)) ? Math.round(Number(cents)) : 0;
  const amount = safeCents / 100;
  const code = normalizeCurrencyCode(currencyCode, 'USD');
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
    }).format(amount);
  } catch {
    // Capability probe: unsupported Intl currency code falls back to plain formatting.
    return `${code} ${amount.toFixed(2)}`;
  }
}

/**
 * Single coat-color or trait locus pair (e.g., Rabbit Extension locus `{ locus: 'E', allele1: 'e', allele2: 'e' }`).
 * An unknown second allele is represented with `'_'` (e.g., `A_`).
 */
export interface GenotypeAllelePair {
  locus: string;
  allele1: string;
  allele2: string;
}

/**
 * Polygenic red/amber pigment richness modifier (tracked independently of Mendelian Wide-Band `ww`).
 */
export type RufusLevel = '' | 'Low' | 'Medium' | 'High';

/** Rufus modifier options with UI labels. */
export const RUFUS_LEVEL_OPTIONS: ReadonlyArray<{ value: RufusLevel; label: string }> = [
  { value: '', label: 'Unspecified' },
  { value: 'High', label: 'High Rufus (Deep Rich Red)' },
  { value: 'Medium', label: 'Medium Rufus' },
  { value: 'Low', label: 'Low Rufus (Pale / Washy)' },
];

/** Coerces free-text rufus levels. */
export function normalizeRufusLevel(raw: unknown): RufusLevel {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().toLowerCase();
  if (clean === 'high' || clean === 'high rufus') return 'High';
  if (clean === 'medium' || clean === 'med' || clean === 'medium rufus') return 'Medium';
  if (clean === 'low' || clean === 'low rufus') return 'Low';
  return '';
}

/** Evidence accepted for marking a carrier trait cleared. */
export type ClearedCarrierProofType =
  | 'test_bred'
  | 'dna_tested'
  | 'homozygous_locus'
  | 'breeder_verified';

/** Display labels for each cleared-carrier proof type. */
export const CLEARED_CARRIER_PROOF_LABELS: Record<ClearedCarrierProofType, string> = {
  test_bred: 'Test Bred (Clear)',
  dna_tested: 'DNA Tested Clear',
  homozygous_locus: 'Verified Homozygous Coat Locus',
  breeder_verified: 'Breeder Verified Clear',
};

/** A trait the animal is proven clear of, with the proof used. */
export interface ClearedCarrierRecord {
  trait: string;
  proofType: ClearedCarrierProofType;
  testBreedingCount?: number;
  note?: string;
  recordedAt?: string;
}

/** The reorderable blocks on a species hub. */
export type SpeciesHubBlockId = 'tasks' | 'breedings' | 'cages' | 'feed' | 'shows';

/** Default block order for a new species hub. */
const DEFAULT_SPECIES_HUB_BLOCK_ORDER: SpeciesHubBlockId[] = [
  'breedings',
  'tasks',
  'cages',
  'feed',
  'shows',
];

/** Validates a stored block order and appends any missing blocks. */
export function normalizeSpeciesHubBlockOrder(raw?: unknown): SpeciesHubBlockId[] {
  const allowed = new Set<SpeciesHubBlockId>(DEFAULT_SPECIES_HUB_BLOCK_ORDER);
  const ordered: SpeciesHubBlockId[] = [];
  const seen = new Set<SpeciesHubBlockId>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && allowed.has(item as SpeciesHubBlockId)) {
        const id = item as SpeciesHubBlockId;
        if (!seen.has(id)) {
          seen.add(id);
          ordered.push(id);
        }
      }
    }
  }
  for (const defId of DEFAULT_SPECIES_HUB_BLOCK_ORDER) {
    if (!seen.has(defId)) {
      ordered.push(defId);
    }
  }
  return ordered;
}


/** Retention window for feed-tag photos once a lot is indexed. */
export type FeedPurgeWindowDays = 30 | 60 | 90 | 0;

/** Purge-window options with descriptions. */
export const FEED_PURGE_WINDOW_OPTIONS: ReadonlyArray<{
  days: FeedPurgeWindowDays;
  label: string;
  description: string;
}> = [
  { days: 30, label: '30 Days', description: 'Aggressive space savings after lot indexing' },
  { days: 60, label: '60 Days (Recommended)', description: 'Balanced biosecurity retention window' },
  { days: 90, label: '90 Days', description: 'Extended quarter-year tag photo retention' },
  { days: 0, label: 'Manual Purge Only', description: 'Keep tag photos until manually purged' },
];

/** Constrains a stored purge window to 0, 30, 60 or 90 days. */
export function normalizeFeedPurgeWindowDays(
  raw: unknown,
  fallback: FeedPurgeWindowDays = 60
): FeedPurgeWindowDays {
  const n = Number(raw);
  if (n === 30 || n === 60 || n === 90 || n === 0) return n;
  return fallback;
}

