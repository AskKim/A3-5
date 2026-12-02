/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-492, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_492: ImprovementProse = {
  summary:
    'The "Upcoming Kindlings & Active Pairings" card was the last panel on the species hub still written inline: the drag handle, title, gestation subtitle, reorder cluster, Breeding Lab button, and every pairing\'s dam × sire line, status and COI, bred/expected dates and the post-birth shift button. It is now `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx`, moved verbatim and called with the same handlers, taking `SpeciesDashboardScreen` from 3,823 to 3,742 lines. The screen keeps the reorder controls, the per-breeding recalc lock and the store call, passed in as `reorderControls`, `isRecalculating` and `onRecalculatePostBirth`, so the shift button still disables only while its own recalc runs. Equivalence was rendered, not asserted: the hub rendered at the merge base and on this tree with the sample workspace plus a pairing carrying one stale post-birth chore produced identical HTML — pairings present (121,054 bytes, SHA-256 `369327a2…`), after clicking the shift button (same hash, same breeding id handed to the store) and with no pairings (116,480 bytes, `b535344e…`) — with the same heading, subtitle and "Open Breeding Lab" navigation. The cage-and-show render suite, which reads this card, passes unchanged.',
  userIntent:
    'The handoff named two families left on this row: the CRM reminder cards and the breeding panels. The reminders are not on this screen — `crmSummary` is computed here only to feed `SpeciesPulseStrip`, and the reminder cards themselves render in `ClientCrmScreen` — so the breeding panel is the family this pass could actually take, and it is recorded as such in the handoff. With it extracted, the species hub is a composer: pulse strip, task list made of `TaskRowHeader`/`TaskCheckoffTray`/`TaskRowActions`, this pairings card, and the cages/shows/feed blocks still inline.',
  restorePlaybook: [
    'Keep the recalc lock in the screen: `isRecalculating` reads `breedingRecalcLock.isKeyLocked(b.id)` and `onRecalculatePostBirth` wraps the store call in `runKeyLocked`, which is what stops a double submit.',
    'Keep `reorderControls` as a prop rather than calling `renderReorderControls()` inside the child — it closes over the block id and the drag wiring that belong to the screen.',
    'Keep the wrapping `<section key={blockKey} {...dragProps} className={cardClass}>`: the drag handlers and the card styling are supplied by the screen so the block still participates in reordering.',
    'The stale count comes from `stalePostBirthByBreedingId`, computed in the screen from `evaluateStalePostBirthTasksForBreeding`; the child only decides whether to show the button.',
    'Re-run the render comparison after a move: populated pairings, a clicked shift button and the empty state must hash identically against a merge-base worktree.',
    'What remains inline on this row is the cages, shows and feed blocks; each reads screen state and needs its own slice with an entry.',
  ],
};
