SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — device words and memo order, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

**Chat:** Freebuff, chat folder `76ea3e02d5a6ef96ebe83198`.
**Branch:** `fix/device-words-and-memo-2026-12-15`, cut from fresh `origin/main` `0ed1689d3` (2026-12-15).
**Code commit:** `451587a24` (`fix(clock,memo): say this device, and put the memo above its backup note`).
**Docs commit:** `ec5f96e1b` (`docs(clock,memo): record device wording, memo order and C18 closure`).
**Fresh main merged:** `8337803af` at merge `74005367a` (after the docs commit).
**Clock item:** `CLOCK-WORD-DEVICE-1`, handed over by Bea.
**Memo item:** C18 in `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md`.

## PART 1 — FOR HUMANS

### Fresh-tree truth before editing

Two brief premises were stale on fresh `origin/main` `0ed1689d3`:

- The six-line `Backups & Portability` paragraph at `SpeciesMemoScreen.tsx:552-560` is already
  gone. Earlier landings `b7f2de2c8` and `f81d5d8aa` replaced it with the short aside
  `Notes are saved on this device. Keep your own backup copy: Open Backup Hub.` The row still
  carried the old paragraph text and a live line number that no longer matched the file. What
  remained was the ordering defect: the short aside still stood **above** the memo editor.
- No row named `CLOCK-WORD-DEVICE-1` exists in `docs/agent/` on this main. The clock warning and
  its earlier state page/finding quotes were the only clock records found. This page is the
  record for the wording change; the finding quotes and the docs index clock row were updated
  to match it.

### What changed

**Clock warning banner (`src/App.tsx`).** No logic, no class, no layout change.

| Width | Before | After |
| --- | --- | --- |
| Title, 390 × 844 | `Phone clock is about 26 minutes off` | `This device's clock is about 26 minutes off` |
| Body, 390 × 844 | `Your edits are still saved in the right order. Set the phone's date and time to automatic so due-date alerts ring on time.` | `Your edits are still saved in the right order. Set this device's date and time to automatic so due-date alerts ring on time.` |
| Title, 1280 × 900 | `Phone clock is about 26 minutes off` | `This device's clock is about 26 minutes off` |
| Body, 1280 × 900 | Same before sentence | Same after sentence |
| Control, both widths | `Dismiss` | `Dismiss` (unchanged) |

**Admin build stamp (`src/components/AdminBuildStamp.tsx:191`).** No logic change:

- Before: `The phone clock is off, so this check cannot confirm the app is current.`
- After: `This device's clock is off, so this check cannot confirm the app is current.`

**Memo screen (`src/components/SpeciesMemoScreen.tsx`).** The memo editor section now comes
immediately after the page header; the short backup aside and its `Open Backup Hub` door moved
below the memo section. The aside copy is unchanged:
`Notes are saved on this device. Keep your own backup copy: Open Backup Hub.` The backup
warning is not removed, and the door still flushes the save before opening the hub. Nothing
else on the screen changed.

### Browser walk, 390 × 844 and 1280 × 900

Both walks ran on the dev server at the reserved port 3021 in the cloud browser, with the
sample herd loaded (`Copper Creek`, 3,440 sample animals). The Vite dev strip at the top
(`dev build`, `uncommitted changes`) is not part of the keeper build. The clock skew was forced
26 minutes on the page's `Date` and then measured by pressing the real
`Developer → Runtime & Sync → Connectivity Governor & Clock Causality → Test Live Reachability & Time`
button (status read `Offline · 26 minutes off`); the app then navigated back to All Species
without injecting app state. Screenshots are under
`docs/agent/state/device-words-and-memo-2026-12-15/`.

**Clock banner before and after (document coordinates):**

| Width | State | Banner box | Title box | Body box | `Dismiss` box | Horizontal overflow |
| --- | --- | --- | --- | --- | --- | --- |
| 390 × 844 | Before | x12 y201, 356 × 110 | x29 y238, 252 × 16 | x29 y256, 252 × 44 | x291 y233, 60 × 44 | None (`scrollWidth` 380 = `clientWidth` 380) |
| 390 × 844 | After | x12 y201, 356 × 110 | x29 y238, 252 × 16 | x29 y256, 252 × 44 | x291 y233, 60 × 44 | None (380 = 380) |
| 1280 × 900 | Before | x24 y106, 1222 × 55 | x65 y117, 600 × 16 | x65 y135, 600 × 15 | x1169 y117, 60 × 32 | None (1270 = 1270) |
| 1280 × 900 | After | x24 y106, 1222 × 55 | x65 y117, 603 × 16 | x65 y135, 603 × 15 | x1169 y117, 60 × 32 | None (1270 = 1270) |

Screenshots: `before-390-clock.png`, `after-390-clock.png`, `before-1280-clock.png`,
`after-1280-clock.png`.

