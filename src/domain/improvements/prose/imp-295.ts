/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-295, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_295: ImprovementProse = {
  summary: 'Renames `src/app/appConfig.ts` to `src/app/ModuleHider.ts` (imports, vite grouping regex, extraction inventory, both READMEs, registry paths and rationale keys) and states the contract once: `MODULE_HIDER_BEHAVIOUR` lists what hiding removes — the route and its lazy chunk request, navigation, shortcuts, dashboard cards, launchers, and reminders that only open the module — and what it leaves alone: the module code and its precached chunk, storage and migration paths, engines other screens use, and ids nothing reads. The Admin chart renders both lists, so the page and `src/app/README.md` quote one source; `@engine/primitives/appConfig` keeps its content-agnostic `ModuleStatus` unchanged.',
  userIntent: 'One concept had four names — `appConfig.ts`, `APP_MODULES` with `status: hidden`, `isModuleEnabled` / `isAppRouteEnabled`, and “the hide list” in the new Admin copy — so the owner could not recall what it was called and a second hide mechanism nearly got built. The old name also promised more than it does: hiding cannot block a module\'s code from the runtime, and that difference needs to be written where it is read.',
  restorePlaybook: [
    'Keep the two-sided contract in `MODULE_HIDER_BEHAVIOUR`: if a later change starts dropping a hidden module\'s chunk from the build, the `keeps` list changes in that commit or the README becomes a lie.',
    'The Admin page and the README are a read-back of the Module Hider, never a second switch — hiding stays one word in `src/app/ModuleHider.ts` so the release diff reviews it.',
    '`@engine/primitives/appConfig` stays content-agnostic; the Module Hider is an app-layer name, not an engine contract.',
  ],
};
