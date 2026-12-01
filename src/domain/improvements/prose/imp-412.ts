/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-412, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_412: ImprovementProse = {
  summary:
    'A claim is only written when a chat remembers to run `plans:claim`, so a chat that ticks `[DONE]` rows and lands them leaves no trace in `docs/plans/claims/` — and both `plans:claim list` and `verify:plans` honestly called that plan free. One real case proved it: `handoff-click-through-audit` had nine open rows, two landed commits and no claim file, so the report offered it as available work. The plan file\'s own last change is the missing evidence, so `scripts/plan-activity.ts` now dates it (newest commit that touched the file, or a dirty working tree, and `null` when git cannot tell), and `planWorkedUnclaimed` in `@domain/planClaims` decides whether that counts — the same 8-hour window the heartbeat uses. `plans:claim list` now prints every open plan, not only the claims, with `edited 11m ago, no claim` beside a free one; `verify:plans` prints one `WORKED-UNCLAIMED …` line for the same plans; `claim` prints a `Note:` before taking a plan edited inside the window. It warns rather than refuses, because claiming a plan you have just started editing is the normal case. The one unambiguous contradiction is now a failure: a plan with a `[WIP]` row and no claim file fails the gate, since `[WIP]` is a chat saying it is on that step. The current tree reported four worked-unclaimed plans on the first run, which is exactly the picture the claims-only view hid.',
  userIntent:
    'The owner manual-verified that a handoff was in use by another agent while the claim report listed it as unclaimed, and asked for the reporting of claimed handoffs to be fixed rather than the plan taken.',
  restorePlaybook: [
    'Keep the window tied to `PLAN_HOLD_QUIET_HOURS`: two different lengths would make "worked" and "quiet" disagree about the same hold.',
    'Keep `null` meaning unknown. A shallow CI checkout cannot date a plan file, and guessing "free" there is the bug this entry fixes.',
    'Keep the `WORKED-UNCLAIMED` line advisory. The hard failure is the `[WIP]` row, which is a claim in prose; everything else is a warning at the decision point.',
  ],
};
