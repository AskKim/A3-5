/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A hidden-module release now passes its own gates, and the build says out loud
 * which hidden module still ships its code.
 * PART 2 — FOR AI / DEVELOPERS: IMP-340. Registered through `./index.ts`, which is generated; do
 * not move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_340: ImprovementEntry = {
  id: 'IMP-340',
  claimToken: 'e070662e-c7af-4fc8-a43a-62a9f9ab5682',
  title: 'Hidden-Module Releases Pass Their Gates and Report What Still Ships',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The next release hides six or seven modules, and the measured 7-id build failed `verify:chunks` on a boot chunk leaving the closure while the omission gate stayed silent about a hidden module that has no route. The owner asked for the switch to work properly for repeated release use.',
  summary:
    'Makes the build gates describe a hidden-module release instead of only an all-active one. `scripts/verify-chunk-graph.ts` keeps failing when the boot closure gains a chunk — the regression the ratchet exists for — but turns a disappearance into a warning while `HIDDEN_MODULE_IDS` is non-empty, naming the hidden ids and asking for `--write-budget` once the set settles; with nothing hidden the allowlist stays exact, so the all-active budget is unchanged. `scripts/hidden-omission-plan.ts` gains `hiddenContentModulesWithoutRoute`, and `verify:hidden-omission` prints one warning per hidden content id that no route renders, because hiding a non-route module removes its launchers and keeps its code. The measured 7-id build (`feed`, `economics`, `crm`, `memo`, `journal`, `judge`, `genetics`) omits six screens — `genetics` has no route — drops the precache from 5,262 to 4,819 KiB and `dist` from 7,103,272 to 6,650,059 bytes, and now passes both gates with exactly those two warnings; the build was booted and `?route=journal` landed on All Species with no journal nav entry and no hidden screen chunk requested. `moduleHiderIds.ts` now says a hidden module keeps its *screen* out of the build, because shared domain code (`judgeNotebook` 10.7 KiB, `carrierGenetics` 13.3 KiB, `feedInventory` 11.3 KiB) still ships and is fetched at boot. The release flip itself stays unwritten until the owner names the final six or seven ids, recorded as a deferred decision in `ROADMAP.md` so the next planner does not read the all-active `MODULE_STATUS` as unfinished work. A follow-up in the same session corrected the two overstatements the switch left behind: `ModuleHider.ts`’s header still called hiding surface-only while the header’s own claim that the code stays in the bundle was no longer true for a route-backed screen, and `verify:hidden-omission` printed “nothing hidden” when the only hidden ids were route-less — its PASS line now keys off `HIDDEN_MODULE_IDS.length` and names that case instead. The Module reference comment now points at `moduleHiderIds.ts`, where the switch actually lives, and `ROADMAP.md` records the flip as the owner’s own release edit rather than an agent deliverable.',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/hidden-omission-plan.ts',
    'scripts/verify-hidden-omission.ts',
    'src/app/ModuleHider.ts',
    'src/components/ModuleReferenceScreen.tsx',
    'src/app/moduleHiderIds.ts',
    'src/app/__tests__/hiddenOmissionPlan.test.ts',
    'scripts/README.md',
    'ROADMAP.md',
    'artifacts/hidden-judge-lands-on-all-species.png',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['HIDDEN_MODULE_IDS.length > 0', 'budgetWarnings.push', 'boot allowlist'],
      rationale:
        'A hidden-module build legitimately boots fewer chunks, so removals must warn while anything is hidden; an addition must keep failing, and with nothing hidden the allowlist must stay exact or the ratchet stops ratcheting.',
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['hiddenContentModulesWithoutRoute'],
      rationale:
        'A hidden content module with no route omits no screen; without the warning, a manifest listing six of seven hidden ids reads as a bug instead of the documented behaviour.',
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['HIDDEN_MODULE_IDS.length === 0'],
      rationale:
        'The PASS line must read the hide list, not the omission manifest: hiding only route-less modules omits no screen, and reporting that as “nothing hidden” hides a real flip in the log.',
    },
    {
      filePath: 'src/app/ModuleHider.ts',
      requiredSubstrings: ['build switch', 'precache'],
      rationale:
        'The file a release reviewer opens first must not describe hiding as surface-only; the build plugin drops a hidden screen from the bundle and the precache.',
    },
    {
      filePath: 'scripts/hidden-omission-plan.ts',
      requiredSubstrings: ['CONTENT_IDS.has(id)'],
      rationale:
        'Only content modules can be screenless surprises — framework plumbing such as `ocr-parser` is expected to have no route, and warning about it would train the reader to ignore the notice.',
    },
  ],
  restorePlaybook: [
    'Treat the boot allowlist as a ceiling for removals only while `HIDDEN_MODULE_IDS` is non-empty; the all-active budget stays exact so an unexplained boot change still fails.',
    'Re-record `scripts/chunk-budget.json` with `npm run verify:chunks -- --write-budget` only after the hidden set for a release is settled, and never to silence an addition.',
    'Keep the screenless-content notice in `verify:hidden-omission`: removing shared domain code is a data-layer refactor, not something the omission plugin can do.',
  ],
};
