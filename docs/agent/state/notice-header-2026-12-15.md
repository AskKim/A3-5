SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Notices never cover the header — install note and sweep, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Author:** Casey
**Branch:** `fix/notice-never-covers-header-2026-12-15`
**Base:** `origin/main` at `46074e2cc5e0cf19fc1d17b79d5af81dd4388692`, fetched fresh on 2026-12-15. Fresh `origin/main` `3b3ffe9e778d4fed14a9c555656ba92992227a86` was merged before landing.

## PART 1 — FOR HUMANS

Kim found this on the borrowed **Cricket Icon 5** at 13:14–13:15 CST on 2026-12-15. The report came
from a phone screenshot, not from the browser used below. Tapping `Install app` on Home made the
install note render `fixed left-2 right-2 top-2 z-[60]`, over the app header and over the install
bar still underneath: two boxes, two × buttons, and the Settings control behind the note. In her
words: "you can't get to settings which means in a crash you have to clear that before you can get
to settings".

The rule for this job is now true and held by a test: **no notice the app shows on its own may
cover the header, and the way to Settings must stay reachable while any notice is up.**

### What the note does now instead of covering the header

- `InstallTapNotice` is no longer `fixed`, has no `top-*`/`inset-*`/`z-*` overlay classes, and sits
  in the page flow under the header (`w-full mx-auto max-w-xl`, inside `<main>`).
- While the note shows, `PwaInstallBanner` renders the note **in the bar's place** and drops the
  compact/wide bar. There is one install panel at a time, never the note plus the bar. Dismissing
  the note (`Dismiss install note`) brings the bar back.
- The note's plain words are unchanged (the settled Android prompt/menu lines and iPhone line in
  `InstallTapNotice.tsx`).
- The same sweep found `StorageWarningBanner` (`role="alert"`) with the same `fixed ... top-2
  z-[60]` fault. It now stays fixed but starts below the header at
  `top-[calc(3.5rem_+_env(safe-area-inset-top,0px))]` (56 px header plus the top safe-area inset),
  covering none of the header.
- Other fixed notices are anchored to the bottom, or are user-opened modals/lightboxes; the full
  sweep list and the reasons for what was left are in
  `NOTICE_HEADER_SWEEP_2026-12-15.md` — retired 2026-12-18; see docs/agent/state/notice-header-2026-12-15.md.

### Measured on the built app

Built keeper app (`npm run build`, base `/`), served by `npm run preview` on port 3021 and opened
in the cloud browser (Chromium 158 on Windows) at 390 × 844 and 1280 × 900. The install prompt was
simulated with a `beforeinstallprompt` event so `Install app` rendered on Home. The header is
`sticky top-0 z-30 min-h-14`; its measured box is y 0–56 at both widths. The cloud browser's
scrollbar takes 10 px off the content width (header spans x 0–380 at 390 and 0–1270 at 1280).

**Before the fix (old `main`, `index-C1_D4SYU.js`):**

| Width | Header box | Note box | Note position | Element at Settings centre | Visible install panels |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | x 0, y 0, 380 × 56 | x 8, y 8, 364 × 86 (bottom 94) | `fixed`, top 8 px, z 60 | `p Installing the app adds …` (Settings covered) | Note + bar underneath |
| 1280 × 900 | x 0, y 0, 1270 × 56 | x 347, y 8, 576 × 54 (bottom 62) | `fixed`, top 8 px, z 60 | `span Settings` | Note + wide bar |

**After the fix on the merged tree (`index-BZcNXKmr.js`):**

| Width | Header box | Note box | Note position | Element at Settings centre | Visible install panels |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | x 0, y 0, 380 × 56 | x 12, y 76, 356 × 86 (bottom 162) | `static`, top auto, z auto | `span Settings` | 1 note; 0 `Install app` buttons visible |
| 1280 × 900 | x 0, y 0, 1270 × 56 | x 347, y 76, 576 × 54 (bottom 130) | `static`, top auto, z auto | `span Settings` | 1 note; 0 `Install app` buttons visible |

At both widths the note starts at y 76, **20 px below the header's bottom (56 px)**, so it covers
none of the header's box. Pressing the Settings button in the header at 390 × 844 opened
`/settings/` (`Settings — The Free Pedigree Project`); the same press at 1280 × 900 also opened
`/settings/`. The note's `role="status"` is the only install panel while it shows, and its text
is the unchanged Android prompt line. The after screenshots were retaken on the merged tree
(`index-BZcNXKmr.js`); the before screenshots remain from the branch base build
(`index-C1_D4SYU.js`).

Screenshots under `docs/agent/state/notice-header-2026-12-15/`:

| File | Width | What it shows |
| --- | --- | --- |
| `before-390x844.png` | 390 × 844 | Old fixed note covering the header; Settings behind the note; install bar under it. |
| `after-390x844.png` | 390 × 844 | Header fully visible with Settings; note in flow under the header, replacing the bar. |
| `before-1280x900.png` | 1280 × 900 | Old fixed note over the centre of the header, wide bar still showing beneath. |
| `after-1280x900.png` | 1280 × 900 | Header fully visible; note in flow under the header in the bar's place. |

**Device note:** the defect report came from Kim's **Cricket Icon 5** screenshot at 13:14–13:15 CST
on 2026-12-15. The four browser shots above were taken by the agent in the cloud browser
(Chromium 158 on Windows) at 390 × 844 and 1280 × 900. They are not phone proof: no real Cricket
Icon 5, real touch tap or screen reader was used in this job.

### Entry-chunk room

Ceiling: **372 KiB = 380,928 B**, keeper build (`base /`, `DEV_PAGES_REPO` unset), unchanged.

