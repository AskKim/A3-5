SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-25

# Remaining work — hand page

## PART 1 — FOR HUMANS

This is a hand-written map of where remaining work lives. It is a pointer, not a ledger, and no script generates it.

**Where the work is.** Open rows are the `[TODO]` rows of the plan files in `AskKim/staging` `plans/`. The plan files are the record. State pages and findings pages in A3-5 hold what each row found.

**How to take work.** Open the plan file and read its own `next_action`. Work one row per landing through the Merge Train. The Merge Train is the one process that writes `main`: your commit goes onto a `queue-*` branch, and the train merges it, rebuilds the generated files and runs the gates. `docs/agent/rules/LANDING.md` owns the detail. In the wire entry, record the two UTC times — when the commit was ready and pushed, and when the merge landed — and the wait between them in minutes.

**Owner-only rows.** Work only the owner can do lives in `src/domain/humanAttentionRegister.ts`, the human queue, with `hard` and `soft` tiers. Do not decide an owner row inside a coding run.

**Retired.** Do not look for the plans queue, `plans:index`, `plans:claim`, `verify:plans`, `verify:remaining-work`, `verify:plan-freshness`, or the `docs/plans/` folder in A3-5. They are gone from this repo.

## Pre-v4 open items — Kim's list (2026-12-25)

Kim clears this list before she tags v4. Owners: Kim 5, Bea 1, Nora 1, chats 10.

One row per open item. This list pulls only what the records call open, empty or unresolved. It
invents no owner and no reason. Owners are as the record names them; `chats` is the wire chat at
`docs/agent/team/wire/chats.md`, whose wire entry takes the shape 19 next jobs as its next job.

