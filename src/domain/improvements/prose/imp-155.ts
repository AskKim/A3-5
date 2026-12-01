/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-155, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_155: ImprovementProse = {
  summary: '`emitAsyncErrorToast` joined the diagnostics port, and `DevelopmentScreen`, `AnimalPhotoGallery`, `ImportExportHubScreen` and `PrintPreviewModal` now call every one of those functions through `getDiagnosticsPort()`. Component→storage coupling drops from 35 to 31 edges across 15 files, with the remaining edges concentrated in the two big hub screens and a set of single-capability stragglers.',
  userIntent: 'Four more screens still imported the crash logger directly: the developer console and the photo gallery for `logDiagnosticEvent`, the import hub for `emitAsyncErrorToast`, and the print preview for the dismiss/isMemory/log quartet.',
  restorePlaybook: [
    'Add the capability to the port first, then replace the call sites; never leave one component importing both the port and the storage module.',
    'Keep `browserDiagnosticsPort` complete: a missing binding is a compile error, which is the intended failure mode.',
  ],
};
