SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Pre-v4 open items — the A3-5 scorecard (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25
**Base:** `AskKim/A3-5` `origin/main` `4b562e461`.

## PART 1 — FOR HUMANS

One row per open item that the five records name. This page pulls only what those records
call open, empty or unresolved. It invents no owner and no reason. Owners are as the record
names them; `chats` is the wire chat at `docs/agent/team/wire/chats.md`, whose wire entry
takes the shape 19 next jobs as its next job.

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

Could not classify: the open `[TODO]` plan rows in `AskKim/staging` `plans/` are not in this repo
and were not read; `S1`, `S2`, `S4`, `B1` and `B2` are recorded as done with no keeper risk, with
their next job named; `K3-POLISH-1`'s unwalked 1280 width, focus ring, arrow keys and Tag/Tattoo
merge are limits, not open rows; no open item in these five sources names Dana as owner.

Lines added by the 2026-12-25 lookup, each naming what its record is missing:

- `BIND-2` in `MODULE_KEEP_OFF.md` ("For a later run", defect BIND-2) gives no owner and no closing step; it only records that species and hub exports pass `includeBinders` and the support-bundle export does not.
- `HIDE-CROSSBREED-1` in `MODULE_KEEP_OFF.md` ("Controls held off without a module id") names Kim only as the 2026-12-15 ruling author; it gives no owner for the open item and no closing step.
- Security F9 (native vault plaintext) in `prompts/preflight/uni/reports/security-check.md` Unresolved table reads `INFO tracked` and `Existing documented follow-up; no new regression.`; it gives no owner and no closing step.
- The blocked full-history secret scan in `security-check.md` Unresolved table gives one closing step (`Run gitleaks/trufflehog or a longer \`git log -S\``), but it names no owner.
- The sweep step FLAGs (`a11y-check`, `spaghetti-audit`, `agent-optimization-audit`, `platform-check`, `crawl-guide`) in `ALPHA4-SWEEP-MAIN-2026-12-25.md` step results name no owner and no closing step; the state page does not call them open.
- V4 tag: the record does not say whether the blocked full-history secret scan blocks the v4 tag.
- V4 tag: the record does not say whether the sweep step FLAGs block the v4 tag.

## PART 2 — FOR AI / DEVELOPERS

- **What was read:** `docs/agent/state/SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md`, `docs/agent/state/REMAINING_WORK.md`, `docs/agent/state/SHAPE-70-REASON-LINES-2026-12-25.md`, `docs/agent/state/MODULE_KEEP_OFF.md`, `docs/agent/state/ALPHA4-SWEEP-MAIN-2026-12-25.md`, and the release-check and security reports those pages cite.
- **Scope kept:** only items those records call open, empty or unresolved. No app code, test, gate, prompt or `AGENTS.md` changed. No owner or reason was guessed.
- **Index rows:** `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`.
