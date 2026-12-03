/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-610, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_610: ImprovementProse = {
  summary:
    '`src/components/DiagnosticsAndSupportPanel.tsx` was 2,043 lines: the section header and its live-metrics strip, the storage-persistence truth card, the retention and verbose controls, the support-bundle export and send block, the filterable log viewer, the photo-footprint pruner, the self-service database health check, the connection-recovery card and the improvements recovery log, all written inline around the panel\'s own state. Nine cards now live in `src/components/diagnostics/` — `DiagnosticsMetricsCard.tsx` 159 (stored logs, errors/crashes, memory alerts, live JS heap), `DiagnosticsStorageCard.tsx` 211 (persistence lock and native-container truth), `DiagnosticsRetentionCard.tsx` 141, `DiagnosticsSupportExportCard.tsx` 410 (TXT/JSON/.ZIP exports, the heavy-bundle and quota cautions, share sheet, mailto and manual copy box), `DiagnosticsLogViewer.tsx` 310 (the three filters and the expandable rows), `DiagnosticsPhotoPrunerCard.tsx` 347, `DiagnosticsDatabaseHealthCard.tsx` 235, `DiagnosticsCacheRecoveryCard.tsx` 300 and `DiagnosticsImprovementsLogCard.tsx` 388 — plus `diagnosticsTypes.ts` 53 (the props interface and the log filter union) and `useDiagnosticsBindings.ts` 641 (every hook, handler, probe, lock and reset-phrase gate, returning 115 typed bindings). Each card takes a `Pick<DiagnosticsBindings, ...>` slice; the panel keeps the section frame and the group guards and is 201 lines. Over eight states — the default panel, the log viewer opened, a three-day retention window, the error and memory filters, maintenance-only, logs-only collapsed and logs-only expanded — the dump is byte-identical to a worktree pinned at the pre-split tip daf9dd65: 126,324 B of JSON, SHA-256 `b1f5fcf0b1770f60b654f152e1c1359b80ed4385ec4be9703dd7aeab43f88682`. The panel issues no ids of its own and reads no clock (its timestamps come from the log entries), so the seeded `crypto.randomUUID` counter stayed at zero and the frozen clock changed nothing; React `useId` values matched, so no process-global normalisation was needed. No default, threshold, ordering, rounding, copy string or log text changed.',
  userIntent:
    'The decomposition row listed the diagnostics panel as the last 2,000-line surface outside the screens, and it was already delimited by comment-headed regions: metrics, storage truth, retention, export, log viewer, pruner, health, recovery and the improvements log. Cutting at those seams gives it the console/hub/judge shape while leaving every handler and gate in one hook, so the dump could be compared byte for byte instead of reviewed by eye.',
  restorePlaybook: [
    'Each card takes a `Pick<DiagnosticsBindings, ...>` slice and is rendered with `<Card {...bindings} />`; the spread keeps the shell one line per group while the Pick still limits what the card may read.',
    '`DiagnosticsBindings` is `ReturnType<typeof useDiagnosticsBindings>`, so a new binding needs one `useState`/handler in the hook and nothing else.',
    '`diagnosticsTypes.ts` owns the props interface and the `LogFilterTab` union; the panel re-exports the props type so existing imports keep working.',
    'The section frame, the collapsible header and the three group guards stay in the panel: the cards never decide whether they are rendered.',
    'The equivalence harness lives outside the repo: build it from `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx` (its mocks, `renderPanel` and sample snapshot), drive the states above, then run it in a worktree at the pre-change tip and on the new tree and `cmp` the dumps.',
  ],
};
