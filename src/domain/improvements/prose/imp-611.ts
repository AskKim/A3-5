/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-611, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_611: ImprovementProse = {
  summary:
    '`src/components/PrintPreviewModal.tsx` was 1,936 lines: the title row with its zoom and export actions, three option bars (pedigree styling, binder, batch print), the notice rows, the blocked-print banner and the sandboxed iframe stage, all written inline around the modal\'s own printing state. Seven modules now live in `src/components/print-preview/`: `PedigreeStylePanel.tsx` 375 (format switch, orientation, colour/border/layout presets, the quick-style row, genotype and weight switches, breeder logo upload and removal), `PreviewToolbar.tsx` 303 (title, close, the two per-export toggles, zoom out/reset/in, share, download, PDF, copy summary, e-mail and print), `BatchPrintPanel.tsx` 281 (layout picker, paper mode, cut lines, genotypes, weights, photos, QR codes and the breeder footer), `BinderOptionsPanel.tsx` 204, `PreviewNotices.tsx` 176 (extra toolbar content, the genetics reminder, the file-action error and the blocked-print banner), `printPreviewTypes.tsx` 95 (the props interface moved verbatim, `PrintPreviewController`, the flat `PrintPreviewBindings` and the file-action types) and `PreviewStage.tsx` 68 (the scrolling viewport, sizer and sandboxed iframe). Each panel takes a `Pick<PrintPreviewBindings, ...>` slice and receives `{...props} {...controller}`, where `controller` is one typed object built from the modal\'s own hooks, handlers and refs; the modal keeps every hook, handler, ref, lock, the print-stage builder and the two exported file-action helpers, and is now 779 lines. Over 13 states — minimal, both per-export toggles, a landscape pedigree bar, a shareable-card bar with a logo, the binder bar, a photo-card batch bar, a full binder-sheet batch bar with hydrating photos, a notice row, extra toolbar content, zoom in, zoom out, the blocked-print banner and a failed download — the dump is byte-identical to a worktree pinned at the pre-split tip daf9dd65: 169,120 B of JSON, SHA-256 `5370d971c3eaa4cf68ddc0d56261ac632d80a0fda7cf67080dc33258b673afd2`, with `crypto.randomUUID` seeded from a counter and the clock frozen at 2026-12-03T12:00:00Z. No process-global normalisation was needed: React `useId` values matched between the two trees. No default, threshold, ordering, rounding, copy string or log text changed.',
  userIntent:
    'The decomposition row listed PrintPreviewModal as a 1,936-line component that every printable export passes through, and it was already delimited by comment-headed regions: toolbar, three option bars, notices and the stage. Splitting at those seams gives the modal the console/hub/judge shape without touching a handler, so the equivalence dump could be compared byte for byte instead of reviewed by eye.',
  restorePlaybook: [
    'The panels take a `Pick<PrintPreviewBindings, ...>` slice; `PrintPreviewBindings` is `PrintPreviewModalProps & PrintPreviewController`, so a panel can read both the route props and the modal\'s handlers without importing the modal back (which would be a cycle).',
    '`<Panel {...props} {...controller} />` is deliberate: the controller is spread last, so a resolved default such as `pedigreeDocMode = \'formal_certificate\'` or `binderArchivedCount = 0` reaches the panel as the value the original destructuring produced, not as `undefined`.',
    '`printPreviewTypes.tsx` owns the props interface and the controller contract; add a field there before a panel may read it, so the panel cannot quietly grow a second source of truth.',
    'The modal keeps `formatPrintPreviewFileError` and `runPrintPreviewFileAction` exported: `src/components/__tests__/printPreviewFileActions.test.ts` imports both from `../PrintPreviewModal`.',
    'The equivalence harness lives outside the repo: build it from `src/components/__tests__/printPreview.render.test.tsx` (no heavy mocks are needed), render each panel state, seed `crypto.randomUUID` from a counter, freeze the clock with `vi.setSystemTime`, then run it in a worktree at the pre-change tip and on the new tree and `cmp` the dumps.',
  ],
};
