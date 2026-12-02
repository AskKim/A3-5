/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Seven of the eight instruction files every platform loads had no idea how to
 * reserve a plan. Only the Gemini file explained `plans:claim`, so an agent on any of the others
 * could start a plan another chat was halfway through — and nothing noticed, because `AGENTS.md`
 * mentions the command once, as a stale-tree refusal, which was enough for the old gate.
 * PART 2 — FOR AI / DEVELOPERS: IMP-428, allocated from `claims/IMP-428.json` (claimToken below).
 *
 * The three HIGH findings from the v4 agent-optimization audit, fixed at the cause:
 *
 * - The claim bullet (`plans:claim -- claim|touch|release`, the 8-hour heartbeat, the `--force`
 *   refusal, the plan-lifecycle pointer) now appears word-for-word in all eight root carriers, and
 *   `verify:agent-config` compares it after whitespace normalisation instead of looking for a
 *   keyword — a copy may re-wrap the bullet, never re-word it.
 * - The four path-scoped rule files are gate rows of their own. They are not full copies, so each
 *   names the `AGENTS.md` section that binds it (§3 for the engine/features split, §2 for the
 *   android-wrapper shell), and the gate fails when that pointer disappears.
 * - The gate now rejects an instruction that reverses an invariant it also carries (skip the claim,
 *   ask the owner for permission to land), and a `claim` invariant means column C is scored by the
 *   instrument rather than inferred by a reader.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_428: ImprovementEntry = {
  id: 'IMP-428',
  claimToken: 'c96750cf-8280-4e75-8a6d-69ea00f09e5b',
  title: 'One Claim Rule Every Platform Reads, And A Gate That Compares Wording',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'AGENTS.md',
    'CLAUDE.md',
    '.clinerules',
    '.roorules',
    '.windsurfrules',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    '.cursor/rules/engine-and-features.mdc',
    '.cursor/rules/android-wrapper.mdc',
    '.github/instructions/engine-and-features.instructions.md',
    '.github/instructions/android-wrapper.instructions.md',
    'scripts/verify-agent-config.ts',
    'prompts/master_system_prompt.md',
    'src/domain/improvements/claims/IMP-428.json',
    'src/domain/improvements/entries/imp-428.ts',
    'src/domain/improvements/prose/imp-428.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'plans:claim -- claim|touch|release',
        '8-hour window',
        '--force',
      ],
      rationale:
        'The canonical claim bullet: without the release path and the heartbeat, a hold either never frees or frees silently, which is the collision the rule exists to stop.',
    },
    {
      filePath: '.cursor/rules/project.mdc',
      requiredSubstrings: ['- **Claim before you start', 'PLAN_LIFECYCLE.md'],
      rationale:
        'A copy with the claim command but no lifecycle pointer leaves the child-claim and release mechanics unreadable on that platform.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: [
        'AGREED_BULLETS',
        'SCOPED_FILES',
        'CONTRADICTIONS',
        'BINDING_FILES',
        'statement',
      ],
      rationale:
        'The five new checks are the fix: word-for-word agreement, scoped-carrier pointers, reversed instructions, the binding carrier set, and a statement test that refuses a hard stop which names its token without stating the rule. Dropping any one returns the gate to needle presence.',
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: [
        'plans:claim -- claim|touch|release',
        '8-hour window',
        '--force',
        'BOOT_ENTRY_LOCK_CHECKSUMS',
      ],
      rationale:
        'Every platform loads this file and Aider loads it on every request; it was outside AGENT_FILES, so an agent that trusted it learned no claim rule while the gate stayed green.',
    },
    {
      filePath: '.cursor/rules/engine-and-features.mdc',
      requiredSubstrings: ['**Canonical source:** `AGENTS.md` §3'],
      rationale:
        'A path-scoped file with no canonical pointer survives an edit to AGENTS.md §3 while still teaching the old boundary.',
    },
    {
      filePath: '.github/instructions/android-wrapper.instructions.md',
      requiredSubstrings: ['**Canonical source:** `AGENTS.md` §2'],
      rationale:
        'Same failure mode on the wrapper side; §2 is where the thin-shell rule lives, so the pointer names that section rather than a generic file.',
    },
  ],
};
