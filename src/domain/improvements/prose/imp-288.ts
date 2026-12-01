/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-288, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_288: ImprovementProse = {
  summary: '`useBackupExports.ts` owns the derivation and the two functions the rest of the store depends on: `hydrateSnapshotForExport` (write-queue wait, blank-target fallback, photo hydration through the adapter or cache) and `saveSafetyRollingBackup` (rolling IDB, OPFS vault and native mirror settled together). The builders are plain port-driven functions; the native bridge is optional, so an absent bridge means not mirrored rather than a failed backup.',
  userIntent: 'Backup status, export hydration, the native-vault mirror and the pre-destructive safety snapshot sat in the store between the species derivation and the pedigree lookup. Every export and every destructive action depends on them, yet the blank-target and no-bridge fallbacks could only be checked through a mounted store.',
  restorePlaybook: [
    'Keep both backup writers in this slice: an export that skips `hydrateSnapshotForExport` loses full-res photos, and a destructive action that skips `saveSafetyRollingBackup` has no undo.',
    'A missing native bridge must stay a soft no-op; only the rolling and OPFS copies decide whether a backup succeeded.',
  ],
};
