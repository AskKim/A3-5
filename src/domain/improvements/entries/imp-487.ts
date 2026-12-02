/**
 * PART 1 — FOR HUMANS: Grouped duplicate invariants, one fold-in rule, IMP-233 superseded, and the
 * recorded budget kept as a hard ceiling.
 * PART 2 — FOR AI / DEVELOPERS: IMP-487, rows 5 and 6 of `handoff-improvement-log-hygiene`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_487: ImprovementEntry = {
  id: 'IMP-487',
  claimToken: 'ff7b6886-ab42-48b9-964c-af811bac0816',
  title: 'One Group, One Fold-In Rule, A Hard Budget',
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
    'IMPROVEMENTS.md',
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
