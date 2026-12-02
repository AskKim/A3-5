/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The log now reads by thread and writes by decision: ten topics give a new
 * slice an open entry to extend, and the ledger renders each contract entry in four lines instead of
 * a page. The invariants and playbooks did not disappear — the verifier and the recovery bundle own
 * them, so no check was lost to the shorter render.
 * PART 2 — FOR AI / DEVELOPERS: IMP-450. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-450.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_450: ImprovementEntry = {
  id: 'IMP-450',
  claimToken: '51e2bb6f-e778-4a4f-b6b2-7cb9e42bff45',
  title: 'The Improvement Log Reads By Topic And Renders By Decision',
  category: 'workflow-polish',
  topic: 'ledger-registry',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvements/types.ts',
    'src/domain/improvements/topics.ts',
    'src/domain/improvements/granularity.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/granularity.test.ts',
    'src/domain/__tests__/ledgerContract.test.ts',
    'src/domain/improvements/README.md',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'EXTRACTION_INVENTORY.md',
    'vite.config.ts',
    'src/domain/improvements/claims/IMP-450.json',
    'src/domain/improvements/entries/imp-450.ts',
    'src/domain/improvements/prose/imp-450.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/topics.ts',
      requiredSubstrings: [
        'IMPROVEMENT_TOPICS',
        'DEFAULT_IMPROVEMENT_TOPIC',
        'formatImprovementTopicIndex',
      ],
    },
    {
      filePath: 'src/domain/improvements/granularity.ts',
      requiredSubstrings: ['resolveImprovementTopic', 'TOPIC_PATH_RULES', 'bestTopic'],
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['formatImprovementTopicIndex', '## Topics'],
    },
    {
      filePath: 'src/domain/improvements/types.ts',
      requiredSubstrings: ['ImprovementTopicId', 'topic?: ImprovementTopicId'],
    },
    {
      filePath: 'src/domain/__tests__/granularity.test.ts',
      requiredSubstrings: [
        'resolveImprovementTopic',
        'widens a fold-in across categories when the entries share a topic',
      ],
    },
    {
      filePath: 'src/domain/__tests__/ledgerContract.test.ts',
      requiredSubstrings: ['Compact by design', '**Automated Invariants Checked:**'],
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['newest active entry of that topic', '`topics.ts`'],
    },
    {
      filePath: 'docs/AGENT_RULES_GENERATED_FILES.md',
      requiredSubstrings: ['same-topic'],
    },
  ],
};
