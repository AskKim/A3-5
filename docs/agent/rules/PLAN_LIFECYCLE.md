SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Plan claims, claim lifetimes and reconcile

## PART 1 — FOR HUMANS

Several chats can work on this project at once. This page explains how a chat reserves a plan, how
long that reservation lasts, what happens when a chat goes quiet, and how the reservation is released
and the plan deleted once the work is finished.

## PART 2 — FOR AI / DEVELOPERS

Moved out of `GEMINI.md` on 2026-12-02 to keep the file Gemini / AI Studio auto-loads on every
request small; the rules are unchanged. What an agent must do every turn — emit the `PLANS:` line,
claim before starting, touch on later runs, release when finishing, sync at block boundaries, land
the block — stays in [`WORK_ORDER_PROTOCOL.md` § *Startup Check*](./WORK_ORDER_PROTOCOL.md#startup-check-incomplete-plan--work-notice) and the claim
bullet in [`AGENTS.md` §8](../../../AGENTS.md#8-turn-end-handoff-line-required). This page holds the mechanics behind those rules.

**The commands themselves:** the `plans:claim` tools (claim, touch, release, reconcile and list, for
`workorder-<topic>` plans and legacy `handoff-<topic>` or `plan-<topic>` files) were retired on
2026-12-19 when the plan queue moved to `AskKim/staging` `plans/`.

## Quiet claims versus live claims

A claim carries a heartbeat. A claim whose heartbeat is older than 8 hours is scored **free** by the
gate, so `claim` adopts it: it names the claim it replaced and starts a new `claimedAt`. A live claim
is refused with the holder and its age. A live claim within two hours of going quiet is reported on an
`EXPIRING …` line — touch it rather than lose it mid-run.

That is why the `PLANS:` line separates the counts: `claimed=` means somebody is on it *now*, `open=`
counts every plan with a step left whether claimed or not, and `quiet=<n>` counts expired claims that are
no longer protecting anything. A marker left behind by a chat that stopped answering must never hide
a free plan.

## Parent and child claims

A large project that splits out a secondary work order keeps **both** claims: splitting is not handing
the parent off, the chat is still doing that work, just in a second file.

- Claim the child with `--parent workorder-<parent>`, which claims or re-affirms the parent for the
  same label.
- `touch` the child on later runs — that refreshes the parent too.
- `release` the parent only through `--with-children`, which releases the pair.
- `verify:plans` fails a child whose parent is unclaimed, claimed by another label, finished or in
  a parent cycle, so the parent cannot drop back to free while its child is open.
- A parent whose heartbeat went quiet is reported on a `QUIET-PARENT …` line, never failed: a quiet
  claim is already scored free, and failing on an abandoned pair once blocked a landing that had
  nothing to do with it. `reconcile` copies a live child's heartbeat onto its quiet parent, and both
  quiet means nobody is on the pair, so it stays reported as free.

## Labels

A chat claims as `c` plus the first six hex characters of its chat id (`c76027a`) — the same six hex
as its `freebuff/<chat id>` branch, so a chat claim maps to exactly one branch. `plans:claim` accepts
the label, the six hex or the 32-hex id (the older spelling) and normalises them all to that form; a
full 24-hex chat id is not accepted as `--mine` and fails. On a `freebuff/<chat id>` branch it refuses
a `c<hex6>` that is not the branch it is running on; on any other branch it skips that check and
records the current branch name, so `release` then rejects the claim (script gap).

A project-level holder — something that is not a chat — may claim under a plain kebab slug
(`platform-capabilities`) and must say so with `--project-holder`; the claim records `kind: project`
so the gate can tell the two apart. Without that flag a new claim cannot use a slug.

The label is 2–24 chars of `a-z`, `0-9`, `-`, and must start with a letter or digit. One label per
file; unrelated files may share one.

Claims written before this rule keep their slug until `release` and are recorded as `kind: legacy` on
renewal: `verify:plans` reports them as `LEGACY-LABEL` instead of failing, so no chat is stranded
mid-run, and no new chat claim can be created that is not traceable to a branch (a project-level
holder is the exception, as above). Any label, slug included,
releases and touches its own claim; a claim whose plan file was already finished and deleted is
released the same way, which removes the claim and says the file was gone.

## What `verify:plans` owns

It fails on a malformed label, on a chat label that disagrees with its claim's branch, on a
`claimed_by:` with no claim file, on a claim and marker naming different chats, on a claim whose plan is finished or gone, on a claim left on a file with no open
steps, and on a secondary claim whose parent is unclaimed, held by another label or finished. It
reports a quiet parent instead of failing it.

The marker and its claim are two files, so a merge can leave them naming different chats.
`npm run plans:claim -- reconcile` rewrites the marker from the claim's heartbeat (the claim wins),
copies a live child's heartbeat onto a quiet parent, and `scripts/post-git-merge.sh` runs it after
every merge. A claim is a heartbeat, not a transcript:
it shows the claim is current, never what another chat is doing.

## The decision ledger has no claim pair

The improvement id claims that shared this two-file hazard are gone with the registry: the decision
ledger lives in the single file `docs/decisions/decisions.json`, with the four ADR markdown files
beside it, and `npm run verify:decisions` reads the ledger directly, so there is no id to reserve
before writing and no claim/marker pair for a merge to split.

## Claiming, touching and releasing

A claim's life is three commands, in this order: `claim`, then `touch`, then `release`.

- `claim` once, before the first edit. It writes the marker and the claim file, and it refuses a tree
  that is behind `origin/main`.
- `touch` on every run after that, before a long run, and before you stop or hand the plan on.
  Without it the heartbeat passes 8 hours, the claim scores **free**, and another chat reads the plan
  as abandoned.
- `release` when the plan is finished and its file deleted, and also when a limit stops you mid-job —
  tokens, time, a five-minute shell, a landing you must wait for. A claim held on work you are no
  longer doing keeps that plan away from every other chat until its heartbeat goes quiet.

What each verb writes and refuses is the claim bullet in `AGENTS.md` §8. What this page adds:
`release` is run by the chat that finishes, abandons or hands off the plan, and a finished plan file
is deleted in that same run (`Cleared: <file>`).
