/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-129, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_129: ImprovementProse = {
  summary: '`PromptChangeEntry` now opts into the contract shape on `decidedOn` + `version` + `commitShaOrTag` alone, renders `Supersedes:` only when the entry has a previous version, and renders `Status: superseded by <entry>` through a new `supersededBy` field — the same shape and status vocabulary the improvement ledger uses, with `Prompt:`/`Supersedes:` as the prompt-specific fields. `evaluateLedgerContract` drops `Supersedes` from the prompt required fields (it stays validated for shape whenever present) and accepts `superseded by <entry>` there.',
  userIntent: 'The prompt changelog was generated like IMPROVEMENTS.md but every entry still rendered the legacy `### PRM-0NN:` block, and its status vocabulary could not name the entry that replaced it.',
  restorePlaybook: [
    'Keep the prompt opt-in at `decidedOn` + `version` + `commitShaOrTag`; add `Supersedes` only when a previous kept version exists.',
    'When a prompt version is replaced, set `status: superseded` with `supersededBy` naming the replacing entry, then run `npm run regen:ledgers`.',
  ],
};
