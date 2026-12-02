/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Held sideways, the app keeps its buttons clear of the notch, taps stop
 * waiting for a double-tap that never comes, a keyboard no longer hides the field you are typing
 * in, and the installed app opens on the same dark plate it loads into.
 * PART 2 — FOR AI / DEVELOPERS: IMP-445, allocated from `claims/IMP-445.json` (claimToken below).
 *
 * Four follow-ups from IMP-440, all measured on the deployed build after the fact:
 *
 * 1. Landscape gutters. IMP-440 insetted top and bottom only, so rotated the notch moved to a side
 *    and content slid under it. `.safe-area-inline` pads left/right by `env(safe-area-inset-*)` on
 *    the content column and the bottom bar, and `.safe-area-header` adds the header's own 0.75rem /
 *    1.5rem gutters on top of the inset so its edge-to-edge background still spans the screen. Every
 *    env() resolves to 0 in portrait and on any platform without a notch.
 * 2. `touch-action: manipulation` on tap targets, touch devices only (`@media (hover: none)`). It
 *    drops the double-tap zoom without touching pan or pinch, and the pedigree canvas keeps its own
 *    `touch-action` because a class beats the element selector on specificity.
 * 3. Keyboard over sheets. Safari ignores `interactive-widget=resizes-content`, so
 *    `useKeyboardInset` publishes `window.visualViewport`'s covered height as `--kb-inset` on `<html>`
 *    (floored at 24px so toolbar jitter cannot resize anything) and `.kb-sheet-88` / `.kb-sheet-92` /
 *    `.kb-overlay` subtract it. With no keyboard the variable is 0, so the sheet is exactly the
 *    `88dvh` / `92dvh` sheet it was.
 * 4. iOS launch plates. Nine solid `#141814` PNGs at the portrait pixel sizes of the supported
 *    iPhones, wired with `apple-touch-startup-image` media queries, and excluded from Workbox's
 *    precache (`splash/**`) because the app never fetches them. ~110 KiB on disk, none of it in the
 *    install budget.
 *
 * `index.html` and `src/App.tsx` are hash-locked, so this change re-pins both through
 * `scripts/relock-boot.ts --write`. IMP-444 was claimed by a concurrent chat between the claim and
 * the push, so this entry moved to the next free id.
 */
import type { ImprovementEntry } from '../types';

export const IMP_445: ImprovementEntry = {
  id: 'IMP-445',
  claimToken: 'db528280-9359-4f2c-ab50-15af0991c21a',
  title: 'Landscape, Tap Delay, Keyboards And The Launch Flash',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'index.html',
    'src/App.tsx',
    'src/index.css',
    'src/hooks/useKeyboardInset.ts',
    'src/hooks/__tests__/useKeyboardInset.test.ts',
    'src/components/CalendarIntegrationModals.tsx',
    'src/components/FeedLedgerScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'vite.config.ts',
    'public/splash/320x568@2x.png',
    'public/splash/375x667@2x.png',
    'public/splash/375x812@3x.png',
    'public/splash/390x844@3x.png',
    'public/splash/393x852@3x.png',
    'public/splash/414x896@2x.png',
    'public/splash/414x896@3x.png',
    'public/splash/428x926@3x.png',
    'public/splash/430x932@3x.png',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/entries/imp-445.ts',
    'src/domain/improvements/prose/imp-445.ts',
    'src/domain/improvements/claims/IMP-445.json',
    'CHANGELOG.md',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        'safe-area-inset-left, 0px',
        'touch-action: manipulation',
        '--kb-inset, 0px',
      ],
      rationale:
        'The landscape gutters, the double-tap fix and the keyboard arithmetic live only here; nothing in the components repeats them, so removing one silently regresses a phone behaviour.',
    },
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: ['safe-area-header', 'safe-area-inline', 'useKeyboardInset'],
      rationale:
        'The utilities are inert until the shell applies them — header, content column, bottom bar — and the variable they read is published by the hook mounted beside them.',
    },
    {
      filePath: 'index.html',
      requiredSubstrings: [
        'apple-touch-startup-image',
        '/splash/390x844@3x.png',
        'viewport-fit=cover',
      ],
      rationale:
        'A launch plate that is not linked is dead weight, and `viewport-fit=cover` is what makes every `env(safe-area-inset-*)` in the stylesheet resolve to anything on iOS.',
    },
    {
      filePath: 'src/hooks/useKeyboardInset.ts',
      requiredSubstrings: ['keyboardInsetFor', 'visualViewport', "removeProperty('--kb-inset')"],
      rationale:
        'The measurement, the source it reads and the cleanup are the three parts a refactor could drop while leaving sheets that look right until a keyboard opens or the shell unmounts.',
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ["'splash/**'"],
      rationale:
        'The launch plates are fetched by iOS, never by the app; precaching nine of them would spend the install budget on files the service worker has nothing to serve from.',
    },
  ],
};