**Memo screen before and after (document coordinates):**

| Width | State | Memo editor section | Memo textarea | Backup aside | Aside lines | Horizontal overflow |
| --- | --- | --- | --- | --- | --- | --- |
| 390 × 844 | Before | x12 y518, 356 × 703 | x25 y729, 330 × 394 | x12 y441, 356 × 61 (above memo) | 2 (`p` 296 × 39, line-height 19.5) | None (380 = 380) |
| 390 × 844 | After | x12 y441, 356 × 703 | x25 y652, 330 × 394 | x12 y1160, 356 × 61 (below memo) | 2 (`p` 296 × 39, line-height 19.5) | None (380 = 380) |
| 1280 × 900 | Before | x24 y405, 1222 × 526 | x41 y522, 1188 × 349 | x24 y348, 1222 × 42 (above memo) | 1 (`p` 452 × 20, line-height 19.5) | None (1270 = 1270) |
| 1280 × 900 | After | x24 y348, 1222 × 526 | x41 y465, 1188 × 349 | x24 y890, 1222 × 42 (below memo) | 1 (`p` 452 × 20, line-height 19.5) | None (1270 = 1270) |

The page title stayed at x29 y272 at 390 and x45 y255 at 1280. Moving the aside below the
memo raised the editor section by 77 px at 390 and 57 px at 1280. The sample memo on this
fresh sample workspace is four lines (`Sample Rabbit notes.` plus three bullets); the ordered
red-first test renders a one-line memo (`Feed at dusk`) to pin the requested case. The
before/after screenshots show the same memo text unchanged.

Screenshots: `before-390-memo.png`, `after-390-memo.png`, `before-1280-memo.png`,
`after-1280-memo.png`.

**Backup door press from the memo screen:**

| When | Press | Lands at | Selected tab | Page title |
| --- | --- | --- | --- | --- |
| Before | `Open Backup Hub` on the aside above the memo | `/import-export/` | `01 · System Backup` | `Import / Export Hub` |
| After | `Open Backup Hub` on the aside below the memo | `/import-export/` | `01 · System Backup` | `Import / Export Hub` |

After press screenshot: `after-1280-hub.png`. The door still flushes the memo save first and
opens the hub's System Backup section.

### Tests

Red-first proof is saved in `before-red-tests.txt`; the green run is in
`after-green-tests.txt`.

- Before the code edits, 3 files failed with **4 failed | 26 passed**:
  - `clockWarningWords.test.ts` › `names the real skew number in the title` (old
    `Phone clock is about` still in `src/App.tsx`) and
    `says the edits are safe and points at this device date and time setting` (old
    `Set the phone's date and time...` still in `src/App.tsx`).
  - `adminBuildStamp.updateCheck.test.tsx` ›
    `does not say up to date on a matching build when the measured clock skew is too large`
    (stamp still said `The phone clock is off, so this check cannot confirm the app is current.`).
  - `speciesMemoScreenFlows.render.test.tsx` ›
    `puts the one-line memo before the short backup note and offers the Backup Hub door`
    (the aside still preceded the memo section in the DOM).
- After the edits: **3 files passed, 30/30 tests** in
  `npx vitest run src/app/__tests__/clockWarningWords.test.ts src/components/__tests__/adminBuildStamp.updateCheck.test.tsx src/components/__tests__/speciesMemoScreenFlows.render.test.tsx`.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run relock:boot -- --write` re-pinned `src/App.tsx` to
  `7a8b2101cf7b24d780a4ca700d9f08680c33afb47b5e3bdc70e0f2b5350b1c9a` in
  `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2; `npm run relock:boot`
  then passed all 3 locked files.

### Room

Ceiling unchanged: keeper entry **372 KiB = 380,928 B**. No ceiling, budget, gate or deploy
file was touched.

| Build | Entry file | Bytes | Room under 380,928 B | Delta |
| --- | --- | --- | --- | --- |
| Fresh `origin/main` `0ed1689d3` (before) | `index-BQRO6EH7.js` | 379,477 B | 1,451 B | — |
| Branch code commit `451587a24` (after) | `index-BMtMP0qs.js` | 379,473 B | **1,455 B** | **−4 B** |
| Merged tree after fresh main `8337803af` at merge `74005367a` | `index-MK869ZyH.js` | 379,473 B | **1,455 B** | **−4 B** |

