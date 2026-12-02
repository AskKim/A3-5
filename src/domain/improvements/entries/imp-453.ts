/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The printable binder is now assembled one page kind at a time — cover,
 * species overview, per-animal dossiers, empty-scope notice and stylesheet — instead of by one
 * 1,176-line function, and every printed byte stayed exactly as it was.
 * PART 2 — FOR AI / DEVELOPERS: IMP-453, row 3 of `handoff-component-decomposition` (the
 * `src/domain/binder.ts:637` part; `parseWorkspaceBackupJson` and `useCollectionActions` remain
 * open in that row). Allocated from `claims/IMP-453.json` (claimToken below). Registered through
 * the generated `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_453: ImprovementEntry = {
  id: 'IMP-453',
  claimToken: '700f44e2-9d4b-460b-8763-7524e349f889',
  title: 'The Binder Is Built One Page At A Time',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/binder.ts',
    'src/domain/binderSections.ts',
    'src/domain/improvements/claims/IMP-453.json',
    'src/domain/improvements/entries/imp-453.ts',
    'src/domain/improvements/prose/imp-453.ts',
    'docs/plans/handoff-component-decomposition.yaml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/binder.ts',
      requiredSubstrings: [
        'generateSpeciesBinderHtml',
        'BinderSectionContext',
        'buildBinderCoverPageHtml',
        'buildBinderSpeciesOverviewHtml',
        'buildBinderAnimalDossiersHtml',
        'buildBinderEmptyDossierFallback',
        'renderBinderDocumentStyles',
      ],
    },
    {
      filePath: 'src/domain/binderSections.ts',
      requiredSubstrings: [
        'export interface BinderSectionContext',
        'export function buildBinderCoverPageHtml',
        'export function buildBinderSpeciesOverviewHtml',
        'export function buildBinderAnimalDossiersHtml',
        'export function buildBinderEmptyDossierFallback',
        'export function renderBinderDocumentStyles',
        'renderPedigreeTableHtml',
        'export function escapeHtml',
      ],
    },
    {
      filePath: 'src/domain/__tests__/binder.test.ts',
      requiredSubstrings: ['generateSpeciesBinderHtml', 'computeAnimalKinshipSummary'],
    },
  ],
};
