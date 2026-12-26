SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R7 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R7` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (Platform: platform-check HIGH 1, MED 1, INFO 3). MED: `npm run check:worker-update` failed its offline row at 9 of 16; the 7 hidden routes not published were growth, shows, e-legs, calendar, economics, reports and journal. Pick either offline-route those 7 or align the worker-update route list with the published set. HIGH: iOS/WKWebView SQLite routing has no Apple host code in this tree; it belongs to the Apple release and the owner. INFO 3 are the HUM-3 device rows.

**Proof line:** `npm run check:worker-update` exits 0 and `npm run build` passes. No iOS code is written in A3-5.

**Base:** `AskKim/A3-5` `origin/main` `82441fbb1`.

## PART 1 — FOR HUMANS

The MED was already fixed on `origin/main` by `cc2788d84`, so this run changed no source, check or test. It re-checked the row and closes it with the evidence.

1. **Route decision: option 2 — align the check with the published set.** The 7 named routes (`growth`, `shows`, `e-legs`, `calendar`, `economics`, `reports`, `journal`) are hidden modules in `src/app/contentPluginManifest.ts`, so the keeper build does not publish them. The 9 passing deep-linkable routes (`dashboard`, `herd`, `bench`, `breeding`, `tasks`, `pedigree`, `memo`, `importExport`, `settings`) are the visible ones. No app offline route is missing.
2. **What was already on main.** `cc2788d84` changed `scripts/check-worker-update.ts` from `visibleDeepLinkRoutes([] as string[])` to `visibleDeepLinkRoutes(HIDDEN_MODULE_IDS)`. The check now tries only the 9 published deep-linkable routes instead of all 16 names.
3. **Result.** `npm run check:worker-update` exits 0. The offline row reads **9 of 9 routes opened, on the second build** (all five table rows PASS). The row's `9 of 16` was measured before `cc2788d84`; a `16 of 16` result would need the 7 hidden modules published, which is not this row and would widen the job.
4. **Left alone.** The HIGH iOS/WKWebView SQLite item is the owner row `hold-ios-host-wrapper-code` already queued by `cc2788d84`; it was not edited. The three INFO rows are HUM-3 device rows and stay as recorded. No gate, ceiling, prompt, `AGENTS.md`, workflow, engine pin, deploy script or new automated test changed. No iOS code was written.

## PART 2 — FOR AI / DEVELOPERS

- `scripts/check-worker-update.ts` at base `82441fbb1` calls `visibleDeepLinkRoutes(HIDDEN_MODULE_IDS)` at the offline loop.
- Route split: `DEEP_LINKABLE_ROUTE_NAMES` has 16 names. `visibleDeepLinkRoutes(HIDDEN_MODULE_IDS)` returns 9: `dashboard`, `herd`, `bench`, `breeding`, `tasks`, `pedigree`, `memo`, `importExport`, `settings`. The 7 hidden names are `growth`, `economics`, `reports`, `journal`, `shows`, `e-legs`, `calendar`.
- `npm run check:worker-update` at `82441fbb1`: exit 0. `offline: 9 of 9 routes opened, on the second build`; precache 121 entries; 1 revision of `index.html`; first visit with a blocked worker rendered. PASS line: `a keeper picks up the new build and nothing old is kept`.
- `npm run build`: exit 0.
- Changed in this run: this page, its row in `docs/README.md` and its line in `docs/agent/LIVE_DOCS.txt` only.

### Limits

- The check ran against the existing tree; no source change was needed to make it pass.
- The row's `9 of 16` output was not reproduced because the fix commit `cc2788d84` is already on the base.
- The HIGH iOS owner row and the HUM-3 INFO rows were not re-checked in a device or Apple host; they stay as recorded.
