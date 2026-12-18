SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `HOME-BANNER-CALM-1` (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Findings page: [`docs/agent/findings/HOME_BANNER_CALM_1_2026-12-18.md`](../findings/HOME_BANNER_CALM_1_2026-12-18.md).

Normal Home is one calm stack: merged sample notice (terracotta warning when real records sit beside
sample animals, short sage line when sample-only, nothing when real-only), one compact backup row,
and the scoring/tier card as a compact collapsed row with its device tier summary. The card stays
collapsed always on normal Home; onboarding keeps its old behaviour. The Windows portable repaint
fault after closing the tier panel could not be reproduced on Linux/headless Chromium and no fix was
made for it; the findings page records the repro note, what was checked, and what to record next.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `HOME-BANNER-CALM-1`, base fresh `origin/main` `40f787007` in `AskKim/A3-5`.
- **Code:** merged Home notice in `src/components/SampleDataNudges.tsx` (states from
  `sampleSetup`); compact backup row and empty-state-only `SampleDataNotice` in
  `src/components/HomeSpeciesScreen.tsx`; store props in `src/components/routes/home.tsx`; Home
  excluded from the shell backup banner and unused `vaultBannerLock` removed in `src/App.tsx` (boot
  relocked via `npm run relock:boot -- --write`); compact always-collapsed normal-Home tier row in
  `src/components/DeviceCapabilityCard.tsx`.
- **Tier-card choice:** collapsed always, not only after first view: no new persisted seen-state,
  full details are one tap away and in Settings.
- **Tests:** `src/components/__tests__/homeCalmBanner.render.test.tsx` (new),
  `src/components/__tests__/sampleDataNudges.render.test.tsx`,
  `src/components/__tests__/DeviceCapabilityCard.test.tsx`,
  `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`. Red-first 3 files / 8 failed, 34
  passed; after the fix 4 files / 76 tests passed.
- **Checks:** `npx tsc --noEmit`, `npm run build`, `npm run verify:gates`, `npm run
  verify:bundle-budget` passed. Keeper boot 25 chunks / 1,242,082 B = 1212.97 KiB (reported 1213 KiB)
  against 1213 KiB (baseline 1,242,093 B, -11 B); dev preview 25 chunks / 1216 KiB reported against
  1217 KiB allowance. See findings page for the full budget lines.
- **Overlay investigation:** closed `DeviceCapabilityCard` returns `null`; no portal, fixed leftover
  layer, stale measure or body lock found in Home components; only persistent backdrop layers are the
  shell sticky header `backdrop-blur-md` (all widths, also phone browser) and fixed `MobileBottomNav`
  (`md:hidden`). Regression test asserts dismiss leaves no overlay/body lock. Windows portable fault
  remains unconfirmed and unreproduced; repro note in findings page.
- **Docs:** `docs/README.md`, `docs/agent/README.md`, plain quick check in
  `docs/agent/PHONE_TEST_LIST.md`, wire entry in `docs/agent/team/wire/chats.md`.
- **Housekeeping:** temporary `/tmp/base-home-check` worktree removed; no tracked scratch/claim file
  or temp branch from this chat remains; kept files and live repo untouched. No gate, ceiling, budget,
  master prompt or other queued fix changed.
