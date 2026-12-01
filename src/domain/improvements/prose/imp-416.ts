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
    '`ocr-parser` is now `hidden` in `MODULE_STATUS`, so the Offline Paper & PDF Pedigree Scanner leaves the import hub: the hub already derives `ocrScannerEnabled` from `isAppRouteEnabled` plus the importer panel, so the scanner card and the review queue it stages into disappear while the importer itself stays available for its CSV family. The owner set the scope — the parser is not ready for this release. Nothing else changes in the code graph: `ocr-parser` is framework plumbing with no route of its own, and `planHiddenOmission` deliberately skips a route-less id because its code is shared with screens that stay, so the all-active chunk graph, precache counts and budgets are byte-for-byte the ones every other build produces. The ~6.7 MB in `public/ocr/` is a different matter — Vite copies `public/` verbatim, so a screen stub can never reach it. The Module Hider therefore grew an asset channel: `MODULE_BUILD_PAYLOADS` names the files a module owns alone, and `scripts/vite-plugin-omit-hidden-payloads.ts` deletes them in `closeBundle`, after the copy and before anything is uploaded. Hiding any module now removes what it owns from the build — its screen, its launcher and its payload — while shared code stays because boot or a staying screen imports it. `dist/hidden-omitted.json` records what left, and `verify:hidden-omission` fails if a declared payload is still in `dist/` or missing from that record, so "the switch dropped it" is checked rather than trusted. `verify:hidden-omission` reports this build as one whose hidden modules are route-less rather than as all-active, which is the outcome the gate was written for. The block heading follows the same flag, so block 2B reads External Format Importers instead of advertising a scanner that is not on the page. The launcher disappears immediately rather than at the next build, because `isAppRouteEnabled` reads `MODULE_STATUS` at runtime; the build-time plugin only matters for screens, and this module has none — which is why the Admin chart marks its effect as a launcher. The measured bundle budget moved one KiB while this was open and is re-recorded in this commit — largest chunk 512 to 513 KiB, precache 5,689 to 5,690 KiB — because the merge added preflight step docs the prompt library ships as data; the OCR switch itself changes no emitted byte. A concurrent landing (`ec632fa1`) already kept a folder `README.md` out of the catalogue by suffix, and this branch had written the same guard while fixing the failing count, so the duplicate was dropped in the merge and the suffix list stays the only mechanism.',
  userIntent:
    'The owner said the OCR module is not ready for the upcoming version and asked for it to be put on the hide list rather than left visible.',
  restorePlaybook: [
    'Flip `ocr-parser` back to `active` in `MODULE_STATUS` and rebuild; no other file needs to change, because the launcher gate is already in place.',
    'Do not add it to the screen-omission plugin: it has no route, so a stub would leave the shared pipeline imports unresolved. Only its entry in `MODULE_BUILD_PAYLOADS` matters, and flipping the status back restores `dist/ocr/` on the next build with no other edit.',
    'Before re-enabling, run the parser against a real pedigree card and a real vet document end to end — the module is registered `tested` for its unit suite, not for field accuracy.',
  ],
};
