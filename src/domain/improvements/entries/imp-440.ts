/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: On a phone the app no longer zooms itself when you tap a field, no longer
 * hides the header under the clock or the tab labels under the home swipe, and no longer reloads
 * when you pull down mid-form.
 * PART 2 — FOR AI / DEVELOPERS: IMP-440, allocated from `claims/IMP-440.json` (claimToken below).
 *
 * Two defects were measured on the live build at 390 × 844 before anything changed: every form
 * control rendered at 12px (Herd 21 fields, Import/Export 11, Reports 6 — none of them sets its own
 * size, they inherit `text-xs` from the cards around them), which is under the 16px line where iOS
 * auto-zooms on focus and stays zoomed after the keyboard closes; and the shell had no
 * `env(safe-area-inset-*)` anywhere while the manifest is `display: standalone`, the viewport meta
 * carried no `viewport-fit=cover` and `index.html` asked for a translucent status bar — so the
 * installed app drew under the notch and the fixed 56px bottom bar sat in the home-indicator strip.
 *
 * The floor is one CSS rule at touch widths (not 630 tag edits), the insets are four utilities the
 * shell classes onto the header, the bottom bar and the content, `min-h-dvh` replaces `min-h-screen`
 * so Safari's URL bar cannot leave the page taller than the visible area, and
 * `overscroll-behavior-y: contain` stops a pull-to-refresh drag reloading the workspace.
 * `interactive-widget=resizes-content` asks the browser to resize the layout viewport for the
 * keyboard; Safari ignores it today, which is why it is a hint and not the mechanism.
 *
 * Both entry files are hash-locked (`BOOT_ENTRY_LOCK_CHECKSUMS`), so `scripts/relock-boot.ts
 * --write` re-pins `src/App.tsx` and `index.html` in this same commit; the invariants below keep the
 * three changes from being quietly dropped later.
 */
import type { ImprovementEntry } from '../types';

export const IMP_440: ImprovementEntry = {
  id: 'IMP-440',
  claimToken: '35f749bf-007b-4d65-8c84-a5488e3fa7a4',
  title: 'The Phone Stops Zooming, Sinking And Reloading Itself',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'index.html',
    'src/App.tsx',
    'src/index.css',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/entries/imp-440.ts',
    'src/domain/improvements/prose/imp-440.ts',
    'src/domain/improvements/claims/IMP-440.json',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        'max(16px, 1em)',
        'env(safe-area-inset-bottom, 0px)',
        'overscroll-behavior-y: contain',
      ],
      rationale:
        'The zoom floor, the inset arithmetic and the pull-to-refresh guard are all one-liners in this file: delete any of them and the phone regresses silently, because nothing else in the app repeats them.',
    },
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: ['safe-area-top', 'safe-area-nav', 'safe-area-content', 'min-h-dvh'],
      forbiddenSubstrings: ['min-h-screen'],
      rationale:
        'The classes are only useful where the shell applies them — header, bottom bar, content wrapper — and `min-h-screen` is the 100vh form that is taller than the visible area on Safari.',
    },
    {
      filePath: 'index.html',
      requiredSubstrings: ['viewport-fit=cover', 'interactive-widget=resizes-content'],
      rationale:
        'Without `viewport-fit=cover` every `env(safe-area-inset-*)` resolves to 0 and the whole inset layer becomes dead CSS; the keyboard hint belongs beside it in the same meta tag.',
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['export const BOOT_ENTRY_LOCK_CHECKSUMS', "'src/App.tsx'", "'index.html'"],
      rationale:
        'The two edited entry files must stay pinned by their new hashes: the lock is what makes an accidental shell edit show up as a red gate instead of a background change.',
    },
  ],
};
