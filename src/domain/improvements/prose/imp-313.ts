/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-313, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_313: ImprovementProse = {
  summary: 'Adds `scripts/verify-sweep-parity.ts`: it parses the `verify` chain from `package.json` and every `run:` body in `.github/workflows/ci.yml` as command lists, then fails on a gate CI never runs, a gate that runs only in CI, a repeated gate, or a bare `npm test` beside `verify:coverage`; `build`, `verify:chunks` and `verify:site-identity` are declared build-only with the reason each needs `dist/`. The gate immediately found two real holes — `verify:versions` and `verify:facades` were in the local chain and in no CI step — which now run in the module-catalog CI step. Also adds `npm run verify:build` (build then the chunk graph) so the two post-build commands stop being remembered separately.',
  userIntent: 'Make the sweep and CI prove the same thing, without pinning another string that a rename or a comment can satisfy.',
  restorePlaybook: [
    'A new gate belongs in the `verify` chain and in `ci.yml` in the same change — parity fails otherwise. A gate that needs `dist/` goes in `BUILD_ONLY` with its reason and stays out of the chain.',
    'Run `npm run verify:sweep-parity` after editing either list; it names the gate and the direction of the drift.',
    '`npm run verify:build` is the post-build pair (build, then the chunk graph); the Pages subpath build and site-identity stay in CI because they need `--base`.',
  ],
};
