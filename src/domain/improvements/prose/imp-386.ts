/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-386, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_386: ImprovementProse = {
  summary:
    'Adds `scripts/verify-release-copy.ts` (`npm run verify:release-copy`, wired into the `verify:gates` chain CI runs) so the rule that a release is the owner\'s `workflow_dispatch` press is enforced, not just written down. It walks `prompts/**` — the copy built into `dist/prompts-manifest.json` and listed by the Prompts screen — and `src/app/adminDocs/*.md`, which the Admin screen imports with `?raw`, and fails on a line that tells a reader to push, pin, tag or `git push` the release tag. Six instruction shapes are refused (`push … tag`, `git push` of a `refs/tags` or `v1.2` ref, `git tag v…`, `pin … tag`, `tag the release`, `tag … push`), and a line carrying a negation cue (`never`, `do not`, `don\'t`, `rather than`, `retired`) is skipped because that is the warning this repo keeps. Scope stops at the rendered surfaces on purpose: repo-level release docs are pinned by IMP-376\'s `requiredSubstrings`. Proved both ways — the current tree passes with 66 rendered files scanned, and a probe line `Push the v0.1.0-alpha.3 tag to release it.` dropped into `prompts/` fails with that file and line named (the first draft only matched a bare `push the tag`, so the probe caught a real hole in it).',
  userIntent:
    'Three invariants pinned three sentences, but the prompt corpus and the Admin operator page are long and only one file each was watched. The owner asked for a check that fails if either surface ever tells someone to push a tag to release, so the rule survives the next edit that does not read `docs/HOW_TO_CREATE_A_RELEASE.md`.',
  restorePlaybook: [
    'Keep the scope to the rendered copy: adding `docs/**` would fail on the tag-push history that `HOW_TO_CREATE_A_RELEASE.md` deliberately keeps ("Option C: Don\'t push a tag"), which reads as an instruction only to a regex that ignores negation.',
    'Keep the negation rule line-scoped and keep the warnings on their own line; a line that both forbids and instructs is the one shape the gate cannot judge and should be split instead.',
    'When the owner ever removes the `push: tags: v*.*.*` trigger, the gate still earns its place — the owner decision is that releases are dispatched, whether or not a pushed tag would also start one.',
  ],
};
