/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-604, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_604: ImprovementProse = {
  summary:
    "Probed on 2026-12-03 at `8f7e84dc` — the tip IMP-602 had just landed on — by calling `parsePlanClaim` directly. IMP-602 made a chat hold prove its branch, but only inside `if (claim.kind === 'chat')`, and `kind` is optional: `parsePlanClaim({ plan, label: 'c9361e0', claimedAt, heartbeatAt })` with no `kind` and no branch came back accepted, and so did the same claim naming `branch: 'main'`, a branch no chat owns. The rule therefore held only for claims that volunteered to be checked. The label's shape is now what decides: any `c<six hex>` label must name a branch that resolves to the same six hex, whatever `kind` says, while a slug label keeps the legacy leniency the two live holds on main (`calendar-import`, `20b18cc`) depend on. `verify:plans` stays green on all three live claims, and `handoff-coverage-gaps-10` (`c41d21c`, branch `freebuff/41d21ccbfb9ee80d0ea913e7`) is still attributed to its branch. The witness is in `planClaims.test.ts`: the first version failed with the claim accepted, and the shared fixture had to grow the branch every real claim carries, which is itself the evidence that a branchless chat claim was never a real shape.",
  userIntent:
    'A chat that wants a plan without being traced to its branch simply omits one optional field, and the gate agrees — so the hold that was supposed to map to exactly one branch maps to none, and the next collision is unexplained.',
  restorePlaybook: [
    "Reproduce it: `parsePlanClaim({ plan: 'handoff-x', label: 'c9361e0', claimedAt: '2026-12-03T10:00:00Z', heartbeatAt: '2026-12-03T10:00:00Z' }, 'handoff-x')` — before the change it returned a claim; after it returns `claim label c9361e0 is chat-shaped (c plus six hex), but its branch null is not a chat branch (freebuff/<chat id>) to trace it to`.",
    'Keep the legacy leniency keyed on the label, not on `kind`: a slug label with no branch is a hold from before the rule and must stay usable, while a chat-shaped label has never been anything but a chat.',
    'Do not accept a chat-shaped label on `main` or another branch no chat owns — that is the exact state the rule exists to refuse, and `chatLabelFromBranch` is the only thing that can tell the two apart.',
    'Re-prove with `npx vitest run src/domain/__tests__/planClaims.test.ts` (41 tests) and `npm run verify:plans`, which must keep the two slug holds as LEGACY-LABEL rather than problems.',
  ],
};
