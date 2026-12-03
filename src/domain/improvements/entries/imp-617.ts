/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The merge audit listed the files a merge touched by asking git for their names,
 * and git escapes any name with an accent in it. The audit then looked for a file by that escaped name,
 * never found it, and stayed quiet about a fix that merge had thrown away. It now reads the names raw.
 * PART 2 — FOR AI / DEVELOPERS: IMP-617, byte-exact path reads in the merge-integrity audit.
 */
import type { ImprovementEntry } from '../types';

export const IMP_617: ImprovementEntry = {
  id: 'IMP-617',
  claimToken: '9ef20152-f121-44a3-a904-8c5390e603d7',
  title: 'A Non-ASCII Filename No Longer Hides Its Own Reverted Fix',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'scripts/lib/merge-integrity.ts',
    'src/domain/__tests__/mergeIntegrityAudit.test.ts',
    'src/domain/improvements/claims/IMP-617.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'scripts/lib/merge-integrity.ts',
      requiredSubstrings: ['--no-renames', '-z', "split('\\0')"],
    },
    {
      filePath: 'src/domain/__tests__/mergeIntegrityAudit.test.ts',
      requiredSubstrings: ['sees a reverted fix in a path whose name is not ASCII'],
    },
  ],
};
