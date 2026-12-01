/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-196, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_196: ImprovementProse = {
  summary: '`@types/node` moves from `^22.14.0` to `^26.6.11` in devDependencies, lockfile included. Nothing in `src/` changes: the app compiles to ES2018 for browsers and never imports a Node builtin at runtime, so the bump only affects `scripts/`, `vite.config.ts` and the tests that exercise them. Verified with `tsc --noEmit`, the full 167-file / 1359-test suite, `npm run build`, `verify:chunks` and every invariant gate, all green before the commit.',
  userIntent: 'The types package trailed the runtime by two majors (`@types/node` 22 while the toolchain runs Node 24), so anything touching `node:fs`, `node:path` or the ACAO/preview tooling was typed against APIs two generations old. A types-only bump is cheap to prove: the full suite either still typechecks or it does not.',
  restorePlaybook: [
    'If the editor or `tsc` reports errors that only appear under the newer types, fix the call site; do not pin the types back below 26 unless the runtime is also downgraded.',
    'This is a devDependency only: it never ships in `dist/`, so a failed bump cannot affect the published PWA.',
    'Re-run `tsc --noEmit`, `npm test` and `npm run build` after any further types change; the suite is the brake, not the changelog.',
  ],
};
