# `docs/plans/claims/` — Claimed Handoffs

One JSON file per held handoff, named `<plan>.json` (for example
`handoff-workspace-store-slices.json`). It is written together with the plan's `claimed_by:` key, so the
marker and the claim cannot disagree, and it carries a heartbeat.

```json
{
  "plan": "handoff-workspace-store-slices",
  "label": "c9361e0",
  "claimedAt": "2026-11-30T17:40:00Z",
  "heartbeatAt": "2026-11-30T17:40:00Z",
  "branch": "freebuff/c9361e0"
}
```

## Commands

```bash
npm run plans:claim -- claim --plan handoff-<topic> --mine <label>   # start, or re-claim
npm run plans:claim -- claim --plan handoff-child --mine <label> --parent handoff-parent
npm run plans:claim -- touch --plan handoff-<topic> --mine <label>   # heartbeat on later runs
npm run plans:claim -- release --plan handoff-<topic> --mine <label> --reason finished
npm run plans:claim -- release --plan handoff-parent --mine <label> --with-children
npm run plans:claim -- list                                          # state and age per claim
```

`--reason` takes `finished`, `abandoned` or `handed-off` and is printed with the release so the
deletion commit can say why the handoff ended; the reason is not stored in a shared file.

`--mine` is `c` plus the first six hex of the chat id — the six hex in the chat's `freebuff/<chat id>`
branch, so `freebuff/963fb8a34d7452e95f5fe6d1` claims as `c963fb8`. A project-level holder passes
`--project-holder` with a kebab slug instead.

## A quiet claim belongs to whoever claims it next

`claim` refreshes `origin/main` first (`--no-fetch` skips it) and compares the base-branch claim
with the local one, newest heartbeat first. A **live** hold by another chat is refused, naming the
holder and its age; a claim past the 8-hour window is **adopted** — the new label takes the claim,
`claimedAt` becomes the adoption time, and the command says whose hold it replaced. Without that, a
plan `verify:plans` scores free could not actually be claimed.

`touch` and `release` only act on a claim whose label matches `--mine`; `--force` is the only override
and says out loud that it is breaking another chat's claim. A local `release` prints that it is not a
landing: the plan's deletion and the claim's removal count only once they are on `main`.

## Secondary handoffs keep both claims

When a project is too large for one file, the chat splits off `handoff-child` and claims it with
`--parent handoff-parent`. The parent is claimed (or re-affirmed) for the same label in the same
command, because splitting is not handing the parent off — the work is still running, in a second
file. From then on:

- `touch` on the child refreshes the parent's heartbeat as well, so a long child run cannot make the
  parent look abandoned.
- `release` on a parent with live children is refused; `--with-children` releases the pair together.
- A child without a live parent — unclaimed, claimed by another label, finished, quiet, or in a parent
  cycle — fails `verify:plans`. A parent therefore cannot drift back to free while its child is open.

## What `verify:plans` does with them

- A `claimed_by:` with no claim file **fails** the gate: a marker alone is not a reservation.
- A claim and a marker naming different labels fail, as does a claim whose plan file is gone or has
  nothing left to do.
- A claim whose `heartbeatAt` is older than **8 hours** is **quiet**: it still appears on its own
  `QUIET …` line with its age, but it is counted out of `claimed=` and back into the free plans. That is
  the point of the file: a claim left behind by a chat that stopped answering stops hiding the plan,
  without anyone having to guess whether that chat is still there.
- `touch` on later runs is what keeps a live claim live. A claim written once and never touched goes
  quiet after the window; that is intentional. A live claim inside the final two hours of the window
  appears on its own `EXPIRING …` line, so a long run can refresh it before it lapses.

## A plan can be worked without a claim — and that is reported now

A chat can tick `[DONE]` rows and land them without ever writing a claim, so the pair says nothing
and both the gate and `list` called a busy plan free. Three rules close that gap:

- `npm run plans:claim -- list` prints **every open plan**, not only the claims. A free plan edited
  inside the 8-hour window carries `edited 0.4h ago, no claim` beside its state.
- `verify:plans` prints a `WORKED-UNCLAIMED …` line for those same plans, so a chat about to take one
  sees it before it re-solves the other chat's rows.
- An edit made only in _this_ working tree — an uncommitted change, or a commit this worktree made
  (the reflog's `commit:` entries) — is this chat's own work and is **not** reported; warning a chat
  about itself is noise. An edit another chat made and landed is reported, because every chat commits
  under the same git identity.
- The whole report costs three git calls however many plans exist: one `status` for dirty files, one
  `reflog` for this worktree's commits, one path-filtered `log` for the edits (`--no-merges`, so a
  landing merge is not mistaken for an edit).
- A plan with a `[WIP]` row and no claim **fails** the gate: `[WIP]` is a chat saying it is on that
  step, so the file cannot be free at the same time. Either claim the plan or return the row to
  `[TODO]`.

`claim` prints a `Note:` when it takes a plan edited inside that window with no claim; it does not
refuse, because claiming a plan you have just started editing yourself is the normal case.

The heartbeat is a fact about the claim file, not proof of what another chat is doing right now.
`claimed=` means "claimed, and the claim is current"; the transcript of another chat stays unreadable.
