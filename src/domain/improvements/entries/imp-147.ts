/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Move the Offline Ideas Backlog Behind an @app Port.
 * PART 2 — FOR AI / DEVELOPERS: IMP-147, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-147.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_147: ImprovementEntry = {
  id: 'IMP-147',
  title: 'Move the Offline Ideas Backlog Behind an @app Port',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/app/ports/ideasBacklog.tsx',
    'src/components/SuggestionsBacklogScreen.tsx',
    'src/components/__tests__/suggestionsIdeasPort.render.test.tsx',
    'scripts/ui-storage-coupling-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/components/SuggestionsBacklogScreen.tsx',
      requiredSubstrings: ['useIdeasBacklogPort'],
      rationale:
        'The screen must keep reading the offline idea list through the @app port rather than importing capturedIdeasStore directly.',
    },
  ],
};
