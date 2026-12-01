/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-294, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_294: ImprovementProse = {
  summary: 'Adds an Admin screen (`src/components/AdminScreen.tsx`, lazy route `admin`) reached from a Quick Launcher at the top of Settings, hosting the existing Prompts Directory and Suggestion Backlog as cards plus the module reference. The chart is read-only and derived: `buildAdminModuleChart()` joins `APP_MODULES` to `ADMIN_MODULE_REFERENCE`, grouped framework-then-content and alphabetical inside each group, and shows registration state, a one-line description, the hide consequence (`Hides the screen` / `Hides its launchers` / `Is this even a thing?`) and the test evidence with the suite file named. `@app/ModuleHider` now exports `FRAMEWORK_MODULE_IDS`, `CONTENT_MODULE_IDS` and `AppModuleId`, and the reference table is a `Record<AppModuleId, ModuleReference>`, so a module added without a row fails `tsc`. Admin itself is registered as a framework module so it appears in its own hide list; hiding it hides the page and its Settings launcher together. The chart module and the shell are two importers of the registry, which made rolldown hoist `app/appConfig`, `app/appConfig.interface` and `@engine/primitives/appConfig` into their own chunks and push boot to 32 chunks — grouping all three into `domain-foundations` in `vite.config.ts` put those bytes back in a chunk boot already loads, keeping boot at 31 chunks / 1,209 KiB. That left `animalConflicts <-> domain-foundations` unreachable, so the ratchet lost one row (25 cycles → 24) instead of gaining one. Writing the `memo` row also found its home-panel reminder ungated: with `memo` hidden the “Memo Pad Notes” alert still rendered and its Open Pad button landed on All Species, so `HomeSpeciesScreen` now suppresses that alert through `isAppRouteEnabled(\'memo\')`.',
  userIntent: 'Before publishing a Pages release the owner flips modules to `hidden` in `src/app/ModuleHider.ts` so half-finished work ships dark, but nothing showed what the registry actually contained: the id list, what each module does, whether it is backed by tests, and — the question that matters at release time — what flipping one to `hidden` really removes. Four ids turned out to gate nothing at all, which is invisible from the file alone.',
  restorePlaybook: [
    'The chart is a view of the registry, never a second list: add or remove a module in `FRAMEWORK_MODULE_IDS` / `CONTENT_MODULE_IDS` and `tsc` fails until `ADMIN_MODULE_REFERENCE` has exactly one matching row.',
    'The Admin page must stay read-only. It documents the hide list so a release review can see it; a toggle that writes visibility would split the one-word edit the workflow depends on and desynchronise it from the reviewed diff.',
    'New admin tools are cards on this screen with their own route, not new tabs inside Settings; the Settings launcher is gated on `isAppRouteEnabled(\'admin\')` so hiding the module removes both.',
    'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
  ],
};
