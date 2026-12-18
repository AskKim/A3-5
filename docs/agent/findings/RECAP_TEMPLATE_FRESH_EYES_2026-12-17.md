SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Recap template fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of `docs/agent/team/RECAP_TEMPLATE.md` (since moved to `AskKim/buffy` `agent/RECAP_TEMPLATE.md`) on fresh
`origin/main` `12ab1dc2e` (`12ab1dc2e896c06a321529cf78f16778e718f2b6`). All 89 lines (57 non-blank) were read.
Every named path, command, link, count and claim was checked against the tree, including the newest Recaps it
says to keep, the wake-card and jogger checks, the wire/ask files, the fixtures, reflow, timers and watchers.
The page names no Markdown links, paths, commands or URLs; only the title token `Dev — Recap (YYYY-MM-DD)` and
`.env` are in code. The source page was not edited; docs only. No code or copy changed.

**Result: 5 breaks.**

**Fix status:** all 5 breaks fixed in commit `c7fa81ed4` (2026-12-17); none needed a ruling.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 52 | "Reflow. Every screen at 400% and 200% zoom." | `scripts/verify-reflow-browser.ts:534-542` skips hidden modules in the shipping build and skips `calendar` through `plan.limit`; `scripts/reflow-app-routes.ts:133-139` marks `calendar` not shipped ("no door on purpose"). `npm run verify:reflow` prints 34 `flex-1` controls, 16 link-openable routes swept and 11 routes the browser sweep does not measure (`genetics, calendar, feed, crm, judge, development, prompts, suggestions, admin, hider-helper, workflows`); the browser script notes hidden deep-linkable screens are reported, not measured. | Say "every shipped keeper screen with a link or door, plus every screen with a door, at 400% and 200% zoom; hidden modules and no-door screens such as `calendar` are named and not measured." |
| 53 | "The fixtures. The edge-case data sets. Say: 'run the fixtures'." | `npm run verify:fixtures` PASS — 4 sample(s) labelled. `scripts/verify-fixtures.ts` checks only that the files in `docs/fixtures/import-samples/` are labelled in that README with their origin and the "not real software" sentence. It does not run the 22 edge-case JSON files in `docs/fixtures/edge-cases/`; those are read by the vitest suites `src/domain/__tests__/importMessyFiles.test.ts` and `legacyV4FixtureRestore.test.ts`. | Separate the fixture-label gate from the edge-case data-set tests and name which phrase runs each. |
| 60-64 | Section 6 has three groups only: settled since the last Recap, in your queue already, and needs your hands with the path into the app. It never names the single owner queue or requires a row there. | [`START_AS_A_NEW_ASSISTANT.md:134`](../rules/START_AS_A_NEW_ASSISTANT.md) says "Anything waiting on Kim: `src/domain/humanAttentionRegister.ts`"; [`REMAINING_WORK.md:38-40`](../state/REMAINING_WORK.md) and lines 169-172 say every human-only item lives in that single owner queue, read with `npm run owner:queue`. `npm run verify:human-register` PASS — 61 open rows across 5 sections (10 hard, 51 soft); `npm run owner:queue` prints 61 open rows. | Add that every "needs your hands" item must also be a row in `src/domain/humanAttentionRegister.ts` (the single owner queue), with its id/path or state. |
| 73-76 | "Each assistant, at recap time, writes what its own timers are set to, from its own watcher list, and when each last fired"; if a timer is off, missing or overdue, say so at the top. | No watcher list, timer state or last-fired record exists in the tree. Wake cards have exactly three fields — `Wire mark`, `Next step`, `Proof line` ([wake README](../team/wake/README.md)); `npm run verify:wake-cards` PASS — 1 card, 3 single-line fields, one jogger pointer; [`MEMORY_JOGGER.md:34`](../MEMORY_JOGGER.md) has one pointer line only. [`CHANNEL.md`](../team/CHANNEL.md) lists a 20-minute scheduled wake, event watcher and background command, with no watcher list. `verify:ask` shows 2 open questions, which still ask Bea and Casey about sections 8 and 9. | Replace "own watcher list" and last-fired fields with the three wake-card fields and the wake mechanisms named in `CHANNEL.md`, or mark timer state as platform-only. |
| 80-83 | "Wire poll. State, cron, next fire, and the time of the last poll marker." / "Evening recap and start-page recheck. State and next fire." / "Chat watchers. How many are waiting, and on which chats." / "App watchers. How many are on, and the last time each fired." | [`CHANNEL.md:198`](../team/CHANNEL.md) says the wire cursor is not built yet — no cursor file, path or mechanism — and "poll marker" appears nowhere outside the template. No page, script, workflow or schedule exists for an "evening recap" or "start-page recheck"; `MEMORY_JOGGER.md:23` says the wire and Dev chat box are read on a timer a couple of times a day. No chat-watcher or app-watcher record, count or check exists; the wake card has no watcher fields. | Drop or replace these lines with the real records (the wake card's `Wire mark` time, `CHANNEL.md` wake ways / the `MEMORY_JOGGER` read timer), and say watcher counts and last-fired times are not recorded in the tree. |

**What matched.**

- Title and shape: `Dev — Recap (YYYY-MM-DD)` and "Queue never in that title" match
  [`RECAP.md`](../rules/RECAP.md); the nine sections and "no tenth" match the nine headings at lines 24, 29,
  34, 38, 43, 58, 66, 71 and 85, `RECAP.md` and [`docs/agent/README.md:159`](../README.md).
- Links and named paths: the page has no Markdown links, named paths, commands or URLs to resolve. The wire
  and ask files it might point to exist and pass their gates: wire 7 author files and 334 entries
  (`verify:wire-index` PASS; `verify:wire` PASS, newest 2026-12-17 02:54 CST by bo), ask 6 author files, 22
  entries and 2 open questions (`verify:ask-index` PASS; `verify:ask` PASS).
- Section 5 tests match except the two breaks: full sweep maps to the report-only
  [`FULL_SWEEP_RUNBOOK.md`](../rules/FULL_SWEEP_RUNBOOK.md), which runs every gate and inspects repo and live
  render; gates map to 57 entries in `scripts/gates.json` and `verify:gates`; budgets map to `verify:chunks`,
  `verify:bundle-budget` and `verify:audit-budget`; coverage maps to `verify:coverage`; import round trip maps
  to `csvSelfExportRoundTrip.test.ts` (exports a herd, imports it back, compares fields); the sync harness
  exists in `src/components/dev/syncConflictHarness.ts` (`?devHarness=1`, 2,500-animal ceiling, calls the
  real `mergeDeltaOperations`, covered by a unit test); the security scan maps to
  `.github/workflows/security-audit.yml` (forbidden `.env`/key file check, `AUDIT_LEVEL: high`, run manually
  or on dependency edits/weekly). Only `.env.example` is tracked among those patterns, and
  `npm audit --audit-level=high` found 0 vulnerabilities.
- Sections 6 and 7: the three-group list matches `RECAP.md`; "where it stopped" matches the rule page.
- Section 8: the wake card and jogger check match the tree apart from the missing timer/watcher data: the
  card holds exactly `Wire mark`, `Next step`, `Proof line`, the jogger has one pointer line, and
  `verify:wake-cards` passes. The ownership rule ("each assistant checks only its own timers") matches the
  open ask in `ask/bo.md`, but no tree record holds the timer values.
- Section 9: the conditional fallback "If the reading schedule is not running yet, say so" is accurate; no
  reading schedule or recall test exists in the tree outside the template.

**Notes and what could not be verified.**

- Line 12 newest-Recap rotation: no Recap page exists in the A3-5 tree. `find . -iname '*recap*'` returns
  only `docs/agent/team/RECAP_TEMPLATE.md` and `docs/agent/rules/RECAP.md`, and `RECAP.md` says a finished
  Recap is saved as a chat doc artifact. The shared `AskKim/buffy` copy also holds no Recap pages. The
  "newest Recap and the one before it, oldest goes" rule could not be verified from the repository.
- Lines 87-89 reading schedule and recall test: no hits outside the template; the fallback sentence applies.
  Not counted as a break.
- `docs/README.md:340-341` holds duplicate stale rows for `team/RECAP_TEMPLATE.md` and `agent/rules/RECAP.md`
  that say seven sections and no eighth, while the correct rows at lines 343-344 and
  `docs/agent/README.md:159` say nine and no tenth. Outside the target page; not edited here.
- The shared `AskKim/buffy/agent/RECAP_TEMPLATE.md` differs from the A3-5 copy (12 sections instead of 9)
  and holds no Recaps; outside the A3-5 tree, noted only.
- The security workflow is a GitHub Actions workflow, not a local `verify` gate; `npm audit
  --audit-level=high` passes locally. The sync harness and import round trip have tests but no dedicated npm
  command in the template (plain words, no command names).
- `AGENTS.md` line 171 keeps its stale `LANDING_WINDOW.md` label untouched as instructed.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `12ab1dc2e896c06a321529cf78f16778e718f2b6`, fetched at the start of the read.
The landing merged fresh `origin/main` `a5230c33e` first; that merge changes no target page or named source
page. The `docs/agent/team/RECAP_TEMPLATE.md` read here was 89 lines (57 non-blank), last changed in `8d66ba4af` on
2026-12-16 16:00:21 UTC; it moved to `AskKim/buffy` `agent/RECAP_TEMPLATE.md` in docs batch 1. The read phase left the source page untouched and added only this findings page
and the two index rows. Fix phase starts from fresh `origin/main` `7fd570fef6ca22d7e31d8717bb3c8b62c49ce866`;
commit `c7fa81ed4` edits only the source page, and the fix-status commit edits only this findings page.
The fix landing merged fresh `origin/main` `2a5af072a` first; that merge changes no target page.
`AGENTS.md`, code and tests stay untouched.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main`, `git rev-parse origin/main` | `12ab1dc2e896c06a321529cf78f16778e718f2b6` at read start |
| `wc -l`, non-blank count and last commit on target | 89 lines, 57 non-blank; `8d66ba4af` (2026-12-16 16:00:21 UTC) |
| `npm run verify:wake-cards` | PASS — 1 card, 3 single-line fields, one jogger pointer |
| `npm run verify:wire-index` and `npm run verify:wire` | PASS — 7 author files, 334 entries; newest 2026-12-17 02:54 CST by bo; legacy notes for pre-2026-12-15 entries only |
| `npm run verify:ask-index` and `npm run verify:ask` | PASS — 6 author files, 22 entries, 2 open questions; newest 2026-12-16 09:55 CST by bo |
| `npm run verify:human-register` and `npm run owner:queue` | PASS — 61 open rows across 5 sections (10 hard, 51 soft), 93 evidence anchors, 3 tracked plans, 9 workflow-read names, reviewed 2026-12-16; `owner:queue` 61 open of 61 |
| `npm run verify:fixtures` | PASS — 4 sample(s) labelled; origin sentence present |
| `npm run verify:reflow` | PASS — 34 `flex-1` form controls with shrink policy; 16 link-openable routes swept; 11 routes not measured by the browser sweep |
| `npm audit --audit-level=high` | exit 0 — found 0 vulnerabilities |
| `find . -iname '*recap*'` | at read time only `docs/agent/team/RECAP_TEMPLATE.md` and `docs/agent/rules/RECAP.md`; the template moved to `AskKim/buffy` `agent/RECAP_TEMPLATE.md` in docs batch 1 |
| Text probes for poll marker, evening recap, start-page recheck, watcher list, chat/app watchers | no hits outside the template |
| Code and doc reads | `scripts/verify-reflow-browser.ts`, `scripts/reflow-app-routes.ts`, `scripts/verify-reflow.ts`, `scripts/verify-fixtures.ts`, `scripts/verify-wake-cards.ts`, `scripts/lib/teamWake.ts`, `scripts/gates.json`, `docs/fixtures/edge-cases/README.md`, `src/domain/__tests__/importMessyFiles.test.ts`, `src/domain/__tests__/legacyV4FixtureRestore.test.ts`, `src/domain/__tests__/csvSelfExportRoundTrip.test.ts`, `src/components/dev/syncConflictHarness.ts`, `.github/workflows/security-audit.yml`, `START_AS_A_NEW_ASSISTANT.md`, `REMAINING_WORK.md`, `RECAP.md`, `MEMORY_JOGGER.md`, `CHANNEL.md`, `wake/README.md`, `wake/TEMPLATE.md`, `wire/INDEX.md`, `ask/INDEX.md`, `ask/bo.md` |
| `npm run audit:docs -- --check` | PASS: 4,623 files scanned, 70 READMEs, 0 findings (on this branch with this page and index rows) |
| `npm run verify:agent-doc-links` | PASS: 3,351 Markdown links across 493 files and 216 fragments resolve (on this branch with this page indexed) |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX header, title, Part 1 purpose | match; Recap shape agrees with `RECAP.md` |
| 10 | Title rule and no `Queue` in it | match `RECAP.md`; no actual Recap files exist to inspect |
| 12 | Keep template, newest Recap and the one before it; oldest goes | not verifiable in tree; `RECAP.md` says saved as chat doc artifact; note |
| 14 | Nine sections, no tenth | matches nine headings and both READMEs; stale duplicate `docs/README.md` rows noted |
| 16-22 | Part 2, copy the block, title code line | match; no named link or command |
| 24-27 | §1 What Landed | match shape; no named claims |
| 29-32 | §2 Architecture and Reusable Systems | match shape; fixtures, harness and gates exist |
| 34-36 | §3 Documentation for Agents and Other Buffies | match shape; no named claims |
| 38-41 | §4 What I Learned About the Site | match shape; no named claims |
| 43-46 | §5 intro: what test is, proves, words to ask; no command names | match; target has no command names |
| 48 | Full sweep | matches `FULL_SWEEP_RUNBOOK.md` report-only scope |
| 49 | Gates | 57 entries in `scripts/gates.json`; `verify:gates` exists |
| 50 | Budgets | `verify:chunks`, `verify:bundle-budget`, `verify:audit-budget` exist |
| 51 | Coverage | `verify:coverage` exists |
| 52 | Reflow every screen at 400% and 200% | break 1: hidden modules and `calendar` skipped; 11 routes unmeasured |
| 53 | Fixtures and edge-case data sets | break 2: `verify:fixtures` checks 4 labels in import-samples; 22 edge-case sets run in vitest suites |
| 54 | Import round trip | matches `csvSelfExportRoundTrip.test.ts` |
| 55 | Sync harness | matches `syncConflictHarness.ts` (dev-only, 2,500 ceiling, real merge) and unit test |
| 56 | Security scan, no key/`.env`, no high advisory | matches `security-audit.yml`; only `.env.example` tracked; `npm audit --audit-level=high` 0 vulnerabilities |
| 58-64 | §6 Waiting on You | lines 62-63 match `RECAP.md`; lines 60-64 break 3: omits `humanAttentionRegister.ts` single owner queue (61 open rows) |
| 66-69 | §7 Where It Stopped | match shape; no named claims |
| 71-76 | §8 timer/watcher proof and own watcher list/last fired | break 4: no watcher list, timer state or last-fired record; wake card has 3 fields; `verify:wake-cards` PASS |
| 78-83 | §8 one-line rows: wire poll, evening recap/start-page recheck, chat watchers, app watchers | break 5: no cursor/poll marker, no evening recap/start-page timer, no chat/app watcher record or count |
| 85-89 | §9 Where I was cold | no reading schedule or recall test in tree; conditional "say so" applies; note |

**Checks for this findings page.** Read phase: `npm run audit:docs -- --check` PASS (4,623 files scanned, 70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,351 links across 493 files, 216 fragments) and `git diff --check` PASS. Fix phase: `npm run audit:docs -- --check` PASS (4,624 files scanned, 70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,353 links across 494 files, 216 fragments) and `git diff --check` PASS; `npm run verify:wire-index` and `verify:wire` PASS (7 files, 335 entries), `verify:ask-index` and `verify:ask` PASS (6 files, 22 entries, 2 open), `verify:wake-cards` PASS (1 card, 3 fields, jogger pointer), `verify:human-register` PASS (61 open rows, 10 hard, 51 soft) and `verify:fixtures` PASS (4 samples). `AGENTS.md`, code and tests are untouched.

### Fix status

All 5 breaks are fixed in commit `c7fa81ed4`; none needed a ruling. The title line and the nine sections remain
in order, with no tenth.

- Break 1 (line 52) — fixed in `c7fa81ed4`: reflow now says every shipped keeper screen with a link or door at 400% and 200% zoom, and that hidden modules and no-door screens such as the calendar are named and not measured.
- Break 2 (line 53) — fixed in `c7fa81ed4`: split into fixture labels (every import sample named in the samples README with its origin and the "not real software" sentence) and edge-case data sets (the 22 JSON test barns read by the messy-import and legacy-v4 restore tests), with separate phrases "check the fixture labels" and "run the edge cases".
- Break 3 (lines 60-64) — fixed in `c7fa81ed4`: every "needs your hands" item is also a row in `src/domain/humanAttentionRegister.ts`, the single owner queue, with its id, path or state.
- Break 4 (lines 73-76) — fixed in `c7fa81ed4`: section 8 uses the three wake-card fields (wire mark, next step, proof line), names the three wake ways from `CHANNEL.md` (scheduled wake every 20 minutes, event watcher, background command), says timer state, next fire and last-fired times are platform-only and not recorded in the tree, and keeps the own-card rule.
- Break 5 (lines 80-83) — fixed in `c7fa81ed4`: dropped the unsupported wire poll marker, evening recap/start-page recheck, chat watcher and app watcher lines; replaced with wire mark, channel read timer, wake ways, and a line saying watcher counts and last-fired times are not recorded in the tree.

None left open.
