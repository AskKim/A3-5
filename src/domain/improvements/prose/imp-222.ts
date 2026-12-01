/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-222, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_222: ImprovementProse = {
  summary: 'Calendar: both ICS builders emit `PRODID:-//pedigree//calendar//EN`, the `X-WR-CALNAME` fallback is `pedigree` with a `Tasks` suffix, task events use `UID:pedigree-task-<id>@pedigree.local`, the filename slug fallbacks are `pedigree-task` / `<species>-pedigree-tasks`, the Settings export hint is `open-pedigree-tasks`, the all-species ICS default filename is `all-pedigree-tasks` (was `all-barn-chores`), and `buildBarnTasksIcsFeed` is now `buildPedigreeTasksIcsFeed`. Contract artifacts: `src/hooks/__tests__/barnStoreContract.test.ts` → `storeContract.test.ts`, `barnStoreContract.keys.json` → `storeContract.keys.json`, and `docs/contracts/barn-store-contract.md` → `store-contract.md`, with the `verify:contract` gate constants, README pointers, module inventory and registry references moved in the same change. The snapshot bytes did not change, so its SHA-256 and 200-key count stay valid. Why these were missed: IMP-219 drew the line at display strings and explicitly froze the calendar identity keys, and IMP-221 renamed the bench/journal/scheduler/alerts modules but read the contract artifacts as part of the still-deferred store. Both gaps are now closed and pinned.',
  userIntent: 'The owner spotted two leftovers the sweep had walked past: the calendar export still carried the full product name in its iCalendar metadata and a `barn-task` UID prefix, and the store-contract test, snapshot and doc still had barn in their file names. Both were asked to follow the bare naming scheme, and the miss was to be recorded so we can see what got through.',
  restorePlaybook: [
    'The calendar identity keys are frozen again at `@pedigree.local`, `pedigree-task-` and `pedigree-task:`. Another rename duplicates every event that already synced, so change them only with an explicit decision and a dedupe plan.',
    'The contract is three moving parts — the test, the snapshot and the doc — plus `scripts/verify-contract-changelog.ts`. Rename them together; a partial rename fails `verify:contract` with a missing file rather than a hash mismatch.',
    '`barnName` / `BarnTask` around the calendar code belong to `handoff-barn-store-rename.yaml`; do not clip them from a calendar edit.',
  ],
};
