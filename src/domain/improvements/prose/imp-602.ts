/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-602, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_602: ImprovementProse = {
  summary:
    "Probed on 2026-12-03 at `afbaf6e6` by calling the exported parser through `npx tsx` and by running `plans:claim` against the real branch. `chatLabelFromBranch` required a 32-hex chat id, but every `freebuff/` branch in this repository carries 24 (`git ls-remote --heads origin | grep -o 'freebuff/[0-9a-f]*'` returns 24 for every one), so the function answered `undefined` for all of them. `scripts/plan-claim.ts` guards a claim with `if (expected && expected !== mine)` — an undefined expectation skips the guard — which retired the rule that a chat holds as `c<first six hex>` of its own chat id: `npm run plans:claim -- claim --plan handoff-claim-parse-holes --mine c123456` succeeded before the fix and is refused after it (\"is not this chat: freebuff/a8c2a4634c44ec436ce4f123 is ca8c2a4\"). Two more holes fell out of the same parser. A claim file carrying `kind: 'chat'` with a non-string `branch` threw `TypeError: branch?.match is not a function` out of both `verify:plans` and `plans:claim`, where a claim file is data any chat writes and the contract is a one-line problem, not a stack trace; it now returns `claim branch is not a string`, checked with a temporary plan and claim through `verify:plans`. A `kind: 'chat'` claim with no branch was accepted with nothing to trace its label to, and a chat-shaped label declaring `kind: 'project'` was accepted even though `planLabelKind` calls it a chat — which also drops it from `verify:plans`'s legacy-label report. Both refuse now; a claim with no `kind` still passes, because it predates the rule and the live `handoff-calendar-import` hold is one.",
  userIntent:
    'Two chats claim the same plan, or a chat claims one under a label that is not its own, and the gate that was written to stop that quietly agreed — so the next landing collided with work already in flight, and the repair landed under the wrong commit.',
  restorePlaybook: [
    'Reproduce the dead guard: run `npm run plans:claim -- claim --plan <an open plan> --mine c123456` on the old parser — it succeeds and writes a foreign label. With the change it prints `--mine c123456 is not this chat: freebuff/<id> is c<six hex>`, so the hold can only be taken by the chat whose branch it maps to.',
    'Do not widen the branch pattern back to "any hex length": the two spellings are 24 (every live chat) and 32 (the older one). A 25-hex branch must stay undefined, which the test pins.',
    'Keep the leniency for a claim with no `kind`: those files predate the rule, and refusing them would strand the chat that still has to `touch` or `release` such a hold.',
    'Re-prove with `npx vitest run src/domain/__tests__/planClaims.test.ts` (40 tests) and `npm run verify:plans`, which must still score a legacy hold as a legacy label rather than a problem.',
  ],
};
