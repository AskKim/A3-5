/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup schema version constants, schema guards, fallback settings, empty animal and empty shell snapshot builders.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import type { Animal } from '../herdRecords';
import type { WorkspaceSnapshot } from '../ledgerAndModules';
import { DEFAULT_CALENDAR_SYNC_SETTINGS, type WorkspaceSettings } from '../settingsAndSpecies';
import { PREDEFINED_SPECIES_PRESETS } from '../speciesPresets';
import { nowIsoUtc } from './clockAndIds';

/** JSON backup schema version written by current exports. */
export const CURRENT_BACKUP_SCHEMA_VERSION = 6;

/** Keeper sentence for a database newer than this copy; no codes and no schema numbers. */
export const NEWER_DATABASE_RELOAD_SENTENCE =
  'This app is behind the database on this device, so saving is stopped until you reload.';

/** Envelope `version` every backup writer stamps — the container format revision, not the schema. */
export const BACKUP_ENVELOPE_FORMAT_VERSION = 5;

/** Schema build tag stored in backups and checked by the upgrade gate. */
export const APP_SCHEMA_BUILD_TAG = `pedigree-v${CURRENT_BACKUP_SCHEMA_VERSION}`;

/**
 * The schema stamp a backup, archive or database carries, or `null` when it carries none.
 *
 * One owner for a comparison every restore surface needs: a file written by a newer build parses
 * cleanly, and the next save writes this build's field list back over the fields it never knew about.
 * `legacyVersionField` is for pre-envelope backups, where `version` held the schema number; the
 * current `pedigree-backup` envelope reuses `version` for its container format, so there it must
 * never be read as a schema.
 */
export function readDeclaredSchemaVersion(
  record: unknown,
  options?: { legacyVersionField?: boolean }
): number | null {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const raw = record as Record<string, unknown>;
  const declared = raw._schemaVersion ?? (options?.legacyVersionField ? raw.version : undefined);
  if (declared === undefined || declared === null || declared === '') return null;
  const parsed = Number(declared);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
}

/**
 * Refuses a stamp from a newer build by name, while the file or database is still intact.
 * `current` is the reader's own ceiling: backup files compare against
 * `CURRENT_BACKUP_SCHEMA_VERSION`, while the SQLite database has its own, higher number.
 */
export function assertSchemaNotFromFuture(
  declared: number | null,
  surface: string,
  current: number = CURRENT_BACKUP_SCHEMA_VERSION
): void {
  if (declared === null || declared <= current) return;
  throw new Error(
    `This ${surface} was written by a newer version of the app (schema v${declared}; this build reads up to v${current}). Update the app first — loading it here would discard the newer fields.`
  );
}

/**
 * The oldest backup schema these readers can still transform. Below it there is no upgrade path
 * (Kim's decision of 2026-12-14), so such a file is refused whole instead of read with guessed
 * fields: a v1 or v2 payload predates the record shapes these readers know.
 */
const OLDEST_READABLE_BACKUP_SCHEMA_VERSION = 3;

/**
 * Refuses a backup older than `oldest` in one sentence that names the reason. The future guard
 * above protects a newer build's fields; this one protects a keeper's old ones, which would
 * otherwise be replaced by defaults and land as real data.
 */
export function assertSchemaNotFromBefore(
  declared: number | null,
  surface: string,
  oldest: number = OLDEST_READABLE_BACKUP_SCHEMA_VERSION
): void {
  if (declared === null || declared >= oldest) return;
  throw new Error(
    `This ${surface} was written by an older version of the app (schema v${declared}; this build reads v${oldest} and up), and there is no upgrade path from it, so nothing was imported — its fields would have been guessed or dropped.`
  );
}

/** Minimal settings used when storage cannot be read. */
export function buildEmptyFallbackSettings(): WorkspaceSettings {
  const ts = nowIsoUtc();
  return {
    id: 'workspace_settings',
    workspaceName: 'My Workspace',
    breederName: '',
    preferredUnit: 'lbs_oz',
    currencyCode: 'USD',
    defaultSpecies: 'Rabbit',
    pinnedLandingSpecies: '',
    // Five is the default depth for a new workspace; the screen floor is three
    // (`MIN_DRAWN_PEDIGREE_GENERATIONS` in `usePedigreeScreenBindings.tsx`).
    defaultGenerations: 5,
    // A new workspace follows the phone's own light/dark setting (dark when it cannot be read,
    // e.g. in tests): opening dark on a light-mode phone is the worst starting point outdoors.
    themeMode:
      typeof globalThis.matchMedia === 'function' &&
      globalThis.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark',
    imageOptimizationPreset: 'balanced',
    workspaceNameOnboarded: false,
    ignoredTaskIds: [],
    dismissedTaskGroupKeys: {},
    dismissedMemoAlertSignatures: {},
    allSpeciesMemoText: '',
    speciesHubBlockOrder: {},
    includePhotoOnPedigree: false,
    calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS },
    calendarImport: {
      speciesCodes: {},
      identifierField: 'name',
      pairOrder: 'either',
      titlesHaveNoSpeciesCode: false,
      defaultSpeciesName: '',
    },
    autoOffloadRetiredToOpfs: false,
    updatedAt: ts,
  };
}

/** Empty snapshot with fallback settings and the preset species only. */
/**
 * Builds an animal record with every defaulted field filled in, so a caller that only knows the
 * identifying facts (id, name, species, sex) does not paste the same twenty-line literal. Anything a
 * caller needs differently — status, archived, needsAttention, notes, timestamps — is an override, and
 * overrides win in the order they are spread.
 */
export function createEmptyAnimal(
  overrides: Partial<Animal> & Pick<Animal, 'id' | 'name' | 'species' | 'sex'>
): Animal {
  return {
    tattoo: '',
    breed: '',
    variety: '',
    status: 'Active',
    birthDateIso: '',
    weightGrams: 0,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    ownerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

export function buildEmptyShellSnapshot(): WorkspaceSnapshot {
  const ts = nowIsoUtc();
  return {
    settings: buildEmptyFallbackSettings(),
    speciesProfiles: PREDEFINED_SPECIES_PRESETS.map((p, idx) => ({
      ...p,
      sortOrder: idx,
      createdAt: ts,
      updatedAt: ts,
    })),
    animals: [],
    animalPhotos: [],
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
  };
}
