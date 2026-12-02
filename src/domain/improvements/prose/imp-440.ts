/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-440, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_440: ImprovementProse = {
  summary:
    "Three phone-only faults were reproduced on the live build before any code moved, each one measured rather than guessed. First, every form control rendered at 12px — Herd 21 fields, Import/Export Hub 11, Reports 6, none of which sets its own size — which is below the 16px line where iOS auto-zooms a page on focus and leaves it zoomed after the keyboard closes, so a keeper filling in a form was working on a doubled layout. Second, the shell used no `env(safe-area-inset-*)` at all while the manifest is `display: standalone`, the viewport meta had no `viewport-fit=cover` and `index.html` requested a translucent status bar, so the installed app drew its header under the clock and notch and its fixed bottom bar under the home-indicator strip. Third, `min-h-screen` made the page taller than Safari's visible area, and nothing stopped a pull-to-refresh drag from reloading the workspace mid-form. The fixes stay small: one touch-width CSS floor on the controls (the alternative was editing ~630 field tags), four safe-area utilities applied to the header, the bottom bar and the content wrapper, `min-h-dvh` for the shell and its two full-screen states, `overscroll-behavior-y: contain`, and `interactive-widget=resizes-content` on the viewport meta as the keyboard hint. Because `src/App.tsx` and `index.html` are SHA-256 locked, `scripts/relock-boot.ts --write` re-pins both in the same commit, and IMP-440's invariants pin the floor, the utilities, the viewport attributes and the lock itself.",
  userIntent:
    'After the owner confirmed the bottom-bar label fix on both his phone and the built-in browser, he asked what else the mobile handling was getting wrong, then told me to patch every finding in one pass, self-solve what I could, and then look for anything further in the same area.',
  restorePlaybook: [
    'To undo the zoom floor only, delete the `@media (max-width: 767px)` rule in `src/index.css`; the fields fall back to the 12–14px they inherit. Do not instead set sizes on individual tags — that is the drift the single rule exists to prevent.',
    'To undo the insets, remove `safe-area-top` from the header, `safe-area-nav safe-area-bottom` from the bottom bar and `safe-area-content` from the shell wrapper, and remove `viewport-fit=cover` from the viewport meta in the same change; leaving the meta behind would put the page under the notch with no compensation.',
    'Any edit to `src/App.tsx` or `index.html` fails the boot-entry gate until `npx tsx scripts/relock-boot.ts --write` re-pins the SHA-256 and the new hash lands with the change; that is the guard working, not a broken build.',
    'If a tall modal is still covered by the keyboard, the fix belongs in that modal (`max-height` in `dvh`, or a `visualViewport` inset) rather than in this entry: IMP-440 covers the shell and the controls, not every sheet.',
  ],
};
