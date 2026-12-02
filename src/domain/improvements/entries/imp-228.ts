/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Give the Evans Pedigree Export Its Own File-Name Builder.
 * PART 2 — FOR AI / DEVELOPERS: IMP-228, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-228.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_228: ImprovementEntry = {
  id: 'IMP-228',
  title: 'Give the Evans Pedigree Export Its Own File-Name Builder',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/syncAndExports.ts',
    'src/domain/exporters/registry.ts',
    'src/domain/__tests__/syncAndExports.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/exporters/registry.ts',
      requiredSubstrings: ['buildEvansPedigreeFileName'],
      forbiddenSubstrings: ['${depth}gen-${'],
      rationale:
        'An exporter that builds its own template is how the Evans name drifted from the family once already; the registry should call the document module, not re-derive the name.',
    },
    {
      filePath: 'src/domain/syncAndExports.ts',
      requiredSubstrings: ['export function buildEvansPedigreeFileName('],
      rationale:
        'The builder must live with the generator it names, so a change to the document and a change to its file name land in one file.',
    },
    {
      filePath: 'src/domain/__tests__/syncAndExports.test.ts',
      requiredSubstrings: ["buildEvansPedigreeFileName(subject, 3, '2026-11-16')"],
      rationale:
        'The date slug parameter exists so the name can be asserted without freezing the clock; an untested builder is how a template rename goes unnoticed.',
    },
  ],
};
