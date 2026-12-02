/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One Engine Page Shell for 21 Export Documents.
 * PART 2 — FOR AI / DEVELOPERS: IMP-269, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-269.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_269: ImprovementEntry = {
  id: 'IMP-269',
  title: 'One Engine Page Shell for 21 Export Documents',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/engine/render/htmlDocument.ts',
    'src/engine/render/__tests__/htmlDocument.test.ts',
    'src/domain/showDocuments.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/reportGenerators.ts',
    'src/domain/batchPrint.ts',
    'src/domain/judgeNotebook.ts',
    'src/domain/journal.ts',
    'src/domain/mileageTaxLog.ts',
    'src/domain/breederShowcase.ts',
    'src/domain/shareablePedigreeCard.ts',
    'src/domain/alternativeCertificates.ts',
    'src/domain/binder.ts',
    'src/domain/economicsLedger.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/render/htmlDocument.ts',
      requiredSubstrings: ['export function renderHtmlDocument', '<style>${styles}</style>', '<body>${body}</body>'],
      forbiddenSubstrings: ["from '"],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['engine[\\\\/]render[\\\\/]htmlDocument'],
    },
    {
      filePath: 'src/domain/batchPrint.ts',
      requiredSubstrings: ["from '@engine/render/htmlDocument'"],
      forbiddenSubstrings: ['<!DOCTYPE html>'],
    },
    {
      filePath: 'src/domain/binder.ts',
      requiredSubstrings: ["from '@engine/render/htmlDocument'"],
      forbiddenSubstrings: ['<!DOCTYPE html>'],
    },
  ],
};
