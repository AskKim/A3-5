/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-435, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_435: ImprovementProse = {
  summary:
    "`SpeciesDashboardScreen.tsx` loses 644 lines: the summary-grid pulse strip (four metrics, the hide control, both rows of route cards) becomes `speciesDashboard/SpeciesPulseStrip.tsx`; the \"Needs Attention Animals\" and over-capacity notices become `speciesDashboard/SpeciesAttentionAlerts.tsx`; the E-Leg certificate lightbox becomes `speciesDashboard/CertificateLightbox.tsx`, still driven by the screen's accessible-dialog ref so focus trapping and Escape are unchanged. Each component takes the values and callbacks the markup already read, under the identifiers it already used, so the JSX moved verbatim and no prop, id, class or route gate changed. The screen keeps the reorderable block board, the show editor and the print preview: they close over dozens of local states, and lifting them means designing a context rather than moving code.",
  userIntent:
    'The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.',
  restorePlaybook: [
    "Keep `SpeciesPulseStrip` receiving `onNavigate` and the summary values rather than reading the store: it is a presentational strip, and a store hook there re-couples the screen to storage.",
    "Keep `CertificateLightbox` taking the accessible-dialog ref: focus trapping, Escape and backdrop close live in that hook, not in the component.",
    "The reorder board and the show editor stay in the screen on purpose; a 40-prop interface would be worse than the file.",
  ],
};