| Open item | Owner | One step that closes it | Where it is recorded |
| --- | --- | --- | --- |
| `release-post-merge-smoke` | Kim | Open the live URL in a fresh incognito window, confirm the version string and zero console errors, then close the row. | `prompts/preflight/uni/reports/release-check-p2.md` Verdict and Unresolved table; `src/domain/humanAttentionRegister.ts:111` |
| `release-offline-reload` | Kim | Load the deployed app once online, switch the device to airplane mode, reload and confirm it opens from the cache, then close the row. | `prompts/preflight/uni/reports/release-check-p2.md` Verdict and Unresolved table; `src/domain/humanAttentionRegister.ts:127` |
| `account-verification-strings` | Kim | Add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` and `INDEXNOW_KEY` under repository Actions secrets, verify both properties and submit the sitemap, then close the row. | `prompts/preflight/uni/reports/release-check-p2.md` Verdict and Unresolved table; `src/domain/humanAttentionRegister.ts:695-712` |
| `report-dto` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:357 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:357` hideNote |
| `p2p-sync` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:269 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:269` hideNote |
| `cloud-sync` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:280 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:280` hideNote |
| `economics` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:466 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:466` hideNote |
| `healthReference` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:586 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:586` hideNote |
| `binder` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:597 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:597` hideNote |
| `youth-4h-books` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:619 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:619` hideNote |
| `youth-ffa-books` reason line (chart `hideNote`) — CLOSED 2026-12-29: reason stands in src/app/adminModuleReference.ts:630 (Kim's ruling 2026-12-29; checked 2026-12-29 by adminModuleReference.test.ts). | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `src/app/adminModuleReference.ts:630` hideNote |
| `evans` keep-off row: real-file proof | Kim | Supply a real Evans XML export from her Evans program (not `.XPEDX`) to import as the unhide proof. | `MODULE_KEEP_OFF.md` row `evans` |
| Security F8 third-party action tags | Kim | Decide whether the no-SHA-pinning policy stays; if it changes, pin `setup-bun` and `setup-gradle` to SHA. | `docs/decisions/decisions.json` `2026-12-09-no-action-sha-pinning`; `docs/THREAT_MODEL.md:186`; `.github/workflows/deploy-pages.yml:90`, `.github/workflows/release.yml:244` |
| `evans` hidden-bytes room ruling | Bea | Rule where the hidden-evans bytes go when the module is unhidden. | `MODULE_KEEP_OFF.md` row `evans`; `docs/agent/team/wire/bea.md:25` |
| Release check half 2 re-run after gap 1 | Nora | Re-run the release check half 2 once gap 1 closes on `main`. | reports gone; only run templates `prompts/preflight/uni/run/release-check-p1.md`, `prompts/preflight/uni/run/release-check-p2.md` remain; `prompts/preflight/uni/reports/final-report.md:29,40` says not-run |
| Gap 1: alpha.4 sweep freshness on current `main` — CLOSED 2026-12-30: sweep commit `f860160ac`, merge `4dcd586d8`; 26 of 26 steps stamped; `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` exited 0 on `main` at `4dcd586d8`; FAIL steps: a11y-check (browser walk blocked), spaghetti-audit (bloat and duplicates), reusability-check (duplicate helpers), engine-hygiene (verify:inventory missing), attribution-audit (25 notices missing), platform-check (browser matrix blocked), crawl-guide (search verification missing), ci-guide (external queue red and PERF unverified), click-through (browser blocked); `preflight:report`: 7 high, 6 med, 5 info open. | chats | Rerun the 17 sweep steps on newest `main` starting at `a11y-check`, stamp `docs/preflight-state.json`, and land only when `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` exits 0 on `main` after the merge. | `prompts/preflight/uni/reports/release-check-p2.md` Inventory and Unresolved row 1 |
| Row 72 `TAB-CLOSE-SAVE-TEST-GAP-1` — CLOSED 2026-12-29: rendered test landed, code `83acd5679`, merge `60740b005`; checked 2026-12-29 at `src/components/__tests__/saveCutInterruptedNotice.render.test.tsx`; backup mark case at `src/hooks/__tests__/interruptedActionStartup.test.tsx:59` | chats | Add a named test that cuts a real OPFS write, closes and reopens the tab and renders the notice; add a backup mark case to `interruptedActionStartup.test.tsx`. | `src/components/__tests__/saveCutInterruptedNotice.render.test.tsx` |
| Row 73 `HALF-WRITE-NOTICE-1` — CLOSED 2026-12-29: rendered test landed, code `af964b730`, merge `513a546f9`; checked 2026-12-29 at `src/components/__tests__/halfWriteImportNotice.render.test.tsx` | chats | Add a rendered test that stages a CSV, reloads with the preview up and no pairing created, pins the notice and checks it clears after the import. | `src/components/__tests__/halfWriteImportNotice.render.test.tsx` |
| `SHAPE7-ACCEPT-DEFAULT-1` red-first test and 1280 look — CLOSED 2026-12-29: red-first test landed, code `1344e4a8b`, merge `95bf5ada5`; checked 2026-12-29 at `src/components/__tests__/gettingStarted.render.test.tsx` (`SHAPE7-ACCEPT-DEFAULT-1: hides the Finish with sample herd shortcut once Add your first animal is chosen`) | chats | Add a named red-first test for the row and look at step 3 at 1280 wide. | `src/components/__tests__/gettingStarted.render.test.tsx` |
| A11Y F4 hidden file inputs test — CLOSED 2026-12-29: rendered tests landed, code `42e18008e`, merge `6a1d24e5c`; checked 2026-12-29 at `src/components/__tests__/adminRescueRestore.render.test.tsx:54`, `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx:768`, `src/components/__tests__/wipedStorageRecoveryReport.render.test.tsx:150`, `src/components/__tests__/healthReferencePanel.deep.render.test.tsx:752` | chats | Add a rendered test for the four hidden input names. | `src/components/__tests__/adminRescueRestore.render.test.tsx`; `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`; `src/components/__tests__/wipedStorageRecoveryReport.render.test.tsx`; `src/components/__tests__/healthReferencePanel.deep.render.test.tsx` |
| `TEN_MINUTES R4` Economics sentence test — CLOSED 2026-12-29: absence assertion landed, code `951a045f1`, merge `f35857aef`; checked 2026-12-30 at `src/components/__tests__/breedingScreen.deep.render.test.tsx:582` | chats | Add a test that pins the absence of the Economics sentence. | `src/components/__tests__/breedingScreen.deep.render.test.tsx:582` |
| `COUNT-S12-01` due-soon card `+N more` test — CLOSED 2026-12-28: test landed on main, code `11eaf4e20`, merge `329123471`; checked 2026-12-29 at `homeSpeciesScreenFlows.render.test.tsx:649` | chats | Add a test that pins the `+N more` line. | `docs/agent/team/wire/chats.md:108`; `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx:649` |
| Shape 62 remaining locale and clock assumptions — CLOSED 2026-12-31: locale sweep + gate landed, code `8d3f3d461` (locale `56eb216bb`, gate `3bed6cb4b`), merge `47c097b62`; checked 2026-12-31 by `src/domain/__tests__/localeFormatter.test.ts` (6), `src/domain/__tests__/backupTimestampSlug.test.ts` (2), `src/domain/__tests__/verifyLocaleFormatter.test.ts` (6), `npm run verify:locale-formatter`, and `modularLayerArchitecture.test.ts` on fresh `main`; shared formatter `src/domain/localeFormatter.ts`; UTC file names `src/domain/backupTimestampSlug.ts`; AdminBuildStamp UTC fix `f05cb3dc4`; row 53 engine pin stays open. | chats | Take the remaining shape 62 items not fixed by `38b5b6e7f` and `f8e7d262d`: unlabelled local/UTC file names and build-stamp zone (`src/domain/exporters/registry/shared.ts:16`, `src/components/AdminBuildStamp.tsx:144-150`), and the en-US 12-hour, US slash-order and English month/day/holiday displays in C and D; ask Kim first for any keeper-visible wording or format call. | shape 62 locale sweep on base `28fd49a75`; UTC-day defects fixed in `38b5b6e7f`, raw-clock fixes in `f8e7d262d` |
| Shape 62 engine CSV default date slug | Kim | Decide when to pin `@askkim/offline-pwa-engine` `0.1.0-alpha.6` (engine `main` `b56b7ce` fixes the default) and feed the app's clock skew into the engine's `setCoreClockSkewMs`; the dev preview precache has no room for the engine growth now. The three app-side raw-clock rows (`src/domain/calendarImportSample.ts:78`, `src/components/FactoryResetPanel.tsx:74`, `src/domain/lostAndFound.ts:202`) are fixed in `f8e7d262d` and were re-checked on `main` `601b9d718`. The shape 19 sweep on 2026-12-29 found the closed `HUMAN_QUEUE.md` row `decision-engine-csv-local-day-slug` has no A3-5 check behind it, so this row stays open. | shape 62 locale sweep; `HUMAN_QUEUE.md` `decision-engine-csv-local-day-slug`; engine `b56b7ce` |

Six open calls in Kim's words:

- Who owns `BIND-2`?
- Who owns `HIDE-CROSSBREED-1`?
- Does Security F9 get an owner, or does it stay info?
- Who runs the full-history secret scan?
- Do the sweep FLAGs (`a11y-check`, `spaghetti-audit`, `agent-optimization-audit`, `platform-check`, `crawl-guide`) get owners?
- Do the scan and the FLAGs block the v4 tag?

## PART 2 — FOR AI / DEVELOPERS

- This page is hand-written; edit it by hand. Nothing regenerates it, and `.gitattributes` has no `merge=ours` entry for it.
- Open work is the `[TODO]` rows in the YAML plan files under `AskKim/staging` `plans/`. The plan files own the row text, `next_action`, files, acceptance checks and blockers.
- State pages under `docs/agent/state/` and findings pages under `docs/agent/findings/` hold the evidence each row found.
- Owner-only work is the `hard` and `soft` tiers in `src/domain/humanAttentionRegister.ts`, the human queue; do not decide an owner row in a coding run.
- Land one row per landing through the Merge Train (`docs/agent/rules/LANDING.md`). The wire entry records the two UTC times and the wait in minutes.
- The five V4 engine prep sets in `AskKim/staging` `plans/completed/` (`v4-engine-prep-set-1-of-5-boundary-hooks.md` through `-5-of-5-route-descriptors.md`) are done. The prep came before the V4 engine extraction, and the extraction waited for the move to V4 (`0.1.0-alpha.4`), where the project is now.
