/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every internal documentation page now opens with a plain-English half before
 * its technical half, and the documentation gate fails a new page that carries only one.
 * PART 2 — FOR AI / DEVELOPERS: IMP-498, the docs gap audit. `scripts/audit-docs.ts` gains a sixth
 * check over the pages under `docs/` and widens its index check to them; the README map, a stale
 * citation and a corrupted paragraph are corrected in the same change. Allocated from
 * `claims/IMP-498.json` (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_498: ImprovementEntry = {
  id: 'IMP-498',
  claimToken: '3013e4e5-175b-4da2-9de3-90b78085af4f',
  title: 'Internal Docs Carry Both Halves, And The Gate Says So',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/audit-docs.ts',
    'scripts/README.md',
    'src/components/README.md',
    'docs/README.md',
    'docs/documentation-audit.md',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'docs/ARCHITECTURE_GUIDE.md',
    'docs/HOW_TO_CREATE_A_RELEASE.md',
    'docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md',
    'docs/MISSION_GOALS.md',
    'docs/THREAT_MODEL.md',
    'docs/WORKFLOW_DEPLOYMENT.md',
    'docs/code-spaghetti-audit.md',
    'docs/contracts/store-contract.md',
    'docs/agent/AGENT_READING_MAP.md',
    'docs/agent/FULL_SWEEP_PHASES.md',
    'docs/agent/IOS_STORAGE_ROUTING.md',
    'docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md',
    'docs/agent/PLAN_LIFECYCLE.md',
    'docs/agent/README.md',
    'docs/agent/SILENT_CATCH_REASONS.md',
    'docs/decisions/0001-destructive-restore.md',
    'docs/decisions/0002-platform-depth-gates.md',
    'docs/decisions/0003-retire-pre-rename-storage-names.md',
    'docs/decisions/0004-defer-history-rewrite.md',
    'src/domain/improvements/claims/IMP-498.json',
    'src/domain/improvements/entries/imp-498.ts',
    'src/domain/improvements/prose/imp-498.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'scripts/audit-docs.ts',
      requiredSubstrings: [
        'const PART1_DOC',
        'const PART2_DOC',
        'const docPages',
        'documentation pages without both halves',
        'missing from docs/README.md',
      ],
    },
    {
      filePath: 'docs/documentation-audit.md',
      requiredSubstrings: [
        '## PART 1 — FOR HUMANS',
        '## PART 2 — FOR AI / DEVELOPERS',
        'D10',
        'READMEs are not relabelled',
      ],
    },
    {
      filePath: 'docs/README.md',
      requiredSubstrings: [
        '## PART 1 — FOR HUMANS',
        './THREAT_MODEL.md',
        './documentation-audit.md',
        './agent/SILENT_CATCH_REASONS.md',
      ],
    },
    {
      filePath: 'docs/agent/AGENT_READING_MAP.md',
      requiredSubstrings: ['90.3% of the ceiling'],
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['internal documentation page without both halves'],
    },
    {
      filePath: 'src/components/README.md',
      requiredSubstrings: [
        'speciesDashboard/CagesNewCageForm.tsx',
        'speciesDashboard/SpeciesCagesHeader.tsx',
        'speciesDashboard/SpeciesFeedBlock.tsx',
      ],
    },
  ],
};
