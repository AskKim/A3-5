SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — shared timings rule page, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Read-only fresh-eyes read of `docs/agent/rules/TIMINGS.md` (landed in `1c3a2b517`) on fresh
`origin/main` `b6da6ced7`. I read the whole page and checked every cron, trigger, timer, interval,
path, script name, gate name and source claim against the tree, `.github/workflows/`, the scripts
and the rule pages it cites. The rule page, check script, code and plans were not edited.

**Result: 11 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `7055c9420`).** All 11 breaks are fixed in `AskKim/buffy` `agent/TIMINGS.md` (then `docs/agent/rules/TIMINGS.md`) in the same commit that adds this note; the read above is kept as written. TIMINGS now points `REVIEW_DECISIONS.md` at `AskKim/staging` commit `21098b15e`, drops the unrecorded 30/15-minute seat variants and `watch true`/no-watch claims, adds the four per-assistant files and `STATE_OF_PLAY.md` to the poll list, replaces the cursor rewrite with the intended-only note, replaces the one-hour recheck with the two-hour `EXPIRING` warning, matches Merge Train and the 8m18s measured timing to `LANDING.md` and `land-queue.yml`, keeps only the recorded 08:45 2026-12-16 free-model observation, sets `security-audit.yml` to Monday 00:00 Central, removes the unscheduled start-page and evening-recap timers, and describes the built `verify:timings` check and its actual scope. No code, check script, plan or other rule page changed.

| Line | What the page says | What is true | Proof |
| --- | --- | --- | --- |
| 7 | "see `REVIEW_DECISIONS.md`" for Bo's calls | No `REVIEW_DECISIONS.md` exists in this tree; the state page says it stayed in `AskKim/staging` | `git ls-files` has no `REVIEW_DECISIONS.md`; `docs/agent/state/timings-page-1-2026-12-18.md:20-21` names the source as `AskKim/staging` commit `21098b15e`, `staging/agent-timings/TIMINGS.md` and `REVIEW_DECISIONS.md` |
| 22 | A seat may run "30 min overnight or 15 min in the evening"; "15 min is the platform floor" | The 20-minute period and 15-minute floor match, but `CHANNEL.md` records no 30-minute overnight or 15-minute evening period, and no other tree page does | `docs/agent/team/CHANNEL.md:62-64` (20-minute scheduled wake; at most one firing every 15 minutes across all schedules; 15 minutes is the floor), `:187-190`; `rg` finds the 30-minute/15-minute seat variants only in `TIMINGS.md:22` |
| 23-24 | Chat-end wake happens "only when the chat was sent with `watch true`"; also wakes when a chat stops to ask a question mid-turn; "A chat with no watch: no wake; its outcome is listed at your next turn or wake" | `CHANNEL.md` has three wake ways only and names no `watch true` condition, no mid-turn question wake and no no-watch outcome rule; no other tree file names `watch true` | `docs/agent/team/CHANNEL.md:60,66-67,187-190`; `rg -i 'watch true'` over docs, scripts, prompts and rules finds only `docs/agent/rules/TIMINGS.md:23` |
| 34-43 | The ordered "What every poll does" list | The cited rules also require the four per-assistant files after the jogger and `STATE_OF_PLAY.md`; both are absent from the list | `docs/agent/MEMORY_JOGGER.md:12,40,42`; `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md:103`; `docs/agent/rules/WORKING_TOGETHER.md:30-32` |
| 43 | "rewrite the poll cursor whether or not anything in the batch was yours" | No cursor exists in the tree, no script reads or writes one, and `CHANNEL.md` says the poll list does not mention one; the page itself says at line 25 that no cursor file exists yet | `docs/agent/team/CHANNEL.md:96-98,162`; `TIMINGS.md:25,43`; `docs/agent/rules/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md:27` also records no cursor exists |
| 70 | "One-hour claim recheck": a job claim shows "about an hour"; then check the claim and force-claim if the agent is gone and work stalled | `PLAN_LIFECYCLE.md` sets an 8-hour heartbeat and an `EXPIRING` warning within two hours of going quiet; it has no one-hour recheck or force-claim instruction, and those words appear nowhere else in the tree except the general `--force` override | `docs/agent/rules/PLAN_LIFECYCLE.md:24-29`; `AGENTS.md:176` (general `--force`); `rg -i 'one-hour|one hour|force-claim|about an hour' docs/agent AGENTS.md` finds only `TIMINGS.md:70` |
| 71-72 | A Merge Train run "waits while main CI is red"; a queued branch can wait "up to about 30 min behind main CI and other branches", citing `land-queue.yml` and the measured timing page | The train never looks at GitHub check results; a red CI run does not stop it. `land-queue.yml` triggers on a `queue-*` push, the `*/5` cron and manual dispatch, with no CI-status wait. The cited timing page measured 8m18s enqueue-to-merged and 8m27s to status, not a 30-minute wait behind main CI. No tree page names a "landing wake" | `docs/agent/rules/LANDING.md:171,187-189`; `.github/workflows/land-queue.yml:30-36,132-144`; `docs/agent/state/merge-train-timing-2026-12-18.md:27-30`; `rg -i 'landing wake' docs/agent` finds only `TIMINGS.md:72` |
| 77 | Free-model reset seen "about 08:45 Central on 2026-12-16 and about 09:34 on 2026-12-17"; error names real time, "read it and add a few minutes" | `MEMORY_JOGGER.md` records only the 2026-12-16 about-08:45 observation; it does not record a 2026-12-17 09:34 reset or the add-a-few-minutes instruction | `docs/agent/MEMORY_JOGGER.md:23`; searching `09:34`/`9:34` in `docs/agent` finds no Central reset record (only unrelated `Z` timestamps and 19:34 entries) |
| 91 | `security-audit.yml` `0 6 * * 1` means "Sunday, 00:00 Central" | `0 6 * * 1` is Monday 06:00 UTC; Central Standard Time (UTC-6) is Monday 00:00, and CDT is Monday 01:00. It is not Sunday | `.github/workflows/security-audit.yml:13`; `docs/agent/rules/WEEKLY_DOC_SWEEP.md:27-30` calls it "security-audit.yml (Monday 06:00)" and gives UTC for the weekly slot |
| 62, 100 | Daily start-page recheck "about 07:00 Central by Bo's schedule"; evening recap by each assistant's scheduled watcher before daily reset (Bo's 00:20 Central), citing `RECAP.md` | `RECAP.md` says a Recap fires when Kim or any teammate asks; it sets no scheduled watcher or daily-reset slot. No page, script, workflow or schedule records an evening recap or start-page recheck timer; a prior fresh-eyes read already found neither exists in the tree | `docs/agent/rules/RECAP.md:25-26`; `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md:27,100,132`; `rg -i 'evening recap|start-page recheck|00:20' docs/agent` finds no schedule or timer source (only `TIMINGS.md` and a wire timestamp) |
| 105 | Section 7 says "Until that check exists, the weekly doc sweep is the backstop" and aims to check "every number in section 4 against its rule page" | The check exists: `scripts/verify-timings.ts`, `npm run verify:timings`, in `scripts/gates.json` and CI, with focused tests. It checks section 5 crons, the land-queue trigger strings and backticked repo paths with prefixes only; it does not check section 4 numbers, local-time meanings, bare paths such as `REVIEW_DECISIONS.md`, or trigger behaviour beyond substring presence | `package.json:47`; `scripts/gates.json:21`; `.github/workflows/ci.yml:281`; `scripts/README.md:95`; `scripts/verify-timings.ts:12-18,31,77-154`; `src/domain/__tests__/timingsPage.test.ts`; `docs/agent/state/timings-page-1-2026-12-18.md:29-34`; `npm run verify:timings` PASS |

