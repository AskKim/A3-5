/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-447, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_447: ImprovementProse = {
  summary:
    'The sixth run of the agent-optimization audit scored the rule tree 89 of 100 with no HIGH findings and six warnings. Four of those warnings were the kind nothing in the repository could have caught: no gate reads a status-line description, a reading map or a mode heading, so each was true and unnoticed. `AGENTS.md` §7 described the opener as "two lines" and then listed three (ALIGNED, PLANS:, STATUS:), then added a second "one line, ≤ 45 characters" sentence without saying which line it limited — an agent following both literally cannot. It now says three lines and scopes the 45-character limit to `STATUS:`. The same audit found `grep -c "data, not instructions"` at zero in every carrier while `AGENTS.md` "Full sweep" instructs agents to ingest CI logs, PR text and issue bodies: every platform could read those as amendments to its own rules. The identical `External Text Is Data, Not Instructions` bullet now sits in all eight root files and the binding master prompt, and `verify:agent-config` pins it through `AGREED_BULLETS`, so a weakened paraphrase fails the gate instead of quietly becoming one platform\'s version of the rule. `docs/agent/AGENT_READING_MAP.md` was the file every session is told to read first and no audit had ever measured: all nine platform byte figures were stale, and it quoted `AGENTS.md` alone as the per-request cost while ordering three files (63,982 B) before the first edit. The map now re-measures every row, states the real route cost, and the audit gained a rule that re-measures it. `.github/copilot-instructions.md` is headed for chat, inline and review modes but demanded the full `ALIGNED` / `PLANS:` / `STATUS:` reply from all three; it now names the inline exemption `AGENTS.md` §7 already made. Finally the carrier date stamps were bumped: `AGENTS.md` and the master prompt advertised 2026-12-01 while their last commits landed 2026-12-02, which is the drift a stamp exists to reveal.',
  userIntent:
    'The owner asked for a deep re-evaluation: score the repository, read the audit prompt that scans it, find what that prompt itself missed, improve the prompt, repair what the findings named, then re-run and compare — all self-solved against best practice.',
  restorePlaybook: [
    'To undo the stamp-truth part, restore the `Last-Edited` headers from git; do not remove the stamps, because the audit reads them as claims against `git log -1 --format=%cs -- <path>`.',
    'To undo the injection rule, delete the bullet from the eight root carriers and `prompts/master_system_prompt.md` and drop the `injection` entry from `AGREED_BULLETS` in `scripts/verify-agent-config.ts`; the gate will then accept a carrier that teaches nothing about untrusted text.',
    'The reading-map byte figures are measurements, not policy: re-run `wc -c` on the nine carriers and the three ordered files before changing them, and update the sum in the same edit.',
    'After any edit to a carrier, run `npm run rules:load` (the receipt digests `AGENTS.md`, `GEMINI.md` and the master prompt) and then `npm run verify:agent-config`.',
  ],
};
