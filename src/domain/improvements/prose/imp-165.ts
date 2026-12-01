/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-165, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_165: ImprovementProse = {
  summary: 'Replaces the single-repository `release` note in `AGENTS.md` with a portable rule (“Live hosting is off-limits unless the request says otherwise”) covering live-serving branches, the Pages/release deploy workflows, the Pages source, the custom domain and the `404.html` / site-identity wiring as shared production in any repo or branch, with an explicit-request gate for changing them and an instruction to report a live-side failure rather than repair it by editing the workflow. Mirrors it as a short `## Live Hosting: Never Without A Request` section in `GEMINI.md` and as a one-line non-negotiable in `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules` and `.roorules`, so inline agents in every supported editor see it without loading the long files.',
  userIntent: 'The hosting rules named one repository and one branch, so an agent working in a different dev copy could read them as “not about this tree” and delete `deploy-pages.yml`, retarget the Pages workflow or push to `release` — all of which are live, in active use by real users, and reachable from any copy that carries this repository.',
  restorePlaybook: [
    'Keep the rule repo-agnostic: name `release` only as the current example of a live branch, never as the whole rule, because the live copy can be another repository, branch or dev server.',
    'Never phrase this so a live check can be “fixed” by editing the workflow, deleting `deploy-pages.yml` or changing the Pages source; the instruction is to report the setting mismatch instead.',
    'If a repository genuinely has no live deployment, that is a fact to report — it is not a licence to delete the deploy plumbing.',
  ],
};
