/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tagging and releasing belong to the owner. The guides already said a release
 * is one Run workflow press, but nothing told an assistant it must not make the tag itself — so a
 * handoff row that said "tag the release" was enough to start one. Every agent rule file now says the
 * owner does both, and a gate fails if any of them stops saying it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-378, allocated from `claims/IMP-378.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move this entry into a `registry-part-0N.ts`
 * file. Rule text plus one gate invariant — no workflow, script behaviour or runtime changed.
 */

import type { ImprovementEntry } from '../types';

export const IMP_378: ImprovementEntry = {
  id: 'IMP-378',
  claimToken: '15c7a254-3f9e-49f7-9ca9-63e8e9233837',
  title: 'Tagging And Releasing Stay With The Owner',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'The owner tags and releases through personal procedures of their own, and an agent run offered to tag `v0.1.0-alpha.3` after a green gate row. The release guides already described one manual dispatch, but no rule file told an assistant that the tag itself was off limits, so a handoff row or a closing line could still put an agent at the tag step.',
  summary:
    '`AGENTS.md` gained the canonical rule in its live-hosting section: never create a release tag (`git tag`), push one (`git push --tags`), or press **Release PWA & Android Bundle → Run workflow**, not even when a plan row or handoff describes the tag as the next step — the agent stops at the gate row and the `Need from you:` line. `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules` and `.roorules` carry the same rule in their own words, so no platform reads a file that omits it, and `prompts/master_system_prompt.md` §1 states it as a close-out limit ("it never offers to tag"). The rule is enforced rather than remembered: `scripts/verify-agent-config.ts` gained a `release-owner` invariant (`git tag`, `Run workflow`) that fails when any of the eight rule files drops the wording, the same way the React, boot-lock and live-hosting invariants work. `docs/HOW_TO_CREATE_A_RELEASE.md`, `.github/WORKFLOWS_GUIDE.md` and the release plan rows were already corrected under IMP-376; this entry is the agent-side half, and it leaves `release.yml` and its tag-push trigger untouched.',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    '.cursor/rules/project.mdc',
    '.windsurfrules',
    '.clinerules',
    '.roorules',
    'prompts/master_system_prompt.md',
    'scripts/verify-agent-config.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/improvements/entries/imp-378.ts',
    'EXTRACTION_INVENTORY.md',
    'PROMPT_CHANGES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ["Releases and tags are the owner's own procedures", '`git push --tags`'],
      rationale:
        'This is the canonical wording every platform copy defers to; if it goes, the platform bullets have nothing to point at.',
    },
    {
      filePath: 'scripts/verify-agent-config.ts',
      requiredSubstrings: ["id: 'release-owner'", "needles: ['git tag', 'Run workflow']"],
      rationale:
        'The gate is what keeps the rule in all eight rule files; a prose-only rule is the drift this entry exists to stop.',
    },
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['Releases and Tags Are Owner-Only', 'it never offers to tag'],
      rationale:
        'Platforms that load the master prompt before `AGENTS.md` must meet the same limit, including the close-out line that used to offer the tag.',
    },
  ],
  restorePlaybook: [
    'Restore the rule in `AGENTS.md` first and then the platform copies: a platform file that loses it is the one an agent actually reads.',
    'Keep the gate invariant in step with the wording — `verify:agent-config` fails on a missing needle, so change both together.',
    'Do not re-add an offer to tag to any close-out line, and do not dispatch `release.yml` from an agent run: the owner presses it.',
  ],
};
