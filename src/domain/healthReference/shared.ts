/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types and constants for health reference wiki sources and vet PDF reminders.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared types and constants moved verbatim out of `src/domain/healthReference.ts` (R10(a));
 * submodules import from here, never from the barrel.
 */

export const ALLOWED_VET_DOCS_REMINDER_INTERVALS = [14, 30, 60, 90] as const;

export type VetDocsReminderIntervalDays = (typeof ALLOWED_VET_DOCS_REMINDER_INTERVALS)[number];

export const DEFAULT_VET_DOCS_REMINDER_INTERVAL_DAYS: VetDocsReminderIntervalDays = 30;

export const INITIAL_UNVERIFIED_GRACE_DAYS = 7;

export const MAX_VET_PDF_SCAN_DEPTH = 2;

export const MAX_VET_PDF_ENTRIES = 250;

export const MAX_VET_PDF_PREVIEW_BYTES = 50 * 1024 * 1024; // 50 MB guard per previewed PDF

type HealthWikiCategory =

  | 'General Manual'

  | 'GI & Nutrition'

  | 'Parasites & FAMACHA'

  | 'Biosecurity & Disease'

  | 'Care & Husbandry';



export interface HealthWikiReference {

  id: string;

  title: string;

  source: string;

  category: HealthWikiCategory;

  speciesTags: string[];

  /** BCP 47 language code for the external article (e.g. 'en-US', 'en', 'es-MX'). */

  language: string;

  summary: string;

  url: string;

}



/**

 * Required wiki article language list (BCP 47 tags).

 * Currently enforces English-only sources (`['en']`, matching `'en'`, `'en-US'`, `'en-GB'`, etc.).

 * Easily extended to multiple languages at once (e.g. `['en', 'es']`) when translations are added.

 */

export const DEFAULT_ALLOWED_WIKI_LANGUAGES: ReadonlyArray<string> = ['en'];

export interface RestrictedWikiSource {

  id: string;

  name: string;

  domains: string[];

  reason: string;

  builtIn: boolean;

}

type PreferredWikiSourceCategory =

  | 'veterinary-manual'

  | 'federal-government-ag-vet'

  | 'university-extension'

  | 'custom';



export interface PreferredWikiSource {

  id: string;

  name: string;

  category: PreferredWikiSourceCategory;

  categoryLabel: string;

  domains: string[];

  domainSuffixes: string[];

  nameKeywords: string[];

  description: string;

  builtIn: boolean;

}

export interface VetDocsFolderMeta {

  folderName: string | null;

  folderLocationNote: string;

  configuredAtIso: string | null;

  pdfCount: number | null;

  lastScannedAtIso: string | null;

  lastBackedUpAtIso: string | null;

  reminderIntervalDays: VetDocsReminderIntervalDays;

  snoozedUntilMs: number;

}



export interface VetDocFileEntry {

  id: string;

  name: string;

  relativePath: string;

  sizeBytes: number;

  lastModifiedMs: number;

  source: 'folder_handle' | 'picked_file';

}



type VetDocsBackupReminderLevel =

  | 'unconfigured'

  | 'initial_unverified'

  | 'never_acknowledged'

  | 'overdue'

  | 'snoozed'

  | 'up_to_date';



export interface VetDocsBackupReminderEvaluation {

  level: VetDocsBackupReminderLevel;

  isConfigured: boolean;

  needsReminder: boolean;

  showBanner: boolean;

  ageDays: number | null;

  nextDueAtIso: string | null;

  headline: string;

  detail: string;

}

export function normalizeReminderIntervalDays(raw: unknown): VetDocsReminderIntervalDays {

  const n = Number(raw);

  if (n === 14 || n === 30 || n === 60 || n === 90) {

    return n;

  }

  return DEFAULT_VET_DOCS_REMINDER_INTERVAL_DAYS;

}
