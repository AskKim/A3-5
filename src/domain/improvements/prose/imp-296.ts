/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-296, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_296: ImprovementProse = {
  summary: 'Moves the owner toolkit under Admin: the Prompts and Suggestion Backlog quick launchers are gone from Settings, both screens are registered as framework modules, and `MODULE_OWNERS` makes them follow `admin` — `isRouteVisibleIn` returns false for an owned screen whenever its owner is hidden, whatever the child\'s own status says. `prompts` and `suggestions` leave `SHELL_ROUTE_IDS`, so `?route=` deep links bounce them too, and Developer no longer offers either screen, so an owned screen has exactly one entry point and hiding the cluster cannot leave a button that lands on All Species. The Admin page says the cluster follows one switch, its chart notes “Follows Admin” on both rows, and `moduleHider.test.ts` exercises the rule against a configuration with `admin` hidden because the shipped registry is all `active`.',
  userIntent: 'The owner wants the admin surfaces to be one switch: with the module that holds the Admin pages hidden, the Prompts Directory and the Suggestion Backlog should go with it, together with anything else that is only for their own use or a coder\'s. They should no longer be launched from Settings.',
  restorePlaybook: [
    'Ownership lives in `MODULE_OWNERS`, not in the engine contract: a child is open only while its owner is, so one word in `FRAMEWORK_MODULE_IDS` closes the whole cluster.',
    'Do not re-add a Settings launcher for an owned screen — Admin is the one entry point, which is what makes the single switch true.',
    'Any surface that can open an owned screen must read `isAppRouteEnabled` for it (Developer does), or hiding the owner leaves a dead button behind.',
  ],
};
