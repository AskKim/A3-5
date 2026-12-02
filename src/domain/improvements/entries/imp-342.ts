/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-342 (S4 of handoff-repo-ergonomics, the closing slice). Registered
 * through `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_342: ImprovementEntry = {
  id: 'IMP-342',
  title: 'Boot Relock, Handoff Index, Generated Inventory Counts and Sweep Hygiene: the S4 Tools',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  files: [
    'scripts/relock-boot.ts',
    'scripts/handoff-list.ts',
    'scripts/verify-inventory.ts',
    'scripts/verify-sweep-hygiene.ts',
    'scripts/README.md',
    'package.json',
    '.github/workflows/ci.yml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: [
        '"relock:boot"',
        '"handoff:list"',
        '"verify:inventory"',
        '"verify:sweep-hygiene"',
        'npm run verify:inventory',
        'npm run verify:sweep-hygiene',
      ],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:inventory', 'npm run verify:sweep-hygiene'],
    },
    {
      filePath: 'scripts/verify-inventory.ts',
      requiredSubstrings: ['buildModuleCatalog', 'Non-Test Files', '--write'],
    },
    {
      filePath: 'scripts/relock-boot.ts',
      requiredSubstrings: ['BOOT_ENTRY_LOCK_CHECKSUMS', '--write'],
    },
    {
      filePath: 'scripts/verify-sweep-hygiene.ts',
      requiredSubstrings: ['mkdtemp', 'engines.node'],
    },
  ],
  decidedOn: '2026-11-30',
  claimToken: '0b3c21f6-42f9-47d0-a7bc-486a18ed11dd',
};
