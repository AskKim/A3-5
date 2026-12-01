/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-344, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_344: ImprovementProse = {
  summary: 'Extended `src/storage/__tests__/opfsStorage.test.ts` with four cases in a retention-decisions block. One walks the manual cap with a monotonic clock: exactly at the cap every file survives, and one more arrival prunes precisely the oldest while keeping the newcomer. One drives the pre_reset kind past its cap and shows the policy cap is what applies. One fills manual to its cap and then overflows monthly, proving each kind prunes against its own cap. The last asserts the exported MAX_MONTHLY/PRE_UPGRADE/PRE_RESET/MANUAL/RECOVERY_DUMP constants equal the largest tier policy, which is the finding this row records: the constants describe tier 3, while `resolveEffectiveStoragePolicy` is what the enforcement path reads, so lowering a constant alone would change nothing. The quota-tight threshold named in the plan is not in this module — it lives in `crashLogger` at 85 percent — so nothing was duplicated for it. No production file changed; rows 4 and 5 of `docs/plans/handoff-opfs-storage.yaml` are closed in the same change.',
  userIntent: 'The vault already had cap tests for monthly, pre-upgrade and recovery dumps, but nothing pinned the boundary itself (exactly at the cap, one past it), nothing exercised the pre_reset kind, and the exported MAX_* constants looked authoritative while enforcement actually read the device-tier policy. The owner asked for the OPFS handoff to close the store row rather than assume the existing coverage was enough.',
  restorePlaybook: [
    'Save through `saveOpfsVaultBackup` with `policyOverride` so the case states its caps instead of inheriting whatever device tier the test host is detected as.',
    'Mock `Date.now` to walk the clock forward; the vault orders strictly by `createdAtIso`, so identical timestamps make the "oldest is pruned" assertion meaningless.',
    'If the MAX_* constants ever become the enforcement source, replace the tier-equality case with real assertions on the enforcement path.',
  ],
};
