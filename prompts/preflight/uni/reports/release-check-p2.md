<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Check, half 2 | 2026-12-25T03:48:00Z | nora | 0.1.0-alpha.4@2826c9cc1

## Verdict
FLAG (flagged=4 unresolved=4) — the gates, build, chunk graph, hidden-omission check, subpath build and machine version check are green at `2826c9cc1`; CI run `51737720178` on `main` `ff9003e37` closes coverage and browser reflow for that commit; gap 1 remains open because main moved after the sweep stamp, and Kim's three human rows remain open.

## Inventory
- Sweep freshness: the alpha.4 sweep reports 17/17 completed with `missing: []`, and `docs/preflight-state.json` names `active_branch: main` with 17 completed entries at `8565af041` (2026-12-25; `preflight-state.mjs --require-sweep --branch main --version 0.1.0-alpha.4` exited 0 on that branch before landing and landed as merge `c05ef2c67`). Read-back on `origin/main` `c05ef2c67` exits 1 with `phase_a_scope_delta`: 13 Phase-A scope files changed after `8565af041` while the train waited, so gap 1 remains open (see `docs/agent/state/ALPHA4-SWEEP-MAIN-2026-12-25.md`).
- Full gate: `verify:gates` PASS, 53 of 53. `verify:coverage` NOT RUN on this machine — it did not finish inside the 5-minute command limit on this machine. `verify:test-baseline` NOT RUN on this machine — the full `npm run verify` chain did not reach it after coverage stopped. CI run `51737720178` on `main` `ff9003e37` (2026-12-25, workflow `CI`, conclusion `success`, started 06:13Z, finished 06:21Z) passed all four jobs: `Classify changed paths`, `schema-guard / check-migration`, `Build & Size Checks`, and `Test, Typecheck & Build` (which runs `verify:coverage` and `verify:test-baseline`). This CI result covers commit `ff9003e37` only; later commits are not covered by that run.
- Browser reflow: `verify:reflow-browser` BLOCKED on this machine — Chromium is installed, but the system library `libnspr4` is missing and `scripts/setup-browser-libs.sh` failed on apt signing keys. CI run `51737720178` on `main` `ff9003e37` (2026-12-25, workflow `CI`, job `Test, Typecheck & Build`) PASS — it installs the headless browser and verifies every screen at 400% and 200% zoom. This CI result covers commit `ff9003e37` only; later commits are not covered by that run.
- Build and build stamp: `npm run build` PASS at `2826c9cc` — 186 dist files, 8,201,798 B, precache 123 entries / 4639.80 KiB.
- Chunk graph and hidden omission: `verify:chunks` PASS. `verify:hidden-omission` PASS — 16 hidden screens absent, 123/133 precache entries, 4642 KiB of 4655.
- Subpath and indexability: `npm run build -- --base="/A3-5/"` PASS with `robots.txt`, `sitemap.xml` and `404.html`; `verify:site-identity` PASS. Root rebuild PASS; `verify:indexability` PASS.
- Bundle sanity: against alpha.3 (from the 2026-12-24 report: 6,246,212 B, 184 files, 127 entries / 4607.72 KiB): raw files +31.3%, precache +32.08 KiB. Kim accepted the 30% growth for `sqlite-wasm`.
- Tag mechanics: no tags on origin; next tag would be `v0.1.0-alpha.4`; Android `versionCode` 3 against previous 2.
- Recovery plan: anchors now read `version=0.1.0-alpha.4`, `schema=6`, `apk=3`, `next=v0.1.0-alpha.5`. The stale alpha.4 hotfix line is gone.
- Human rows open: `release-post-merge-smoke`, `release-offline-reload`, `account-verification-strings`. These are Kim's.

## Unresolved
| Finding | Why | Owner action |
| --- | --- | --- |
| Gap 1: alpha.4 sweep freshness on current `main` | Sweep was clean at `8565af041` before landing, but read-back on `origin/main` `c05ef2c67` exits 1 with `phase_a_scope_delta` after 13 Phase-A scope files changed while the train waited (merge `9e80c1b62` changed 4, merge `ecf126c1a` changed 9) | Next sweep run: start at `a11y-check` on newest main, rerun 17/17, stamp and land only when `preflight-state --require-sweep --branch main` exits 0 on main after merge |
| `release-post-merge-smoke` is open (`src/domain/humanAttentionRegister.ts:111`) | Human-only row: needs a person on a fresh incognito window of the live URL | Kim: load the live URL fresh, confirm the version string and zero console errors, then close the row in the register |
| `release-offline-reload` is open (`src/domain/humanAttentionRegister.ts:127`) | Human-only row: needs a device in airplane mode | Kim: load online, switch to airplane mode, reload and confirm it opens from cache, then close the row |
| `account-verification-strings` (absorbs `account-search-console` and `account-bing`) is open and hard (`src/domain/humanAttentionRegister.ts:695-712`, note line 704) | Owner-only secrets and search-console work; cannot be done in this chat | Kim: add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `INDEXNOW_KEY` under repository Actions secrets, verify both properties and submit the sitemap, then close the row |

## Files Changed
- `prompts/preflight/uni/reports/release-check-p2.md`

SEVERITY: crit=0 high=1 med=0 low=3 info=0
