/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-154, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_154: ImprovementProse = {
  summary: 'The diagnostics port gained the rest of the log surface (`logDiagnosticEvent`, config read/write, log subscription, emergency trace, clear) and the panel now makes all twenty calls through `getDiagnosticsPort()`. A new `src/app/ports/imageOptimizer.ts` exposes `optimizeImageFile` and `optimizeStagedImporterPhotos` as an injectable `ImageOptimizerPort`, and `AnimalEditorModal`, `AnimalPhotoGallery`, `EconomicsLedgerScreen`, `PrintPreviewModal`, `SettingsAndSyncScreen`, `SpeciesDashboardScreen` and `ExternalImporterPanel` use it. Component→storage coupling drops from 44 to 35 edges across 16 files.',
  userIntent: '`DiagnosticsAndSupportPanel` made twenty direct crash-logger calls and seven photo surfaces compressed uploads by importing `webImageOptimizer`, so the support bundle builder and every editor depended on storage modules they cannot render without.',
  restorePlaybook: [
    'A storage-backed capability goes into an @app port with its storage binding in the port file; the component only imports the port.',
    'Keep the module-level injectables (`get*Port` / `set*Port` / `reset*Port`) symmetric so tests can restore them in cleanup.',
    'Regenerate the coupling ledger with `--write-ui-budget` only after `audit-layers.ts` shows a smaller set, and never raise it.',
  ],
};