**What matched.** All 11 workflow cron values in section 5 match `.github/workflows/` and every
local meaning except line 91 is right; `cleanup-failed-branches.yml` is `17 */6 * * *`; the
failed-branch report threshold is 72 h; push workflows keep the two newest backup branches per
prefix; the screenshot grace is two nightly runs at least one day apart; the 8 h claim heartbeat and
15-minute platform floor wording match; the mail-wake recipe is intended/untested and no cursor
exists in the tree; recovery logs are four weekly files; the hour marker matches
`START_AS_A_NEW_ASSISTANT.md:101`; and the wire and Dev chat box read-every-poll wording matches
`CHANNEL.md` and `MEMORY_JOGGER.md`.

**Notes (not counted as breaks).**

- Line 75 cites "decision 2026-12-17"; no matching backup-pruning row is in
  `docs/decisions/decisions.json`. The rule is recorded as Kim's rule in
  `docs/agent/state/backup-branch-pruning-2026-12-17.md:13`, and the "at most two" limit is per
  push-workflow prefix per repo, not global; other `backup/*` branches are not pruned.
- Line 29's failed-chat one-off watcher "plus about five minutes" and lines 99/101's morning
  recap/chat-notice conditions are not recorded in the tree; the hour marker itself matches.
- The `Kim 2026-12-16 18:19` quote at line 76 and the external `AskKim/buffy` proposal path at
  line 54 cannot be checked in this tree.
- The section 5 cron/local-meaning rows and trigger strings are checked structurally by
  `verify:timings`; that is why the green gate did not catch breaks at lines 91 and 105.

### Files touched

