/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-258, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_258: ImprovementProse = {
  summary: 'Adds `scripts/verify-naming.ts` as `npm run verify:naming`, inside `npm run verify` and as its own step in `ci.yml`. It lists tracked files with `git ls-files`, skips binaries and `docs/archive/`, and fails on the retired spelling unless the line is a forbiddenSubstrings declaration (the guard that must hold the literal names) or the line is a declaration of a forbidden value inside the improvements registry, or it carries the explicit `naming-gate: allow` marker. The generated ledger inherits the rule because it renders the same declarations, and the rule itself lives in `src/domain/namingPolicy.ts` under unit test so it cannot be widened by accident.',
  userIntent: 'IMP-257 removed the last of the old two-token brand from storage keys, format tags, the vault tag, OCR and sync, but nothing stopped a later edit from typing the old name back in. The owner asked for a permanent CI gate over tracked source, config and the registry, with `docs/archive/` and the forbiddenSubstrings declarations allowed.',
  restorePlaybook: [
    'Do not widen the allowlist to silence a hit: a real database name, tag, host or fixture belongs on the canonical `pedigree` token, and prose that genuinely needs the phrase takes the `naming-gate: allow` marker, which shows up in review.',
    'The gate reads tracked files only, so an untracked draft is invisible to it; add the file to git to have CI check it.',
  ],
};
