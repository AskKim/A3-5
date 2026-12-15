SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — clock warning words

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Author:** Casey. **Branch:** `fix/clock-warning-words-2026-12-15`, cut from fresh
`origin/main` `64fea1b3cad476563c0e8a90c5a1e6945abe87ca`; `origin/main` `9f03f3e96` was merged before
landing. The wire, the ask folder, the deploy files, the live repo, `PHONE_TEST_LIST.md`,
`V3_TAG.md` and the readiness page were not touched by this job.

### What Kim saw

Kim sent a screenshot at 12:36 CST on 2026-12-15 from a borrowed **Cricket Icon 5** (Android,
compact screen), on preview build `v0.1.0-alpha.3 · build BgdWjW-J · 89d99461 · built 2026-12-15
12:02`. Her phone clock was 26 minutes behind, and the boxed banner on the owner screen read:

- **Title:** `Device Clock Appears Off (26 min behind server time)`
- **Body:** `Multi-worker sync timestamps are automatically compensated so your edits stay in order, though checking your device's Date & Time settings keeps due-date alerts accurate.`
- **Control:** `Dismiss`

The defect was the words, not the warning. The banner is rendered from `src/App.tsx` around line
1321 and its number comes from `formatClockSkewHuman` in `src/storage/storageProtection.ts:690`.

### The new words

- **Title:** `Phone clock is about 26 minutes off`
- **Body:** `Your edits are still saved in the right order. Set the phone's date and time to automatic so due-date alerts ring on time.`
- **Control:** `Dismiss` (unchanged)

The real skew number is still formatted by `formatClockSkewHuman(connectivity.clockSkewMs)`. For
other skews it says `5 minutes ahead`, `1 minute ahead`, `2.5 hours off`, `2 hours off`, and
`0 minutes` for missing or invalid input. The number rounding is unchanged: whole minutes, at least
1 minute, and hours with one decimal from 120 minutes up.

### Tests

- New red-first file `src/app/__tests__/clockWarningWords.test.ts`. Before the fix, 3 of its 4 tests
  failed:
  - the machine-word check caught `worker` in the old banner;
  - the number check got `26 min behind server time` instead of `26 minutes off`;
  - the keeper-sentence check found none of the new body.

  After the fix, 4 of 4 pass. The test reads the banner block between the
  `Clock Skew / Drift Nudge Banner` and `Polite WebAssembly-Unavailable` anchors in `src/App.tsx`,
  rejects `worker`, `sync`, `timestamp` and `compensated`, requires `Phone clock is about`,
  `formatClockSkewHuman(connectivity.clockSkewMs)` and `Dismiss`, and checks both body sentences.
  The real number is proven through `formatClockSkewHuman(26 * 60_000)` === `26 minutes off`.
- Updated `src/storage/__tests__/passphraseAndClockSkew.test.ts:54` to expect `15 minutes off` for
  the recorded 15-minute skew.
- Updated `src/storage/__tests__/storageProtection.test.ts:154-161` to the new words with the same
  input skews and rounding: `0 minutes`, `1 minute ahead`, `2 minutes off`, `5 minutes ahead`,
  `2.5 hours off`, `2 hours off`.
- Focused run: `src/app/__tests__/clockWarningWords.test.ts`,
  `src/storage/__tests__/storageProtection.test.ts` and
  `src/storage/__tests__/passphraseAndClockSkew.test.ts` — 3 files, 52 tests passed.
- `src/App.tsx` is boot-locked. This job asked for the banner change, so
  `npm run relock:boot -- --write` re-pinned `src/App.tsx` from
  `c01fc4e5…` to `35adefc8dbe74ea3ee89f797e4e888523ae569c9b0a70b5347a95395efac1200` in
  `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2. After merging `origin/main`
  `9f03f3e96` (another chat's two-line `App.tsx` change), the merged file was re-pinned to
  `da4b5500c424d2cdd1d391913b0ec87fef8649ab12fc3f648c86caf4007f5dc8`. `npm run relock:boot` now
  reports all 3 locked files `ok`.

### Before and after on the built app

The before build was made from fresh `origin/main` `64fea1b3c` with the old words; the after build
was made from this branch with the new words. Both are keeper builds served from `dist` by
`npm run preview` and opened in the cloud browser (Chromium 158 on Windows) at 390 × 844 and
1280 × 900. The skew was forced 26 minutes: a page init script shifted the page's `Date.now()` 26
minutes behind server time, so the app's server Date header reading recorded about +26 minutes
(`pedigree_clock_skew_ms_v1` about `1,560,000`) and the banner appeared on the Herd screen with the
sample herd loaded. Before: `index-C9n1I62p.js` (376,748 B). After: `index-DBwo6Vmc.js` (376,694 B).

Screenshots under `docs/agent/state/clock-warning-words-2026-12-15/`:

| File | Width | What it shows |
| --- | --- | --- |
| `before-390x844.png` | 390 × 844 | Old title and body, phone width. |
| `after-390x844.png` | 390 × 844 | New title and body, phone width. |
| `before-1280x900.png` | 1280 × 900 | Old title and body, desktop width. |
| `after-1280x900.png` | 1280 × 900 | New title and body, desktop width. |

The rendered after text was read from the built page as:
`Phone clock is about 26 minutes off` / `Your edits are still saved in the right order. Set the
phone's date and time to automatic so due-date alerts ring on time.` / `Dismiss`.

