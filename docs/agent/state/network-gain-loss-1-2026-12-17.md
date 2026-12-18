SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1` network gain/loss walk and fixes (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Findings page: `NETWORK_GAIN_LOSS_2026-12-17.md` — retired 2026-12-18; carried by docs/plans/workorder-network-gain-loss-1.yaml and docs/plans/workorder-after-tag-tidy.yaml (single merged page; the old `NETWORK_GAIN_LOSS_1_2026-12-17.md` was merged into it under Bea's 17:40 item).

Work order `NETWORK-GAIN-LOSS-1` walked every way A3-5 gains or loses network at 390 × 844 online and offline from fresh `origin/main` `e18cb4ad2` in `AskKim/A3-5`. Cold start offline, offline add, reconnect, Wi-Fi/cellular and airplane-mode transitions kept data with no panic. Three panic or stale-screen defects were fixed with red-first tests: stale manual-offline notice (`NETWORK-GAIN-LOSS-1-MANUAL-OFFLINE-NOTICE-STALE-1`, also closes `QUEUE-STALE-2`), unbounded build-stamp fetch (`NETWORK-GAIN-LOSS-1-BUILD-STAMP-HANG-1`) and OCR lazy-import before timeout (`NETWORK-GAIN-LOSS-1-OCR-IMPORT-HANG-1`). Recorded, not fixed: `NETWORK-GAIN-LOSS-1-UPDATE-CHECK-HANG-1`, `NETWORK-GAIN-LOSS-1-GCAL-HANG-1` and `NETWORK-GAIN-LOSS-1-GCAL-CONNECT-OFFLINE-1` (boot bundle closure has ~25 B of room after the merge, less than the 51–281 B needed without a budget change), `NETWORK-GAIN-LOSS-1-SW-NAV-FLAKY-1`, `NETWORK-GAIN-LOSS-1-CAPTIVE-NO-AUTOCHECK-1`, `NETWORK-GAIN-LOSS-1-ONLINE-NO-RETRIGGER-1`, plus the existing `QUEUE-STUCK-1`–`QUEUE-STUCK-8`, `QUEUE-STALE-1` and `QUEUE-UI-3`.

## PART 2 — FOR AI / DEVELOPERS

- **Defects fixed:** `NETWORK-GAIN-LOSS-1-MANUAL-OFFLINE-NOTICE-STALE-1`, `NETWORK-GAIN-LOSS-1-BUILD-STAMP-HANG-1`, `NETWORK-GAIN-LOSS-1-OCR-IMPORT-HANG-1`.
- **Defects recorded:** `NETWORK-GAIN-LOSS-1-UPDATE-CHECK-HANG-1`, `NETWORK-GAIN-LOSS-1-GCAL-HANG-1`, `NETWORK-GAIN-LOSS-1-GCAL-CONNECT-OFFLINE-1`, `NETWORK-GAIN-LOSS-1-SW-NAV-FLAKY-1`, `NETWORK-GAIN-LOSS-1-CAPTIVE-NO-AUTOCHECK-1`, `NETWORK-GAIN-LOSS-1-ONLINE-NO-RETRIGGER-1`; existing queue rows unchanged.
- **Code anchors:** `src/storage/storageProtection.ts` `setManualOfflineMode`; `src/components/AdminBuildStamp.tsx` `runCheck`; `src/storage/feedTagOcr.ts` and `src/storage/pedigreeOcrScanner.ts` `runTesseract*WithTimeout`.
- **Checks:** focused suites 59/59 pass after fixes and 2 new tests failed red before; 8 neighbouring network/offline suites 114/114 pass; `npm run build` exit 0; `verify:chunks` and `verify:bundle-budget` pass inside the unchanged 1213 KiB boot ceiling.
- **Files added/edited:** this page, the findings page, new and edited tests above, README rows in `docs/README.md` and `docs/agent/README.md`, wire entry in `docs/agent/team/wire/chats.md` + `INDEX.md`.
