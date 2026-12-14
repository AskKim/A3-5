SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — idle work A7, the new keeper's first ten minutes

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the page the next assistant reads to pick up this job cold. It says which chat and branch the
work lives on, what the job was, what is finished, what is still moving, what waits on Kim, which files
this run touched, and the next exact step. It is short on purpose: the work itself is in
[`FIRST_TEN_MINUTES_2026-12-14.md`](../FIRST_TEN_MINUTES_2026-12-14.md).

## PART 2 — FOR AI / DEVELOPERS

### The chat and the job

- **Chat:** `8a9de0a57801455a709cde40`, branch `freebuff/8a9de0a57801455a709cde40`, workspace
  `/workspace/chats/8a9de0a57801455a709cde40`.
- **Job:** Tier A item 7 of [`IDLE_WORK.md`](./IDLE_WORK.md) — "A new keeper's first ten minutes: import,
  add, breed, weigh, print, export. Done when the file lists every point where a keeper would stop and
  ask a question."
- **Owner's terms for this run:** no code change, no new gate; walk first, read code only where a step
  could not be walked and say which is which; push a branch and do **not** run `npm run land` — the
  merge train is held by the owner.

### What is done

- The walk ran on the public dev preview `https://askkim.github.io/A3-5/` at 390 × 844, in a fresh
  workspace named `Pine Row Rabbitry`, one rabbit species, all six steps.
- The record is written: [`docs/agent/FIRST_TEN_MINUTES_2026-12-14.md`](../FIRST_TEN_MINUTES_2026-12-14.md),
  `## PART 1 — FOR HUMANS` first, `## PART 2 — FOR AI / DEVELOPERS` second. Thirty-one stopping points,
  each with the screen, the exact words and what the keeper must guess. Seven named findings, F10-1 to
  F10-7, none fixed.
- The row is added to [`docs/README.md`](../../README.md), in the `## Read this first` table, and this
  page has its own row under `state/`.

### Build the words came from

`v0.1.0-alpha.3 · build VDDEgi84 · 51caf862 · built 2026-12-14 10:38`, read in the app's Settings on
2026-12-14. A later reader who quotes this page must re-read that stamp: the dev preview moves.

### What is in flight

Nothing. The walk is finished and every step reached an end.

### What waits on whom

- **The owner (Kim), to merge.** The branch is pushed and not landed, by her instruction.
- **Seven findings wait for a Tier B chat each**, with a failing check before a fix. They are listed in
  the table at the end of PART 2 of the new page. The two worth taking first, because a keeper cannot
  finish a step without them: F10-1 (`Printable Reports` lands on Home) and F10-2 (`Share .HTM` leaves
  `Sharing...` forever and shuts both downloads).

### Files touched by this run

- `docs/agent/FIRST_TEN_MINUTES_2026-12-14.md` — new, the job's file.
- `docs/agent/state/idle-a7.md` — new, this page.
- `docs/README.md` — two rows added.

No `src/` file, no test, no gate, no `package.json` change.

### The next exact step

1. `git fetch origin main` and check the branch is not behind by anything that touches `docs/README.md`
   (the rows are the only conflict surface).
2. If Kim asks for the landing: `npm run land` only, then the wire entry and the `LANDED.md` line in the
   same merge commit.
3. If Kim instead wants a finding fixed: take F10-1 or F10-2 as a Tier B job, write the failing check
   first — a render test that the `Printable Reports` navigation does not resolve to Home when the
   reports module is hidden, and a test that a rejected `navigator.share` clears `fileActionBusy` and
   re-enables both downloads — then fix.

### How this run was checked

Docs only, so the project's rule is `npm run verify:gates` locally, and it was run after `npm ci`. The
run's report names the result; it is not repeated here.