The new banner title and body add a few bytes. To keep the clock wording byte-neutral or
smaller inside the boot-locked `src/App.tsx`, the title is rendered as one concatenated
string expression instead of a JSX children array with a separate space node, and two
decorative icons (`Clock` in the banner and `WifiOff` in the connectivity status) use the
boolean JSX form `aria-hidden` instead of `aria-hidden="true"`. Both still render
`aria-hidden="true"`; rendered text, layout and logic are unchanged. The net keeper entry is
**4 B smaller**. `npm run verify:chunks` on the branch build PASS: 107 chunks, 626 static
edges, 0 cycles, 371 KiB largest code chunk (`index-BMtMP0qs.js`), boot 25 chunks / 1212 KiB,
precache 128 entries / 4388 KiB; on the merged tree after fresh main `8337803af` the same
counts hold with entry `index-MK869ZyH.js` at 379,473 B (1,455 B room).

### Docs rows updated

- `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md`: C18 summary bullet and table row moved to **FIXED**,
  recording that the long paragraph had already gone and the remaining short aside now sits
  below the memo.
- `docs/agent/state/FRIEND_READY_FLOOR.md`: C18 row moved to **CLOSED**.
- `docs/agent/TAG_READINESS_2026-12-14.md`: C18 summary updated from the earlier
  `Included in your backups.` line to the fresh short aside and the new order.
- `docs/agent/findings/DEVICE_CLOCK_AND_ZONE.md`: both occurrences of the Admin build-stamp
  sentence updated to `This device's clock...` and a dated wording update added at the top.
- `docs/agent/findings/KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md`: quoted build-stamp
  sentence updated.
- `docs/README.md`: new state-page row added; the existing clock-warning row now names the
  follow-up wording change.
- No wire entry was written on this job, as instructed.

### Checks after docs edits and the fresh-main merge

- `npm run audit:docs -- --check`: EXIT 0, 0 findings.
- `npm run verify:landing-tree`: EXIT 0, PASS.
- `npm run verify:gates`: EXIT 0, PASS.
- `npm run verify:bundle-budget`: EXIT 0, PASS in both directions (dev preview and keeper).
- After merging fresh main `8337803af` at `74005367a`: `npx tsc --noEmit` EXIT 0, focused
  tests 30/30 passed, `npm run relock:boot` PASS (3 locked files), `npm run build` EXIT 0,
  `npm run verify:chunks` PASS (entry 379,473 B). Full logs: `after-checks.txt`,
  `final-checks.txt` and `merged-checks.txt` in this folder.

## PART 2 — FOR AI / DEVELOPERS

### Source anchors (after `451587a24`)

- `src/App.tsx:1306-1326`: clock banner. Title is
  `{`This device's clock is about ` + formatClockSkewHuman(connectivity.clockSkewMs)}`;
  body is `Your edits are still saved in the right order. Set this device&apos;s date and time
  to automatic so due-date alerts ring on time.`; `Dismiss` still calls
  `setDismissedClockDriftBanner(true)`. The `Clock` icon uses boolean `aria-hidden`; same
  rendered attribute.
- `src/App.tsx:795`: `WifiOff` icon uses boolean `aria-hidden` as the byte offset (same
  rendered attribute; unrelated screen text/layout unchanged).
- `src/components/AdminBuildStamp.tsx:190-191`: `CLOCK_OFF_SENTENCE` is now
  `This device's clock is off, so this check cannot confirm the app is current.`
- `src/components/SpeciesMemoScreen.tsx`: editor section starts at `:305`; aside is now at
  `:549-572` after the section closes.
- `src/app/__tests__/clockWarningWords.test.ts`: source-block test now requires
  `This device's clock is about`, the new body sentence and the same `Dismiss`/formatter
  anchors.
- `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx`: expected stamp sentence
  updated to `This device's clock is off, so this check cannot confirm the app is current.`
- `src/components/__tests__/speciesMemoScreenFlows.render.test.tsx`: test now renders a
  one-line memo `Feed at dusk`, requires the editor section and textarea to precede the aside,
  checks the old paragraph phrases are absent, keeps the aside copy check, and presses
  `Open Backup Hub`.
- `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2 hold the new `src/App.tsx`
  SHA-256 `7a8b2101cf7b24d780a4ca700d9f08680c33afb47b5e3bdc70e0f2b5350b1c9a`.

### Browser proof method and limits

- Dev server on reserved port 3021; cloud browser Chromium at 390 × 844 and 1280 × 900;
  screenshots saved under `docs/agent/state/device-words-and-memo-2026-12-15/` and summarized
  in `browser-proof.txt`.
- Skew forced 26 minutes by overriding the page `Date` in memory, then pressing the real
  Developer probe button and returning to All Species through SPA buttons so the in-memory
  connectivity snapshot survived. No app state was injected.
- The sample workspace had `Copper Creek` and the 3,440-animal sample set; the sample memo is
  four lines. The before/after screenshots therefore show that text unchanged around the
  moved aside. The committed render test pins the one-line memo case.
- Not proven: a real phone or laptop render, a real device clock change, Safari/Firefox, the
  Admin build stamp in a live Admin-enabled browser (covered by updated jsdom test), or a
  built keeper-preview walk for this job.
