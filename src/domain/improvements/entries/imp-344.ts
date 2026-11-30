/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup vault's retention rule is now pinned at its boundary, and the cap
 * constants that the code never reads are documented as describing the largest tier rather than the
 * live policy.
 * PART 2 — FOR AI / DEVELOPERS: IMP-344, recovered verbatim from commit 3b642b0 after concurrent
 * chat reused IMP-339 for a different outcome and overwrote this file (it was renumbered once more when IMP-343 was claimed in the same minute). The tests landed and still
 * pass; only the registry entry was lost. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_344: ImprovementEntry = {
  id: 'IMP-344',
  claimToken: 'a2a821b0-7b9a-4b38-8286-5ee27ce8f162',
  title: 'OPFS Vault Retention Pinned at Its Boundary',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The vault already had cap tests for monthly, pre-upgrade and recovery dumps, but nothing pinned the boundary itself (exactly at the cap, one past it), nothing exercised the pre_reset kind, and the exported MAX_* constants looked authoritative while enforcement actually read the device-tier policy. The owner asked for the OPFS handoff to close the store row rather than assume the existing coverage was enough.',
  summary:
    'Extended `src/storage/__tests__/opfsStorage.test.ts` with four cases in a retention-decisions block. One walks the manual cap with a monotonic clock: exactly at the cap every file survives, and one more arrival prunes precisely the oldest while keeping the newcomer. One drives the pre_reset kind past its cap and shows the policy cap is what applies. One fills manual to its cap and then overflows monthly, proving each kind prunes against its own cap. The last asserts the exported MAX_MONTHLY/PRE_UPGRADE/PRE_RESET/MANUAL/RECOVERY_DUMP constants equal the largest tier policy, which is the finding this row records: the constants describe tier 3, while `resolveEffectiveStoragePolicy` is what the enforcement path reads, so lowering a constant alone would change nothing. The quota-tight threshold named in the plan is not in this module — it lives in `crashLogger` at 85 percent — so nothing was duplicated for it. No production file changed; rows 4 and 5 of `docs/plans/handoff-opfs-storage.yaml` are closed in the same change.',
  files: [
    'src/storage/__tests__/opfsStorage.test.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/opfsStorage.test.ts',
      requiredSubstrings: [
        'retention decisions',
        'policy.preResetCap',
        'MAX_PRE_RESET_OPFS_BACKUPS',
      ],
      rationale:
        'These three strings are the boundary rule, the kind that was never exercised and the declared-constant finding; losing any of them turns the block back into a count check.',
    },
  ],
  restorePlaybook: [
    'Save through `saveOpfsVaultBackup` with `policyOverride` so the case states its caps instead of inheriting whatever device tier the test host is detected as.',
    'Mock `Date.now` to walk the clock forward; the vault orders strictly by `createdAtIso`, so identical timestamps make the "oldest is pruned" assertion meaningless.',
    'If the MAX_* constants ever become the enforcement source, replace the tier-equality case with real assertions on the enforcement path.',
  ],
};
