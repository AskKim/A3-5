SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Timings every assistant shares

**Last-Edited Timestamp:** 2026-12-18
**Status:** final. Casey's review (2026-12-17 09:25) and Bea's review (2026-12-18 13:30) are both folded in; Bo made the final call on each point (see `AskKim/staging` commit `21098b15e`, `staging/agent-timings/REVIEW_DECISIONS.md`).

This page names the rhythms the assistants share so a change happens in one place. Times are relative to an event or to a clock, never exact clock sync. Every row names where the timing is set now; when a row and its source disagree, the source wins and this page is fixed.

## PART 1 — FOR HUMANS

The shared timings every assistant follows. Section 1 is the wake and poll rhythm, section 5 is the
scheduled repo jobs, and section 6 is the human-facing rhythm.

## PART 2 — FOR AI / DEVELOPERS

## 1. Wake and poll rhythm

| What | Timing | Set or observed in |
| --- | --- | --- |
| Poll timer | your own watcher, 20 min default; 15 min is the platform floor across all of one assistant's schedules | `docs/agent/team/CHANNEL.md` (scheduled wake every 20 minutes; at most one firing every 15 minutes across all schedules) |
| Chat-finish wake | on the event, when a chat finishes | `docs/agent/team/CHANNEL.md` "How an assistant gets woken" (event watcher: a chat finishing, a new email, a new issue) |
| Mail wake | on the event, subject starting `WAKE` | intended, untested recipe: `docs/agent/team/CHANNEL.md` "The wake-by-mail recipe"; no cursor file exists in the tree yet |
| App watcher | on the event | Freebuff watchers; costs no polling |
| Background command | one run, at most 5 min, wakes on exit | `docs/agent/team/CHANNEL.md` |

- A failed chat never resumes by itself. When the free-model limit stops a chat, its turn is over and the queued work is gone. Read the reset time in the error message, set a one-off watcher for that time plus about five minutes, and resend the job then.
- A running chat takes one message at a time. Anything to add waits for its wake.

## 2. What every poll does

Read at the start of each poll, in this order:

1. `docs/agent/MEMORY_JOGGER.md`. If its content changed since your last poll (for example its md5 moved), reread it in full, not a skim for the delta.
2. all four per-assistant files in `AskKim/buffy` `agent/per-assistant/<your name>/`: `memory.md`, `tasks.md`, `scratch.md` and `self.md` (working notes; read all four)
3. your own wake card under `docs/agent/team/wake/`, if one exists for your seat
4. `docs/agent/rules/WORKING_TOGETHER.md`
5. `docs/agent/team/wire/INDEX.md`, then your own wire file's new entries
6. `docs/agent/team/ask/INDEX.md`, then only new entries
7. `docs/agent/team/STATE_OF_PLAY.md`
8. the newest rulings page under `docs/agent/team/` (`RULINGS_*.md`)
9. the Dev chat box artifact, for lines newer than the watermark
10. when you have no assigned work: both free-time pages, `docs/agent/state/REMAINING_WORK.md` and `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`
11. say nothing when nothing moved

The indexes and the chat box are read on every poll (settled, Casey's point 6 and Bea's point 3). `docs/agent/team/CHANNEL.md` and `docs/agent/MEMORY_JOGGER.md` both say the wire and the Dev chat box artifact are read at every poll. The cursor rule in `docs/agent/team/CHANNEL.md` "The cursor rule" is intended, not built yet; no cursor file or script exists in the tree.

Source: `docs/agent/rules/WORKING_TOGETHER.md` rule 6, `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/CHANNEL.md` "The cursor rule".

## 3. Reading and memory upkeep

| What | Timing | Set or observed in |
| --- | --- | --- |
| Recovery log files | one file per ISO week, up to four kept | logs rule; `AskKim/staging` `logs/<assistant>/<YYYY-Www>.md` |
| Reading cycle | two warm-read blocks a day over a 3 to 4 day cycle, plus a daily awareness pass | proposal only, not built: `AskKim/buffy` `ideas/reading-cycle-design-2026-12-18.md` |

### One assistant's habits, not shared

These are one seat's habits or unbuilt ideas. Do not read them as team rules:

