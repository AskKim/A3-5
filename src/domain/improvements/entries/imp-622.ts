/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Adds a single-writer GitHub Actions merge train (`land-queue.yml` +
 * `scripts/merge-train.ts`) that drains `queue-*` branches onto `main` in FIFO order, auto-claims
 * and renumbers colliding `IMP-NNN` entries, regenerates ledgers, and quarantines real conflicts
 * or red gates to `failed-*` without ever losing commits or touching `main`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-622 (Spec 2: Single-Writer `queue-*` Merge Train).
 * Parallelizes `scripts/pre-merge-check.ts` (`--parallel`), adds `--auto-claim` / `MERGE_TRAIN=1`
 * and same-commit claim validation to `scripts/registry-entries.ts`, implements `scripts/merge-train.ts`
 * and `.github/workflows/land-queue.yml`, updates `scripts/land.ts` to enqueue `queue-*` by default,
 * adds `src/domain/__tests__/mergeTrain.test.ts`, and updates `AGENTS.md` §8 & `LANDING_WINDOW.md`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_622: ImprovementEntry = {
  id: 'IMP-622',
  claimToken: 'be76fbde-2110-4adb-a967-0395efb547d2',
  title: 'Single-Writer queue-* GitHub Actions Merge Train, Parallel Pre-Merge Gates, and Auto-Claim',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-04',
  status: 'active',
  files: [
    'scripts/pre-merge-check.ts',
    'scripts/registry-entries.ts',
    'scripts/merge-train.ts',
    '.github/workflows/land-queue.yml',
    'scripts/land.ts',
    'src/domain/__tests__/mergeTrain.test.ts',
    'AGENTS.md',
    'docs/agent/LANDING_WINDOW.md',
    'docs/agent/AGENT_READING_MAP.md',
    'src/domain/improvements/claims/IMP-622.json',
    'src/domain/improvements/entries/imp-622.ts',
    'src/domain/improvements/prose/imp-622.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: 'scripts/pre-merge-check.ts',
      requiredSubstrings: ['const PARALLEL =', 'runGate'],
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['const AUTO_CLAIM =', 'function autoClaimAndFix('],
    },
    {
      filePath: 'scripts/merge-train.ts',
      requiredSubstrings: ['export async function drainQueue(', 'failedBranchName(', 'merge-integrity.json'],
    },
    {
      filePath: '.github/workflows/land-queue.yml',
      requiredSubstrings: ['queue-*', 'main-merge-train', 'cancel-in-progress: false', 'fetch-depth: 0'],
    },
    {
      filePath: 'scripts/land.ts',
      requiredSubstrings: ['queue-${Date.now()}-', 'mergeTrainStatus('],
    },
  ],
};
