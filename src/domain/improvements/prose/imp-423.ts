/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-423, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_423: ImprovementProse = {
  summary:
    'The idle Export Canary is the app\'s only proof that its own storage can be written and read back, and its failure paths had no tests: a probe written but read back empty, a probe read back as a different format, a quota error during the write, and the cooldown all lived only in production. `opfsExportCanary.test.ts` adds seven cases against the in-memory OPFS mock. Three cover the skips — no resolvable runtime (asserting `isOpfsSupported()` is false first, so the case cannot pass through the `/tmp` branch instead), a hidden `document` via a stubbed global because the suite runs in the node environment, and a root that refuses the `tmp` namespace. Four cover failure: an empty read-back reporting `OPFS canary probe could not be read back after writing.`, a round trip that returns another format so the verifier supplies its own reason, a `QuotaExceededError` from the write, and a later successful run clearing the failure cooldown. Every failure case also proves the `finally` cleanup leaves no `canary-probe.json` in `/tmp`, and that a recorded failure really does make `shouldRunExportCanary` wait an hour. `src/storage/opfsStorage.ts` moves 88.97/81.04/89.28/92.22 to 90.03/82.66/89.28/93.42, storage rises 73.79/64.73 to 73.80/64.90 and totals go 77.77/66.74/70.17/79.71 to 77.79/66.78/70.20/79.75 over 2,479 tests in 274 files. No floor moved: storage earned 0.01 of a statement point and 0.17 of a branch point, and a floor is not raised on a partial point.',
  userIntent:
    'The owner asked for the coverage ratchet to keep moving while a broader token was being minted, and the plan named this file\'s canary paths as its next slice.',
  restorePlaybook: [
    'Keep the hidden-tab case on `vi.stubGlobal(\'document\', …)`: the storage suites run in the node environment, so referencing `document` directly throws before the guard under test is reached.',
    'Keep the empty read-back and format cases driven through `corruptCanaryReads`, which wraps the in-memory root so the write is real and only the read-back is transformed; faking the whole OPFS would test the fake instead of the canary.',
    'If `runOpfsExportCanary` gains a policy argument, re-measure before touching any floor — the skip-heavy-ZIP flag is still uncovered because the tier comes from `detectCurrentDeviceCapability()` and cannot be driven honestly from this suite.',
  ],
};
