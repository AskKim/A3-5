/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fold-in advice was counting each entry's own bookkeeping as shared work, so
 * two unrelated entries scored 50% just by both listing their registry part and the ledger. The ratio
 * now looks only at working files and needs two of them, so today's twelve fold-in notes become eight,
 * and the pair that started this — two entries sharing nothing but a registry part — is gone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-338. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file. Advisory only: `auditGranularity` still never changes
 * the verifier's exit status.
 */

import type { ImprovementEntry } from '../types';

export const IMP_338: ImprovementEntry = {
  id: 'IMP-338',
  claimToken: 'a4fbc71c-06e7-48e0-8770-0fbb5be9cae3',
  title: 'Granularity Advice Compares Working Files, Not Ledger Bookkeeping',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  userIntent:
    'An audit of the day the granularity floor landed showed the advisory naming pairs that had nothing to do with each other: IMP-276 (suggestions-backlog protection) "shares 50% of its files" with IMP-185 (the chat status line). They share no work at all — the overlap was the registry part both were written into plus `IMPROVEMENTS.md`. The advice was measuring bookkeeping, and every legacy entry carries that same bookkeeping.',
  summary:
    'Excludes bookkeeping before any overlap is computed — `IGNORED_OVERLAP_PATHS` pins the manifests and renders (`AGENTS.md`, `GEMINI.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `package.json`, `package-lock.json`, `docs/handoff-state.json`) and `isIgnoredOverlapPath` also drops `src/domain/improvements/registry-part-*`, `entries/index.ts`, `entries/README.md`, the folder README and `claims/`. `sharedWorkingFiles` returns what is left and the audit requires `minSharedFiles: 2` of them before the unchanged 0.5 ratio applies. Measured on the 60 entries dated 2026-11-30: fold-in notes fall from 12 to 8, the bookkeeping pair IMP-276 ~ IMP-185 disappears, and the store-split, admin/hide-list, facade, diagnostics-retention, sync-retention and store-close-out clusters stay flagged.',
  files: [
    'src/domain/improvements/granularity.ts',
    'src/domain/__tests__/granularity.test.ts',
    'src/domain/improvements/README.md',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/granularity.ts',
      requiredSubstrings: [
        'IGNORED_OVERLAP_PATHS',
        'isIgnoredOverlapPath',
        'sharedWorkingFiles',
        'minSharedFiles',
        'overlapThreshold: 0.5',
      ],
      rationale:
        'All five pieces are the fix: drop bookkeeping, keep working files, require two of them, and keep the half-the-work ratio. Removing any one brings back the false alarms this entry measured.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['working-file overlap', 'never fails a gate'],
      rationale:
        'The folder README is where a chat reads what the advisory measures; it has to say that bookkeeping is excluded and that the advice is still not a gate.',
    },
  ],
  restorePlaybook: [
    'Keep the ignored-path list about bookkeeping only: if a real source path is added there, every series built on that path stops being detected.',
    'Re-measure before moving the threshold: the 0.5 floor was kept because the real clusters sit at 0.50–0.67 of working files while the bookkeeping-only pairs sit at 0, and lowering it to 0.4 was measured too — 13 fold-in notes instead of 8, on unrelated older entries.',
    'Keep `minSharedFiles` at 2 or higher; a single shared file is an import, not a series.',
  ],
  rejected:
    'Scoring by containment (`shared / smaller file list`): it held the store-split pair IMP-278 ~ IMP-270 at 0.60, but on 2026-11-30 it also flagged 22 pairs, including old entries with no shared outcome (IMP-283 ~ IMP-074 at 0.67, where IMP-074 is nine days older). Jaccard over working files at 0.5 keeps the clusters this audit cares about with far less noise, so the simpler metric was kept.',
};
