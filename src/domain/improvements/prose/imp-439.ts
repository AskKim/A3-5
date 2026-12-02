/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-439, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_439: ImprovementProse = {
  summary:
    'The handoff landed with one gate unrun: `verify:coverage` exceeds the five-minute shell in most runners, so only the gates half had a verdict. Measured here in one piece — 274 test files, 2,482 tests, 184s of test time, 185s wall — it fails on two things the gates half cannot see, both older than the coverage run. `BOOT_ENTRY_LOCK_CHECKSUMS` still named the pre-fix `src/App.tsx` after two landed shell changes (`5ba961ed` labelled the landing tab Home, `650ebd36` made Settings Back return where the keeper came from), and the module test compares the file on disk to that table, so it reported a deliberate change as an unexpected modification. The lock is meant to follow the shell: the restore playbook already says to recompute it after any shell edit, and this does exactly that. Separately, `improvementRegistry.test.ts` requires every invariant to resolve to an explanation from `INVARIANT_RATIONALES`, and the four extraction entries plus two retargeted legacy invariants had none — fourteen gaps that no other gate can see, because `verify:improvements` renders the ledger from the entry and only the map is consulted here. Both are repaired without touching behaviour: one checksum, fourteen rationale strings. Coverage itself then passes every floor, so the handoff closes with a measured coverage verdict rather than a documented gap.',
  userIntent:
    'The owner asked for the coverage gate to be measured on the landed tree instead of left as a silent gap, with any genuine shortfall fixed as narrowly as possible.',
  restorePlaybook: [
    'Recompute `BOOT_ENTRY_LOCK_CHECKSUMS` for a changed shell file with `sha256sum src/App.tsx` and paste the hash; never silence `modularLayerArchitecture.test.ts` instead, since that test is the only thing that notices an unrecorded shell edit.',
    'When an invariant moves file or a new one is added, add its explanation to `src/domain/improvements/rationales.ts` in the same commit — the key is `${entryId}#${filePath}#${ordinalForThatFile}` and `improvementRegistry.test.ts` fails on a missing one.',
    'Keep `verify:coverage` as the only coverage gate: the per-area shards drop the floors on purpose, so a green shard is a report, not a verdict.',
  ],
};
