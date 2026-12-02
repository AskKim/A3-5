/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-379 (S2 of handoff-registry-prose-split, the per-file prose move).
 * Registered through `./index.ts`; its prose lives in `../prose/imp-373.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_379: ImprovementEntry = {
  id: 'IMP-379',
  title: 'The Per-File Entries Stop Carrying Their Own Prose',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  files: [
    'src/domain/improvements/prose/index.ts',
    'src/domain/improvements/prose/imp-310.ts',
    'src/domain/improvements/registry-part-01.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/domain/improvements/registry-part-03.ts',
    'src/domain/improvements/registry-part-04.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/types.ts',
    'src/domain/improvementRegistry.ts',
    'scripts/registry-entries.ts',
    'scripts/regen-ledgers.ts',
    'scripts/verify-improvements.ts',
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-budget.json',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ["await import('./improvements/prose')", 'IMPROVEMENTS_PROSE[entry.id]'],
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['INLINE_PROSE = /^\\s+(summary|userIntent|restorePlaybook):/m'],
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['INLINE_PROSE', 'renderProseIndex', 'PROSE_INDEX_FILE'],
    },
    {
      filePath: 'src/domain/improvements/entries/imp-310.ts',
      requiredSubstrings: ['export const IMP_310: ImprovementEntry'],
      forbiddenSubstrings: ['  summary:'],
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['renders a byte-identical ledger from the lazily resolved prose map'],
    },
    {
      filePath: 'src/domain/improvements/registry-part-01.ts',
      requiredSubstrings: ['export const REGISTRY_PART_01: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
    },
    {
      filePath: 'src/domain/improvements/registry-part-02.ts',
      requiredSubstrings: ['export const REGISTRY_PART_02: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
    },
    {
      filePath: 'src/domain/improvements/registry-part-03.ts',
      requiredSubstrings: ['export const REGISTRY_PART_03: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
    },
    {
      filePath: 'src/domain/improvements/registry-part-04.ts',
      requiredSubstrings: ['export const REGISTRY_PART_04: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":', '"ledger-prose"'],
    },
  ],
  decidedOn: '2026-12-01',
  claimToken: '90e10e60-5575-40d1-b258-d1f6e9e7883b',
};
