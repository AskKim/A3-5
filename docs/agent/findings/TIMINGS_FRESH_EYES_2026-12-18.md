SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — shared timings page after the fix round, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Read-only fresh-eyes read of `docs/agent/rules/TIMINGS.md` on fresh `origin/main` `c6f81b037`,
after the 11-break fix landed at `a40f47080` (merge `9674adcfd`). I checked all 107 lines: each
of the 11 fixed items against `docs/agent/findings/TIMINGS_RULE_FRESH_EYES_2026-12-18.md` and the
tree, every command, script name, workflow file, cron, interval, number, path and README row.

**Result: 0 breaks.**

Numbered breaks: none. Every claim on the current page matches the tree at `c6f81b037`.

`npm run verify:timings` and its focused test `src/domain/__tests__/timingsPage.test.ts` pass.
`audit:docs -- --check`, `verify:agent-doc-links`, `verify:gates` and `git diff --check` also pass
on the tree with this page and its README rows. The rule page, scripts, workflows and existing
README rows were not edited.

## PART 2 — FOR AI / DEVELOPERS

### The 11 fixed items checked

| Page line(s) | Claim now on the page | Checked against |
| --- | --- | --- |
| 7 | `REVIEW_DECISIONS.md` is in `AskKim/staging` commit `21098b15e`, `staging/agent-timings/REVIEW_DECISIONS.md` | The prior findings page fix status and `docs/agent/state/timings-page-1-2026-12-18.md:20`; no missing in-tree `REVIEW_DECISIONS.md` path remains |
| 22 | Poll timer 20 min default, 15 min floor across all of one assistant's schedules | `docs/agent/team/CHANNEL.md:62-64` |
| 23-24 | Chat-finish wake on event; mail wake subject `WAKE` is intended and untested; no cursor file exists yet | `docs/agent/team/CHANNEL.md:66-67,75-91,96-98,162`; no `watch true` or no-watch claim remains |
| 35-44 | Poll list has the four per-assistant files after the jogger, then wake card, wire index and own wire file, ask index, `STATE_OF_PLAY.md`, newest rulings page, Dev chat box, free-time pages | `docs/agent/MEMORY_JOGGER.md:14,43,49`; `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md:103-105`; `docs/agent/rules/WORKING_TOGETHER.md:30-34` |
| 47 | No poll-cursor rewrite; cursor rule is intended, not built, and no cursor file or script exists | `docs/agent/team/CHANNEL.md:96-98,162`; tree search finds no team cursor file or script |
| 71-72 | Plan claim heartbeat 8 h; live claim within two hours of going quiet gets an `EXPIRING` line | `docs/agent/rules/PLAN_LIFECYCLE.md:26-29`; `scripts/verify-plans.ts` uses the same claim window |
| 73-74 | Merge Train trigger and `*/5 * * * *` cron; it never consults GitHub check results; measured 8m18s enqueue-to-merged and 8m27s to status | `.github/workflows/land-queue.yml:30-36`; `docs/agent/rules/LANDING.md:171,187-189`; `docs/agent/state/merge-train-timing-2026-12-18.md:27-30` |
| 79 | Free-model reset only observed about 08:45 Central on 2026-12-16; error names the reset time | `docs/agent/MEMORY_JOGGER.md:23` |
| 93 | `security-audit.yml` `0 6 * * 1` is Monday 00:00 Central | `.github/workflows/security-audit.yml:13`; Monday 06:00 UTC minus six hours |
| 64, 102 | Start-page recheck is Bo's own habit with no tree timer; evening recap has no fixed slot and fires on request | `docs/agent/rules/RECAP.md:25-26`; tree search finds no timer record |
| 107 | `verify:timings` is built and its scope is stated accurately | `scripts/verify-timings.ts:12-18,31,67-154`; `package.json:47`; `scripts/gates.json:21`; `.github/workflows/ci.yml:281`; `scripts/README.md:95` |

