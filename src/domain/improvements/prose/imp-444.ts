/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-444, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_444: ImprovementProse = {
  summary:
    'The four loose ends IMP-440 reported were closed together. Landscape gutters: IMP-440 insetted the top and the bottom only, so a rotated phone moved the notch to a side edge and left the header, the content column and the bottom bar underneath it; they now take `env(safe-area-inset-left/right)` through `.safe-area-inline` and `.safe-area-header`, which add the shell\'s own gutters on top so the header keeps its edge-to-edge background, and all of it resolves to 0 in portrait and off iOS. Tap delay: `touch-action: manipulation` now applies to links, buttons, labels and ARIA button/tab/option roles under `@media (hover: none)`, dropping the double-tap zoom without touching pan or pinch, and leaving the pedigree pinch canvas alone because its own touch-action class wins on specificity. Keyboard over sheets: Safari ignores `interactive-widget=resizes-content`, so `useKeyboardInset` measures `window.visualViewport` against `window.innerHeight`, publishes the covered height as `--kb-inset` on `<html>` with a 24px floor so toolbar jitter cannot resize a sheet, and the three form-bearing sheets (`88dvh` calendar sync, `92dvh` feed batch, `92dvh` show editor) and their overlays subtract it; with no keyboard the variable is 0 and they are pixel-identical to before. Launch flash: nine solid `#141814` plates at the portrait pixel sizes of every supported iPhone are wired with `apple-touch-startup-image` media queries and excluded from Workbox precache through `splash/**`, so the install budget is unchanged while the installed app opens on the colour it loads into. Both edited entry files are hash-locked, so `relock-boot --write` re-pins them in the same commit. Verified after deploying: at 844×390 the header, column and bar carry the inset padding and nothing interactive sits under the simulated notch; every tab button and link computes `touch-action: manipulation`; forcing `--kb-inset` shrinks the sheet and keeps a focused field inside the visible band; and all nine plates answer 200.',
  userIntent:
    'After the mobile ergonomics pass landed, the owner asked for every follow-up it reported to be finished in one go — one commit, one deploy, proven on the deployed build rather than in the source — including the launch plates, with the explicit instruction not to treat them as "needs design assets".',
  restorePlaybook: [
    'Landscape gutters are three classes in `src/index.css` applied in `src/App.tsx`; removing `.safe-area-inline` from the content column is enough to bring the old behaviour back, and `viewport-fit=cover` in `index.html` must stay or the whole inset layer returns 0.',
    'The keyboard inset is one hook plus three class swaps. If a new sheet can hold a text field, give it `.kb-sheet-88` / `.kb-sheet-92` and its overlay `.kb-overlay` instead of a `max-h-[Ndvh]` utility; a sheet left on the old utility will still hide a focused field on Safari.',
    '`splash/**` must stay in `globIgnores`: deleting it quietly adds ~110 KiB of never-fetched PNGs to every install, which the precache budget will then report as a regression rather than as the mistake it is.',
    'The plates are solid-colour PNGs generated with a throwaway script; to change the colour, regenerate them at `#141814` (or the new theme colour) at the same nine sizes and keep the media queries in step with the sizes actually shipped.',
    'Any edit to `src/App.tsx` or `index.html` fails the boot-entry gate until `npx tsx scripts/relock-boot.ts --write` re-pins the SHA-256 in `src/domain/improvementRegistry.ts` and the inventory lines with it.',
  ],
};
