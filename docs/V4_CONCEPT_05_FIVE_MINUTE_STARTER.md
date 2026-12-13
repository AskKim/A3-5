# V4 Concept 5 — The Starter Proves Itself In Five Minutes

**Status:** a proposal for V4, not a commitment, and concept only. Row `X4` of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` implements it. No slice has run. The rules
this page proposes are listed on [`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

A starter template is judged in the first five minutes. If a person copies it and cannot see something
work, they leave.

**The goal in one line:** copy the template, type one install command, type one start command, and see
an app that already keeps a record. Add a line, reload the page with the network off, and the line is
still there.

**What a newcomer must not be asked for:** no account, no key, no sign-in, no `.env` file, no cloud
service, no database server. Everything runs on their own machine and in their own browser.

**What the template must not contain:** our engine's documentation, our architecture pages, or our
showcase. A person using the template should delete nothing before they begin. The template carries
three things only: how to start, the small demo, and the licence files.

**Why the demo is a check, not a decoration.** A demo that only renders a heading proves nothing. A demo
that saves a row and survives a reload with the network off proves the engine's main promise with no
argument.

## PART 2 — FOR AI / DEVELOPERS

**Row.** `X4` — five-minute clone-and-run proof, a green slice in one run, in the `starter` repo.

**Behaviour.** `npm install && npm run dev` serves a minimal offline SQLite demo: one table, one screen
that adds and lists a row, persistence across a reload with the network off, and zero cloud keys, zero
accounts, zero `.env`.

**Do not rewrite what `C5` wrote.** `C5` already writes the template README's one-command setup and the
`public/` assets. Add only the demo screen, its route, and whatever the setup text is missing.

**The check.** `scripts/verify-starter-demo.ts` (dual-audience header, row in the starter's
`scripts/README.md`) proves the demo imports only documented engine subpaths, the tree contains no cloud
key, secret or `.env`, and no engine doc page or showcase asset is packaged. Command:
`npx tsx scripts/verify-starter-demo.ts && npx tsc --noEmit && npm run build`. A fresh clone into a temp
directory must start with that single command; the reload in airplane mode is reported as a device proof
when the runner cannot switch the network off.

**Use the manifest `M5` leaves.** The starter arrives with `tsc`, `vitest` and a build; never invent an
npm script the extracted repo does not have.

**Out of scope.** Engine documentation or architecture pages inside the template; a showcase inside the
template; a cloud service, key or `.env`; a new dependency the demo does not need; publishing anything.
