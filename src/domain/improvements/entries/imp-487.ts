/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Identical invariant definitions are now reported once against every owning
 * entry instead of being checked per entry, IMP-233 is marked as superseded by IMP-231, and the
 * fold-in rule has one canonical statement instead of three different versions.
 * PART 2 — FOR AI / DEVELOPERS: IMP-487, rows 5 and 6 of `handoff-improvement-log-hygiene`.
 * Registered through `./index.ts`, which is generated; the prose lives in `../prose/imp-487.ts`.
 *
 * The row's third idea — serving the committed ledger text from the panel instead of re-rendering
 * the registry — was implemented and reverted: `audit-layers` forbids any `src/` module from
 * importing the repository root, including a `?raw` import of `IMPROVEMENTS.md`, and copying the
 * ledger into `src/` would add a second copy of a generated 300 KB file. The panel therefore keeps
 * the formatter path, and IMP-011/IMP-347 keep their original pins.
 */

import type { ImprovementEntry } from '../types';

export const IMP_487: ImprovementEntry = {
  id: 'IMP-487',
  claimToken: 'ff7b6886-ab42-48b9-964c-af811bac0816',
  title: 'Duplicate Invariant Definitions Are Reported Once And The Fold-In Rule Has One Copy',
  category: 'ci-tooling',
  topic: 'ledger-registry',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/entries/imp-233.ts',
    'src/domain/improvements/README.md',
    'prompts/master_system_prompt.md',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'scripts/verify-improvements.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'scripts/verify-inventory.ts',
    'src/domain/improvements/claims/IMP-487.json',
    'src/domain/improvements/entries/imp-487.ts',
    'src/domain/improvements/prose/imp-487.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: [
        'export interface DuplicateInvariantDefinition',
        'export function findDuplicateInvariants',
      ],
    },
    {
      filePath: 'src/domain/improvements/entries/imp-233.ts',
      requiredSubstrings: ["supersededBy: 'IMP-231'"],
    },
    {
      filePath: 'scripts/verify-improvements.ts',
      requiredSubstrings: ['findDuplicateInvariants', 'pinned by more than one entry'],
    },
    {
      filePath: 'scripts/verify-inventory.ts',
      requiredSubstrings: ['grouped bullet declares', 'treeGroupWeight'],
    },
    {
      filePath: 'src/domain/__tests__/modularLayerArchitecture.test.ts',
      requiredSubstrings: ['groupedFamilies', 'groupListed'],
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['canonical statement of the fold-in rule'],
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['same-topic fold-in target'],
    },
    {
      filePath: 'docs/AGENT_RULES_GENERATED_FILES.md',
      requiredSubstrings: ['holds the canonical'],
    },
  ],
};
