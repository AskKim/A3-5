/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-559, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_559: ImprovementProse = {
  summary:
    '`src/components/HerdScreen.tsx` was 3,036 lines after IMP-557 lifted only its derivations, and the bulk of what was left was markup. Five regions moved verbatim into `src/components/herd/`: the full animal profile page (`AnimalProfileView.tsx`, 1,218 lines), the carrier finder strip (`HerdCarrierFilter.tsx`, 85), the bulk action bar (`HerdBulkActionBar.tsx`, 158), the herd list card (`HerdListCard.tsx`, 365) and the overlay stack (`HerdOverlays.tsx`, 645) holding the sample-data question, the animal editor, archived herds, the print preview, species migration, wool harvests and the E-Leg certificate lightbox. Each region wraps the same JSX in a fragment, so no element is added or removed; the screen keeps every hook, handler and piece of state and hands them down as bindings, so hook order, defaults, thresholds, sort stability, copy and formatting are untouched. The screen is 1,376 lines. A render harness drives the screen through 17 states — the default list, a search, the Doe/Archived/Withdrawal tabs, five sort orders, two carrier modes, one and two ticks, select-all, the single-animal profile and its open log form — and serialises `container.innerHTML` for each; a worktree pinned at `c3f572e6` and the new tree both produce 293,320 bytes of markup with SHA-256 `42aea950…` and a 304,495-byte JSON dump with SHA-256 `72799129…`, byte-identical under `cmp`. `crypto.randomUUID` is seeded with a counter and both runs ran on the same UTC day, so no path, timestamp or id was normalised. Three new suites (19 tests) cover the bulk bar, the carrier strip and the list card/profile/overlay panels through the screen.',
  userIntent:
    'Let someone change how the herd list looks, or how a modal behaves, without scrolling through three thousand lines of markup, and let each panel be tested on its own without mounting the whole screen.',
  restorePlaybook: [
    'The modules are presentation-only: every module takes bindings and renders them. Do not import React state, the workspace store or `HerdScreen` into them — the screen owns behaviour, the modules own markup.',
    'The screen keeps its full binding list in one `{...{ … }}` spread per module. When a prop is added to an interface, add the matching local to the screen; the spread is regenerated from the interface, so a silent rename shows up as a type error at the call site.',
    'The fragments are load-bearing: `AnimalProfileView`, `HerdListCard` and `HerdOverlays` wrap their region in `<>…</>`, which is why serialised `innerHTML` is unchanged. Replacing a fragment with a `div` would add a DOM node and change layout.',
    'The overlay module re-declares its lazy modal imports (`lazyNamedRoute` with the same tag strings) so the split chunks and their loading fallbacks stay the same; changing the tag text changes the Suspense fallback copy and the chunk names.',
    'Re-run the 17-state harness before touching any of these modules: it compares full `innerHTML`, so any reordering, added wrapper or changed class string fails loudly. Update the pinned pre-change tip in the prose only with a fresh byte count and hash.',
  ],
};
