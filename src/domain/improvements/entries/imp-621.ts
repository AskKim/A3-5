/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two AI assistants quietly cut off our rulebook mid-file because it grew
 * past 40,000 bytes, and ten separate rule files kept drifting out of sync. This change moves
 * long playbooks into `docs/agent/` behind short pointers so `AGENTS.md` stays under 21,500 bytes,
 * and generates all platform rule files from one digest plus small per-platform deltas.
 * PART 2 — FOR AI / DEVELOPERS: IMP-621 (Spec 1: Rule Architecture & Generated Platform Carriers).
 * Extracts Full Sweep, AI Studio fast-boot, Receipts prose, and late-biting §1/§5.3/§6/§8 detail
 * out of `AGENTS.md` (now <= 21,500 B, below Antigravity's 24,000 B decimal cap); introduces
 * `docs/agent/CORE_DIGEST.md`, `docs/agent/platforms/*.md`, `scripts/regen-agent-config.ts`,
 * lowers `AGENTS_BUDGET_BYTES` to `24_000` in `scripts/verify-agent-config.ts`, wires merge-safety
 * (`merge=ours`, `merge-integrity.json`, `post-git-merge.sh`, `pre-merge-check.ts`), and
 * repoints historical `IMP-*` invariants to the extracted docs and generated carrier design.
 */

import type { ImprovementEntry } from '../types';

export const IMP_621: ImprovementEntry = {
  id: 'IMP-621',
  claimToken: '7f8d00e3-913a-4ae3-9e0b-7394f2963696',
  title: 'Generated Platform Rule Carriers, 24 KB AGENTS.md Cap, and Extracted Playbooks',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-04',
  status: 'active',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'FREEBUFF.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    '.windsurfrules',
    '.clinerules',
    '.roorules',
    '.roo/rules/project.md',
    '.gitattributes',
    'package.json',
    'docs/README.md',
    'docs/RECEIPTS_SKILL.md',
    'docs/agent/README.md',
    'docs/agent/AGENT_READING_MAP.md',
    'docs/agent/FULL_SWEEP_RUNBOOK.md',
    'docs/agent/AI_STUDIO_FAST_BOOT.md',
    'docs/agent/RULE_DETAILS.md',
    'docs/agent/CORE_DIGEST.md',
    'docs/agent/platforms/freebuff.md',
    'docs/agent/platforms/gemini.md',
    'docs/agent/platforms/claude.md',
    'docs/agent/platforms/copilot.md',
    'docs/agent/platforms/cursor.md',
    'docs/agent/platforms/windsurf.md',
    'docs/agent/platforms/cline.md',
    'docs/agent/platforms/roo.md',
    'scripts/README.md',
    'scripts/regen-agent-config.ts',
    'scripts/verify-agent-config.ts',
    'scripts/verify-sweep-parity.ts',
    'scripts/agent-rules.ts',
    'scripts/merge-integrity.json',
    'scripts/post-git-merge.sh',
    'scripts/pre-merge-check.ts',
    'src/domain/__tests__/postGitMergeHook.test.ts',
    'src/domain/__tests__/regenAgentConfig.test.ts',
    'src/domain/improvements/claims/IMP-621.json',
    'src/domain/improvements/entries/imp-621.ts',
    'src/domain/improvements/prose/imp-621.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: 'scripts/regen-agent-config.ts',
      requiredSubstrings: [
        'export const AGENTS_CAP_BYTES = 24_000;',
        'export const DIGEST_CARRIER_CAP_BYTES = 6_000;',
        'export function renderAll(',
      ],
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: [
        'const AGENTS_BUDGET_BYTES = 24_000;',
        'DELTA_ONLY_INVARIANTS',
        'renderAll(ROOT)',
      ],
    },
    {
      filePath: 'scripts/verify-sweep-parity.ts',
      requiredSubstrings: ["path.join(process.cwd(), 'docs/agent/FULL_SWEEP_RUNBOOK.md')"],
    },
    {
      filePath: 'scripts/agent-rules.ts',
      requiredSubstrings: ['NOW: <YYYY-MM-DD HH:MM CST|CDT>', 'EXISTING INCOMPLETE:'],
    },
  ],
};
