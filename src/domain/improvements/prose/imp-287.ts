/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-287, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_287: ImprovementProse = {
  summary: 'Two places still escaped the registry. The pre-registry feature list (`features`) hardcoded `enabled: true` for the six `@features/*` ids, so hiding `csv-importer` or `backup-vault` left a second switch reporting the module on; it is now a view of `APP_MODULES`, reading each legacy id back through the registry, and an invariant test keeps the two answers equal. The import/export hub is a module too, but hiding it only unmounted its route: five banners and the shell’s child screens still called `openImportExportHub`, which set a hidden route and bounced home, leaving dead buttons. `src/App.tsx` now derives `openHubDoor` (undefined while the hub module is hidden) and hands that single opener to the banner buttons, `AsyncErrorToastHost`, All Species, the species hub, Settings and Development; every consumer already renders no door when the opener is absent. The gating suite also sweeps every id in `APP_MODULES`, flips it to `hidden` in a real registration list and proves the real predicate answers false for that id only, so no future registration can be exempt by category.',
  userIntent: 'The owner needs to ship a build with half-finished modules switched off while the code stays in place, so the hiding unit cannot reserve some ids — every registration, framework or content, route-backed or not, has to answer to `status: hidden` and lose its entry points.',
  restorePlaybook: [
    'Never add a `hideable` flag, an always-on list or a category exception: a module the owner cannot hide is a module that cannot ship half-finished.',
    'Read every new module-owned launcher through `isAppRouteEnabled` or an opener derived from it, and pass `undefined` instead of a callback that no-ops.',
    'Keep `features` derived from `APP_MODULES`; if a legacy caller needs a new switch, register the module instead of adding a fourth list.',
    'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
  ],
};
