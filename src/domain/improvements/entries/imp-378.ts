/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-378 (S2 of handoff-registry-prose-split, the per-file prose move).
 * Registered through `./index.ts`; its prose lives in `../prose/imp-373.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_378: ImprovementEntry = {
  id: 'IMP-378',
  title: 'The Per-File Entries Stop Carrying Their Own Prose',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  files: [
    'src/domain/improvements/prose/index.ts',
    'src/domain/improvements/prose/imp-310.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/types.ts',
    'src/domain/improvementRegistry.ts',
    'scripts/registry-entries.ts',
    'scripts/regen-ledgers.ts',
    'scripts/verify-improvements.ts',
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
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB": 1003'],
      rationale:
        'The newest entry pins the measured data-chunk ceiling and every older entry carries the shape token, so the next ratchet edits one place rather than history; after this split the prose sits in the lazy `ledger-prose` chunk and only the registry itself is in this number.',
    },
  ],
  decidedOn: '2026-12-01',
  claimToken: '9e60ab35-8b4e-46cf-9740-9f6b8f7a7d15',
};
