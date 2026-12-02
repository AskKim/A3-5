/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the External Importer Staging Guards and Review Queue.
 * PART 2 — FOR AI / DEVELOPERS: IMP-214, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-214.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_214: ImprovementEntry = {
  id: 'IMP-214',
  title: 'Cover the External Importer Staging Guards and Review Queue',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/externalImporterPanel.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'A later entry pins the current numbers, so this one only guards the shape: the component floor must keep existing, because without it the importer review-queue suite could be deleted while the global gate still passed.',
    },
    {
      filePath: 'src/components/__tests__/externalImporterPanel.deep.render.test.tsx',
      requiredSubstrings: [
        'MAX_EXTERNAL_IMPORT_FILES',
        'csvColumnMapping',
        'createPlaceholderAncestorsForUnlinked',
      ],
      rationale:
        'The staging caps, the column remap options and the unresolved-parent toggle are the three review decisions whose silent loss would let an import write records the breeder never approved.',
    },
  ],
};
