/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-283, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_283: ImprovementProse = {
  summary: '`isAppRouteEnabled` in `@app/appConfig` is now the one visibility check: a module-backed screen is open only while its registration is `active`, and the shell screens (home, settings, development, prompts, suggestions) always are. `src/App.tsx` filters its navigation, keyboard shortcuts, shortcut help, footer hints and mobile bar through it, mounts a hidden route as All Species before any screen renders so the lazy chunk is never requested, and reconciles the stored route back to home. `?route=` deep links pass the same check inside `resolveDeepLinkableRouteName`, and `SpeciesDashboardScreen` gates its quick-action cards and reorderable hub blocks. Modules with no route needed explicit launcher gates: the wiki / local library (`healthReference`) lost its animal-page launcher, both Settings entry points, its reminder banner and its lazy modal, and its hub cards in all three layouts — the first pass missed those because a modal never passes through route resolution. Registry simplification in the same pass: three unused metadata getters, `getActiveModules` and the unused `label` / `config` registration fields are gone; app identity stays on the guarded `createDefaultAppMetadata` defaults (IMP-216/217). The IMP-158 boot-lock token and the IMP-261 chunk ceiling are re-pinned to what this run ships.',
  userIntent: 'The module registry listed which modules ship, but nothing read it: flipping a module to `hidden` left its navigation item, keyboard shortcut, shortcut-help row, footer hint, dashboard card, hub block and lazy route chunk all reachable.',
  restorePlaybook: [
    'Keep `isAppRouteEnabled` as the only route-visibility check; add a new screen by registering its module id in `src/app/appConfig.ts` instead of branching in `App.tsx`.',
    'A module id doubles as its workspace route id, so `isAppRouteEnabled(\'bench\')` and `moduleEnabled(\'bench\')` answer the same question.',
    'A module with no route (the wiki library, the binder print modal) needs a launcher gate wherever it opens; the route guard cannot see it.',
    'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
  ],
};