| Build | Entry file | Bytes | Room under 380,928 B |
| --- | --- | ---: | ---: |
| Before, fresh `origin/main` `46074e2cc` | `index-C1_D4SYU.js` | 377,215 B | 3,713 B |
| After this fix, before merging `main` (`46074e2cc` + this fix) | `index-VUSHuVFl.js` | 377,232 B | 3,696 B |
| Landed tree, merged `origin/main` `3b3ffe9e7` (other chats' commits included) | `index-BZcNXKmr.js` | 378,116 B | **2,812 B** |

Cost of this fix: **+17 B** on its base (`46074e2cc`). The merged tree also carries other chats'
work landed while this branch was open (+884 B against `46074e2cc` before this fix), taking the
entry chunk to 378,116 B and leaving **2,812 B** under the unchanged 372 KiB keeper ceiling. No
budget or ceiling file changed. `npm run verify:chunks` on the landed tree: PASS — `109 chunks,
628 static edges, 0 distinct cycle(s)`, largest code chunk 370 KiB (`index-BZcNXKmr.js`), precache
129 entries / 4340 KiB, boot 25 chunks / 1208 KiB.

### Files touched

- `src/components/InstallTapNotice.tsx`
- `src/components/PwaInstallBanner.tsx`
- `src/components/StorageWarningBanner.tsx`
- `src/components/README.md`
- `src/components/__tests__/navBars.render.test.tsx`
- `src/components/__tests__/pwaInstallBanner.render.test.tsx`
- `src/components/__tests__/storageWarningBanner.render.test.tsx`
- `docs/agent/findings/NOTICE_HEADER_SWEEP_2026-12-15.md` (new)
- `docs/agent/state/notice-header-2026-12-15.md` (this page)
- `docs/agent/state/notice-header-2026-12-15/*.png` (4 screenshots)
- `docs/README.md`
- `KNOWLEDGE_BASE.md` (regenerated after the source/test changes and merge)

## PART 2 — FOR AI / DEVELOPERS

### Changes

- `src/components/InstallTapNotice.tsx`: class changed from
  `fixed left-2 right-2 top-2 z-[60] ...` to `w-full mx-auto max-w-xl ...` (in-flow); the
  component comment now records that it sits under the header or inside the Settings card.
- `src/components/PwaInstallBanner.tsx`: after computing `hint`, `if (tapLine) return
  <InstallTapNotice line={tapLine} onDismiss={() => setTapLine(null)} />;` so the bar is not also
  rendered. The comment above records the in-flow replacement.
- `src/components/StorageWarningBanner.tsx`: `top-2` replaced with
  `top-[calc(3.5rem_+_env(safe-area-inset-top,0px))]`; the rest of the alert markup is unchanged.
- No `src/App.tsx` change, so the boot-entry lock was not re-pinned. No import-preview, device-card
  or clock-banner code was touched. No budget, ceiling, dependency or deploy file changed.

### Red-first tests

Added or extended before the source edits; the focused run failed 4 tests, then passed after the
fix.

- `src/components/__tests__/navBars.render.test.tsx` — new case
  `keeps Settings pressable and the header uncovered on Home at 390 x 844 while the install note
  shows` (in the file that already holds the Settings pressability check for the 1024 header). It
  sets `window.innerWidth/innerHeight` to 390 × 844, renders the header (`sticky top-0 z-30
  min-h-14`) above `main` with `PwaInstallBanner`, clicks `Install app`, and asserts:
  the note is inside `main` and not inside `header`; the note has no `fixed`/`absolute`/`sticky`
  or `top-`/`inset-`/`z-[` classes; the header precedes the note in document order; the `Install
  app` bar button is gone (one install panel); and the Settings button is enabled and its press
  invokes the handler. Failed first on the old `fixed ... top-2 z-[60]` note.
- `src/components/__tests__/pwaInstallBanner.render.test.tsx` — the prompt-row case now expects the
  in-flow note and no bar button (old expected `fixed` class and the bar still present); the menu
  fallback case also expects no `fixed` class and no menu button while the note shows.
- `src/components/__tests__/storageWarningBanner.render.test.tsx` — new case
  `starts below the 56 px header instead of covering it` asserts the alert keeps `fixed`, carries
  `top-[calc(3.5rem_+_env(safe-area-inset-top,0px))]`, and has no `top-2` class. Failed first on
  `top-2`.

Focused run after the fix on the branch: 8 files, **88 tests passed** (`navBars`,
`pwaInstallBanner`, `storageWarningBanner`, `pwaInstallDialog`, `pwaInstallPort`,
`desktopTauriInstallPrompts`, `settingsAndSyncScreenFlows`, `shellModals`). On the merged tree the
install/nav/storage suites were re-run: 6 files, **35 tests passed**.

### Checks

- `npx tsc --noEmit`: exit 0.
- `npm run build` on the merged tree: exit 0 (keeper build, base `/`).
- `npm run verify:chunks` on the merged tree: PASS — see entry-chunk table above.
- `npm run verify:gates`: PASS after `npm run knowledge:write` and removing the temporary
  screenshot script; audit:docs and verify:knowledge-base included.
- `npm run audit:docs -- --check`: OK, 0 findings.
- `npm run verify:knowledge-base`: PASS after regenerating `KNOWLEDGE_BASE.md`.
- `npm run verify:dual-audience`: PASS.
- Screenshot method: cloud browser Chromium 158 on Windows through the preview server on port
  3021; synthetic `beforeinstallprompt` event with a no-op `prompt()` to make the install bar
  render; `Install app` clicked with a real browser click; Settings pressed with a real browser
  click. No real phone, real touch or screen reader was used.
