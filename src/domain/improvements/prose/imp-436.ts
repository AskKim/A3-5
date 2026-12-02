/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-436, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_436: ImprovementProse = {
  summary:
    "`HerdScreen.tsx` loses 496 lines into `components/herd/`: the weight sparkline (`WeightTrendSvg`), the care/show-leg journal with its form and history (`HerdCareJournal`), the batch print preview with its three memos (`HerdBatchPrintPreview`), the E-Leg certificate lightbox (`HerdLegLightbox`) and the modal Suspense boundary (`HerdModalSuspenseBoundary`). Every hand-off keeps the identifiers the JSX already used, and the only body change is the batch preview's two identical inline `onClose` lambdas becoming the screen's single `onClose` prop with the same three resets. Two legacy invariants followed their code instead of dangling: IMP-035's `generateBatchPrintHtml` token now pins `herd/HerdBatchPrintPreview.tsx`, and IMP-283's health-reference gate pins `herd/HerdCareJournal.tsx`.",
  userIntent:
    'The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.',
  restorePlaybook: [
    "Keep `HerdCareJournal` presentational: the submit lock, log type and form state stay in the screen so the care/health/BCS/ultrasound branches share one source of truth.",
    "The animal page, the herd list card and the bulk-action bar stay where they are; each reads dozens of the screen's own states and splitting them would multiply the interface, not the readability.",
    "Batch printing must still clean up hydrated photos on close \u2014 the `onClose` prop carries the same three resets the two inline lambdas did.",
  ],
};
