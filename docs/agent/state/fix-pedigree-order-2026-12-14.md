SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix — the pedigree tree first at phone width — 2026-12-14

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `fix/pedigree-phone-order`
**Base read:** `origin/main` at `f40d5e6562fe7f2da538543883e6e56d69001bf0`, fetched fresh on 2026-12-15
(`git fetch origin main:refs/remotes/origin/main`, then `git rev-parse origin/main`).
**Fit fix on `main`:** landed as `79b4fff7c` (merge of `fix/pedigree-phone-fit`) with the tablet
follow-up `533a4e076`. Those files
(`src/components/pedigree/pedigreeTypes.ts`,
`src/components/pedigree/usePedigreeScreenBindings.tsx`,
`src/components/__tests__/usePedigreeScreenBindings.test.tsx`, the fit state page and screenshots)
are exactly `main`'s version on this branch (`git diff origin/main` on them is empty).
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

So the chart card starts **184 px** down the page and the tree viewport itself starts **422 px**
down (before: 508 px and 746 px). At 844 px tall the keeper opens the screen on the tree and sees
the subject box and an ancestor on the first screen without scrolling. The fixed bottom nav covers
the page from about 786 px down; the tree remains under it and scrolls into the rest of the screen.
The opening zoom is `100%` at 390 px from the landed fit fix; the drawing, zoom rules and data were
not touched here.

Desktop is unchanged: at 1280 × 900 the controls card is at 156–304, the chart card at 320 and the
tree viewport at 401, the same order as before. The order was not changed there because the keeper
uses a wide screen and the controls are a short strip above a chart that already starts in view.

The shared Species bar was left alone on purpose. It is shell chrome that every screen shows, not a
block of the pedigree screen, and moving it to help one screen would change a piece of the whole app
before the tag.

Screenshots in [`docs/screenshots/pedigree-phone-order-2026-12-14/`](../../screenshots/pedigree-phone-order-2026-12-14/):

- `390-before-open.png` — before, 390 px, first screen on arrival
- `390-after-open.png` — after, 390 px, first screen on arrival (re-taken on the merged tree)
- `390-after-full.png` — after, 390 px, whole page (re-taken on the merged tree)
- `1280-after-open.png` — after, 1280 px, first screen on arrival (re-taken on the merged tree)

## PART 2 — FOR AI / DEVELOPERS

### The change

`src/components/PedigreeScreen.tsx` is the only source file changed by this branch. It already owned
the order of the screen's blocks. It now reads one media query (`(max-width: 639.98px)`, the same
640 px line Tailwind's `sm` uses on the chart classes) through `useSyncExternalStore`, so the first
render is right with no flash:

- **Phone:** `<PedigreeCanvas />` then `<PedigreeControlsPanel />`.
- **Desktop / tablet (640 px and wider):** `<PedigreeControlsPanel />` then `<PedigreeCanvas />`, the
  previous order.
- `PedigreeBreadcrumb`, `PedigreeOffspringStrip`, `PedigreeFounderAnalytics`, the parent dialog and
  the print preview stay after both, unchanged.

The phone order query is its own 640 px line; it does not carry a copy of the opening-zoom constant
or any zoom logic. `main`'s `READABLE_TREE_VIEWPORT_MAX_WIDTH = 1024` and
`resolveOpeningTreeZoom` are used for the zoom only and are untouched on this branch.

When `window.matchMedia` is absent (jsdom, an old shell without it) the screen takes the desktop
order. No drawing, zoom rule, data, block text, setting, screen or new module changed. No budget,
ceiling, gate or deploy file changed. Nothing was written under `docs/agent/team/wire/` or
`docs/agent/team/ask/`.

### Merging `main`

`origin/main` `f40d5e656` was merged into this branch in `3afb30ad0`; the one conflict, in
`docs/README.md`, was resolved by keeping `main`'s updated phone-fit row (tablet below 1024 px) and
this branch's order row after it. Main renamed the zoom constant, so `40cda0e88` replaced the old
constant import in `PedigreeScreen.tsx` with the local 640 px query. The fit code, its tests, its
state page and screenshots are byte-identical to `origin/main`.

### Red first

Added to `src/components/__tests__/pedigreeExplorer.render.test.tsx`:

- `PedigreeScreen phone layout order > puts the tree before the picker and controls at phone width`
  — red on today's order: `expected false to be true` on `comesBefore(chart, picker)`; the test also
  checks the depth chips and `Export .HTM / Print PDF` come after the chart. Green after the change.
- `PedigreeScreen phone layout order > keeps the controls above the tree at desktop width` — the
  guard that desktop stays controls-first; green before and after.

The helper `stubViewportWidth(width)` answers any `max-width: …px` query by comparing the number with
the stub width, and `comesBefore` uses `compareDocumentPosition`.

Checks run on the merged branch before landing:

- `npx vitest run` on the five pedigree suites (`usePedigreeScreenBindings`,
  `pedigreeScreenModes`, `pedigreeScreenResiduals`, `pedigreeRepeatedAncestorRows`,
  `pedigreeExplorer`): 5 files, 81 tests passed.
- `npx tsc --noEmit`: exit 0.
- `npm run build`, `npm run verify:chunks`: PASS.
- `npm run verify:bundle-budget`: PASS on both directions, the dev preview (base `/A3-5/`) and the
  keeper (base `/`).

### Entry chunk bytes (keeper build, base `/`)

| | Entry chunk | Bytes | Budget |
| --- | --- | --- | --- |
| Before (pre-merge) | `dist/assets/index-DBhzTrMz.js` | 380,824 B | 372 KiB (380,928 B) ceiling, unchanged |
| After (merged tree) | `dist/assets/index-DFwafx_n.js` | 380,824 B | same; 104 B left |

The entry chunk did not grow. `verify:chunks` reports 110 chunks, 631 static edges, largest code
chunk 372 KiB, precache 130 entries, boot 26 chunks / 1,196 KiB. The dev preview direction is 117
chunks, 674 static edges, largest code chunk 373 KiB against its unchanged 373 KiB ceiling;
`verify:bundle-budget` PASS. No budget, ceiling or gate file was touched.

### Browser proof on the merged tree

Built at `40cda0e88`, served with
`PREVIEW_ALLOWED_HOSTS="<preview host>" npx vite preview --port 3010 --host 0.0.0.0 --strictPort`
from `dist/` (keeper base `/`), driven in the chat browser with the sample herd seeded once for this
run. The service worker and caches were reset and IndexedDB kept; the page's own entry script read
`/assets/index-DFwafx_n.js`, matching the build. Reach the screen by in-app navigation to Pedigree.

At 390 × 844, scroll 0: header 0–56, Species bar 76–164, chart card 184–896, chart toolbar
185–376, zoom hint 376–422, tree viewport 422–895, controls card 912–1219, offspring strip
1235–1295. Zoom label `100%`, subject `Cinnamon Hollow Ember (NZR-104) — Doe`. The tree viewport
starts at **422 px**, up from **746 px**; merging `main` did not put it back below the fold.

At 1280 × 900, scroll 0: controls card 156–304, chart card 320–997, tree viewport 401–995, zoom
label `100%` — controls first, unchanged.

### Not done, by design

- The shared Species bar was left alone on purpose (shell chrome, not a pedigree block).
- A real-phone pass is still owed; this look is Chromium at 390 × 844 and 1280 × 900.
