/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two release steps that needed a person stopped the whole run. They now
 * record what they could not do, queue it as a tickable checklist, and let the run finish — while
 * the release button itself refuses to cut until that checklist is signed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-360, allocated from `claims/IMP-360.json` (claimToken below).
 */
import type { ImprovementEntry } from '../types';

export const IMP_360: ImprovementEntry = {
  id: 'IMP-360',
  claimToken: '6e61637d-9267-46cf-bf7e-899082ce8dde',
  title: 'Owner Checks Instead Of A Blocking Human Gate',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  files: [
    'prompts/preflight/uni/scripts/human-ack.mjs',
    'prompts/preflight/uni/scripts/preflight-log.mjs',
    'prompts/preflight/uni/scripts/preflight-state.mjs',
    'prompts/preflight/uni/scripts/gen-preflight.mjs',
    'prompts/preflight/uni/run/release-check.md',
    'prompts/preflight/uni/run/release-plan.md',
    'prompts/preflight/uni/pf-release-uni.md',
    'prompts/preflight/uni/pf-launcher-uni-wiring.md',
    'docs/HUMAN_ACK.md',
    'docs/human-ack-signoffs.json',
    '.github/workflows/release.yml',
    '.github/workflows/ci.yml',
    'package.json',
    'src/domain/__tests__/humanAck.test.ts',
    'src/domain/improvements/entries/imp-360.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/entries/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/scripts/human-ack.mjs',
      requiredSubstrings: ['HUMAN_ACK_OPEN', 'HUMAN_ACK_STALE', 'openItems', 'signItemsOfStep'],
    },
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-log.mjs',
      requiredSubstrings: ['OWNER_CHECK', 'signItemsOfStep'],
    },
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-state.mjs',
      requiredSubstrings: ['human_open', 'next_human'],
    },
    {
      filePath: 'docs/HUMAN_ACK.md',
      requiredSubstrings: ['HUM-1', 'HUM-6'],
    },
    {
      filePath: '.github/workflows/release.yml',
      requiredSubstrings: ['allow_unacked', 'human-ack.mjs --check'],
    },
    {
      filePath: 'src/domain/__tests__/humanAck.test.ts',
      requiredSubstrings: ['HUMAN_ACK_OPEN', 'HUMAN_ACK_STALE', 'OWNER_CHECK'],
    },
  ],
};
