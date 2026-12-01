/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-232, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_232: ImprovementProse = {
  summary: '`deploy-pages.yml` triggered on `push` to both `main` and `release`, and its `guard` job only skips when the Pages API says this repository has no site or serves Pages from a branch. That is enough today - the live product is `AskKim/Pedigree` on its own `release` branch, this repository has no Pages site (`/A3-5/` answers 404) and the run at `11a3578` ended with `guard: success`, `build: skipped`, `deploy: skipped` - but it makes every push to `main` a live publish the moment this copy has a Pages site whose source is GitHub Actions. The trigger now lists `release` alone, with `workflow_dispatch` kept for a deliberate run and `paths-ignore: old/**` unchanged; `build`, `deploy`, the guard conditions, the Bun tooling and the SEO artifact assertions are untouched. Since 2026-11-30 the push trigger is gone entirely (owner decision): this copy becomes the `release` branch, `release` is deliberately kept a version and a half behind `main` while testing, and every publish is a `workflow_dispatch` press. Nothing else about hosting changes: `build`, `deploy`, the guard conditions, the Bun tooling and the SEO artifact assertions are untouched.',
  userIntent: 'The owner does not want a push to the development trunk to publish the half-finished build real people are served: AI Studio can only write to `main`, so `main` is always in the middle of something.',
  restorePlaybook: [
    'Keep publishing manual: `workflow_dispatch` only, with no `push` trigger - not `main`, not `release`.',
    'Do not remove the `guard` job or its `needs.guard.outputs.deploy` conditions: they are what keeps a repository without an Actions-served Pages site green instead of permanently red.',
    'Publishing is the `release` promotion in `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` followed by a manual run; never push development work to `release` to see it live.',
  ],
};
