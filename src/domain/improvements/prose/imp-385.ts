/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-385, kept out of the data chunk.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_385: ImprovementProse = {
  summary:
    '`AGENTS.md` gained the canonical rule in its live-hosting section: never create a release tag (`git tag`), push one (`git push --tags`), or press **Release PWA & Android Bundle → Run workflow**, not even when a plan row or handoff describes the tag as the next step — the agent stops at the gate row and the `Need from you:` line. `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules` and `.roorules` carry the same rule in their own words, so no platform reads a file that omits it, and `prompts/master_system_prompt.md` §1 states it as a close-out limit ("it never offers to tag"). The rule is enforced rather than remembered: `scripts/verify-agent-config.ts` gained a `release-owner` invariant (`git tag`, `Run workflow`) that fails when any of the eight rule files drops the wording, the same way the React, boot-lock and live-hosting invariants work. Concurrent merges took IMP-378 and IMP-383 for other chats\' slices, so the entry was claimed twice more and landed as IMP-385 rather than renumbered by hand. The release guides and the pin rows were already corrected under IMP-376; this entry is the agent-side half, and it leaves `release.yml` and its tag-push trigger untouched.',
  userIntent:
    'The owner tags and releases through personal procedures of their own, and an agent run offered to tag `v0.1.0-alpha.3` after a green gate row. The release guides already described one manual dispatch, but no rule file told an assistant that the tag itself was off limits, so a handoff row or a closing line could still put an agent at the tag step.',
  restorePlaybook: [
    'Restore the rule in `AGENTS.md` first and then the platform copies: a platform file that loses it is the one an agent actually reads.',
    'Keep the gate invariant in step with the wording — `verify:agent-config` fails on a missing needle, so change both together.',
    'Do not re-add an offer to tag to any close-out line, and do not dispatch `release.yml` from an agent run: the owner presses it.',
  ],
};
