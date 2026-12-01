/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-341, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_341: ImprovementProse = {
  summary: 'Excludes bookkeeping before any overlap is computed — `IGNORED_OVERLAP_PATHS` pins the manifests and renders (`AGENTS.md`, `GEMINI.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `package.json`, `package-lock.json`, `docs/handoff-state.json`) and `isIgnoredOverlapPath` also drops `src/domain/improvements/registry-part-*`, `entries/index.ts`, `entries/README.md`, the folder README and `claims/`. `sharedWorkingFiles` returns what is left and the audit requires `minSharedFiles: 2` of them before the unchanged 0.5 ratio applies. Measured on the 60 entries dated 2026-11-30: fold-in notes fall from 12 to 8, the bookkeeping pair IMP-276 ~ IMP-185 disappears, and the store-split, admin/hide-list, facade, diagnostics-retention, sync-retention and store-close-out clusters stay flagged.',
  userIntent: 'An audit of the day the granularity floor landed showed the advisory naming pairs that had nothing to do with each other: IMP-276 (suggestions-backlog protection) "shares 50% of its files" with IMP-185 (the chat status line). They share no work at all — the overlap was the registry part both were written into plus `IMPROVEMENTS.md`. The advice was measuring bookkeeping, and every legacy entry carries that same bookkeeping.',
  restorePlaybook: [
    'Keep the ignored-path list about bookkeeping only: if a real source path is added there, every series built on that path stops being detected.',
    'Re-measure before moving the threshold: the 0.5 floor was kept because the real clusters sit at 0.50–0.67 of working files while the bookkeeping-only pairs sit at 0, and lowering it to 0.4 was measured too — 13 fold-in notes instead of 8, on unrelated older entries.',
    'Keep `minSharedFiles` at 2 or higher; a single shared file is an import, not a series.',
  ],
};
