/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-192, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_192: ImprovementProse = {
  summary: '`prompts/core_hygiene.md` becomes `prompts/preflight/uni/run/core-hygiene.md`, wired as the `core-hygiene` REUSABLE Phase A sweep step with a mate readme, so every sweep executes it and `preflight-lint` fails if either half disappears. `attribution-audit` loses its `track: release`, so attribution and hygiene run on the sweep instead of waiting for a release that does not exist. The rules are unchanged and still the single copy; the pointer lines in the audit step, the release check, the human review and the launcher now name the step path. The in-app Prompts Directory only globbed top-level `/prompts/*`, so this prompt briefly left that screen; `IMP-193` widened the directory to the whole `/prompts` tree, so it is listed there again by path.',
  userIntent: 'The hygiene rules were a standalone prompt in `prompts/` that nothing enforced: only preflight pointed at them, and the one step that applied them (`attribution-audit`) sat on the release track, so an ordinary sweep never ran it — and this project has no release to trigger it. A rule that protects people cannot depend on a trigger that never fires.',
  restorePlaybook: [
    'The step must stay REUSABLE and on the preflight track. Moving it back to `track: release` is exactly how it stopped running in the first place.',
    'If `preflight:lint` reports a missing mate readme, restore `prompts/preflight/uni/run/read/core-hygiene-readme.md` — never delete the step to clear the error.',
    'Do not move the prompt back to top-level `/prompts/` for visibility: the Prompts Directory lists the whole tree (`IMP-193`), and top level would still lose the lint and wiring guarantees.',
    'Run `npm run preflight:gen -- --write` after any manifest edit: the launcher, release runner, wiring table and clean template are all rendered from it, and `preflight:lint` fails on drift.',
  ],
};