### Other claims checked

- **Section 5 workflow rows:** all 11 cron strings match `.github/workflows/` in both directions;
  `verify:timings` passes. Local meanings checked as December Central Standard Time (UTC-6):
  `nightly-upkeep.yml` 03:17, `report-failed-branches.yml` 02:47, `owner-register-digest.yml`
  03:27, `doc-index-check.yml` 03:53, `weekly-doc-sweep.yml` Saturday 20:23, `orphan-docs-retired-cards.yml`
  Saturday 20:41, `repo-ops.yml` Saturday 20:00, `codeql.yml` Sunday 23:00, `security-audit.yml`
  Monday 00:00, `cleanup-failed-branches.yml` 00:17/06:17/12:17/18:17 UTC, `land-queue.yml`
  `*/5 * * * *`.
- **Other intervals and numbers:** failed-branch cleanup `17 */6 * * *` matches
  `.github/workflows/cleanup-failed-branches.yml:31`; the 72-hour threshold matches
  `scripts/report-failed-branches.ts:59`; screenshot grace matches
  `docs/agent/rules/NIGHTLY_UPKEEP.md:13-14`; recovery logs are four weekly files
  (`docs/agent/MEMORY_JOGGER.md:50`, `docs/agent/team/CHANNEL.md:154-155`).
- **Commands, scripts and paths:** `npm run verify:timings`, `scripts/verify-timings.ts`, the
  workflow filenames, `docs/agent/team/STATE_OF_PLAY.md`, `docs/agent/team/wake/`,
  `docs/agent/state/REMAINING_WORK.md`, `docs/agent/team/RULINGS_*.md` (actual newest file
  `RULINGS_2026-12-13.md`) and the bare `NIGHTLY_UPKEEP.md` in the same rules folder all exist.
- **README rows:** the TIMINGS rows in `docs/agent/README.md` (rules table) and `docs/README.md`
  describe all seven sections, including section 7, and their links resolve. The prior findings
  page row still describes the first read and its fix status is on that page.
- **External paths:** the `AskKim/staging` and `AskKim/buffy` paths and the reviews of Casey and
  Bea are outside this tree; the tree pages that name them agree and no tree file contradicts them.
- **Section 7 scope:** the script checks section 5 crons in both directions, the `queue-*` and
  `*/5 * * * *` strings in section 4 against `land-queue.yml`, and prefixed backticked repo paths;
  it does not check section 4 numbers, local meanings, bare filenames, or trigger behaviour beyond
  substring presence. The weekly doc sweep does run `check:doc-claims`, `verify:agent-doc-links`
  and `audit:docs -- --check` (`docs/agent/rules/WEEKLY_DOC_SWEEP.md:11-12`).

### Notes (not counted as breaks)

- `docs/agent/rules/LANDING.md:178` still says the Merge Train starts on a "30-minute cron", while
  TIMINGS line 73 and `.github/workflows/land-queue.yml:35` say `*/5 * * * *`. TIMINGS matches the
  actual workflow; the cited rule page is stale. This was read-only, so LANDING was not edited.
- Line 77 cites "decision 2026-12-17" for backup-branch pruning; `docs/decisions/decisions.json`
  has no matching row, while `docs/agent/state/backup-branch-pruning-2026-12-17.md` records it as
  Kim's rule. That state page also says "at most two" is per push-workflow prefix per repo, not
  global.
- Some operational details are not recorded in this tree: line 28's "plus about five minutes"
  watcher advice, line 29's one-message-at-a-time rule, line 35's md5 example, line 43's
  watermark, line 101's morning-recap date and line 103's chat-notice conditions. No tree page
  contradicts them, and the hour marker itself matches `START_AS_A_NEW_ASSISTANT.md:103`.
- `verify:timings` skips backticked tokens containing `*` or `<` when checking paths; line 107's
  "every backticked repo path" holds for the concrete paths the page names.
