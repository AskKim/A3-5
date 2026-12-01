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
      rationale:
        'The two gates must stay in the chain they police, and the two tools are reached by the names the docs give; `verify:sweep-parity` refuses a chain gate CI never runs, so the ci.yml half is enforced beside this.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:inventory', 'npm run verify:sweep-hygiene'],
      rationale:
        'CI runs both gates, so a stale inventory count or a fixed /tmp path fails a pull request rather than a sweep nobody repeats.',
    },
    {
      filePath: 'scripts/verify-inventory.ts',
      requiredSubstrings: ['buildModuleCatalog', 'Non-Test Files', '--write'],
      rationale:
        'The counts come from the catalog that already feeds MODULES.md; a re-typed number is the drift this gate exists to catch.',
    },
    {
      filePath: 'scripts/relock-boot.ts',
      requiredSubstrings: ['BOOT_ENTRY_LOCK_CHECKSUMS', '--write'],
      rationale:
        'Read-only by default and opt-in to write, so a stale hash is reported with its replacement instead of being silently pinned.',
    },
    {
      filePath: 'scripts/verify-sweep-hygiene.ts',
      requiredSubstrings: ['mkdtemp', 'engines.node'],
      rationale:
        'A named /tmp file is what made one sweep report another process result, and the Node range is what CI and the package must agree on.',
    },
  ],
  decidedOn: '2026-11-30',
  claimToken: '0b3c21f6-42f9-47d0-a7bc-486a18ed11dd',
};
