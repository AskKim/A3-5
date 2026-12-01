/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-416, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_416: ImprovementProse = {
  summary:
    '`ocr-parser` is now `hidden` in `MODULE_STATUS`, so the Offline Paper & PDF Pedigree Scanner leaves the import hub: the hub already derives `ocrScannerEnabled` from `isAppRouteEnabled` plus the importer panel, so the scanner card and the review queue it stages into disappear while the importer itself stays available for its CSV family. The owner set the scope — the parser is not ready for this release. Nothing else changes: `ocr-parser` is framework plumbing with no route of its own, and `planHiddenOmission` deliberately skips a route-less id because its code is shared with screens that stay, so the ~6.7 MB in `public/ocr/` still ships and the all-active chunk graph, precache counts and budgets are byte-for-byte the ones every other build produces. `verify:hidden-omission` reports this build as one whose hidden modules are route-less rather than as all-active, which is the outcome the gate was written for. The launcher disappears immediately rather than at the next build, because `isAppRouteEnabled` reads `MODULE_STATUS` at runtime; the build-time plugin only matters for screens, and this module has none — which is why the Admin chart marks its effect as a launcher. The same landing fixed the one budget bump this switch would otherwise have carried: the rules cleanup added `prompts/README.md`, and the catalogue was listing a folder README as a prompt, so its text rode in the Prompts Directory chunk, grew the largest chunk past 512 KiB and the precache by 1 KiB. `isCataloguedPromptPath` now skips a bare `README.md` the way it already skips `-readme.md` companions, and the rebuilt `dist/prompts-manifest.json` carries no README entry. That did not put the budget back on its own: the same merge added preflight step docs the prompt library ships as data, so the measured budgets moved one KiB and are re-recorded in this commit — largest chunk 512 to 513 KiB, precache 5,689 to 5,690 KiB.',
  userIntent:
    'The owner said the OCR module is not ready for the upcoming version and asked for it to be put on the hide list rather than left visible.',
  restorePlaybook: [
    'Flip `ocr-parser` back to `active` in `MODULE_STATUS` and rebuild; no other file needs to change, because the launcher gate is already in place.',
    'Do not add it to the omission plugin: it has no route, so a stub would leave the shared pipeline imports unresolved.',
    'Before re-enabling, run the parser against a real pedigree card and a real vet document end to end — the module is registered `tested` for its unit suite, not for field accuracy.',
  ],
};
