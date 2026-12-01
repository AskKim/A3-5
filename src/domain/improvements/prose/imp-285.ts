/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-285, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_285: ImprovementProse = {
  summary: 'The eight maintenance actions move to `useDiagnosticsMaintenance.ts` behind a narrow `DiagnosticsMaintenanceStoragePort` (replaceSnapshot, saveAnimalPhotosBatch, the batch photo read, reset/initialize and clean rebuild). The store keeps the snapshot state and the write queue and drops from 3,299 to 3,002 lines. The photo-maintenance and image-optimizer modules stay dynamic imports, so the boot chunk graph is unchanged.',
  userIntent: 'The photo-footprint, health-repair and database-reset actions are the most destructive code in `useWorkspaceStore`, each writing behind a safety backup, yet they sat inline in the god hook and only the diagnostics panel calls them. The Q7 split had already moved seven sections out, so these 297 lines were the largest remaining coherent block.',
  restorePlaybook: [
    'Keep the store delegating to `useDiagnosticsMaintenance`; if a maintenance action grows state of its own, add it to the slice and widen the port, not the store.',
    'Every action here must keep taking a safety rolling backup before a destructive write, and the photo modules must stay dynamically imported so the boot chunk graph does not grow.',
  ],
};
