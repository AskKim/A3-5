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
    'src/domain/improvements/registry-part-05.ts',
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
      rationale:
        'The dynamic import is the whole point of the slice: without it the prose rides in the data chunk again, and without the map lookup `loadImprovementsProse()` returns nothing for a moved entry.',
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['INLINE_PROSE = /^\\s+(summary|userIntent|restorePlaybook):/m'],
      rationale:
        'Eleven entries written with four-space keys kept a full duplicate of their prose beside the module, because the old pattern only matched two spaces; this pin keeps the inline check indentation-agnostic.',
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['INLINE_PROSE', 'renderProseIndex', 'PROSE_INDEX_FILE'],
      rationale:
        'These are the three halves of the new gate: it detects a prose field left inline, generates `prose/index.ts`, and fails when that generated index drifts.',
    },
    {
      filePath: 'src/domain/improvements/entries/imp-310.ts',
      requiredSubstrings: ['export const IMP_310: ImprovementEntry'],
      forbiddenSubstrings: ['  summary:'],
      rationale:
        'A per-file entry never carries prose again; the forbidden token is what catches a hand-written entry that skips the prose module.',
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['renders a byte-identical ledger from the lazily resolved prose map'],
      rationale:
        'Re-hydrating the entries from the resolved map must still render the same ledger and recovery bundle, which is the byte-identity proof the later legacy moves rely on.',
    },
    {
      filePath: 'src/domain/improvements/registry-part-01.ts',
      requiredSubstrings: ['export const REGISTRY_PART_01: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
      rationale:
        'S3 moved IMP-001…IMP-017 prose into `improvements/prose/`; these tokens catch a merge that restores the old inline shape and quietly puts the prose back in the part chunk.',
    },
    {
      filePath: 'src/domain/improvements/registry-part-02.ts',
      requiredSubstrings: ['export const REGISTRY_PART_02: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
      rationale:
        'Same guard for IMP-018…IMP-034: the frozen parts keep ids, titles, files and invariants; only their prose moved, and the ledger render proved byte-identical.',
    },
    {
      filePath: 'src/domain/improvements/registry-part-03.ts',
      requiredSubstrings: ['export const REGISTRY_PART_03: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
      rationale:
        'S4 moved IMP-035…IMP-051 prose out; the token guards against an inline field returning to the frozen part.',
    },
    {
      filePath: 'src/domain/improvements/registry-part-04.ts',
      requiredSubstrings: ['export const REGISTRY_PART_04: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
      rationale:
        'Same guard for IMP-052…IMP-068, whose prose now lives in `improvements/prose/`.',
    },
    {
      filePath: 'src/domain/improvements/registry-part-05.ts',
      requiredSubstrings: ['export const REGISTRY_PART_05: ImprovementEntry[]'],
      forbiddenSubstrings: ['    summary:', '    userIntent:', '    restorePlaybook:'],
      rationale:
        'The last frozen part (IMP-069…IMP-308) is now prose-free too, so the data chunk holds ids, titles, files and invariants only.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":', '"proseChunkKiB": 666'],
      rationale:
        '`dataChunkKiB` keeps its shape token because its ceiling is derived from registry source; the prose chunk has no source shape to derive from, so this entry pins its measured size. Both are excluded from `largestChunkKiB`, which is why a lazy data chunk can no longer stand in for a code regression.',
    },
  ],
  decidedOn: '2026-12-01',
  claimToken: '90e10e60-5575-40d1-b258-d1f6e9e7883b',
};
