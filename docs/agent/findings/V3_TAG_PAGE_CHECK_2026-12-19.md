SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# V3 tag page check — 2026-12-19

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `origin/main` `4b6cc98b8` before landing (initial read `bd2cc681b`, also read at `f5b4aff89`). `AskKim/staging` at `28fd5fc`; `AskKim/buffy` at `d8cc010`, with `agent/team/RULINGS_2026-12-19.md` last changed at `13ea139`.
**Job:** fresh-eyes read of `docs/agent/V3_TAG.md` and the tag blockers it names. Docs only. No source, test, workflow, deploy file, rule gate, ceiling or bundle value changed.

**State today (2026-12-21):** Still real in part — the fixed lines hold in `docs/agent/V3_TAG.md`, `scripts/chunk-budget.json` reason text still says 1,216 KiB dev (true on this tip), the `FULL-STORAGE-CRASHLOG-1` open line is now fixed by `203202da8` and pinned by `src/storage/__tests__/crashLoggerSelfReporting.test.ts` (test `names a full-store history loss in the crash log the keeper can read`), the offline five-path row is fixed in `docs/agent/V3_TAG.md` on `origin/main` `703315801` (see the row below), and the packet-3 plans blocker no longer exists because the plans queue was dropped.

## PART 1 — FOR HUMANS

The V3 tag page had three kinds of wrong or stale line: its scope still named the old two must-works
and said the importers and exporters were outside the tag; its build-ceiling sentence carried the
2026-12-18 numbers; and it had no line for the 2026-12-19 rule that offline handling fixes are a firm
tag block and Kim will do one phone check over them and the OAuth callback row. Its evidence links and
most of its device history hold on fresh `origin/main`.

I fixed the page's wrong or stale lines in this landing. I also fixed the same stale scope line in
`docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` and in the two README descriptions of `V3_TAG.md`.
Nothing was moved, deleted, renamed or taken out of a ceiling.

