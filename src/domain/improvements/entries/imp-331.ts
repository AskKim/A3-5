/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A switched-off module now leaves the build, not just the menu — its screen is
 * not shipped and not precached.
 * PART 2 — FOR AI / DEVELOPERS: IMP-331. Registered through `./index.ts`, which is generated; do
 * not move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_331: ImprovementEntry = {
  id: 'IMP-331',
  claimToken: '4bf0e546-1215-43d5-a90d-348de0a9c11d',
  title: 'Hidden Modules Leave the Build, Not Just the Menu',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Hiding a module took its screens off the app but still shipped and precached its code; the owner asked for hidden modules to be left out at build time, so a hidden screen costs nothing and cannot be served offline.',
  summary:
    'Reverses the surface-only half of the Module Hider. `src/app/moduleHiderIds.ts` is a dependency-free leaf holding the id lists, the one-word `MODULE_STATUS` switch, `HIDDEN_MODULE_IDS`, the ownership map and the shared visibility rule, and `ModuleHider.ts` now builds its registrations from it, so a Node build config can read the hide decision without the app aliases. `scripts/hidden-omission-plan.ts` parses `src/App.tsx` once (route table, `lazyNamedRoute` consts and the route-to-screen JSX) into route id to module plus export, applies ownership, and throws when a hidden route has no parseable screen instead of shipping it. `scripts/vite-plugin-omit-hidden-screens.ts` (`apply: build`) resolves each omitted screen to a virtual stub exporting a component that returns null and emits `dist/hidden-omitted.json`; with nothing hidden the plan is empty and the bundle is unchanged. `scripts/verify-hidden-omission.ts` (`verify:hidden-omission`, beside `verify:chunks` in `verify:build` and CI) fails when the manifest disagrees with `MODULE_STATUS`, an omitted screen still has a chunk or a precache URL, or the precache weight does not drop. `MODULE_HIDER_BEHAVIOUR`, the chart legend, every `hideNote`, the Module reference page and both READMEs state the reversal, including that `npm run dev` still serves the code and that a module hidden at build time returns only with the next build. Measured in a scratch flip: hiding `judge` left no `JudgeNotebookScreen` chunk, precache fell from 5,262 KiB to 5,174 KiB and both gates passed; `App.tsx` was not edited, so `BOOT_ENTRY_LOCK_CHECKSUMS` is untouched.',
  files: [
    'src/app/moduleHiderIds.ts',
    'src/app/ModuleHider.ts',
    'scripts/hidden-omission-plan.ts',
    'scripts/vite-plugin-omit-hidden-screens.ts',
    'scripts/verify-hidden-omission.ts',
    'vite.config.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'src/app/adminModuleReference.ts',
    'src/components/ModuleReferenceScreen.tsx',
    'src/app/__tests__/hiddenOmissionPlan.test.ts',
    'src/app/README.md',
    'scripts/README.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ['MODULE_STATUS', 'HIDDEN_MODULE_IDS'],
      rationale:
        'The leaf is the one place a module is switched off and the one list the build plugin reads; splitting the status word away from it puts hiding back in two places that can disagree.',
    },
    {
      filePath: 'scripts/vite-plugin-omit-hidden-screens.ts',
      requiredSubstrings: ["apply: 'build'", 'hidden-omitted.json'],
      rationale:
        'Build-only keeps `npm run dev` honest about the code it still serves, and the emitted manifest is what lets the gate check a build instead of trusting the plugin.',
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['hiddenRouteIdsFor', 'precacheKiB'],
      rationale:
        'Ownership has to be applied on both sides or hiding admin ships its child screens, and a gate that only looks at file names would pass while the weight stayed cached.',
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['omitHiddenScreensPlugin()', 'moduleHiderIds'],
      rationale:
        'An unregistered plugin never runs, and without the manual chunk group the leaf became a 31st boot chunk for ids the shell already loads.',
    },
  ],
  restorePlaybook: [
    'Keep a module switch in `MODULE_STATUS` (`src/app/moduleHiderIds.ts`) and keep that file import-free: `vite.config.ts` and the plugin load it from Node, where `@engine/*` does not resolve.',
    'Keep the omission plugin build-only and keep `verify:hidden-omission` beside `verify:chunks`: a hidden screen that is stubbed but still served, or served but not stubbed, is the failure this pair exists to catch.',
    'Keep `MODULE_HIDER_BEHAVIOUR`, the chart legend, the `hideNote` suffix and both READMEs saying that hiding drops code at the next build, that `npm run dev` still serves it, and that an installed copy cannot re-enable a module the build left out.',
  ],
};
