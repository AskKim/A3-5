/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prose for IMP-622 (Single-Writer `queue-*` Merge Train).
 * PART 2 — FOR AI / DEVELOPERS: Lazy-loaded summary, user intent, and restore playbook for IMP-622.
 */

import type { ImprovementProse } from '../types';

export const PROSE_IMP_622: ImprovementProse = {
  summary:
    'Added bounded-parallel `--parallel` mode (concurrency 4) to scripts/pre-merge-check.ts, `--auto-claim` / `MERGE_TRAIN=1` and same-commit claim validation to scripts/registry-entries.ts, the testable FIFO queue-* drain engine in scripts/merge-train.ts, .github/workflows/land-queue.yml, queue-* default enqueue+poll in scripts/land.ts, bare-repo tests in src/domain/__tests__/mergeTrain.test.ts, and updated AGENTS.md §8 + docs/agent/LANDING_WINDOW.md.',
  userIntent:
    'Eliminate multi-agent landing collisions, O(N^2) retry loops, and merge data loss by making one deterministic GitHub Actions workflow (`land-queue.yml`) the sole writer to `main`.',
  restorePlaybook: [
    'Keep `scripts/merge-train.ts` aborting and quarantining any non-regeneratedPath conflict to `failed-<id>` without `-s ours` or `-X ours` on real files.',
    'Keep `land-queue.yml` serialized (`concurrency: main-merge-train`, `cancel-in-progress: false`, `fetch-depth: 0`) and never delete an unlanded `queue-*` branch before confirming ancestry on `origin/main` or creating `failed-*`.',
    'Keep `scripts/pre-merge-check.ts --parallel` preserving exit codes `0 | 1 | 2` and deterministic failure reporting.',
  ],
};