| Claim in `V3_TAG.md` or checked today | What the repo says now | Keep or fix |
| --- | --- | --- |
| Intro: "The importers and the exporters will not be near it" | Live decision `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3` (`level: rule`, `status: active`, `docs/decisions/decisions.json`) says CSV in and CSV out work fully at V3, and only the Evans and Everbreed (Hutch) imports move after V3 and before V4. `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md` repeats the live gate (moved there from `docs/agent/state/` before landing). | **Fixed.** Intro now puts CSV in and CSV out in the tag and only Evans/Everbreed after V3 and before V4. |
| "Two things make the tag": CSV import and reading records back out of the calendar | The live row sets the V3 gate as a friend importing their own herd through the CSV path, using the app for a day without a dead end, and getting their data out and in whole. It does not make the calendar read-back a separate bar. | **Fixed.** The bar is now the live row in Kim's words; the calendar read-back is named as one keeper action inside the day test. |
| Evans and Everbreed importers are out of this release, after V3 and before V4, no claim until a real export file proves it | Matches the active rule row and `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md`; no page promises them for V3. | **Keep.** |
| Kim's own files are not a bar and load with the Evans work | Matches the same active rule row and Kim's 2026-12-14 14:44 correction already recorded on the page. | **Keep.** |
| Admin and Developer durability under `ADMIN-DEV-BULLETPROOF-1`; Back Up Now under `DURABLE-BACKUP-NOW-1` / `BACKUP-NOW-1`; `AdminScreen.tsx`, `backupNowAction.ts`; D1 plan row; D2 waits after the tag | Both source files exist. `AskKim/staging/plans/workorder-durable-backup-now-1.yaml` marks D1 `[DONE]` and D2 `[TODO]` ("Wait for the tag and Kim's word"), and the plan's `next_action` says D2 waits for the V3 tag. | **Keep, and updated** the row to say D1 is DONE and D2 waits after the tag. |
| Boot ceilings unchanged at 1,213 KiB keeper and 1,216 KiB dev; dev-preview precache ceiling rose 4,935 to 4,939 KiB; keeper precache ceiling unchanged | `scripts/chunk-budget.json` has `boot.maxKiB` 1213 and `devPreview.bootAllowanceKiB` 4; `scripts/lib/chunk-budget-dev-preview.ts:204` computes the dev preview boot cap as `budget.boot.maxKiB + allowanceKiB`, which is 1,217 KiB. Current dev-preview `precacheKiB` is 4,955 (136 entries) and keeper `precacheKiB` is 4,639 (133 entries). The 4,935 to 4,939 rise is the Back Up Now ruling; later landings took the dev ceiling to 4,955. The plan D1 prose in staging and some `chunk-budget.json` reason prose still say 1,216; the enforced cap is 1,217. | **Fixed on the page:** 1,213 keeper, 1,217 dev (1,213 + 4 allowance), dev precache 4,955, keeper precache 4,639. The stale prose in the staging plan and budget reasons was left alone (a plan row edit is not this job). |
| Device history: A16 and iPhone 15 since 2026-12-13; A16 short chain fully done 2026-12-15; iPhone 15 crash fixed and checks handed to Bea; 2026-12-16 rabbits survived time, update and tab close; Storage Stress steps not run; bar not met; tag call Kim's | `AskKim/buffy` `agent/PHONE_TEST_LIST.md` records the short chain done and says the four pass boxes and every Storage Stress step box stay empty; delivery of the iPhone 15 detail is Bea's record. No page records a data-loss pass on both phones. | **Keep.** |
| Offline handling fixes are a firm tag block; Kim will do one phone check covering them and the OAuth callback row; the phone check has not happened | Not on the page before. `AskKim/buffy` `agent/PHONE_TEST_LIST.md` has the plain quick check for `OAUTH-CALLBACK-CROSSTALK-1` ("Connect Google Calendar, then check no Cloud Sync error"), with both pass boxes empty. `docs/agent/team/wire/chats.md` records `OAUTH-CALLBACK-CROSSTALK-1` landed (fix `78f61c53a`, merge `f13a4afb3`) and awaiting a real-device check. | **Added.** Both PART 1 and PART 2 say the offline handling fixes are a firm tag block, name the one phone check and the OAuth callback row, and say the check has not happened yet. |
| The testing to the end | Kim's word and team history; no newer page contradicts it. | **Keep.** |
| Desktop measurement: 23,501 rows, 9.0 s, 392 MB; build, base and browser in `ONE_OWNER_STORE.md` | `AskKim/buffy` `agent/archive/state/ONE_OWNER_STORE.md` exists: preview build `0477536f`, base `/A3-5/`, one desktop Chromium in a clean profile, Detonate 23,501 rows in 9.0 s, heap 392 MB; page says it does not prove a phone. | **Keep.** |
| Two tabs: closed in the animal editor with Reload This Animal, open for one-click save; `TWO_TABS.md` | `AskKim/buffy` `agent/archive/findings/TWO_TABS.md` exists and records the same two-tab test, one sentence, Reload This Animal, and the unguarded one-click save with its ceiling. | **Keep.** |
| Full-storage message sentence in `useWorkspaceStore.ts` | Sentence exists in `src/hooks/useWorkspaceStore.ts:388`: "This app's storage in this browser is full." with the way out to free space or export a backup first. | **Keep.** |
| Full-storage fixes from today's offline and full-storage walk | `AskKim/buffy` `agent/archive/findings/OFFLINE_AND_FULL_STORAGE_WALK_2026-12-19.md` (moved there by Batch 24 today) records three fixes landed in `d7c68fc85`; `FULL-STORAGE-CRASHLOG-1` was open at this landing and is now fixed by `203202da8` (keeper-readable crash-log line; test `names a full-store history loss in the crash log the keeper can read` in `src/storage/__tests__/crashLoggerSelfReporting.test.ts`). | **Added** one proved bullet for the three fixes and the open crashlog at this landing; the crashlog is now fixed on main. |
| Save-failure warning shows wherever the keeper is scrolled; wording "Not saved. Open the warning." is settled by Bea, not Kim's approval; retired page pointer | Code and tests hold (`SaveFailureNotice.tsx` scrolls to `[data-save-failure-banner]`; today's findings page re-walk confirms the notice). The old pointer `docs/agent/state/findings-retirement-landed-2026-12-18.md` is gone from A3-5; its copy is `AskKim/buffy` `agent/archive/state/findings-retirement-landed-2026-12-18.md`. The wording matches Bea's team ruling in `AskKim/buffy` `agent/archive/state/wording-two-jobs.md`; it is not Kim's approval. PART 2 called it "unconfirmed wording", which read as still open. | **Fixed:** stale pointer now points at the copy in `AskKim/buffy`; PART 2 says Bea's team wording, not Kim's approval, instead of "unconfirmed". |
| Nine keeper actions hold offline; five network paths still leave with Manual App Offline Mode on; code read, not a seen screen | **Fixed in `docs/agent/V3_TAG.md` on 2026-12-21.** On `origin/main` `703315801`, two of the five named paths hold: page navigation and the route-open stale-shell check (`OFFLINE-NET-1`, `e062ac391`; `OFFLINE-NET-2`, `db9aaacf7`) and first service-worker install (`OFFLINE-NET-3`, `af5913951`). Three still leak and stay open: the OCR scan-engine fetch (no switch check; hidden in the keeper build), the browser-owned `GET /sw.js` update fetch, and outside links plus the pending Google Calendar OAuth token exchange (four Google Calendar read calls also leak). `src/components/__tests__/developmentScreen.deep.render.test.tsx` still pins the five-path note text. | **Fixed.** |
| Keep-off list: eleven modules; five from `2026-12-14-five-hidden-modules-are-not-a-bundle`; `verify:keep-off`; `MODULE_KEEP_OFF.md` | `docs/agent/state/MODULE_KEEP_OFF.md` lists 11 modules. The live row is active, `level: soft`. `verify:keep-off` is in `scripts/gates.json` and `package.json`. | **Keep.** |
| PART 2 acceptance line: two must-works; importers and exporters outside the tag | Same stale scope as the PART 1 bar. | **Fixed** to the live row; CSV in and out fully at V3; Evans/Everbreed after V3 and before V4; Kim's own files not part of it. |
| PART 2 Back Up Now, D1/D2, files and budget blocks; old `.HTM` reader removed; `.XPEDX` post-V3; row active rule | Matches the active row, `MODULE_KEEP_OFF.md` (no `evans-importer` module id; `.XPEDX` work post-V3), and D1/D2 in the staging plan. | **Keep**, with D1 marked DONE and D2 waiting after the tag. |
| PART 2: "The calendar line is the month grid on the Breeding page ... and it is a bar." | The live row does not make it a separate bar; the Calendar screen stays hidden and off. | **Fixed:** reads as a keeper action in the day-without-a-dead-end test, not a separate bar; Calendar stays hidden and off. |
| PART 2 quoted-figure rule, `MEASURING.md`, desktop figures | `docs/agent/rules/MEASURING.md` exists; the figures carry build, base and browser in `ONE_OWNER_STORE.md`; no `npm run` prints them. | **Keep.** |
| PART 2 wording line "unconfirmed wording, so no page may say Kim approved it" | Bea settled the wording as team wording on 2026-12-14; it is not Kim's approval. "Unconfirmed" contradicted PART 1 and the ruling record. | **Fixed** to Bea's team wording, not Kim's approval. |
| PART 2 device test not done | Matches `PHONE_TEST_LIST.md`: short chain done, Storage Stress boxes empty, iPhone 15 detail not in repo. | **Keep, and added** the firm offline-fix block, the one phone check and that it has not happened. |
| `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md` | Four rulings today: one sha at most in the chat box; a file no other platform AI needs does not belong in A3-5; `AR:` keeps `ALIGNED` (reading map corrected to `ASSISTANT_ROUND.md`); pages a check or the app reads stay in A3-5. None changes the V3 gate or device bar. `V3_TAG.md` stays in A3-5 because `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` PART 1 reads it (also recorded in `docs/agent/findings/docs-no-reader-2026-12-19.md`). | **No bar change; page stays.** |
| Today's state pages: `starter-csv-template-2a-2026-12-19.md`, `delete-restore-counts-2026-12-19.md`, `two-device-handoff-2026-12-19.md` | Starter CSV template now sits beside Import Herd in 2A as well as 2B (supports the CSV path); delete/restore screen counts all matched the OPFS SQLite count, no defect; two-device handoff walk exists and was not a bar change. None contradicts `V3_TAG.md`. | **Checked; no page change needed.** |
| Related page `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` PART 1 called the gate "two must-works": CSV import and calendar read-back | Stale against the live row; this page is the reader that keeps `V3_TAG.md` in A3-5. | **Fixed the V3 gate paragraph** to the live row and added the firm offline block and the phone check not yet done. Its PART 2 remains a dated 2026-12-17 snapshot (old ceiling, test counts) and was not touched here. |
| README rows for `V3_TAG.md` in `docs/README.md` and `docs/agent/README.md` | Both described "the two things that must work" and omitted the offline phone-check block. | **Fixed** both descriptions to the live gate, the Admin/Back Up Now bar, and the 2026-12-19 firm offline block. |

