/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The background check that proves backups can be written and read back used to
 * be tested only when it worked. A browser that wrote the probe and read back nothing, or read back a
 * different file, failed silently as far as the tests knew — and the tab that was hidden, or the one
 * with no storage at all, was never asked. Now every way it can fail says why, the temp file is gone
 * afterwards, and a failure really does cool the retry off for an hour.
 * PART 2 — FOR AI / DEVELOPERS: IMP-423, allocated from `claims/IMP-423.json` (claimToken below).
 *
 * Seven cases drive `runOpfsExportCanary` against the in-memory OPFS mock. Three skip paths: no
 * resolvable runtime (`isOpfsSupported()` is asserted false, so the case cannot pass through the
 * `/tmp` branch by accident), a hidden `document` (stubbed, because this suite runs in the node
 * environment), and a root that refuses the `tmp` namespace. Four failure paths: a probe that reads
 * back empty, a round trip that comes back as another format so the verifier supplies the reason, a
 * `QuotaExceededError` from the write, and a later success that clears the failure cooldown. Each
 * failure also proves the `finally` cleanup and the `shouldRunExportCanary` cooldown.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_423: ImprovementEntry = {
  id: 'IMP-423',
  claimToken: '71c502db-063c-4d4f-a3be-917b754617c4',
  title: 'Every Way the Export Canary Fails Now Says Why',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: ['src/storage/__tests__/opfsExportCanary.test.ts'],
  invariants: [
    {
      filePath: 'src/storage/__tests__/opfsExportCanary.test.ts',
      requiredSubstrings: [
        "'OPFS canary probe could not be read back after writing.'",
        "'Canary format header mismatch after OPFS read-back.'",
        "vi.stubGlobal('document'",
        'shouldRunExportCanary',
      ],
      rationale:
        'Each substring pins one branch that was dark: the empty read-back, the verifier-supplied reason, the hidden-tab skip (a stubbed document, because the suite runs in node) and the cooldown that only a recorded failure can prove. Delete one and the suite still reports green while the branch goes silent again.',
    },
  ],
};
