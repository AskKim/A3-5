/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prose for IMP-621 (Rule Architecture & Generated Platform Carriers).
 * PART 2 — FOR AI / DEVELOPERS: Lazy-loaded summary, user intent, and restore playbook for IMP-621.
 */

import type { ImprovementProse } from '../types';

export const PROSE_IMP_621: ImprovementProse = {
  summary:
    'Extracted Full Sweep, AI Studio fast-boot, Receipts prose, and late-biting §1/§5.3/§6/§8 details out of AGENTS.md into docs/agent/ (reducing AGENTS.md from 40 KB to <= 21.5 KB under Antigravity’s 24,000 B cap). Added docs/agent/CORE_DIGEST.md, docs/agent/platforms/*.md, and scripts/regen-agent-config.ts to generate delta-only and digest+delta platform carriers, lowered AGENTS_BUDGET_BYTES to 24_000 in verify-agent-config.ts, updated PROTOCOL in agent-rules.ts, wired merge-safety plumbing, and added regenAgentConfig.test.ts.',
  userIntent:
    'Eliminate silent rule truncation on Antigravity (24,000 B) and Freebuff/Codex (32 KiB) and stop duplicating core rules across 10 hand-maintained carrier files by making platform carriers generated and merge-safe.',
  restorePlaybook: [
    'Keep AGENTS.md <= 21,500 B (hard gate 24,000 B in verify-agent-config.ts and regen-agent-config.ts) with Full Sweep in docs/agent/FULL_SWEEP_RUNBOOK.md and AI Studio fast-boot in docs/agent/AI_STUDIO_FAST_BOOT.md.',
    'Edit docs/agent/CORE_DIGEST.md or docs/agent/platforms/<name>.md and run `npm run regen:agent-config` instead of hand-editing generated carriers.',
    'Keep `regen:agent-config` wired in `.gitattributes` (merge=ours), `scripts/merge-integrity.json`, `scripts/post-git-merge.sh`, and `scripts/pre-merge-check.ts`.',
  ],
};
