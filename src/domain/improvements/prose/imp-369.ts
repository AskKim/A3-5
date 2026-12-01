/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-369, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_369: ImprovementProse = {
  summary: 'Adds `src/app/adminDocs/` with `PRE_RELEASE_DEVICE_VERIFICATION.md` (the browser and device sweep converted from the Drive doc — five phases, the legacy matrix, the guardrail list) and `AGENT_EXPECTATIONS.md` (the one-line verification verdict and the pushback rule), and gives `AdminScreen` a Documentation section whose two cards open either page in a modal. The prose is imported with `?raw` inside the Admin screen, so it lives in the Admin chunk and in no shared one: hiding the `admin` module stops the app requesting it. The pages sit under `src/app/` rather than the repo-root `docs/` because `verify:layers` refuses a component importing a root file.',
  userIntent: 'The pre-release sweep existed only as a Google Doc and the agent rules only as a prompt file, so checking either meant leaving the app; the owner asked for the converted document to be reachable from Admin and to vanish with the Admin module.',
  restorePlaybook: [
    'The source of truth is the owner’s Google Doc: re-export it and re-convert rather than editing the copy in place, so the repo page and the original stay the same text.',
    'Keep the pages under `src/app/adminDocs/`; moving them to `docs/` fails `verify:layers`.',
    'After editing either page, re-run the Admin screen test — it opens both cards and renders them, so a broken import shows up there rather than only in the browser.',
  ],
};