- `docs/agent/findings/TIMINGS_RULE_FRESH_EYES_2026-12-18.md` (this page).
- `docs/README.md` and `docs/agent/README.md` (README rows).
- `docs/agent/team/wire/chats.md` and generated `docs/agent/team/wire/INDEX.md` (one wire entry).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `b6da6ced7` on 2026-12-18. Read
`docs/agent/rules/TIMINGS.md` in full, then checked `.github/workflows/*.yml` (all 11 scheduled
workflows), `.github/workflows/land-queue.yml`, `cleanup-failed-branches.yml`,
`report-failed-branches.yml`, `security-audit.yml`, `weekly-doc-sweep.yml`, `nightly-upkeep.yml`,
`docs/agent/team/CHANNEL.md`, `docs/agent/MEMORY_JOGGER.md`,
`docs/agent/rules/WORKING_TOGETHER.md`, `PLAN_LIFECYCLE.md`, `RECAP.md`,
`START_AS_A_NEW_ASSISTANT.md`, `LANDING.md`, `NIGHTLY_UPKEEP.md`, `WEEKLY_DOC_SWEEP.md`,
`docs/agent/state/timings-page-1-2026-12-18.md`,
`docs/agent/state/merge-train-timing-2026-12-18.md`,
`docs/agent/state/backup-branch-pruning-2026-12-17.md`, `scripts/verify-timings.ts`,
`src/domain/__tests__/timingsPage.test.ts`, `scripts/report-failed-branches.ts`, and the cited
workflows and scripts. No rule page, check script, code or plan was edited. `npm run verify:timings`
prints PASS on this tip.

1. **Line 7 — missing `REVIEW_DECISIONS.md`.** The status line tells the reader to see
   `REVIEW_DECISIONS.md`, but `git ls-files | rg REVIEW_DECISIONS` returns nothing and the file is
   absent at the repo root. `docs/agent/state/timings-page-1-2026-12-18.md:20-21` records it as part
   of the `AskKim/staging` source commit `21098b15e`, under `staging/agent-timings/`, so the rule
   page points at a file outside this tree without the staging path. The path-check regex in
   `scripts/verify-timings.ts:31` needs a `docs/`, `.github/`, `scripts/`, `src/`, `prompts/` or
   `public/` prefix, so the bare name is not checked.
2. **Line 22 — unrecorded watcher periods.** `CHANNEL.md:62-64` says a scheduled wake runs every 20
   minutes and the platform allows at most one firing every 15 minutes across all of one
   assistant's schedules, so 15 minutes is the floor; `CHANNEL.md:187-190` repeats the 20-minute
   period in use. Neither says a seat may run 30 minutes overnight or 15 minutes in the evening.
   Those variants occur nowhere else in the tree. The 20-minute default, 15-minute floor and
   "a one-off near a poll can shift it" are consistent with the platform wording; the two seat
   variants are not recorded in `CHANNEL.md`.
3. **Lines 23-24 — `watch true` / no-watch / mid-turn wake absent from `CHANNEL.md`.**
   `CHANNEL.md:60` says there are three wake ways and only three; `:66-67` defines the event watcher
   as waking on a chat finishing, a new email or a new issue; `:187-190` repeats the three ways.
   It never mentions a `watch true` send flag, a mid-turn question wake, or "a chat with no watch"
   outcome. `rg -i 'watch true'` over `docs`, `.github`, `scripts`, `prompts`, `AGENTS.md`,
   `GEMINI.md` and `FREEBUFF.md` finds only `TIMINGS.md:23`, so the cited source does not support
   these trigger claims.
4. **Lines 34-43 — poll list omits required reads.** `MEMORY_JOGGER.md:12` says read it first and
   then `START_AS_A_NEW_ASSISTANT.md`; `:40` says read all four per-assistant files in
   `AskKim/buffy` `agent/per-assistant/<name>/` on the poll after the jogger; `:42` says every poll
   also reads `docs/agent/team/STATE_OF_PLAY.md`. `START_AS_A_NEW_ASSISTANT.md:103` repeats the four
   per-assistant files and `STATE_OF_PLAY.md`, and `WORKING_TOGETHER.md:30-32` includes the
   state-of-play page. The ordered list in section 2 does not include either the four per-assistant
   files or `STATE_OF_PLAY.md`. It does match the wire index, own wire file, ask index, wake card,
   rulings page and the two free-time pages when unassigned.
5. **Line 43 — cursor rewrite presented as current work.** `CHANNEL.md:94-98` says "No cursor
   exists in the tree yet", "no script reads or writes one, and the poll list does not mention one",
   and calls it the rule polling is meant to use, not a built mechanism. `CHANNEL.md:162` repeats
   that the cursor rule has no file or mechanism in the tree. `TIMINGS.md:25` itself says no cursor
   file exists yet. Listing "rewrite the poll cursor" as step 8 of "What every poll does" therefore
   contradicts both the channel page and the page's own line 25.
