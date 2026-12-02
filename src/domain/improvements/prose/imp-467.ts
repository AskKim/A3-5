/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-467, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_467: ImprovementProse = {
  summary:
    'Makes the improvement ledger greppable and shorter without losing a single anchor. Every contract-shaped entry now renders an `Id: IMP-NNN` line under its dated heading, the 121 pinned legacy blocks render as heading plus Why/Changed/Status instead of a per-entry release badge, summary, tracked-file list, invariant checklist and restoration playbook, and the stale "Release Milestone Classification" section is gone. `commitSha` is deleted from `ImprovementEntry`. The ledger is 2,794 lines with all 453 ids present exactly once (332 contract entries, 121 legacy headings), down from ~5,400.',
  userIntent:
    'The log had become the place decisions went to disappear: a third of its lines were invariant checklists duplicating the registry, no contract heading carried the id so `grep IMP-450` found nothing, and a milestone section still called Alpha 3 active while dozens of entries say post-alpha.3. The ledger keeps decisions; the registry and the recovery bundle keep the checklists.',
  restorePlaybook: [
    'Keep `Id:` optional in the contract but always emitted by `formatImprovementsMarkdown`: `evaluateLedgerContract` validates its shape when present, so an entry written by hand can still fail loudly instead of silently losing its id.',
    'Never reintroduce a per-entry checklist or playbook into the ledger. `pushInvariantLines` is gone on purpose; the JSON recovery bundle and the registry carry those, and a ledger that repeats them grows by every invariant that ever lands.',
    'Do not re-add `commitSha`. The field was never set by any entry (0 of 453), and `Changed:` now lists paths only; `formatChangedPaths` is the single place that decides how a path is written.',
  ],
};
