/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The release sweep and the agent rules were Google Docs and a chat memory, so
 * the owner had to leave the app to read either. Both now live in Admin as pages that ship with the
 * Admin chunk and disappear with it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-342. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_342: ImprovementEntry = {
  id: 'IMP-342',
  claimToken: 'c04c8047-479b-443f-b939-90601d291caf',
  title: 'The Operator Documents Are Readable Inside Admin',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  userIntent:
    'The pre-release sweep existed only as a Google Doc and the agent rules only as a prompt file, so checking either meant leaving the app; the owner asked for the converted document to be reachable from Admin and to vanish with the Admin module.',
  summary:
    'Adds `src/app/adminDocs/` with `PRE_RELEASE_DEVICE_VERIFICATION.md` (the browser and device sweep converted from the Drive doc — five phases, the legacy matrix, the guardrail list) and `AGENT_EXPECTATIONS.md` (the one-line verification verdict and the pushback rule), and gives `AdminScreen` a Documentation section whose two cards open either page in a modal. The prose is imported with `?raw` inside the Admin screen, so it lives in the Admin chunk and in no shared one: hiding the `admin` module stops the app requesting it. The pages sit under `src/app/` rather than the repo-root `docs/` because `verify:layers` refuses a component importing a root file.',
  files: [
    'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
    'src/app/adminDocs/AGENT_EXPECTATIONS.md',
    'src/components/AdminScreen.tsx',
    'src/components/__tests__/adminScreen.render.test.tsx',
    'src/components/README.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/AdminScreen.tsx',
      requiredSubstrings: ['PRE_RELEASE_VERIFICATION_MARKDOWN', 'AGENT_EXPECTATIONS_MARKDOWN', '?raw'],
      rationale:
        'The `?raw` imports are what keep the prose in the Admin chunk; a route or a lazy import would move it into a chunk that loads without the module.',
    },
    {
      filePath: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
      requiredSubstrings: ['## Phase 1', '## Phase 5', 'Legacy browser'],
      rationale:
        'The five phases and the legacy matrix are the document; a partial conversion would read as a different procedure.',
    },
  ],
  restorePlaybook: [
    'The source of truth is the owner’s Google Doc: re-export it and re-convert rather than editing the copy in place, so the repo page and the original stay the same text.',
    'Keep the pages under `src/app/adminDocs/`; moving them to `docs/` fails `verify:layers`.',
    'After editing either page, re-run the Admin screen test — it renders both cards, and a broken import shows up there rather than only in the browser.',
  ],
};
