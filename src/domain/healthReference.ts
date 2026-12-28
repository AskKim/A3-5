/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the health reading links, the pointer to your vet PDF folder, and the reminder to back those files up.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Curated Health Reference Wikis, Local Veterinary PDF Folder Metadata &
 * Periodic Document-Backup Reminder Engine (`src/domain/healthReference.ts`).
 *
 * Pure TypeScript with zero DOM dependencies so sorting, URL validation,
 * species resolution, and reminder math remain unit-testable and portable.
 *
 * Re-export barrel. The wiki source catalogs and matching rules, curated references,
 * vet PDF folder metadata helpers and reminder engine live under `./healthReference/`
 * by concern (R10(a)); every existing public export stays at this path so all
 * importers are unchanged.
 */

export {
  ALLOWED_VET_DOCS_REMINDER_INTERVALS,
  DEFAULT_ALLOWED_WIKI_LANGUAGES,
  DEFAULT_VET_DOCS_REMINDER_INTERVAL_DAYS,
  INITIAL_UNVERIFIED_GRACE_DAYS,
  MAX_VET_PDF_ENTRIES,
  MAX_VET_PDF_PREVIEW_BYTES,
  MAX_VET_PDF_SCAN_DEPTH,
  normalizeReminderIntervalDays,
} from './healthReference/shared';

export type {
  HealthWikiReference,
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocFileEntry,
  VetDocsBackupReminderEvaluation,
  VetDocsFolderMeta,
  VetDocsReminderIntervalDays,
} from './healthReference/shared';

export {
  DEFAULT_PREFERRED_WIKI_SOURCES,
  DEFAULT_RESTRICTED_WIKI_SOURCES,
  doesWikiLanguageMatchAllowed,
  findMatchingPreferredWikiSource,
  findMatchingRestrictedWikiSource,
  isHealthWikiSourcePreferred,
  isHealthWikiSourceRestricted,
  isHealthWikiUrlRestricted,
  normalizeAllowedWikiLanguages,
  normalizePreferredDomainSuffix,
  normalizePreferredWikiSources,
  normalizeRestrictedDomain,
  normalizeRestrictedWikiSources,
  sortHealthWikiReferencesWithPreferred,
} from './healthReference/wikiSources';

export {
  filterAllowedHealthWikiReferences,
  getHealthWikiLinksForSpecies,
  HEALTH_REFERENCE_SPECIES_ALIASES,
  HEALTH_WIKI_REFERENCES,
} from './healthReference/wikiReferences';

export {
  createDefaultVetDocsFolderMeta,
  filterAndSortVetPdfEntries,
  isPdfFileName,
  normalizeVetDocsFolderMeta,
} from './healthReference/vetDocsFolder';

export { evaluateVetDocsBackupReminder } from './healthReference/vetDocsReminder';
