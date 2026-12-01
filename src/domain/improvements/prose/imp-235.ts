/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-235, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_235: ImprovementProse = {
  summary: 'Nothing had slid back: Node 22 was never removed. Twenty-five separate literals declared it - eight inline `node-version: "22"` steps in `ci.yml`, `preflight.yml`, `release.yml`, `build-android-apk.yml`, `security-audit.yml`, `reusable-doc-generators.yml`, `reusable-pwa-audit.yml`, `reusable-security-data.yml` and `reusable-smoke-test.yml`, plus ten reusable-workflow inputs defaulting to `"22"` - while `package.json` had no `engines` field and the repository had no `.nvmrc`, so no file named the intended runtime and a bump had to touch every workflow at once. That is also why CI failed while local runs passed: `@types/node` is ^26.6.11, so the code compiles against Node 26 types, but the runner installed Node 22, where `incomingFilePort.test.ts` returns `[object Blob]` instead of the expected body. The version now lives in one place: `.nvmrc` holds `26` (26.13.1 Lithium is the current LTS), `package.json` declares `engines.node: ">=26"`, every `actions/setup-node` step reads `node-version-file: .nvmrc`, and the reusable workflows take a `node-version-file` input defaulting to `.nvmrc` instead of a `node-version` string, so callers pass nothing and a future bump edits one file. Verified by running the full suite under a downloaded Node 26.13.1: 183 files, 1569 tests, and the port test that failed on the runner passes.',
  userIntent: 'Repeated attempts to move the app to Node 26 kept finding Node 22 still in place; the owner asked what was still calling 22 and why.',
  restorePlaybook: [
    'Declare the runtime once: `.nvmrc` plus `engines.node` in `package.json`; never add a `node-version:` literal to a workflow again.',
    'Point every `actions/setup-node` step at `node-version-file: .nvmrc`, and keep the reusable workflows taking a `node-version-file` input rather than a version string.',
    'Keep the Node major equal to the `@types/node` major, or the typecheck compiles against APIs the runner does not have.',
  ],
};
