/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Three-Phase Full-Sweep Routine, Catalog/Inventory Sync & Typed Memory Probe.
 * PART 2 — FOR AI / DEVELOPERS: IMP-082, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-082.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_082: ImprovementEntry = {
  id: 'IMP-082',
  title: 'Three-Phase Full-Sweep Routine, Catalog/Inventory Sync & Typed Memory Probe',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'AGENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
    'src/hooks/useWorkspaceStore.ts',
    'package-lock.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'EXTRACTION_INVENTORY.md',
      requiredSubstrings: [
        '`src/storage/sqliteRowMappers.ts` — `pedigree-domain`',
        '`src/storage/sqliteRowWriters.ts` — `pedigree-domain`',
      ],
    },
    {
      filePath: 'MODULES.md',
      requiredSubstrings: ['sqliteRowMappers.ts', 'sqliteRowWriters.ts', 'useWorkspaceStore.ts'],
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['interface PerformanceMemory', 'memory?: PerformanceMemory'],
      forbiddenSubstrings: ['as any'],
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'Trigger: full sweep',
      ],
    },
    {
      filePath: 'docs/agent/FULL_SWEEP_RUNBOOK.md',
      requiredSubstrings: ["### Phase 1 — The repo's own gates", '### Phase 2 — Repo & Git environment', '### Phase 3 — Agent environment'],
    },
  ],
};
