SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-25

# Remaining work — hand page

## PART 1 — FOR HUMANS

This is a hand-written map of where remaining work lives. It is a pointer, not a ledger, and no script generates it.

**Where the work is.** Open rows are the `[TODO]` rows of the plan files in `AskKim/staging` `plans/`. The plan files are the record. State pages and findings pages in A3-5 hold what each row found.

**How to take work.** Open the plan file and read its own `next_action`. Work one row per landing through the Merge Train. The Merge Train is the one process that writes `main`: your commit goes onto a `queue-*` branch, and the train merges it, rebuilds the generated files and runs the gates. `docs/agent/rules/LANDING.md` owns the detail. In the wire entry, record the two UTC times — when the commit was ready and pushed, and when the merge landed — and the wait between them in minutes.

**Owner-only rows.** Work only the owner can do lives in `HUMAN_QUEUE.md` at the repo root, the single owner queue, with `hard` and `soft` tiers (`src/domain/humanAttentionRegister.ts` mirrors it for the app and checks). Do not decide an owner row inside a coding run.

**Retired.** Do not look for the plans queue, `plans:index`, `plans:claim`, `verify:plans`, `verify:remaining-work`, `verify:plan-freshness`, or the `docs/plans/` folder in A3-5. They are gone from this repo.

## Pre-v4 open items — Kim's list (2026-12-25)

Kim clears this list before she tags v4. Owners: Kim 13, Bea 1, Nora 1, chats 10.

One row per open item. This list pulls only what the records call open, empty or unresolved. It
invents no owner and no reason. Owners are as the record names them; `chats` is the wire chat at
`docs/agent/team/wire/chats.md`, whose wire entry takes the shape 19 next jobs as its next job.

