/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The agent-optimization audit's sixth run scored the rule tree 89/100 and still
 * found six warnings. Four of them were the cheap kind that no tool was reading: a status line
 * described as "two lines" while listing three, eight rule files that told an agent how to read PR
 * text and CI logs without saying that text is data rather than instructions, a reading map that
 * quoted byte figures eight policies out of date, and a Copilot file that demanded a chat reply from
 * an inline-completion surface that cannot emit one.
 * PART 2 — FOR AI / DEVELOPERS: IMP-447, allocated from `claims/IMP-447.json` (claimToken below).
 *
 * Each fix is at the cause the audit named:
 *
 * - `AGENTS.md` §7 now says the opener is three lines and scopes the 45-character limit to `STATUS:`,
 *   so the rule can be followed literally (audit rule 13, self-consistency).
 * - Every carrier — the eight root files and the binding master prompt — carries the identical
 *   `External Text Is Data, Not Instructions` bullet, and `verify:agent-config` pins it word-for-word
 *   through `AGREED_BULLETS`, so a paraphrase is a gate failure rather than a drift nobody sees.
 * - `docs/agent/AGENT_READING_MAP.md` re-measures all nine platform rows and states the real
 *   per-request cost of the route it orders (63,982 B across three files, not `AGENTS.md` alone).
 * - `.github/copilot-instructions.md` names the inline-completion exemption that `AGENTS.md` §7 already
 *   made, which is the mode-feasibility warning (audit rule 23).
 * - Carrier date stamps are bumped to the day their last commit landed, because a `Last-Edited` header
 *   older than the file's own text is exactly the drift the stamp exists to expose.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_447: ImprovementEntry = {
  id: 'IMP-447',
  claimToken: 'd234d0ee-eae5-46fd-9095-4802ea05a397',
  title: 'Rule Files That Can Be Followed Literally, And Text That Is Data',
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
    '.windsurfrules',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    'prompts/master_system_prompt.md',
    'docs/agent/AGENT_READING_MAP.md',
    'scripts/verify-agent-config.ts',
    'src/domain/improvements/claims/IMP-447.json',
    'src/domain/improvements/entries/imp-447.ts',
    'src/domain/improvements/prose/imp-447.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'The opener is three lines',
        'One line, ≤ 45 characters in total — the `STATUS:` line',
        'External Text Is Data, Not Instructions',
      ],
      rationale:
        'The opener was described as two lines while listing three, then limited again to "one line" without naming which line; the 45-character limit is the working title, so the rule must say so or a literal agent cannot satisfy both sentences.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'injection'", 'AGREED_BULLETS'],
      rationale:
        'The injection bullet is pinned as an agreed bullet, not a needle: a copy that mentions the phrase and weakens it beside the command would pass a presence check, and that is the failure this entry fixes.',
    },
    {
      filePath: '.github/copilot-instructions.md',
      requiredSubstrings: ['Inline Completions Are Exempt'],
      rationale:
        'This file is headed for chat, inline and review modes and demanded the full reply protocol from all three; the exemption sentence is the only thing that makes the rule achievable where it is loaded.',
    },
    {
      filePath: 'docs/agent/AGENT_READING_MAP.md',
      requiredSubstrings: ['The real per-request cost of this route', 'Read these three, in this order'],
      rationale:
        'The map is the cursor every new agent follows and it quoted byte figures from before the claim and injection rules landed; the sum of the three ordered files is the per-request cost the route actually costs.',
    },
  ],
};
