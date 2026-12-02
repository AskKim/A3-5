/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-487, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_487: ImprovementProse = {
  summary:
    '`findDuplicateInvariants` groups identical definitions (filePath plus required and forbidden substrings), so a definition pinned by several entries is evaluated once and reported against all its owners; `verify:improvements` prints how many definitions and repeated checks that is instead of silently counting the same evidence many times. IMP-233 is marked superseded by IMP-231. The fold-in rule now has one canonical statement in `src/domain/improvements/README.md`; the master prompt and the generated-files doc summarise it instead of restating different versions. Rows 5 and 6 of `handoff-improvement-log-hygiene`; the plan file and its hold claim were removed when this landed.',
  userIntent:
    'A check that appears in seven entries is one definition, not seven proofs: nobody could see the repetition, and a fix to one copy could not be found. Three documents also described the same fold-in rule with different rules, and the one an agent reads first decides what it does.',
  restorePlaybook: [
    'A duplicate is defined by the tuple, not by the file path alone: two entries pinning different tokens in the same file are two definitions, and merging them would weaken both.',
    'The row also tried to serve the committed ledger text from the Diagnostics panel. Keep the formatter path: `audit-layers` forbids any `src/` module from importing the repository root, so a `?raw` import of `IMPROVEMENTS.md` is not available, and copying the ledger into `src/` would add a second copy of a generated file.',
    'Edit the fold-in rule in `src/domain/improvements/README.md` first, then the two summaries; a fourth full copy is a regression, not documentation.',
  ],
};
