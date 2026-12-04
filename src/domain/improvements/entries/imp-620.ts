/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The project's declared runtime major moved from Node 26 to Node 24, so the
 * version CI installs, the version the package claims to support, and the typings every local
 * typecheck uses all name the same major again — and it is the major the Freebuff runner ships.
 * PART 2 — FOR AI / DEVELOPERS: IMP-620. `.nvmrc` is 24 and `engines.node` is `>=24`, the pair
 * `verify:sweep-hygiene` compares; `@types/node` moved to ^24 with them so the typings cannot promise
 * Node 26 APIs the declared runtime lacks. The only runtime declarations are these two files (every
 * `actions/setup-node` step reads `node-version-file: .nvmrc`), so no workflow changed.
 */

import type { ImprovementEntry } from '../types';

export const IMP_620: ImprovementEntry = {
  id: 'IMP-620',
  claimToken: 'f47a9499-2167-4594-82b6-d6620aae5cff',
  title: 'Move The Declared Runtime Major From Node 26 To Node 24',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-04',
  status: 'active',
  files: [
    '.nvmrc',
    'package.json',
    'package-lock.json',
    'AGENTS.md',
    'KNOWLEDGE_BASE.md',
    'docs/WORKFLOW_DEPLOYMENT.md',
    'docs/knowledge/06-platform-build-release.md',
    'docs/knowledge/07-engineering-system.md',
    'docs/knowledge/09-evaluation-and-review.md',
    'docs/agent/MERGE_INTEGRITY.md',
    'docs/agent/FULL_SWEEP_PHASES.md',
    'src/domain/improvements/entries/imp-235.ts',
    'src/domain/improvements/claims/IMP-620.json',
    'src/domain/improvements/entries/imp-620.ts',
    'src/domain/improvements/prose/imp-620.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: '.nvmrc',
      requiredSubstrings: ['24'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"node": ">=24"', '"@types/node": "^24.'],
    },
  ],
  rejected:
    'Leaving `@types/node` at ^26 while declaring Node 24 was rejected: the typings would keep offering Node 26 APIs the declared runtime does not have, and `verify:sweep-hygiene` only compares `.nvmrc` with `engines.node`, so the types are the one place a stale major would have gone unnoticed.',
};