**Device note:** Kim's 12:36 CST report screenshot came from a **Cricket Icon 5**, a compact
Android phone. The four before/after screenshots in the table above were taken by the agent in the
cloud browser at 390 × 844 and 1280 × 900 with the skew forced, not on that phone. They do not
claim Kim's phone as device proof beyond what her screenshot shows.

### Entry-chunk room

Ceiling: 372 KiB = 380,928 B, keeper build (`base /`, `DEV_PAGES_REPO` unset), unchanged.

| Build | Entry file | Bytes | Room under 380,928 B |
| --- | --- | --- | --- |
| Before, fresh `origin/main` `64fea1b3c` | `index-C9n1I62p.js` | 376,748 B | 4,180 B |
| After, this branch (before merging main) | `index-DBwo6Vmc.js` | 376,694 B | 4,234 B |
| After merging `origin/main` `9f03f3e96` (landing tree) | `index-DxJjwXnL.js` | 377,140 B | **3,788 B** |

The shorter keeper words free 54 B on the `64fea1b3c` base: the entry chunk is 54 B smaller than
fresh `main`, so room under the unchanged keeper ceiling grows from 4,180 B to 4,234 B. The
landing tree also carries the other chats' commits merged from `9f03f3e96`, taking the entry chunk
to 377,140 B and leaving **3,788 B** under the unchanged 372 KiB keeper ceiling. No budget, ceiling,
gate or deploy file changed.

### Checks

- `npx tsc --noEmit`: exit 0.
- `npm run verify:chunks` on the landing tree: PASS — `109 chunks, 628 static edges, 0 distinct
  cycle(s)`, largest code chunk 369 KiB (`index-DxJjwXnL.js`), precache 129 entries / 4324 KiB,
  boot 25 chunks / 1203 KiB.
- `npm run verify:gates`: PASS — every gate in this half is green.
- `npm run audit:docs -- --check`: OK, 0 findings.
- `npm run relock:boot`: PASS — 3 locked files match.
- A broad `npm run verify:fast` run was also tried; it failed on existing component tests
  unrelated to this change (cage/housing, herd list card, Bench log and hutch save; 5 files,
  17 tests). Four of those files (13 tests) show the same failures on the untouched `64fea1b3c`
  base; none of the failing tests touch the clock banner or formatter. The focused files and the
  required gates above pass.

### Files touched

- `src/App.tsx`
- `src/storage/storageProtection.ts`
- `src/storage/__tests__/storageProtection.test.ts`
- `src/storage/__tests__/passphraseAndClockSkew.test.ts`
- `src/app/__tests__/clockWarningWords.test.ts` (new)
- `src/domain/bootEntryLocks.ts` (re-pinned `src/App.tsx` hash only)
- `EXTRACTION_INVENTORY.md` (§0.2 `src/App.tsx` hash only)
- `KNOWLEDGE_BASE.md` (regenerated counts after the new test file and shorter `App.tsx`)
- `docs/README.md`
- `docs/agent/state/clock-warning-words-2026-12-15.md` (this page)
- `docs/agent/state/clock-warning-words-2026-12-15/*.png` (4 screenshots)

## PART 2 — FOR AI / DEVELOPERS

### Source anchors

- `src/App.tsx:1308-1340`: the banner block (`role="status"`). Title is
  `Phone clock is about{' '}{formatClockSkewHuman(connectivity.clockSkewMs)}`; body is one
  two-sentence text node; the dismiss button keeps `setDismissedClockDriftBanner(true)`.
- `src/storage/storageProtection.ts:689-704`: `formatClockSkewHuman` keeps the old rounding rule
  (`Math.round(Math.abs(skewMs) / 60_000)`, minimum 1 minute, `(absMins / 60).toFixed(1)` with a
  trailing `.0` removed at 120 minutes and above). Positive skew (device behind server) maps to
  `off`; negative skew (device ahead) maps to `ahead`; minutes use singular `minute` at 1.
- `src/app/__tests__/clockWarningWords.test.ts`: the source-block test for the boot-locked shell,
  following `src/app/__tests__/offlineNoticeWords.test.ts`; it does not render App. It checks the
  banner's literals and helper call, and the helper's 26-minute output.
- `src/storage/__tests__/storageProtection.test.ts:153-162` and
  `src/storage/__tests__/passphraseAndClockSkew.test.ts:54` pin the formatter's words and numeric
  edges.
- `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2 hold the re-pinned
  `src/App.tsx` SHA-256. On the branch it is `35adefc8…`; after merging `origin/main` `9f03f3e96`, the
  merged `src/App.tsx` SHA-256 is `da4b5500c424d2cdd1d391913b0ec87fef8649ab12fc3f648c86caf4007f5dc8`.

### Look method and limits

- Built with `npm run build` (keeper direction, base `/`) on `64fea1b3c` before and on this branch
  after; `npm run preview` on port 3021 served `dist`.
- Forced skew: `page.addInitScript` replaced `window.Date` with a class whose zero-argument
  constructor and `Date.now()` return the real time minus 26 minutes. The app's existing
  `recordServerDateHeaderSkew` then recorded ~+1,560,000 ms from the preview server's `Date`
  header, setting `clockDriftWarning`; no app state was injected directly.
- Service workers and caches were cleared before each reload so the entry script in the page was
  the build named above (`index-C9n1I62p.js` before, `index-DBwo6Vmc.js` after).
- Console open: the banner added no console output; the preview origin logged a 403 for
  `manifest.webmanifest` and a blocked Cloudflare beacon script (`static.cloudflareinsights.com`).
- Not proven: a real Cricket Icon 5 render, real phone clock drift, Safari/Firefox, or the
  `Dismiss` click path beyond the existing button handler (unchanged).
