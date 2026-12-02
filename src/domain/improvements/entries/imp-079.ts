/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reusable Modularity Check & Reusability Check Prompts + Two-Pass Boundary & Utility Consolidation.
 * PART 2 — FOR AI / DEVELOPERS: IMP-079, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-079.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_079: ImprovementEntry = {
  id: 'IMP-079',
  title: 'Reusable Modularity Check & Reusability Check Prompts + Two-Pass Boundary & Utility Consolidation',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'prompts/preflight/uni/run/modularity-check.md',
    'prompts/preflight/uni/run/reusability-check.md',
    'src/domain/promptsCatalog.ts',
    'scripts/audit-layers.ts',
    'src/engine/primitives/sanitization.ts',
    'src/engine/primitives/crypto.ts',
    'src/domain/calendarExport.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/utils/webPdfActions.ts',
    'src/utils/lazyRoute.tsx',
    'src/utils/webFileActions.ts',
    'src/utils/googleCalendarClient.ts',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/run/modularity-check.md',
      requiredSubstrings: [
        '# Modularity Check',
        'Prompt Reusability:',
        'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
      ],
    },
    {
      filePath: 'prompts/preflight/uni/run/reusability-check.md',
      requiredSubstrings: [
        '# Reusability Check',
        'Prompt Reusability:',
        'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
      ],
    },
    {
      filePath: 'scripts/audit-layers.ts',
      requiredSubstrings: ['hooks:', 'components:', 'extractSpecifiers', 'withoutComments'],
    },
    {
      filePath: 'src/engine/primitives/crypto.ts',
      requiredSubstrings: ['export function fnv1a32Base36'],
    },
    {
      filePath: 'src/engine/primitives/sanitization.ts',
      requiredSubstrings: ['export function escapeRegExp', 'export function slugifySegment'],
    },
    {
      filePath: 'src/utils/lazyRoute.tsx',
      requiredSubstrings: ['export function resetLazyRouteDefaults'],
    },
    {
      filePath: 'src/utils/webFileActions.ts',
      requiredSubstrings: ['export function resetWebFileConfiguration'],
    },
    {
      filePath: 'src/utils/googleCalendarClient.ts',
      requiredSubstrings: ['export function resetGoogleCalendarClientConfiguration'],
    },
  ],
};
