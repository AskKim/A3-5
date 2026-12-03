/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-257, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_257: ImprovementProse = {
  summary: 'Deletes the five pre-rename IndexedDB constants (`*_local_db`, `_sync_v1`, `_rolling_backups`, `_diagnostics_v1`, `_ideas_v1`) and the `resolveMigratedIndexedDbName` hop each module opened them through, so `sqliteIdbPersistence`, `localSyncChannels`, `storageProtection`, `crashLogger` and `capturedIdeasStore` each open their canonical `pedigree_*` database directly. `domain/formatTags` drops `LEGACY_FORMAT_TAG_PREFIX` and `legacyFormatTag` and matches the canonical tag only, `pedigreeAppWiring` restores vaults against `pedigree-vault-v1` alone, the OCR boilerplate list loses the retired header alternative, and the legacy v4/v5 backup fixtures carry canonical tags. The generic `resolveMigratedIndexedDbName` helper and its own test are deleted with the legacy names; boot-locked files are untouched. Rebaselines `scripts/chunk-budget.json` and groups the engine cross-tab lock with the `storage-sync` chunk in `vite.config.ts` in the same change: dropping the migration imports split that module out and rebuilt a crossTabSync ↔ offThreadWorkerClient ↔ storage-sqlite ↔ storage-sync cycle, and the registry entry adds 5 KiB to the largest chunk (740 → 745 KiB). The static-edge count and all 25 frozen cycles are unchanged; boot stays at 31 chunks and falls from 1190 to 1185 KiB.',
  userIntent: 'The project used to carry an older brand name. A partial rename had already moved the display name and most internal ids onto the content-neutral `pedigree` token, but the storage databases, format tags, vault tag, OCR boilerplate list and two fixtures still carried that brand in their stored ids and file headers. The owner confirmed the app has never been public and testers know not to rely on data while the database is still moving, so the old spellings are retired outright rather than kept as compatibility readers.',
  restorePlaybook: [
    'Each store opens its canonical database name directly; do not reintroduce a LEGACY_*_IDB_NAME constant or a resolveMigratedIndexedDbName call. The owner\'s no-migration decision (2026-12-02) stands: data written under an older name or tag is refused, not adopted — migrations begin only when the database foundation is locked in a later release.',
    'formatTagMatches is a strict equality check on purpose: a new tag needs a writer change and a reader change in the same commit, and no tag may be silently widened again.',
    'The generic resolveMigratedIndexedDbName helper and src/storage/__tests__/indexedDbMigration.test.ts are deleted with the legacy names: nothing imported them once the copy path went, and dead code is not a foundation for the next rename.',
  ],
};