| Open item | Owner | One step that closes it | Where it is recorded |
| --- | --- | --- | --- |
| `release-post-merge-smoke` | Kim | Open the live URL in a fresh incognito window, confirm the version string and zero console errors, then close the row. | `ALPHA4-SWEEP-MAIN-2026-12-25.md` "Next turn starts here" item 3; `release-check-p2.md` Unresolved table; `src/domain/humanAttentionRegister.ts:111` |
| `release-offline-reload` | Kim | Load the deployed app once online, switch the device to airplane mode, reload and confirm it opens from the cache, then close the row. | `ALPHA4-SWEEP-MAIN-2026-12-25.md` "Next turn starts here" item 3; `release-check-p2.md` Unresolved table; `src/domain/humanAttentionRegister.ts:127` |
| `account-verification-strings` | Kim | Add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` and `INDEXNOW_KEY` under repository Actions secrets, verify both properties and submit the sitemap, then close the row. | `ALPHA4-SWEEP-MAIN-2026-12-25.md` "Next turn starts here" item 3; `release-check-p2.md` Unresolved table; `src/domain/humanAttentionRegister.ts:695-712` |
| `report-dto` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `report-dto`; `src/app/adminModuleReference.ts` chart row |
| `p2p-sync` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `p2p-sync`; `src/app/adminModuleReference.ts` chart row |
| `cloud-sync` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `cloud-sync`; `src/app/adminModuleReference.ts` chart row |
| `economics` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `economics`; `src/app/adminModuleReference.ts` chart row |
| `healthReference` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `healthReference`; `src/app/adminModuleReference.ts` chart row |
| `binder` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `binder`; `src/app/adminModuleReference.ts` chart row |
| `youth-4h-books` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `youth-4h-books`; `src/app/adminModuleReference.ts` chart row |
| `youth-ffa-books` reason line (chart `hideNote`) | Kim | Give the reason the module is hidden, so its chart `hideNote` row can be filled. | `SHAPE-70-REASON-LINES-2026-12-25.md` "Rows that stayed empty (8)" row `youth-ffa-books`; `src/app/adminModuleReference.ts` chart row |
| `evans` keep-off row: real-file proof | Kim | Supply a real Evans XML export from her Evans program (not `.XPEDX`) to import as the unhide proof. | `MODULE_KEEP_OFF.md` row `evans`; `EVANS-READER-1-2026-12-21.md` Part 2 "Still needs" |
| Security F8 third-party action tags | Kim | Decide whether the no-SHA-pinning policy stays; if it changes, pin `setup-bun` and `setup-gradle` to SHA. | `ALPHA4-SWEEP-MAIN-2026-12-25.md` step results (security-check F8/F9 unresolved); `prompts/preflight/uni/reports/security-check.md` Unresolved table |
| `evans` hidden-bytes room ruling | Bea | Rule where the hidden-evans bytes go when the module is unhidden. | `MODULE_KEEP_OFF.md` row `evans`; `EVANS-READER-1-2026-12-21.md` Part 2 "Still needs" |
| Release check half 2 re-run after gap 1 | Nora | Re-run the release check half 2 once gap 1 closes on `main`. | `prompts/preflight/uni/reports/release-check-p1.md` Unresolved table; `release-check-p2.md` verdict; `ALPHA4-SWEEP-MAIN-2026-12-25.md` |
| Gap 1: alpha.4 sweep freshness on current `main` | chats | Rerun the 17 sweep steps on newest `main` starting at `a11y-check`, stamp `docs/preflight-state.json`, and land only when `preflight-state --require-sweep --branch main --version 0.1.0-alpha.4` exits 0 on `main` after the merge. | `ALPHA4-SWEEP-MAIN-2026-12-25.md` "Where it stopped" and "Next turn starts here"; `release-check-p2.md` Unresolved row 1 |
| Row 72 `TAB-CLOSE-SAVE-TEST-GAP-1` | chats | Add a named test that cuts a real OPFS write, closes and reopens the tab and renders the notice; add a backup mark case to `interruptedActionStartup.test.tsx`. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 72 and "Next jobs named by this sweep" |
| Row 73 `HALF-WRITE-NOTICE-1` | chats | Add a rendered test that stages a CSV, reloads with the preview up and no pairing created, pins the notice and checks it clears after the import. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 73 and "Next jobs named by this sweep" |
| `SHAPE7-ACCEPT-DEFAULT-1` red-first test and 1280 look | chats | Add a named red-first test for the row and look at step 3 at 1280 wide. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 25 and "Next jobs named by this sweep" |
| A11Y F2 no `contentinfo` landmark test | chats | Add a rendered test for the footer landmark. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 40 and "Next jobs named by this sweep" |
| A11Y F3 Add Task blank submit test | chats | Add a rendered test that pins the alert and the two ARIA attributes. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 41, "Next jobs named by this sweep" and "The three rows most likely to hurt a keeper" |
| A11Y F4 hidden file inputs test | chats | Add a rendered test for the four hidden input names. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 42 and "Next jobs named by this sweep" |
| `TEN_MINUTES R4` Economics sentence test | chats | Add a test that pins the absence of the Economics sentence. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 4 and "Next jobs named by this sweep" |
| `COUNT-S12-01` due-soon card `+N more` test | chats | Add a test that pins the `+N more` line. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 38, "Next jobs named by this sweep" and "The three rows most likely to hurt a keeper" |
| Security F6 PBKDF2 floor test | chats | Add a test that reads `DEFAULT_PBKDF2_ITERATIONS`. | `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md` row 49, "Next jobs named by this sweep" and "The three rows most likely to hurt a keeper" |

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
- Owner-only work is the `hard` and `soft` tiers in `HUMAN_QUEUE.md` (mirrored in `src/domain/humanAttentionRegister.ts`); do not decide an owner row in a coding run.
- Land one row per landing through the Merge Train (`docs/agent/rules/LANDING.md`). The wire entry records the two UTC times and the wait in minutes.
- The five V4 engine prep sets in `AskKim/staging` `plans/completed/` (`v4-engine-prep-set-1-of-5-boundary-hooks.md` through `-5-of-5-route-descriptors.md`) are done. The prep came before the V4 engine extraction, and the extraction waited for the move to V4 (`0.1.0-alpha.4`), where the project is now.
