/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-438, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_438: ImprovementProse = {
  summary:
    "The three domain modules every screen imports each lose a cohesive group, re-exported from the original path so no call site moved: `models.ts` sends the client, waitlist and reservation records with their normalisers to `models/clientRecords.ts`; `reportGenerators.ts` sends the report types to `reportGenerators/reportTypes.ts` and the CSV/printable serialisers to `reportGenerators/exportFormats.ts`; `syncAndExports.ts` sends the thermal cage card and PDF-ready snapshot builders to `syncAndExports/thermalCageCard.ts`. Two legacy invariants followed their code: IMP-021's cleared/lineage disclosure tokens and IMP-036's QR deep-link and SVG tokens now pin `thermalCageCard.ts`, with their rationale keys renamed so the ledger keeps explaining them.",
  userIntent:
    'The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.',
  restorePlaybook: [
    "Every moved symbol is re-exported from its original module: an import that suddenly needs the new path is a broken seam, not a tidy-up.",
    "A moved group must not import the module it came from \u2014 that is why report types moved before the serialisers that need them.",
    "The per-report builders stayed in `reportGenerators.ts`; they share a private context and helper set, so moving them is a refactor rather than a move.",
  ],
};
