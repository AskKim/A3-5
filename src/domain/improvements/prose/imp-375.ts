/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-375, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_375: ImprovementProse = {
  summary: 'Renames `prompts/preflight/uni/scripts/README.md` to `readme.md` and repoints the one link that named it, in `docs/README.md`. The linter is not relaxed and the file is not deleted: the documentation the folder gained stays, under a name the tree allows. `preflight:lint` goes from one failure to `PREFLIGHT_LINT_OK`, and `verify:readmes`/`audit:docs` keep passing because both find a readme by case-insensitive name. Probing found that the build regenerates `dist/prompts-manifest.json` from the prompts tree, so the rename reaches the in-app prompts directory with no second edit.',
  userIntent: '`npm run preflight:lint` failed on `main` with `Uppercase name: prompts/preflight/uni/scripts/README.md`. Every file under `prompts/preflight/` must be lowercase — that tree is copied to other machines and platform prompt fetchers are case-sensitive — so the README that documented the scripts folder broke the rule the moment it was added.',
  restorePlaybook: [
    'Run `npm run preflight:lint` after adding any file under `prompts/preflight/`: it names the offending path, and the fix is the filename, not an exception in the linter.',
    'Keep folder documentation in the prompts tree under a lowercase name; `README.md` is fine in `src/`, `docs/` and `scripts/`, which the linter does not scan.',
  ],
};
