/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The improvement log was growing by a step at a time — five entries for one
 * store split, 43 entries in a single day — and nothing in the repo said when a change is an entry or
 * only a slice of one. The rule now says outcomes, not steps; `verify:improvements` names the
 * same-series candidates for the current day as advice, and still never fails on them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-324. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file. The audit is pure and advisory: it reads the
 * registry, prints, and exits with the same status it would have had.
 */

import type { ImprovementEntry } from '../types';

export const IMP_324: ImprovementEntry = {
  id: 'IMP-324',
  claimToken: '09916a88-78ff-4963-8ac8-1d084bfe2271',
  title: 'Improvement Logging Counts Outcomes, Not Refactor Steps',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  userIntent:
    'The ledger was inflating faster than the product changed: 317 entries, 196 of them dated in three days, five of them slices of one store split. The rule said to log "every significant change" with no floor on granularity, so every parallel chat dutifully numbered its own steps.',
  summary:
    'Adds a granularity floor to the logging rule (`prompts/master_system_prompt.md`, `AGENTS.md`, `src/domain/improvements/README.md`): one entry per outcome or series, a series written when it lands, fold-in for a series that is already logged and still unreleased, and one session entry for a day of small fixes. Backs the advice with `src/domain/improvements/granularity.ts` — `auditGranularity` reports the current day\'s entry count and any entry sharing at least half its `files` with an earlier same-category entry — printed by `scripts/verify-improvements.ts` without changing its exit status, so the append-only contract is untouched and the control point stays the entry not yet written.',
  files: [
    'src/domain/improvements/granularity.ts',
    'src/domain/__tests__/granularity.test.ts',
    'scripts/verify-improvements.ts',
    'prompts/master_system_prompt.md',
    'AGENTS.md',
    'src/domain/improvements/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/granularity.ts',
      requiredSubstrings: ['auditGranularity', 'GRANULARITY_DEFAULTS', 'fileOverlapRatio'],
      rationale:
        'The advisory is only worth having if it is pure and deterministic: one exported audit, thresholds in one place, and no filesystem or clock so the tests and the CLI cannot drift.',
    },
    {
      filePath: 'scripts/verify-improvements.ts',
      requiredSubstrings: ['auditGranularity', 'never fails the gate'],
      rationale:
        'The advice exists to shape the next entry, not to block a landing, so the verifier prints it and must keep saying that it is advisory.',
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['Log Outcomes, Not Steps', 'verify:improvements'],
      rationale:
        'Agents follow the canonical prompt; the granularity floor has to be there, next to the logging mandate, or the next chat keeps numbering steps.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['When a change deserves an entry', 'Fold in, don'],
      rationale:
        'The fold-in rule contradicts a naive reading of append-only, so the folder README has to say which entry may be extended and why.',
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['One entry per outcome, not per step'],
      rationale:
        'The merge section is where a chat decides how to log its landing; without the same rule there, the id-claim workflow reads as one entry per slice.',
    },
  ],
  restorePlaybook: [
    'Keep `auditGranularity` advisory: it reports the current day\'s count and same-category fold-in candidates and never changes the verifier\'s exit status.',
    'Keep the granularity floor in `prompts/master_system_prompt.md`, `AGENTS.md` and this folder\'s README together — a rule in one of the three is a rule the next chat will not read.',
    'Extend the newest unreleased entry of a series instead of adding an id; the ledger stays append-only, so a second entry for the same files is only fixable before it is written.',
  ],
};
