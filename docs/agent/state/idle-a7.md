SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — idle work A7, the new keeper's first ten minutes

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the page the next assistant reads to pick up this job cold. It says which chat and branch the
work lives on, what the job was, what is finished, what is still moving, what waits on Kim, which files
this run touched, and the next exact step. It is short on purpose: the work itself is in
[`audits/FIRST_TEN_MINUTES_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/FIRST_TEN_MINUTES_2026-12-14.md).

## PART 2 — FOR AI / DEVELOPERS

### The chat and the job

- **Chat:** `8a9de0a57801455a709cde40`, branch `freebuff/8a9de0a57801455a709cde40`, workspace
  `/workspace/chats/8a9de0a57801455a709cde40`.
- **Job:** Tier A item 7 of `IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) — "A new keeper's first ten minutes: import,
  add, breed, weigh, print, export. Done when the file lists every point where a keeper would stop and
  ask a question."
- **Owner's terms for this run:** no code change, no new gate; walk first, read code only where a step
  could not be walked and say which is which; push a branch and do **not** run `npm run land` — the
  merge train is held by the owner.

### What is done

- The walk ran on the public dev preview `https://askkim.github.io/A3-5/` at 390 × 844, in a fresh
  workspace named `Pine Row Rabbitry`, one rabbit species, all six steps.
- The record is written: [`audits/FIRST_TEN_MINUTES_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/FIRST_TEN_MINUTES_2026-12-14.md),
  `## PART 1 — FOR HUMANS` first, `## PART 2 — FOR AI / DEVELOPERS` second. Forty-two stopping points,
  each with the screen, the exact words and what the keeper must guess. Seven named findings, F10-1 to
  F10-7, none fixed.
- The row is added to [`docs/README.md`](../../README.md), in the `## Read this first` table, and this
  page has its own row under `state/`.

### F10-1 is fixed, same chat, 2026-12-14 — commit `35a55fa7e`

Branch `freebuff/8a9de0a57801455a709cde40`, pushed and **not landed**. The walk's own commits are
`92edfe5d7` and `1f531c4e8`; the fix is `35a55fa7e` on top of them.

- **Check, written first:** `src/components/__tests__/hiddenModuleDoors.render.test.tsx`. It renders the
  real hub at the keeper `MODULE_STATUS` and fails while a button names a hidden module. Old tree:
  `expected [ 'Printable Reports' ] to deeply equal []`.
- **Fix:** `src/components/hub/PrintableReportsButton.tsx` is the door; `MODULE_MOUNTED_PANELS.reports`
  stubs it out of a keeper build and `HubHeader` wraps it in `ModuleOwned moduleId="reports"`. `reports`
  is still `'hidden'` — nothing was switched on.
- **Proof:** the check passes; `npm run build`, then `grep -rl "Printable Reports" dist` finds nothing;
  `verify:hidden-omission` passes; the built hub at 390 and 1280 shows `Workspace Settings` alone.
  Screenshots: `docs/agent/proof/2026-12-14-printable-reports-door/`.
- **Why the check sits beside the gate, not inside it:** `verify:module-hidability` reads the registry
  and the route folder; it cannot see a rendered label. A render test names the door, the screen and
  the module id. Bea has not ruled on it, and the question is open on this page for her.
- **The rule is a decision row:** `2026-12-14-module-owns-its-doors-and-their-words`, level `rule`, in
  `docs/decisions/decisions.json`, with Kim's words quoted and the render test named as what enforces
  it. `npm run verify:decisions` passes on it (85 rows).

**Correction, 2026-12-14 (Kim):** an earlier run of this page said the roster is closed and Buffy has no
ask file. That was wrong. The roster's six authors include `casey`, with `ask/casey.md` on `main`, so the
ask line is open to this seat. A question of ours that needs Bea is asked, never recorded as unaskable.

### Build the words came from

`v0.1.0-alpha.3 · build VDDEgi84 · 51caf862 · built 2026-12-14 10:38`, read in the app's Settings on
2026-12-14. A later reader who quotes this page must re-read that stamp: the dev preview moves.

### What is in flight

Nothing. The walk is finished, and F10-1 is fixed and pushed on this branch. The branch is not landed.

### What waits on whom

- **The owner (Kim), to merge.** The branch is pushed and not landed, by her instruction.
- **Six findings wait for a Tier B chat each**, with a failing check before a fix: F10-2 to F10-7.
  F10-2 (`Share .HTM` leaves `Sharing...` forever and shuts both downloads) is the next one, because a
  keeper cannot finish a certificate while it holds.
- **Bea, on where the door check lives.** This run chose beside the gate and said why; the question is
  open for her and Kim will carry it. If Bea says it belongs inside `verify:module-hidability`, the rule
  is easy to add: the gate would need a declared door table to scan, because a static gate cannot see a
  rendered label.

### Files touched by this run

- `AskKim/buffy` `audits/FIRST_TEN_MINUTES_2026-12-14.md` — the walk, and the F10-1 section.
- `docs/agent/state/idle-a7.md` — this page.
- `docs/README.md` — two rows added.
- `src/components/hub/PrintableReportsButton.tsx` — new: the door, as its own component.
- `src/components/hub/HubHeader.tsx` — renders the door behind `ModuleOwned`.
- `src/app/moduleHiderIds.ts` — `MODULE_MOUNTED_PANELS.reports`.
- `src/components/__tests__/hiddenModuleDoors.render.test.tsx` — new: the check.
- `docs/agent/proof/2026-12-14-printable-reports-door/` — the two screenshots.

No gate was added, no dependency, no new module id and no setting; `reports` was not switched on.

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
