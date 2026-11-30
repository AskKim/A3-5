/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade.
 * PART 2 — FOR AI / DEVELOPERS: IMP-343. Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_343: ImprovementEntry = {
    id: 'IMP-343',
    claimToken: 'e120c182-5a8b-4acb-ac20-d2702852a00a',
    title: 'Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'A show result edits the animal that earned the legs, a feed allocation consumes the lot it was charged to and can top up the cage, and the biosecurity purge deletes tag photos while keeping the lot numbers. `useShowAndFeedActions` was the last workspace-store slice with almost no coverage — 6.75% of statements — so a cascade that half-saved would only show up in a barn.',
    summary:
      'Adds `showAndFeedActions.test.ts` (20 cases) driving the slice through its real ports and a recording adapter. Shows: a saved show is trimmed, empty result rows are dropped, the roster merges entered ids with result ids, and leg deltas land on each animal in the same mutation; an edit takes legs back without dropping below zero and skips an animal that is missing from the snapshot or already at zero; a refused save returns false and reports `save show "…"`; deleting a show reverses every leg. Feed lots: blanks trim, negatives clamp, a blank purchase date defaults to today, a blank unit to lbs, edits keep `id`/`createdAt`, and a refused save reports `save feed batch …`; deleting a lot tombstones each allocation charged to it. Allocations: a missing lot aborts with `Selected feed batch no longer exists.`, a new one deducts `remainingQuantity`, fills the unit/date/label defaults and syncs a cage lot name and stock, while an edit re-deducts nothing and a non-cage target is never written; deleting restores stock capped at the lot total, and a zero-quantity row leaves it alone. Purge: no snapshot, the manual-only window (and its silent form), the no-expired-photos answer, the refusal to purge a lot before its number is indexed, the real purge with a bumped revision and recorded diff, and a failed write that reports and returns zeros. `src/hooks/workspaceStore/useShowAndFeedActions.ts` goes 6.75% to 91.89 statements, 74.21 branches, 84.90 functions, 95.41 lines. Hooks rise 69.89/53.37/60.39/71.32 to 72.91/56.91/64.63/74.34, so the hooks floors move to 71/55/63/73 and the global floors to 73/62/64/75; components (63.08/54.92/54.67/64.79) and storage (62.05/48.59/56.38/63.85) also had a whole point of headroom and move to 62/53/53/63 and 61/47/55/62. Totals are 74.17/63.20/65.22/76.01 over 1,897 tests in 217 files. The prose this entry adds is what grows the registry data chunk, so this commit records the measured ceiling (`--write-budget`): `dataChunkKiB` 826 to 831, with every code budget unchanged. Three findings worth keeping: outbox operations are snake_case (`entity_type`, `field_name`) even though the write APIs take camelCase, so an assertion written against the API names silently reads `undefined`; the purge refuses any lot without a trimmed `lotNumber`, so an “expired” fixture that never set one tests the skip, not the window; and the cage top-up only runs for `targetType: “cage”` with `syncLinkedCageFeed`, so an allocation edit must not be read as a second deduction.',
    files: [
      'src/hooks/__tests__/showAndFeedActions.test.ts',
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/domain/improvements/entries/imp-343.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/showAndFeedActions.test.ts',
        requiredSubstrings: [
          'Selected feed batch no longer exists.',
          'Biosecurity auto-purge is set to Manual Only (0 days).',
          'Feed allocation removed and batch stock restored.',
        ],
        rationale:
          'These are the refusals and receipts a breeder sees around feed stock; losing them would leave the abort, the manual-only window and the restore path untested.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
        requiredSubstrings: ['export async function saveShowAction', 'purgeExpiredFeedTagPhotosPure'],
        rationale:
          'The suite drives these two entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ['"dataChunkKiB":'],
        rationale:
          'Shape token, not a number: IMP-344 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Outbox operations persist snake_case keys (`entity_type`, `entity_uuid`, `field_name`); assert on those, not on the camelCase names `createOutboxOperation` accepts.',
      'The biosecurity purge needs a photo payload, an indexed lot number and a capture date past the window; a fixture missing any of those exercises a skip branch instead of the purge.',
      'An allocation edit never re-deducts stock, and the cage top-up is gated on `syncLinkedCageFeed` plus a cage target; assert the batch and cage writes separately so a half-applied cascade is visible.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area\'s floor alone when nothing in that area moved.',
    ],
};
