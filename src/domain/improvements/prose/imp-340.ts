/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-340, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_340: ImprovementProse = {
  summary: 'Makes the build gates describe a hidden-module release instead of only an all-active one. `scripts/verify-chunk-graph.ts` keeps failing when the boot closure gains a chunk — the regression the ratchet exists for — but turns a disappearance into a warning while `HIDDEN_MODULE_IDS` is non-empty, naming the hidden ids and asking for `--write-budget` once the set settles; with nothing hidden the allowlist stays exact, so the all-active budget is unchanged. `scripts/hidden-omission-plan.ts` gains `hiddenContentModulesWithoutRoute`, and `verify:hidden-omission` prints one warning per hidden content id that no route renders, because hiding a non-route module removes its launchers and keeps its code. The measured 7-id build (`feed`, `economics`, `crm`, `memo`, `journal`, `judge`, `genetics`) omits six screens — `genetics` has no route — drops the precache from 5,262 to 4,819 KiB and `dist` from 7,103,272 to 6,650,059 bytes, and now passes both gates with exactly those two warnings; the build was booted and `?route=journal` landed on All Species with no journal nav entry and no hidden screen chunk requested. `moduleHiderIds.ts` now says a hidden module keeps its *screen* out of the build, because shared domain code (`judgeNotebook` 10.7 KiB, `carrierGenetics` 13.3 KiB, `feedInventory` 11.3 KiB) still ships and is fetched at boot. The release flip itself stays unwritten until the owner names the final six or seven ids, recorded as a deferred decision in `ROADMAP.md` so the next planner does not read the all-active `MODULE_STATUS` as unfinished work. A follow-up in the same session corrected the two overstatements the switch left behind: `ModuleHider.ts`’s header still called hiding surface-only while the header’s own claim that the code stays in the bundle was no longer true for a route-backed screen, and `verify:hidden-omission` printed “nothing hidden” when the only hidden ids were route-less — its PASS line now keys off `HIDDEN_MODULE_IDS.length` and names that case instead. The Module reference comment now points at `moduleHiderIds.ts`, where the switch actually lives, and `ROADMAP.md` records the flip as the owner’s own release edit rather than an agent deliverable.',
  userIntent: 'The next release hides six or seven modules, and the measured 7-id build failed `verify:chunks` on a boot chunk leaving the closure while the omission gate stayed silent about a hidden module that has no route. The owner asked for the switch to work properly for repeated release use.',
  restorePlaybook: [
    'Treat the boot allowlist as a ceiling for removals only while `HIDDEN_MODULE_IDS` is non-empty; the all-active budget stays exact so an unexplained boot change still fails.',
    'Re-record `scripts/chunk-budget.json` with `npm run verify:chunks -- --write-budget` only after the hidden set for a release is settled, and never to silence an addition.',
    'Keep the screenless-content notice in `verify:hidden-omission`: removing shared domain code is a data-layer refactor, not something the omission plugin can do.',
  ],
};