- Broad reread of the master prompt / `AGENTS.md` cascade, docs and KB rotated at polls (Bo; Kim, 2026-12-15).
- New-assistant onboarding recheck, daily (Bo).
- Start-page recheck (Bo's own habit; no timer for it is recorded in the tree).
- Cold-read and reading-cycle proposals above.

## 4. Work and claims

| What | Timing | Set or observed in |
| --- | --- | --- |
| Plan claim heartbeat | 8 h; a claim quiet longer than 8 h scores free | `docs/agent/rules/PLAN_LIFECYCLE.md` |
| Claim expiry warning | a live claim within two hours of going quiet is reported on an `EXPIRING` line; touch it rather than lose it mid-run | `docs/agent/rules/PLAN_LIFECYCLE.md` |
| Merge train | picked up on push to a `queue-*` branch; `*/5 * * * *` cron is the backstop; the train never consults GitHub check results and a red CI run does not stop it | `.github/workflows/land-queue.yml`; `docs/agent/rules/LANDING.md` |
| Follow-up on a landed change | wait for the `merge-train` status or check `origin/main`; the measured 2026-12-18 enqueue-to-merged time was 8m18s (status 8m27s) | `.github/workflows/land-queue.yml`; `docs/agent/state/merge-train-timing-2026-12-18.md` |
| Failed-branch cleanup | every 6 h, minute 17 (00:17, 06:17, 12:17, 18:17 UTC) | `.github/workflows/cleanup-failed-branches.yml` cron `17 */6 * * *` |
| A failed branch older than 72 h | named "old" in the report | `.github/workflows/report-failed-branches.yml` |
| Backup branches kept | at most two, older ones pruned on push | push workflows; decision 2026-12-17 |
| Unused screenshot grace | about 24 h (two nightly runs one whole UTC day apart) | `NIGHTLY_UPKEEP.md`; Kim 2026-12-16 18:19 |
| Free-model daily cap reset | not a clock time; the error names the time until reset; on 2026-12-16 it reset about 08:45 Central | `docs/agent/MEMORY_JOGGER.md` |

## 5. Scheduled repo jobs (UTC, as written in `.github/workflows/`)

| Job | Cron | Local meaning |
| --- | --- | --- |
| `nightly-upkeep.yml` | `17 9 * * *` | daily, 03:17 Central |
| `report-failed-branches.yml` | `47 8 * * *` | daily, 02:47 Central |
| `owner-register-digest.yml` | `27 9 * * *` | daily, 03:27 Central |
| `doc-index-check.yml` | `53 9 * * *` | daily, 03:53 Central |
| `weekly-doc-sweep.yml` | `23 2 * * 0` | Saturday, 20:23 Central |
| `orphan-docs-retired-cards.yml` | `41 2 * * 0` | Saturday, 20:41 Central |
| `repo-ops.yml` | `0 2 * * 0` | Saturday, 20:00 Central |
| `codeql.yml` | `0 5 * * 1` | Sunday, 23:00 Central |
| `security-audit.yml` | `0 6 * * 1` | Monday, 00:00 Central |
| `cleanup-failed-branches.yml` | `17 */6 * * *` | four times a day, minute 17 |
| `land-queue.yml` | `*/5 * * * *` | backstop; a push to `queue-*` is the main trigger |

## 6. Human-facing rhythm

| What | Timing | Set or observed in |
| --- | --- | --- |
| Morning recap | on Kim's request | Kim, 2026-12-13 |
| Evening recap | no fixed slot; a Recap fires when Kim or any teammate asks for one | `docs/agent/rules/RECAP.md` |
| Chat notices | only when Kim is waiting on a chat, gave a specific task, or a list item of Bo's is done; when the reply is the first one in a new Central-time hour, start the message with the short hour marker (`8am `) as part of it | Kim's trial, 2026-12-17; hour marker recorded in `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` |

## 7. Recheck at an interval

The page goes stale the same way any page does. `npm run verify:timings` (`scripts/verify-timings.ts`) checks this page against the tree: every section 5 row names a workflow file that exists and a cron that workflow declares, every workflow file with a cron is listed in section 5, the land-queue `queue-*` push trigger and `*/5 * * * *` cron match `.github/workflows/land-queue.yml`, and every backticked repo path under `docs/`, `.github/`, `scripts/`, `src/`, `prompts/` or `public/` exists. It does not check section 4 numbers against rule pages, local-time meanings, bare filenames, or trigger behaviour beyond substring presence; those still need review. The weekly doc sweep remains a broader backstop for stale doc claims and dead links. Owner: Bo.
