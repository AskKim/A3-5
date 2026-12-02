/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port.
 * PART 2 — FOR AI / DEVELOPERS: IMP-155, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-155.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_155: ImprovementEntry = {
  id: 'IMP-155',
  title: 'Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/app/ports/diagnostics.ts',
    'src/components/DevelopmentScreen.tsx',
    'src/components/ImportExportHubScreen.tsx',
    'src/components/PrintPreviewModal.tsx',
    'src/components/AnimalPhotoGallery.tsx',
    'scripts/ui-storage-coupling-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: ['getDiagnosticsPort'],
      rationale:
        'The import hub raises async-error toasts; it must do so through the port rather than importing the log store.',
    },
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: ['getDiagnosticsPort'],
      rationale:
        'Print failures are logged and toasted through the port, which keeps the modal renderable in tests without the offline log store.',
    },
  ],
};
