/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover Species Removal and Animal Migration.
 * PART 2 — FOR AI / DEVELOPERS: IMP-256, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-256.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_256: ImprovementEntry = {
  id: 'IMP-256',
  title: 'Cover Species Removal and Animal Migration',
  category: 'species-ux',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/speciesAdminWrites.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/speciesAdminWrites.test.tsx',
      requiredSubstrings: [
        'Only empty species can be fully removed (Goat still has 1 record).',
        'At least one species must remain in your workspace.',
        'Moved 2 animals to Sheep.',
      ],
      rationale:
        'The two refusals are what protects a barn from losing a species with records and from losing its last species; the migration receipt is the only confirmation that the right animals moved.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements: ", "'src/engine/**': { statements: "],
      rationale:
        'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
    },
  ],
};