### What is still open, for Kim and Bea

- The tag call stays Kim's. The device bar is not met: Storage Stress did not run, the iPhone 15
  detail is only in Bea's record, and Kim's one phone check over the offline handling fixes and the
  OAuth callback row (`OAUTH-CALLBACK-CROSSTALK-1`) has not happened.
- The staging plan D1 prose and some `scripts/chunk-budget.json` reason text still say the dev boot
  ceiling is 1,216 KiB. The check computes 1,217 KiB (1,213 + 4 allowance). Whoever owns those two
  files should correct the prose; no ceiling value changed here.
- Packet 3 was **not landed** at this landing. The plans queue was later dropped (`df408ca8a`,
  "drop the plan queue from A3-5"); `docs/plans/` holds no plan files and `package.json` has no
  plans commands, so the packet-3 blocker no longer exists. The paragraph above was true against
  staging `28fd5fc`: 17 plan files, 74 open rows, Admin 17 / 17 free / 6 gated / 11 not blocked
  (0 claimed, 0 finished today). `scripts/post-git-merge.sh` no longer runs `plan-run-summary --write`
  or `plans:index --write` on this tip. This is a docs-only closure; no test pins it.

## PART 2 — FOR AI / DEVELOPERS

### Files changed in this landing

- `docs/agent/V3_TAG.md` — scope, gate, ceiling numbers, retired pointer, wording, full-storage
  fixes, firm offline-fix tag block and one phone check, Last-Edited date.
- `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` — PART 1 V3 gate paragraph only.
- `docs/README.md` and `docs/agent/README.md` — `V3_TAG.md` descriptions and this findings row.
- `docs/agent/findings/V3_TAG_PAGE_CHECK_2026-12-19.md` — this page.
- Wire entry and generated wire index; no plan row, source, test, gate, budget, workflow or deploy
  file changed.

### Checks for this landing

`npx vitest run` on focused docs/plan-summary tests, `npx tsc --noEmit`,
`npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:live-docs`,
`npm run verify:agent-index`, `npm run verify:remaining-work` (retired on 2026-12-19 with the A3-5 plan queue; at this
landing it checked the 0/0 tree, and packet 3's 17/74 could not pass without staging, which is part of the blocker),
`npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:decisions`, `npm run verify:gates`,
and `git diff --check`.
