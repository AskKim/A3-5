/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-168, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_168: ImprovementProse = {
  summary: 'The print-stage presenters moved to `src/features/document-export/printStagePresenters.ts` — zoom clamping, `#barn-print-stage` selector scoping, `@page`/`@media` extraction, orientation detection, executable-markup stripping and abort detection — because the feature already owns `buildPrintableHtmlDocument`. Two pieces deliberately stayed out: `canShareHtmlDocument` uses `navigator`/`File`, so it joined the file actions in `src/utils/webFileActions.ts`, and the failure wording stayed in the modal, where `document.pdf` would trip the framework DOM-purity gate. The isolated engine build also caught `trimStart` (ES2019) in the moved code, which the app tsconfig had masked; it is now an ES2018-safe regex. The IMP-011/IMP-043 invariants follow the symbols to their new homes.',
  userIntent: 'The coupling milestone had one presenter extraction left unbuilt: `PrintPreviewModal` (2,228 lines) carried the pure print-document composition rules itself, so any other printable surface had to import a React component to reuse them.',
  restorePlaybook: [
    'Keep DOM-touching helpers out of `@features/*`: a capability probe like `canShareHtmlDocument` belongs in `src/utils/webFileActions.ts`, and user-facing error copy stays with the modal.',
    'Run `npm run verify:extraction` after touching `src/features` or `src/utils`: it compiles them against the ES2018 lib, which is stricter than the app tsconfig that allowed `trimStart`.',
  ],
};
