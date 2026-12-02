/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-491, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_491: ImprovementProse = {
  summary:
    'The keyboard inset reached three sheets out of twenty-nine fixed overlays: `FeedLedgerScreen`, `CalendarIntegrationModals` and `SpeciesDashboardScreen` carried `kb-sheet-*`/`kb-overlay`, and every other modal — the animal editor, the print preview, the ledger forms, the lightboxes — kept a bare `max-h-[90vh]` and `p-4`, so on an iPhone the keyboard covered the field the keeper had just tapped. All twenty-nine now wear the same two classes. `kb-overlay` is a scrim that keeps clear of the notch on all four sides (`max(0.5rem, env(safe-area-inset-*))`), reserves the keyboard at the bottom, scrolls when the sheet is taller than what is left, and top-aligns the sheet while `html[data-kb-open]` is set, which `useKeyboardInset` now writes beside `--kb-inset`. The sheet caps subtract the inset but never more than `45dvh`, because a 736×414 landscape phone with a 300px keyboard left an 81px sheet — too short for a label and a field — where the clamped cap gives about 195px and the overlay can scroll it clear. Two smaller gaps close with it: `scroll-padding` on `html` so a skip link or `scrollIntoView` target does not hide under the sticky header or behind the fixed bar, and a phone-only 44px `min-height` for buttons, role-buttons, summaries and classed links — `[class]` out-specifies the `min-h-[34px]` those tags carry, the same trick the 16px field floor uses — which fixes the 40×38 chips and the 65×24 wordmark without restating 44px in ~550 places. `index.html` gains a landscape and an iPad launch plate for every device it already covered (17 new solid PNGs, ~180 KiB, still outside the precache), and the two `theme-color` metas are now media-scoped so the chrome is right before script, with `syncThemeColorMeta` collapsing them to the app’s own light/dark choice at runtime. The update notice was never silent at the source level — `initPwaUpdater` passes `onNeedRefresh` and `App` renders both the notify and the auto banner — but a dismissal was permanent, so a keeper who tapped "Later" never heard about that waiting worker again; `rearmDismissedUpdateNotice` brings it back after six hours on the next focus.',
  userIntent:
    'The audit was run on the deployed build precisely because the previous pass had only proved the three sheets it had touched. A keeper on a phone does not care which component a modal lives in: the animal editor and the print preview are the two longest forms in the app, and both were left with the pre-keyboard behaviour. The 44px floor and the landscape plates are the same argument at a smaller size — the fixes that already existed stopped at the edge of the files that had been rewritten. Nothing here is a new feature: every class preserves its old value while the keyboard is closed, which is why the change could be applied across twenty-nine files in one pass and proved by measurement rather than by inspection.',
  restorePlaybook: [
    'A new overlay uses `kb-overlay` on the scrim and one `kb-sheet-<cap>` (or `kb-h-92`) on the panel — never `p-*` plus `max-h-[NNdvh]`. A sheet that adds its own `max-height` after the class will win and silently lose the keyboard handling.',
    '`--kb-inset` is only meaningful with `data-kb-open`: the cap uses the inset number, but the top-alignment and the scrolling need the attribute, and a test that sets one without the other measures the wrong layout.',
    'The 45dvh clamp is a deliberate floor, not a leftover. Removing it restores the 81px sheet on a landscape phone; raising it makes the sheet taller than the visible band, so keep the overlay’s full-height bottom padding and its `overflow-y: auto` with it.',
    'The splash plates are solid `#141814` and generated, not designed: a device without a plate for its orientation gets a blank window, not a fallback, so a new iPhone or iPad size needs both orientations before it needs anything prettier.',
    'Theme colour has two sources on purpose: the media-scoped metas in `index.html` paint the first frame, `syncThemeColorMeta` pins the keeper’s own choice afterwards. Leaving both metas in place after boot is what made a light status bar sit above a dark app.',
  ],
};
