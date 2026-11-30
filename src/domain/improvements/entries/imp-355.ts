/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Flat Collections Are Tested Where They Normalise and Tombstone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-355. The Flat Collections Are Tested Where They Normalise and Tombstone. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_355: ImprovementEntry = {
id: 'IMP-355',
    claimToken: 'b8c83093-8c76-4439-8f98-9a33de684b15',
    title: 'The Flat Collections Are Tested Where They Normalise and Tombstone',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Every breeder record outside the animal/litter core — money, clients, reservations, wool, mileage, journal, judges and CRM reminders — is saved through the same `saveEntityRecord` path with its own normaliser. Those normalisers decide what a blank title, a negative weight or a stale status becomes, and a delete that stops sending `__delete__` leaves other devices showing a record that no longer exists, so the flat collections need the same coverage as the cascading slices.',
    summary:
      'Adds `collectionActions.test.ts` (22 cases) covering the flat collections through the real controller and a recording adapter. Ledger: a new income entry trims its title, vendor and notes, defaults a blank date to today, clamps a negative amount to zero, resolves `revenue`/`Feed & Hay` to income/feed, and its receipt payload never reaches the outbox; a refused save returns false and reports `save ledger entry …`; deleting records a `ledgerEntry` tombstone. Processing: live 4,000 g dressed 2,000 g derives a 50% dress-out, a blank title becomes `Processing Batch`, `harvested` normalises to `Processed`, a zero animal count clamps to one and a negative pelt count to zero, while an entered percentage survives when the weights cannot derive one. Project books default the year and start date to today, keep only `Active`/`Completed`, coerce `ffa` to `FFA` and normalise feed logs. Clients dedupe trimmed tags case-sensitively and fall back to `Buyer`/`sms`/`pet_buyer`; a waitlist row takes the linked client name, clamps rank 0 to 1 and drops a zero budget. Reservations number `SA-0004` after an existing `SA-0003`, resolve the buyer, suggest `Deposit Paid` below the full price, and advance a linked Active waitlist entry to `Fulfilled` on pickup while a cancelled reservation leaves its entry untouched. Wool, mileage and journal rows fall back to the active species, replace an invalid date with today, default the IRS rate and clamp ratings and negative weights; the judge notebook defaults `ARBA`, normalises `accepted` to `Bid Accepted`, drops an end date before the show and rounds money, miles and the default rate. The CRM reminder becomes a task named after its linked animal and reports its outbox diff, and a refused task write returns false. `useCollectionActions.ts` goes 42.47% to 78.37 statements, 73.02 branches, 82.81 functions, 79.52 lines. Hooks rise 72.91/56.91/64.63/74.34 to 75.11/60.75/70.94/76.76, so their floors move to 74/59/69/75; totals are 74.36/63.47/65.86/76.23 over 1,919 tests in 218 files. Global, domain, components, storage and engine floors stay put because no whole point was earned outside hooks.',
    files: [
      'src/hooks/__tests__/collectionActions.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-355.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/collectionActions.test.tsx',
        requiredSubstrings: [
          'Saved waitlist entry #1 for Ada Lovelace.',
          'Saved reservation SA-0004 (Ada Lovelace).',
          'Added Master Task: Call about deposit',
        ],
        rationale:
          'These receipts prove the normalisers, the agreement numbering and the CRM task name are still asserted, not just the row shape.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
        requiredSubstrings: ['export function useCollectionActions', 'createCrmReminderTask'],
        rationale:
          'The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-356 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Assert the persisted row, not the draft: builders trim, default and clamp, so a fixture that already looks clean proves nothing. Keep the blank and invalid inputs in the test.',
      'Outbox operations persist snake_case keys (`entity_type`, `entity_uuid`, `field_name`) even though `createOutboxOperation` accepts camelCase.',
      'A reservation save only cascades to its waitlist entry for an Active/Matched row and a status other than Cancelled/Inquiry Hold; test both sides or the skip branch stays dark.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
};
