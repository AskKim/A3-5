/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-331, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_331: ImprovementProse = {
  summary: 'Reverses the surface-only half of the Module Hider. `src/app/moduleHiderIds.ts` is a dependency-free leaf holding the id lists, the one-word `MODULE_STATUS` switch, `HIDDEN_MODULE_IDS`, the ownership map and the shared visibility rule, and `ModuleHider.ts` now builds its registrations from it, so a Node build config can read the hide decision without the app aliases. `scripts/hidden-omission-plan.ts` parses `src/App.tsx` once (route table, `lazyNamedRoute` consts and the route-to-screen JSX) into route id to module plus export, applies ownership, and throws when a hidden route has no parseable screen instead of shipping it. `scripts/vite-plugin-omit-hidden-screens.ts` (`apply: build`) resolves each omitted screen to a virtual stub exporting a component that returns null and emits `dist/hidden-omitted.json`; with nothing hidden the plan is empty and the bundle is unchanged. `scripts/verify-hidden-omission.ts` (`verify:hidden-omission`, beside `verify:chunks` in `verify:build` and CI) fails when the manifest disagrees with `MODULE_STATUS`, an omitted screen still has a chunk or a precache URL, or the precache weight does not drop. `MODULE_HIDER_BEHAVIOUR`, the chart legend, every `hideNote`, the Module reference page and both READMEs state the reversal, including that `npm run dev` still serves the code and that a module hidden at build time returns only with the next build. Measured in a scratch flip: hiding `judge` left no `JudgeNotebookScreen` chunk, precache fell from 5,262 KiB to 5,174 KiB and both gates passed; `App.tsx` was not edited, so `BOOT_ENTRY_LOCK_CHECKSUMS` is untouched.',
  userIntent: 'Hiding a module took its screens off the app but still shipped and precached its code; the owner asked for hidden modules to be left out at build time, so a hidden screen costs nothing and cannot be served offline.',
  restorePlaybook: [
    'Keep a module switch in `MODULE_STATUS` (`src/app/moduleHiderIds.ts`) and keep that file import-free: `vite.config.ts` and the plugin load it from Node, where `@engine/*` does not resolve.',
    'Keep the omission plugin build-only and keep `verify:hidden-omission` beside `verify:chunks`: a hidden screen that is stubbed but still served, or served but not stubbed, is the failure this pair exists to catch.',
    'Keep `MODULE_HIDER_BEHAVIOUR`, the chart legend, the `hideNote` suffix and both READMEs saying that hiding drops code at the next build, that `npm run dev` still serves it, and that an installed copy cannot re-enable a module the build left out.',
  ],
};
