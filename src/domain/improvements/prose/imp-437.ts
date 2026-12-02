/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-437, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_437: ImprovementProse = {
  summary:
    "Three screens in the same 3k range each lose their most self-contained section instead of being rewritten: `DevelopmentScreen.tsx` moves its destructive-reset lab (arming flag, four phrase fields, both busy locks and five handlers still arrive as props) into `development/DestructiveResetLab.tsx`; `ImportExportHubScreen.tsx` moves hub section 03 into `importExport/ExportersSection.tsx`, taking `getExporterCategoryIcon` with the grid that calls it and leaving every id, class and handler body untouched; `EconomicsLedgerScreen.tsx` moves its three draft types and eight pure record/form helpers into `economics/ledgerDrafts.ts`. IMP-396's exporter-label invariant now pins the new section, because that is where the registry name reaches the button.",
  userIntent:
    'The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.',
  restorePlaybook: [
    "`DestructiveResetLab` is presentational on purpose: the arming flag and confirmation phrases stay in the screen, so the reset can only fire from one place.",
    "`ExportersSection` keeps the `hub-section-exporters` id and the `${baseId}-\u2026` ids; deep links and tests address those.",
    "`ledgerDrafts` holds pure conversions only \u2014 no React, no storage \u2014 which is why it can be tested without mounting the screen.",
  ],
};
