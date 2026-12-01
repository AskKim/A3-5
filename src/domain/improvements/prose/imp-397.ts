/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-397, kept out of the data chunk.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_397: ImprovementProse = {
  summary:
    'A follow-up audit of the newer-schema guards found the same idea hand-rolled on four surfaces — and one surface where it never happened at all. `src/domain/models.ts` now owns the concept: `readDeclaredSchemaVersion(record)` reads `_schemaVersion`, with an opt-in `legacyVersionField` for pre-envelope files where `version` held the schema number, and `assertSchemaNotFromFuture(stamp, surface)` refuses anything above `CURRENT_BACKUP_SCHEMA_VERSION` with one wording. JSON restore and import use it, and `parseWorkspaceBackupJsonWithStamp` reports the stamp alongside the snapshot so a screen can name the file instead of this build; the parser also strips a leading UTF-8 BOM, which used to turn a re-saved but intact backup into "not valid JSON". `migrateAndValidateBackupEnvelope` reads the envelope header once instead of twice with different fallbacks, keys the checksum rule off that same value, and treats `version` as a schema only for a direct pre-envelope payload. The archive `.archive.zip` path — the gap the audit proved — now runs `validateArchiveBundleRoot`: a forward-schema bundle is refused, a current-schema bundle with its checksum stripped is refused rather than trusted, and the synthetic root handed to the shared parser carries the bundle\'s real `_schemaVersion` instead of a hardcoded current one. `ParsedBackupArchive` carries `declaredSchemaVersion`, so the pre-restore inspector reports the file\'s schema and the photos-only branch stops claiming to be current. On the device, `WebSqliteAdapter` still boots a database written by a newer build — refusing would leave no way to export — but records a `getNewerSchemaNotice()` that startup hydration shows, beside the corruption notice, before the user keeps editing. Finally, PBKDF2 iteration bounds left the envelope shape check: an out-of-range count is still an envelope, so `assertIterationCountWithinLimit` refuses it with the real reason (below `MIN_GENERIC_PBKDF2_ITERATIONS`, or above `MAX_GENERIC_PBKDF2_ITERATIONS`) instead of reporting a damaged header as "not a backup". `schemaStampGuard.test.ts` pins the boundary matrix — string stamps, legacy `version` versus envelope container version, legacy archive bundles, the SQLite ceiling — and `newerSchemaNotice.test.ts` walks the one chain with no other test: a real `sql.js` database stamped `SQLITE_SCHEMA_VERSION + 1`, booted through `WebSqliteAdapter`, read by `loadStartupWorkspace`, and delivered to the screen by `useStartupHydration`, with a current-schema database asserted silent and a changed file re-read on the next boot.',
  userIntent:
    'The alpha.3 hardening pass added forward-schema refusals to JSON restore, SQLite import and vault envelopes, and a fresh review asked what a file from a newer build does everywhere else. The archive ZIP path was the concrete answer: a `pedigree-archived-cohort-v1` bundle stamped v7 restored cleanly and dropped the newer columns on the next save. The same review found the JSON parser rejecting BOM-prefixed backups, the inspector reporting this build\'s schema for someone else\'s file, the local database being adopted silently by an older build, and the crypto floor and ceiling enforced as a shape check that hid the reason.',
  restorePlaybook: [
    'Keep the guard in `models.ts` the only one: a surface that reads `_schemaVersion` by hand is the surface that will be missed next time.',
    'When a restore path builds a synthetic `pedigree-backup` root, carry the source stamp into it — that is exactly how an archive bundle used to become current.',
    'Never turn the checksum requirement back into "verify when present" for current-schema files: missing and mismatched must fail the same way.',
    'Keep the BOM strip ahead of the size check and `JSON.parse`, and keep the boot notice wired to `useStartupHydration` so an older build warns before it edits.',
  ],
};
