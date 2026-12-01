/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The gate that checks what the rule files say has been called green on four
 * files that were two documents stapled together with `<<<<<<< HEAD` in the middle. It read them for
 * keywords, and the keywords were all there — both sides of the argument were. It now fails a
 * conflict marker, says which of the four `master_system_prompt*` files actually binds, prints the
 * nine rules that bite first before the sixty-eight kilobytes that do not, and teaches every platform
 * the load command its own dirty-tree check now demands.
 * PART 2 — FOR AI / DEVELOPERS: IMP-415 (rules gate: markers, index, core, fair command coverage).
 */
import type { ImprovementEntry } from '../types';

export const IMP_415: ImprovementEntry = {
  id: 'IMP-415',
  claimToken: '8c571505-12e4-4ec7-be3e-acedb1cec354',
  title: 'A Rule File Must Be One Document Before A Gate May Call It Green',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/verify-agent-config.ts',
    'scripts/agent-rules.ts',
    'prompts/README.md',
    '.clinerules',
    '.cursor/rules/project.mdc',
    '.roorules',
    '.windsurfrules',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ['CONFLICT_MARKER', 'conflictScope', 'RULES_INDEX', "id: 'rules-load'"],
      rationale:
        'Presence of text is not coherence: a conflicted file carries both sides, so every needle check passes while no platform can follow the result. The marker sweep, the index needles and the load-command invariant are the three ways that hole was open.',
    },
    {
      filePath: 'prompts/README.md',
      requiredSubstrings: ['master_system_prompt.md', 'not binding', 'npm run rules:load'],
      rationale:
        'Four files in that folder are named `master_system_prompt`, and the superseded copies are the larger ones — a listing alone points at the wrong file. The index is the only thing that says which one binds.',
    },
    {
      filePath: 'scripts/agent-rules.ts',
      requiredSubstrings: ['const CORE', 'The binding core'],
      rationale:
        'The core is printed before the documents, not instead of them: the load has to be cheap enough to be worth doing, or the reason to skip it survives the gate.',
    },
  ],
  rejected:
    'Deleting the four superseded `master_system_prompt_old_*` copies so the folder has one candidate: removal of prompt history is the owner’s call, and an index answers the ambiguity without losing the record. Moving the marker check into a new standalone gate was rejected too — it belongs in the gate that already reads every rule file.',
};
