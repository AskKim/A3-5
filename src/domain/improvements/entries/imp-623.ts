/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Records the change that gave the project a checked decision ledger and moved
 * the boot-file fingerprints out of the improvement registry.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One entry for the Part 1 decisions-ledger slice: the lock extraction, the merge-train guard and the
 * new `verify:decisions` gate. Prose lives in `prose/imp-623.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_623: ImprovementEntry = {
  id: 'IMP-623',
  title: 'Decision ledger: a build-excluded decisions.json with npm run verify:decisions',
  category: 'ci-tooling',
  topic: 'ledger-registry',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-04',
  claimToken: 'fa43c4b3-a2cf-4add-b556-32be3a3ac190',
  files: [
    'docs/decisions/decisions.json',
    'scripts/verify-decisions.ts',
    'src/domain/__tests__/verifyDecisions.test.ts',
    'src/domain/bootEntryLocks.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'scripts/relock-boot.ts',
    'scripts/merge-train.ts',
    'package.json',
    'AGENTS.md',
    'docs/agent/CORE_DIGEST.md',
    'docs/README.md',
    'src/domain/README.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/bootEntryLocks.ts',
      requiredSubstrings: [
        'export const BOOT_ENTRY_LOCK_CHECKSUMS',
        "'src/main.tsx'",
        "'src/App.tsx'",
        "'index.html'",
      ],
    },
    {
      filePath: 'scripts/relock-boot.ts',
      requiredSubstrings: ["from '../src/domain/bootEntryLocks'", 'src/domain/bootEntryLocks.ts', '--write'],
    },
    {
      filePath: 'scripts/merge-train.ts',
      requiredSubstrings: ["'scripts', 'registry-entries.ts'"],
    },
    {
      filePath: 'docs/decisions/decisions.json',
      requiredSubstrings: ['"version": 1', '"level": "gated"'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:decisions'],
    },
  ],
};
