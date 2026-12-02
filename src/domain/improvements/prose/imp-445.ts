/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-445, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_445: ImprovementProse = {
  summary:
    'The Module Hider had two build channels and a hole between them: `MODULE_BUILD_PAYLOADS` removes the files a hidden module owns under `public/`, and the screen plugin stubs a hidden *route*, so its lazy screen chunk and everything only that screen imports leave the graph. Neither reaches a route-less module whose panel a staying screen mounts directly, which is exactly `ocr-parser`: `ImportExportHubScreen` imports `PedigreeOcrScannerPanel` at module scope, so with the module hidden the scanner still sat inside the hub chunk. The measured cost was the hub at 239 KiB against 179 KiB once the import was stubbed — about 60 KiB of panel and parser glue in a chunk every keeper downloads, plus its share of the precache. `MODULE_BUILD_STUBS` closes that gap: it names the panel module and the named export the importer uses, `resolveStubModule` resolves the path the way an import specifier does (`.tsx`, `.ts`, `index.tsx`, extension optional), and the plugin’s existing `resolveId` redirect serves the same `() => null` stand-in it already serves for a hidden screen. A path that resolves to no file fails the build rather than quietly stubbing nothing, and the stand-in keeps the export’s shape so the hub’s JSX is untouched. `dist/hidden-omitted.json` now records a `stubs` array of the stubs actually applied — only redirects that ran, so a dead declaration cannot read as a drop — and `verify:hidden-omission` checks the result the same way it checks a screen: no chunk of the stubbed module may be emitted or precached, a recorded stub must still be declared, and a stub chunk that does exist must be trivial (2 KiB ceiling). A declared stub that nothing imported warns instead of failing, because its importer may itself be omitted; the panel merges into its importer’s chunk when the import is static, so the applied record, not a missing chunk name, is what proves the redirect ran. The switch itself is unchanged: `MODULE_STATUS` still hides the module, the hub still gates its card, and flipping it back restores the panel on the next build with no other edit.',
  userIntent:
    'After the payload channel landed, the owner asked for the hiding module to be finished properly — that everything the hidden module owns leaves the build, not just its files.',
  restorePlaybook: [
    'Flip `ocr-parser` back to `active` in `MODULE_STATUS` and rebuild; the panel returns with the launcher, and `MODULE_BUILD_STUBS` simply stops applying.',
    'Only name a module in `MODULE_BUILD_STUBS` when one screen alone imports it — stubbing code that other active screens also import would blank those screens too, because the redirect is by specifier, not by caller.',
    'After changing a stub row, rebuild before running `verify:hidden-omission`: the gate reads `dist/hidden-omitted.json`, so a declared stub that no longer matches the tree is reported as a stale build rather than a code fault.',
  ],
};
