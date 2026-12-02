/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The documentation now explains how the app's parts are plugged together, and the pages that had fallen behind the code say what is true.
 * PART 2 — FOR AI / DEVELOPERS: IMP-527, the wiring guide plus the currency and duplicate-row pass over the READMEs and docs pages.
 */

import type { ImprovementEntry } from '../types';

export const IMP_527: ImprovementEntry = {
  id: 'IMP-527',
  claimToken: '12dfc495-163e-41fa-bcf5-e13d848a6d38',
  title: 'The Joints Get a Guide, and the Pages Say What Is True',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  topic: 'gate-chain',
  files: [
    'docs/WIRING_GUIDE.md',
    'docs/README.md',
    'src/README.md',
    'src/app/README.md',
    'src/app/pedigreeAppWiring.ts',
    'src/storage/README.md',
    'src/storage/webSqliteAdapter.ts',
    'src/native/README.md',
    'src/native/pedigreeBridge.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/README.md',
    'src/hooks/workspaceStore/README.md',
    'src/features/README.md',
    'src/components/routes/index.tsx',
    'src/domain/README.md',
    'src/domain/improvementRegistry.ts',
    'src/app/ports/README.md',
    'src/components/README.md',
    'docs/agent/SANDBOX_GIT_REFS.md',
    'docs/agent/AGENT_READING_MAP.md',
    'docs/WORKFLOW_DEPLOYMENT.md',
    'docs/ARCHITECTURE_GUIDE.md',
    'docs/documentation-audit.md',
    'docs/THREAT_MODEL.md',
    'docs/decisions/0001-destructive-restore.md',
    'docs/decisions/0004-defer-history-rewrite.md',
    'docs/code-spaghetti-audit.md',
    'docs/plans/handoff-docs-wiring-currency.yaml',
    'src/domain/improvements/claims/IMP-527.json',
    'src/domain/improvements/entries/imp-527.ts',
    'src/domain/improvements/prose/imp-527.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'docs/WIRING_GUIDE.md',
      requiredSubstrings: [
        '## PART 1 — FOR HUMANS',
        '## PART 2 — FOR AI / DEVELOPERS',
        '### 4. Routes and module hiding',
        '### 8. Importer and exporter registry',
      ],
    },
    {
      filePath: 'docs/README.md',
      requiredSubstrings: ['WIRING_GUIDE.md', '205-key snapshot'],
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ['Wiring: docs/WIRING_GUIDE.md § 1'],
    },
    {
      filePath: 'docs/agent/SANDBOX_GIT_REFS.md',
      requiredSubstrings: ['## PART 1 — FOR HUMANS', '## PART 2 — FOR AI / DEVELOPERS'],
    },
    {
      filePath: 'src/hooks/workspaceStore/README.md',
      requiredSubstrings: ['205-key public surface', '1,726'],
    },
  ],
};
