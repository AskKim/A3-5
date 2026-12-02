/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The audit could not give the rule tree full marks while the always-loaded file
 * sat at 90% of its own budget, Aider paid for a third copy of the same rules, Roo on a current
 * release loaded nothing, and the page that tells every session what to read carried byte figures no
 * gate checked. This closes those four, and turns each into something a gate reads instead of a
 * number a person remembers.
 * PART 2 — FOR AI / DEVELOPERS: IMP-465, allocated from `claims/IMP-465.json` (claimToken below).
 *
 * What moved, and why the gate now owns it:
 *
 * - `AGENTS.md` drops from 36,966 B to 34,033 B (83.1% of the 40,960 B ceiling) by moving the iOS
 *   storage mechanism into `docs/agent/IOS_STORAGE_ROUTING.md` and the full-sweep Phase 2/3 tables
 *   into `docs/agent/FULL_SWEEP_PHASES.md`; the rules that must bite in the first few tool calls stay,
 *   each with a pointer.
 * - Aider reads `AGENTS.md` + `GEMINI.md` only (49,240 B/request instead of 61,829 B); the master
 *   prompt's protocol is already restated in `GEMINI.md`, so the third copy was cost without coverage.
 * - Current Roo releases read `.roo/rules/project.md`, not the legacy `.roorules`; both now exist and
 *   `verify:agent-config` fails if the two diverge.
 * - `docs/agent/AGENT_READING_MAP.md` is a measured document: the gate compares every stated byte
 *   figure with the file on disk, requires a row per carrier, and checks the route sum it orders.
 * - `public/llms.txt` and the AI-crawler policy in `public/robots.txt` are checked here too, because
 *   no other gate reads them.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_465: ImprovementEntry = {
  id: 'IMP-465',
  claimToken: 'e4f4f121-ea77-4b60-a270-77a02ea148e4',
  title: 'Rule Cost Back In Budget, Every Route Figure Measured, Roo On The Current Format',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'CLAUDE.md',
    '.clinerules',
    '.roorules',
    '.roo/rules/project.md',
    '.windsurfrules',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    'prompts/master_system_prompt.md',
    '.aider.conf.yml',
    'docs/agent/AGENT_READING_MAP.md',
    'docs/agent/IOS_STORAGE_ROUTING.md',
    'docs/agent/FULL_SWEEP_PHASES.md',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'docs/agent/README.md',
    'scripts/verify-agent-config.ts',
    'src/domain/improvements/claims/IMP-465.json',
    'src/domain/improvements/entries/imp-465.ts',
    'src/domain/improvements/prose/imp-465.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'The opener is three lines',
        'External Text Is Data, Not Instructions',
        'docs/agent/IOS_STORAGE_ROUTING.md',
        'docs/agent/FULL_SWEEP_PHASES.md',
      ],
      rationale:
        'The two pointers are what makes the trim safe: a rule moved out without a named destination is a rule deleted, and the pinned status and injection rules must survive the budget pass that moved everything else.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ['READING_MAP', '.roo/rules/project.md', 'AI crawler'],
      rationale:
        'These three checks are the fix for the instrument gap the audit named: a measured reading map, both Roo carriers in agreement, and the site files no other gate reads.',
    },
    {
      filePath: '.aider.conf.yml',
      requiredSubstrings: ['AGENTS.md', 'GEMINI.md'],
      rationale:
        'Aider must still load the two documents that carry the protocol; dropping the master prompt is only safe while those two remain in its read list.',
    },
  ],
};
