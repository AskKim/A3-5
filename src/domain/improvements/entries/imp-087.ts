/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Production Chunk-Cycle Gate (Dev-Passes/Prod-Breaks Guard).
 * PART 2 — FOR AI / DEVELOPERS: IMP-087, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-087.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_087: ImprovementEntry = {
  id: 'IMP-087',
  title: 'Production Chunk-Cycle Gate (Dev-Passes/Prod-Breaks Guard)',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-cycle-allowlist.json',
    'package.json',
    '.github/workflows/ci.yml',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['chunk-cycle-allowlist', 'no new circular chunk imports', 'STATIC_IMPORT_RE'],
      rationale:
        'The gate must exist, keep its ratchet file, and keep ignoring dynamic imports while inspecting static ones.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:chunks"'],
      rationale: 'The gate needs a stable npm entry point for CI and the sweep.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:chunks'],
      rationale:
        'CI must run the chunk gate on the real build output; running it locally without a fresh dist proves nothing.',
    },
    {
      filePath: '.github/workflows/deploy-pages.yml',
      requiredSubstrings: ['verify:chunks'],
      rationale:
        'The Pages workflow can deploy without CI, so it must run the chunk gate on the bundle it is about to publish.',
    },
  ],
};
