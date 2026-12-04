/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The explanation of the decision-ledger change, kept out of the ledger data so
 * it loads only when someone reads the log.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Prose for IMP-623, resolved by `loadImprovementsProse()`. Kept out of the entry module so the
 * registry data chunk carries no explanation strings.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_623: ImprovementProse = {
  summary:
    'Moves `BOOT_ENTRY_LOCK_CHECKSUMS` into `src/domain/bootEntryLocks.ts` (the registry re-exports it, and `relock-boot.ts` now writes the new file), guards the merge train\'s `registry-entries.ts` step on the file existing so a queue branch merged after the registry retires is not quarantined, and adds the build-excluded decision ledger `docs/decisions/decisions.json` with `npm run verify:decisions`. The ledger is versioned JSON with 24 seeded rows — the four ADRs plus the repo-wide boundaries — and the gate checks the schema, unique ids, real calendar dates, `supersededBy` targets, `where` paths, `package.json` gates and the on-disk invariants of every active `gated` row. `AGENTS.md` and the core digest gain the Decision Triage rule.',
  userIntent:
    'Decisions that agents must obey were scattered across carriers and prose ADRs, where a gate could not notice when the code stopped matching the decision. One machine-checked ledger, build-excluded so it costs the app nothing, makes a gated decision fail on disk instead of decaying.',
  restorePlaybook: [
    'Re-extract the lock if a merge folds it back: `src/domain/bootEntryLocks.ts` owns the hashes, `improvementRegistry.ts` only re-exports them.',
    'Run `npm run verify:decisions` after editing `docs/decisions/decisions.json`; it names the row and the field that broke.',
  ],
};
