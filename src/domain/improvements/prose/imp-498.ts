/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-498, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_498: ImprovementProse = {
  summary:
    'A full documentation audit ran the repo\'s own gates and then read every README and every page under docs/ against the specification the code already defines: `verify-dual-audience.ts` requires a plain-English half before a technical half in every source module, and all 1,326 modules already complied. The pages did not: none of the 21 internal pages carried that pair, the documentation index omitted five real pages (THREAT_MODEL, HUMAN_ACK and three agent reference pages) and eight README programs, `code-spaghetti-audit.md` linked `app/pedigreeAppConfig.ts` after `34098012` deleted it, `AGENT_READING_MAP.md` repeated a corrupted fragment of its budget paragraph and quoted a stale 83.6% where the measured value is 84.8%, and `docs/agent/README.md` never listed SILENT_CATCH_REASONS.md. `scripts/audit-docs.ts` now has a sixth read-only check over the pages under docs/ (generated HUMAN_ACK, the portable FULL_SWEEP_SKILL mirror, archive and plans excluded) and its index check covers those pages, so the omissions cannot return. Every page gained `PART 1 — FOR HUMANS` then `PART 2 — FOR AI / DEVELOPERS`; existing technical bodies were not rewritten. Folder READMEs were deliberately left unlabelled because each already opens with plain-English prose and `verify:readmes` owns their coverage — the reasoning is recorded in `docs/documentation-audit.md` §4.',
  userIntent:
    'A reader who does not know this codebase should be able to stop after the first section of any internal page and still understand what it is for, and an agent landing new work should get a red build instead of silently adding another single-audience page or another unindexed one.',
  restorePlaybook: [
    'Keep the dual-audience check reading `docs/` pages only: READMEs are maps whose first paragraph is already plain English, and relabelling 35 of them would duplicate structure without adding meaning.',
    'Keep `docs/HUMAN_ACK.md` out of the audience check — it is rendered by `human-ack.mjs --render` and a hand edit is drift. `docs/FULL_SWEEP_SKILL.md` is published verbatim as the account skill, so repository-only headings must not be added there.',
    'Do not move the machine-read lines in `docs/contracts/store-contract.md`: `verify:contract` matches `## Changelog`, `- Keys: <n>` and `- SHA-256: <hash>` exactly, so orientation text goes above them.',
    'When a docs page is added, add it to `docs/README.md` in the same change: the widened index check fails otherwise, which is the point.',
    'Re-measure the budgets quoted in `docs/agent/AGENT_READING_MAP.md` rather than copying the old number; `AGENTS.md` is 37,201 B of a 40,960 B ceiling on 2026-12-02.',
  ],
};
