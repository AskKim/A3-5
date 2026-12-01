/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-190, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_190: ImprovementProse = {
  summary: '`prompts/preflight/uni/run/core-hygiene.md` is now the only copy. Track B holds emails, phones and real addresses (including real city/state references), contributor names, other PII and secrets, plus local absolute paths and machine names, together with the declared-identity exemption and the synthetic placeholders that are safe — and says on its face that preflight points here rather than copying it. The attribution audit, the release hygiene bullet, the human review and the launcher preamble with its clean template each replaced their enumerated rule with one pointer line, so the rule text exists once. Invariants on those files require the pointer and forbid the old wording, which is what catches a copy being reintroduced later.',
  userIntent: 'The hygiene rules were copied into four separate prompts, so one policy change took four passes across five files and every pass could miss a copy — and a preflight step read on its own never saw a rule that had been added to `prompts/preflight/uni/run/core-hygiene.md` rather than to itself.',
  restorePlaybook: [
    'If a preflight step needs a hygiene rule, add it to `prompts/preflight/uni/run/core-hygiene.md` Track B and leave the step pointing at the file. Reintroducing an enumerated list is the regression this entry exists to prevent.',
    'The pointer is one line on purpose: a summary of the categories is fine, a copy of the rules is not.',
    '`preflight:lint` compares `pf-launcher-uni.md` and `templates/pf-launcher-uni-clean.md`; edit both preambles together or the reset path wins.',
  ],
};
