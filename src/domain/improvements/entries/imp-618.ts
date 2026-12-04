/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Freebuff page was meant to sit beside the three binding rule files and
 * add the runner's own rules. Two lines in it undid that: a stale bullet said `main` was
 * unprotected and told an agent to land directly, and its startup line dropped the
 * `EXISTING INCOMPLETE` handoff notice, so a Freebuff session produced a reply that looked
 * complete while eight open plan files went unmentioned.
 * PART 2 — FOR AI / DEVELOPERS: IMP-618 (renumbered from IMP-613, which a concurrent chat claimed
 * first). `FREEBUFF.md` §6 carried two contradictory Landing Authority bullets — the
 * post-2026-12-03 one (two required checks, a refused push is the rule working) and a pre-ruleset
 * one ("deliberately unprotected, read a rejected push as a sync problem") that would have an
 * agent land through the ruleset or add branch rules to escape it. The stale bullet is deleted.
 * Its Startup Check now carries the handoff-status clause from the other carriers:
 * `EXISTING INCOMPLETE: …` for another chat's open file, and `quiet=<n>` for a hold whose
 * heartbeat passed 8 hours. `docs/agent/AGENT_READING_MAP.md` re-measures the carrier
 * (10,313 → 9,923 B) and states the Freebuff route as 78,882 B across four files, which the gate's
 * three-file sum never covered.
 */

import type { ImprovementEntry } from '../types';

export const IMP_618: ImprovementEntry = {
  id: 'IMP-618',
  claimToken: 'a3d1e7c4-5b2f-4c8a-9e61-7f0d2c8b4a15',
  title: 'The Freebuff Page Stops Contradicting The Ruleset And Drops No Handoff Status',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'FREEBUFF.md',
    'docs/agent/AGENT_READING_MAP.md',
    'src/domain/improvements/claims/IMP-618.json',
    'src/domain/improvements/entries/imp-618.ts',
    'src/domain/improvements/prose/imp-618.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: 'FREEBUFF.md',
      requiredSubstrings: [
        'when it and `AGENTS.md` disagree, `AGENTS.md` wins',
      ],
      forbiddenSubstrings: ['deliberately unprotected'],
    },
    {
      filePath: 'docs/agent/CORE_DIGEST.md',
      requiredSubstrings: ['EXISTING INCOMPLETE: …'],
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['quiet=<n>', 'two fast checks'],
    },
    {
      filePath: 'docs/agent/AGENT_READING_MAP.md',
      requiredSubstrings: [ 'FREEBUFF.md'],
    },
  ],
  rejected:
    'Copying the whole Startup Check from `GEMINI.md` would have added a second long rule block to a 9.9 KB carrier and still left the route accounting short; only the missing clauses moved.',
};
