<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Check, half 2 | 2026-12-25T03:48:00Z | nora | 0.1.0-alpha.4@2826c9cc1

## Verdict
FLAG (flagged=6 unresolved=6) — the gates, build, chunk graph, hidden-omission check, subpath build and machine version check are green at `2826c9cc1`; coverage did not run here, the browser reflow check is blocked, the sweep state still names the old sweep branch, and Kim's three human rows remain open.

## Inventory
- Sweep freshness: the alpha.4 sweep reports 17/17 completed with `missing: []`. On branch `preflight-alpha4-sweep-2026-12-24` the only blocked reason is `phase_a_scope_delta` (main moved on since the stamp). On `main` the blocked reasons are `branch_mismatch` and `phase_a_scope_delta`. The state file still names `preflight-alpha4-sweep-2026-12-24`, not `main`. At report-write time on current `main` `e3200ed44`, `preflight-state.mjs --require-sweep --branch main --version 0.1.0-alpha.4` exits 1 with `phase_a_scope_delta` and `branch_mismatch`, 322 scope paths changed since the stamp, and `resume_step_id: a11y-check`.
- Full gate: `verify:gates` PASS, 53 of 53. `verify:coverage` NOT RUN here — it did not finish inside the 5-minute command limit on this machine. `verify:test-baseline` NOT RUN here — the full `npm run verify` chain did not reach it after coverage stopped.
- Browser reflow: `verify:reflow-browser` BLOCKED — Chromium is installed, but the system library `libnspr4` is missing and `scripts/setup-browser-libs.sh` failed on apt signing keys.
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
| `docs/preflight-state.json` still names `preflight-alpha4-sweep-2026-12-24`, not `main`; blocked reasons are `branch_mismatch` and `phase_a_scope_delta` (gap 1) | Read-only gate: state was left alone. The plain-path alpha.4 sweep on current `main` `e3200ed44` did not finish in this turn — 17 sweep steps remain and 322 Phase-A-scope paths differ from the stamped commit `84e2d5c05` | Run the full 17-step alpha.4 sweep on `main` and stamp `docs/preflight-state.json` so it names `main` with no `branch_mismatch` and no `phase_a_scope_delta`, then re-run half 2 |
| `verify:coverage` NOT RUN here (gap 2), and `verify:test-baseline` was not reached | `verify:coverage` did not finish inside the 5-minute command limit on this machine; this half needs a machine with no time limit (CI does this) | Run the coverage half on CI or another machine with no 5-minute limit and record its result |
| `verify:reflow-browser` BLOCKED (gap 3) | Chromium is installed, but the system library `libnspr4` is missing and `scripts/setup-browser-libs.sh` failed on apt signing keys; this check needs Chromium's system libraries | Run `verify:reflow-browser` on a machine where Chromium's libraries are present and record its result |
| `release-post-merge-smoke` is open (`src/domain/humanAttentionRegister.ts:111`) | Human-only row: needs a person on a fresh incognito window of the live URL | Kim: load the live URL fresh, confirm the version string and zero console errors, then close the row in the register |
| `release-offline-reload` is open (`src/domain/humanAttentionRegister.ts:127`) | Human-only row: needs a device in airplane mode | Kim: load online, switch to airplane mode, reload and confirm it opens from cache, then close the row |
| `account-verification-strings` (absorbs `account-search-console` and `account-bing`) is open and hard (`src/domain/humanAttentionRegister.ts:695-712`, note line 704) | Owner-only secrets and search-console work; cannot be done in this chat | Kim: add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `INDEXNOW_KEY` under repository Actions secrets, verify both properties and submit the sitemap, then close the row |

## Files Changed
- `prompts/preflight/uni/reports/release-check-p2.md`

SEVERITY: crit=0 high=1 med=2 low=3 info=1