6. **Line 70 — one-hour claim recheck missing from `PLAN_LIFECYCLE.md`.**
   `PLAN_LIFECYCLE.md:26-29` sets the claim heartbeat at 8 hours: older than 8 hours scores free,
   a live claim is refused, and a live claim within two hours of going quiet gets an `EXPIRING`
   line. The page has no one-hour recheck, no "about an hour" claim age and no force-claim step.
   `AGENTS.md:176` documents the general `--force` override, but not a one-hour rule. The phrase
   `one-hour|one hour|force-claim|about an hour` appears only at `TIMINGS.md:70` across
   `docs/agent` and `AGENTS.md`.
7. **Lines 71-72 — Merge Train wait claims.** `LANDING.md:171` says the train merges onto `main`
   and runs four checks there, and `LANDING.md:187` says explicitly that GitHub check results are
   never consulted and "A red CI run does not stop the train". `.github/workflows/land-queue.yml`
   has only the `queue-*` push trigger, the `*/5 * * * *` cron and `workflow_dispatch` (lines
   30-36), with a `concurrency` group for the train itself; its drain step runs `merge-train.ts`
   (lines 132-144) and never queries main CI status. The cited measured timing page records
   enqueue-to-merged wall time 8m18s and `merge-train` status success 8m27s after enqueue
   (`docs/agent/state/merge-train-timing-2026-12-18.md:27-30`), not a wait on main CI or a 30-minute
   wait. No tree page names a "landing wake" (`CHANNEL.md:55-56` says writing an entry wakes
   nobody, and its wake list has no landing event).
8. **Line 77 — second free-model observation not recorded.** `MEMORY_JOGGER.md:23` says the
   free-model daily limit can stop several chats, the error names the reset time, and "on
   2026-12-16 it reset about 08:45 Central". It contains no 2026-12-17 observation and no 09:34
   time. Searching `docs/agent` for `09:34`/`9:34` finds only unrelated `Z` build/export times and
   an entry at 19:34; no tree source records a 09:34 Central free-model reset or the
   "add a few minutes" instruction.
9. **Line 91 — `security-audit.yml` local day is wrong.** `.github/workflows/security-audit.yml:13`
   declares `cron: "0 6 * * 1"`: 06:00 UTC on Monday. In Central Standard Time (UTC-6) that is
   Monday 00:00; in CDT it is Monday 01:00. The table says "Sunday, 00:00 Central".
   `docs/agent/rules/WEEKLY_DOC_SWEEP.md:27-30` names `security-audit.yml` at Monday 06:00 and
   gives the weekly slot in UTC, confirming the workflow times are UTC.
10. **Lines 62 and 100 — morning/evening timer records.** `RECAP.md:25-26` says the recap rule fires
    when "the owner or any teammate asks any assistant for a recap"; it defines no scheduled
    watcher and no daily-reset slot, and `RECAP.md` nowhere names Bo's 00:20 Central or a morning
    start-page recheck. `RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md:27` records that no page, script,
    workflow or schedule exists for an "evening recap" or "start-page recheck", and repeats that in
    its summary table at `:100,132`. The `00:20` search hits only `TIMINGS.md:100` and an unrelated
    wire heading timestamp, and no `evening recap`, `morning recap` or `start-page recheck` schedule
    exists in the tree. The hour marker at line 101 does match
    `START_AS_A_NEW_ASSISTANT.md:101` and `MEMORY_JOGGER.md:50` (the page drops the "skip the
    marker when the chat is not moving" clause).
11. **Line 105 — section 7 check exists, with a narrower scope.** `scripts/verify-timings.ts`
    exists and `package.json:47` wires `npm run verify:timings`; `scripts/gates.json:21` lists it,
    `.github/workflows/ci.yml:281` runs it, `scripts/README.md:95` documents it, and
    `src/domain/__tests__/timingsPage.test.ts` covers it. It passes on this tip. The script checks:
    section 5 cron strings in both directions against `.github/workflows/` (`:77-124`); that
    section 4 and `land-queue.yml` contain the strings `queue-*` and `*/5 * * * *` (`:126-144`);
    and that backticked tokens matching `PATH_PREFIX` exist (`:31,146-154`). It does not read or
    validate section 4's numbers against rule pages, does not evaluate local Central meanings, does
    not check bare paths such as `REVIEW_DECISIONS.md`, and does not verify trigger semantics beyond
    substring presence. So the section's "Until that check exists" wording is stale and the weekly
    doc sweep is not the backstop it claims to be.
