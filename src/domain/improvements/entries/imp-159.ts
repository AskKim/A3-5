/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prove the Framework Layers Stand Alone Before Any /engine Extraction.
 * PART 2 — FOR AI / DEVELOPERS: IMP-159, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-159.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_159: ImprovementEntry = {
  id: 'IMP-159',
  title: 'Prove the Framework Layers Stand Alone Before Any /engine Extraction',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'scripts/rehearse-engine-extraction.ts',
    'src/components/__tests__/printPreviewFileActions.test.ts',
    'src/components/__tests__/printPreviewHelpers.test.ts',
    'src/components/__tests__/parentPickerAndMemory.test.ts',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/plans/handoff-modularity-reusability.yaml',
  ],
  invariants: [
    {
      filePath: 'scripts/rehearse-engine-extraction.ts',
      requiredSubstrings: ['FORBIDDEN_LAYER_RE', 'collectForeignImports'],
      rationale:
        'The extraction rehearsal must name the reach-back check, or a framework test can quietly re-acquire a component dependency.',
    },
  ],
};
