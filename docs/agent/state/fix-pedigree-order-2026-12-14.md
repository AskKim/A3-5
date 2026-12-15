SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix — the pedigree tree first at phone width — 2026-12-14

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `fix/pedigree-phone-order`
**Base read:** `origin/main` at `61daf6203e7ae193d7e4ff607ace9a740f2d47d8`, fetched fresh on 2026-12-15
(`git fetch origin`, then `git rev-parse origin/main`).
**Fit fix:** `origin/fix/pedigree-phone-fit` at `c1f361c95b259f49514f79dcd9d23e0723254349` is **not**
on `origin/main` at this reading. It was merged into this branch so the screen shown here has the
readable 100% phone tree; the state page and tests it adds come with that commit.
**Keeper finding:** C11, `docs/agent/TAG_READINESS_2026-12-14.md` row C11 — the tree sits below the
banner, the picker, the inbreeding line, six chips and two buttons.

## PART 1 — FOR HUMANS

The pedigree tree is now the first block of the pedigree screen at phone width. What a keeper sees
above it is only the app frame that every screen shares: the header and the Species bar. The subject
picker, the inbreeding line (Wright COI), the Show Honors line, the five-to-eight-generation chips,
`Export .HTM / Print PDF`, `Blank Template` and any conflict or ARBA note all come after the tree.
No block was deleted, no block hid behind a new control, and no words moved or changed.

Measured on the built app at 390 × 844, in the sample herd, with the screen at scroll 0:

| Block (top to bottom) | Before (top, px) | After (top, px) |
| --- | --- | --- |
| App header | 0–56 | 0–56 |
| Species bar (`Species: Rabbit`) | 76–164 | 76–164 |
| Pedigree controls card | 184–492 | 912–1219 |
| Chart card (toolbar + hint + tree) | 508–1219 | 184–896 |
| Tree viewport itself | 746–1218 | 422–895 |
| Offspring strip | 1235–1295 | 1235–1295 |

So the chart card now starts **184 px** down the page and the tree viewport itself starts **422 px**
down (before: 508 px and 746 px). At 844 px tall the keeper opens the screen on the tree and sees
the subject box and an ancestor on the first screen without scrolling. The fixed bottom nav covers
the page from about 786 px down; the tree remains under it and scrolls into the rest of the screen.

Desktop is unchanged: at 1280 × 900 the controls card is at 156–304, the chart card at 320 and the
tree viewport at 401, the same order as before. The order was not changed there because the keeper
uses a wide screen and the controls are a short strip above a chart that already starts in view.

Screenshots in [`docs/screenshots/pedigree-phone-order-2026-12-14/`](../../screenshots/pedigree-phone-order-2026-12-14/):

- `390-before-open.png` — before, 390 px, first screen on arrival
- `390-after-open.png` — after, 390 px, first screen on arrival
- `390-after-full.png` — after, 390 px, whole page
- `1280-after-open.png` — after, 1280 px, first screen on arrival

## PART 2 — FOR AI / DEVELOPERS

### The change

`src/components/PedigreeScreen.tsx` was the only source file changed. It already owned the order of
the screen's blocks. It now reads one media query (`(max-width: 639.98px)`, the same 640 px phone
line as `PHONE_TREE_VIEWPORT_MAX_WIDTH` that the opening zoom uses) through `useSyncExternalStore`,
so the first render is right with no flash:

- **Phone:** `<PedigreeCanvas />` then `<PedigreeControlsPanel />`.
- **Desktop / tablet (640 px and wider):** `<PedigreeControlsPanel />` then `<PedigreeCanvas />`, the
  previous order, byte for byte.
- `PedigreeBreadcrumb`, `PedigreeOffspringStrip`, `PedigreeFounderAnalytics`, the parent dialog and
  the print preview stay after both, unchanged.

When `window.matchMedia` is absent (jsdom, an old shell without it) the screen takes the desktop
order. No drawing, zoom rule, data, block text, setting, screen or new module changed. No budget,
ceiling, gate or deploy file changed. Nothing was written under `docs/agent/team/wire/` or
`docs/agent/team/ask/`.

### Red first

Added to `src/components/__tests__/pedigreeExplorer.render.test.tsx`:

- `PedigreeScreen phone layout order > puts the tree before the picker and controls at phone width`
  — red on today's order: `expected false to be true` on `comesBefore(chart, picker)`; the test also
  checks the depth chips and `Export .HTM / Print PDF` come after the chart. Green after the change.
- `PedigreeScreen phone layout order > keeps the controls above the tree at desktop width` — the
  guard that desktop stays controls-first; green before and after.

The helper `stubViewportWidth(width)` answers any `max-width: …px` query by comparing the number with
the stub width, and `comesBefore` uses `compareDocumentPosition`.

Checks run on this branch:

- `npx vitest run` on the five pedigree suites (`usePedigreeScreenBindings`,
  `pedigreeScreenModes`, `pedigreeScreenResiduals`, `pedigreeRepeatedAncestorRows`,
  `pedigreeExplorer`): 5 files, 79 tests passed.
- `npx tsc --noEmit`: exit 0.
- `npm run build` then `npm run verify:chunks`: PASS.

### Entry chunk bytes (keeper build, base `/`)

| | Entry chunk | Bytes | Budget |
| --- | --- | --- | --- |
| Before | `dist/assets/index-Dm-E3Ny2.js` | 380,824 B (371.90 KiB) | 372 KiB (380,928 B) ceiling, unchanged |
| After | `dist/assets/index-DBhzTrMz.js` | 380,824 B (371.90 KiB) | same |

The entry chunk did not grow (104 B left under the ceiling). `PedigreeScreen` is a lazy route, so
the new order code lives in the route chunk. `verify:chunks` reports 110 chunks, 631 static edges,
largest code chunk 372 KiB, precache 130 entries, boot 26 chunks / 1,196 KiB.

### Browser proof

Built at the changed tip, served with
`PREVIEW_ALLOWED_HOSTS="<preview host>" npx vite preview --port 3010 --host 0.0.0.0 --strictPort`
from `dist/` (keeper base `/`), driven in the chat browser with the sample herd seeded once. The
service worker and caches were reset and IndexedDB kept; the page's own entry script read
`/assets/index-DBhzTrMz.js`, matching the build. Reach the screen by in-app navigation to Pedigree.

At 390 × 844, scroll 0: header 0–56, Species bar 76–164, chart card 184–896, chart toolbar
185–376, zoom hint 376–422, tree viewport 422–895, controls card 912–1219, offspring strip
1235–1295. Zoom label `100%`, subject `Cinnamon Hollow Ember (NZR-104) — Doe`. The tree viewport
starts at **422 px**, up from **746 px**.

At 1280 × 900, scroll 0: controls card 156–304, chart card 320–997, tree viewport 401–995, zoom
label `100%` — controls first, unchanged.

Console: the preview host logged 403s for `manifest.webmanifest` and a CSP-blocked cloudflare
beacon; no app script error appeared and the screen rendered.

### Not done, by design

- Not landed, as asked. The branch is pushed for review only.
- The app header and Species bar still sit above the tree (164 px at 390). They are shell chrome
  shared by every species screen in `src/App.tsx`, not blocks of the pedigree screen, and were left
  alone.
- The fit fix is not on `origin/main` at `61daf6203`; it is on `origin/fix/pedigree-phone-fit`
  (`c1f361c95`) and is merged into this branch. Whoever lands this needs the fit branch on `main`
  first, or lands the combined branch.
- A real-phone pass is still owed; this look is Chromium at 390 × 844 and 1280 × 900.
