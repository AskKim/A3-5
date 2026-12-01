/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The owner's queue now has its own page inside Admin, with a tick list for
 * this device, and a check that goes red the moment the page describes work that has finished.
 * PART 2 — FOR AI / DEVELOPERS: IMP-404. The register data lives in
 * `@domain/humanAttentionRegister`; `HumanAttentionRegisterPage` renders it inside the Admin chunk,
 * and `npm run verify:human-register` (in `verify:gates` and `ci.yml`) proves every evidence anchor,
 * every tracked plan's open step, and that the owner-check labels are a fresh render of the prompt
 * modules rather than a hand-kept copy. The page also lists every owner check by id, so the queue's
 * newest rows (the four repository settings) are visible where the owner works.
 * Registered through `./index.ts`; never move it into `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_404: ImprovementEntry = {
  id: 'IMP-404',
  claimToken: '79dff596-f6af-4ae0-a381-d12b8f3fbb76',
  title: 'The Owner Queue Has One Page, and a Gate That Keeps It Honest',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: [
    'src/domain/humanAttentionRegister.ts',
    'src/components/HumanAttentionRegisterPage.tsx',
    'src/components/AdminScreen.tsx',
    'src/components/__tests__/humanAttentionRegisterPage.render.test.tsx',
    'src/components/__tests__/adminScreen.render.test.tsx',
    'scripts/verify-human-register.ts',
    'prompts/preflight/uni/scripts/human-ack.mjs',
    'prompts/preflight/uni/scripts/human-ack.d.mts',
    'package.json',
    '.github/workflows/ci.yml',
    'src/components/README.md',
    'src/domain/README.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-human-register.ts',
      requiredSubstrings: [
        'HUMAN_REGISTER_OWNER_CHECKS',
        'HUM_ITEM_PATTERN',
        'OPEN_STEP_PATTERN',
        'renderOwnerChecksRegion',
      ],
      rationale:
        'The three legs are the whole currency contract: owner-check wording, the prompt copy it mirrors, and a tracked plan that still has open work. Removing any one turns the page back into prose nobody checks.',
    },
    {
      filePath: 'src/domain/humanAttentionRegister.ts',
      requiredSubstrings: [
        'HUMAN_REGISTER_REVIEWED_ON',
        'HUMAN_REGISTER_OWNER_CHECKS',
        'HUMAN_OWNER_CHECKS_START',
      ],
      rationale:
        'The reviewed date, the owner-check export and its generated-region markers are what the page reads and the gate re-renders; deleting the markers turns the one-edit wording change back into two copies that drift.',
    },
    {
      filePath: 'src/components/AdminScreen.tsx',
      requiredSubstrings: ['HumanAttentionRegisterPage', 'Human attention'],
      rationale:
        'The entry point is the Admin tool card. Removing it leaves an unreachable page and a dead lazy import in the admin chunk.',
    },
  ],
  rejected:
    'A fourth lazy route for the page: it would need a new module id, an `App.tsx` edit with a boot-SHA re-pin, one more chunk and a chunk-budget re-pin, all for an owner-only surface that is hidden with `admin` anyway. It is rendered in place, with its own "Back to Admin", and the tick state stays a local convenience rather than a record.',
};
