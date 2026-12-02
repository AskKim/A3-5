/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pages around the app now describe the workflows, folders and steps that actually exist.
 * PART 2 — FOR AI / DEVELOPERS: IMP-531, the fresh-eyes currency pass over the CI, staging, wrapper, storefront and generated pages.
 */

import type { ImprovementEntry } from '../types';

export const IMP_531: ImprovementEntry = {
  id: 'IMP-531',
  claimToken: 'e53e9beb-e1a7-4112-a222-fd51448fef35',
  title: 'The Pages Around The App Say What Is True',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  topic: 'gate-chain',
  files: [
    '.github/WORKFLOWS_GUIDE.md',
    '.github/README.md',
    'README.md',
    'scripts/README.md',
    'sites/README.md',
    'android-wrapper/README.md',
    'fastlane/README.md',
    'prompts/preflight/uni/manifest/preflight.manifest.json',
    'prompts/preflight/uni/run/release-plan.md',
    'src/domain/humanAttentionRegister.ts',
    'docs/HUMAN_ACK.md',
    'docs/README.md',
    'docs/plans/handoff-docs-peripheral-currency.yaml',
    'src/domain/improvements/claims/IMP-531.json',
    'src/domain/improvements/entries/imp-531.ts',
    'src/domain/improvements/prose/imp-531.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'sites/README.md',
      requiredSubstrings: ['## What each file does', 'npm run sites:stage', 'gitignored'],
    },
    {
      filePath: '.github/WORKFLOWS_GUIDE.md',
      requiredSubstrings: ['All 10 Workflows', 'Repository Operations', 'Manual only — press Run workflow'],
    },
    {
      filePath: 'android-wrapper/README.md',
      requiredSubstrings: ['stage-web-assets.sh', 'Step 3: Package the thin Android APK shell'],
    },
    {
      filePath: 'docs/HUMAN_ACK.md',
      requiredSubstrings: ['prompts/preflight/uni/run/release-recovery.md'],
    },
  ],
};
