SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Plan claims, hold lifetimes and the improvement-claim pair

## PART 1 — FOR HUMANS

Several chats can work on this project at once. This page explains how a chat reserves a plan, how
long that reservation lasts, what happens when a chat goes quiet, and how the reservation is released
and the plan deleted once the work is finished.

## PART 2 — FOR AI / DEVELOPERS

Moved out of `GEMINI.md` on 2026-12-02 to keep the file Gemini / AI Studio auto-loads on every
request small; the rules are unchanged. What an agent must do every turn — emit the `PLANS:` line,
claim before starting, touch on later runs, release when finishing, sync at block boundaries, land
the block — stays in `GEMINI.md` § *Startup Check*. This page holds the mechanics behind those
commands.

**The commands themselves:** `npm run plans:claim -- claim|touch|release|reconcile --plan
handoff-<topic> --mine <label>`.

## Quiet holds versus live holds

A claim carries a heartbeat. A hold whose heartbeat is older than 8 hours is scored **free** by the
gate, so `claim` adopts it: it names the hold it replaced and starts a new `claimedAt`. A live hold
is refused with the holder and its age. A live hold within two hours of going quiet is reported on an
`EXPIRING …` line — touch it rather than lose it mid-run.

That is why the `PLANS:` line separates the counts: `held=` means somebody is on it *now*, `open=`
counts every plan with a step left whether held or not, and `quiet=<n>` counts expired holds that are
no longer protecting anything. A marker left behind by a chat that stopped answering must never hide
a free plan.

## Parent and child claims

A large project that splits out a secondary handoff keeps **both** claims: splitting is not handing
the parent off, the chat is still doing that work, just in a second file.

- Claim the child with `--parent handoff-<parent>`, which claims or re-affirms the parent for the
  same label.
- `touch` the child on later runs — that refreshes the parent too.
- `release` the parent only through `--with-children`, which releases the pair.
- `verify:plans` fails a child whose parent is unclaimed, held by another label, finished, quiet or
  in a parent cycle, so the parent cannot drop back to free while its child is open.

## Labels

`c` plus the first six hex characters of the chat id (`c76027a`), so two chats are distinguishable
without prose; a project-level holder may use a plain kebab slug (`platform-capabilities`). The label
is 2–24 chars of `a-z`, `0-9`, `-`. One label per file; unrelated files may share one.

## What `verify:plans` owns

It fails on a malformed label, on a `held_by:` with no claim file, on a claim and marker naming
different chats, on a claim whose plan is finished or gone, on a hold left on a file with no open
steps, and on a secondary claim whose parent is not live under the same label.

The marker and its claim are two files, so a merge can leave them naming different chats.
`npm run plans:claim -- reconcile` rewrites the marker from the claim's heartbeat (the claim wins),
and `scripts/post-git-merge.sh` runs it after every merge. A claim is a heartbeat, not a transcript:
it shows the hold is current, never what another chat is doing.

## The improvement registry has the same two-file hazard

`src/domain/improvements/claims/IMP-NNN.json` and the entry's `claimToken` are merged
independently, so `scripts/post-git-merge.sh` also runs `npm run improvements:id -- reconcile`,
which rewrites the claim's token from the landed entry (the entry wins) and reports any entry with no
claim; `verify:entries` names that command when a pair still disagrees. A claim that never became an
entry is swept after a day — by `claim` itself as well as `prune` — and a claim whose entry landed is
never swept, because the token check needs it.

## Claiming, touching and releasing

`npm run plans:claim -- claim|touch|release --plan handoff-<topic> --mine <label>`

- `claim` writes `held_by: <label>` **and** `docs/plans/claims/handoff-<topic>.json`, checking the
  claim on `origin/main` first, and refuses a claim taken from a stale tree.
- `touch` refreshes the heartbeat on later runs so the hold stays inside the 8-hour window.
- `release` is run by the chat that finishes, abandons or hands off the plan.
- Both `touch` and `release` refuse another chat's hold unless `--force` says so out loud.
- A plan file with no open steps is deleted in the same run that finishes it (`Cleared: <file>`),
  never carried forward as a standing notice; `verify:plans` fails on one left behind.
