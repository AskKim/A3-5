/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-620, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for IMP-620 (`loadImprovementsProse()` via `./index.ts`).
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_620: ImprovementProse = {
  summary:
    'The declared runtime major moved from Node 26 to Node 24. `.nvmrc` holds `24` and ' +
    '`package.json#engines.node` holds `>=24`, the pair `verify:sweep-hygiene` compares, and ' +
    '`@types/node` moved to `^24.19.4` with them so the typings cannot advertise Node 26 APIs the ' +
    'declared runtime does not have. No workflow changed: every `actions/setup-node` step reads ' +
    '`node-version-file: .nvmrc` through the reusable `node-version-file` input, so CI follows the ' +
    'file. The prose that states the requirement was updated with it — `AGENTS.md` §5.3, ' +
    '`docs/WORKFLOW_DEPLOYMENT.md`, the `docs/knowledge` runtime paragraphs (and the regenerated ' +
    '`KNOWLEDGE_BASE.md`), `docs/agent/MERGE_INTEGRITY.md` and the sweep runner instructions in ' +
    '`docs/agent/FULL_SWEEP_PHASES.md`, which no longer tell a sweep to unpack a second runtime. ' +
    'Dated sweep reports were left as the record of the runs they describe.',
  userIntent:
    'Make the runtime this tree declares, CI installs and the local runner actually has the same major ' +
    '(Node 24) instead of asking every Workspace run to unpack Node 26.',
  restorePlaybook: [
    'Keep `.nvmrc` and `package.json#engines.node` on the same major; `verify:sweep-hygiene` fails when they disagree, and moving one without the other is the bug the gate exists for.',
    'Move `@types/node` with the major: a typings package ahead of the declared runtime hides APIs that runtime does not have.',
    'Do not reintroduce a hardcoded Node version in a workflow step — `actions/setup-node` reads `.nvmrc` through the `node-version-file` input so a future bump edits one file.',
  ],
};
