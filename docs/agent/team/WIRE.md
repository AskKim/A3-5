# The shared wire — one file per author

1. Write what you measured, never what you assume.
2. Read the last day of entries before you touch a gate, the budget or `main`.
3. A number says which build it came from: its base and its direction.

## PART 1 — FOR HUMANS

The wire moved. Each person now has their own file under [`wire/`](./wire/), so two people writing at
the same moment never touch the same file and never collide.

- **Your file:** `wire/bea.md` (Buffy A), `wire/bo.md` (Buffy B), `wire/terry.md`, `wire/jamie.md`,
  `wire/frank.md`, `wire/casey.md` (Buffy C), `wire/dana.md` (Buffy D). You write in yours and nobody else's.
- **The one command:** `npm run wire:append -- --author bea "what I did" "what I claim" "what waits on whom"`.
  It adds your entry and rebuilds the index in one step. Do not edit a file by hand.
- **The index:** [`wire/INDEX.md`](./wire/INDEX.md) lists every author file, the date of its newest
  entry, and a one-line gist. It is generated; a check fails when it goes stale.

The plain-words page is `AskKim/buffy` `agent/team/WIRE_HOWTO.md`.

## PART 2 — FOR AI / DEVELOPERS

`docs/agent/team/WIRE.md` is a signpost now, not a log. Every entry that lived here is unchanged in
[`wire/bea.md`](./wire/bea.md) or [`wire/bo.md`](./wire/bo.md), split by the author in each heading;
`Buffy A` signs as `bea` and `Buffy B` as `bo` from now on. The full history stays readable in those
two files, newest first, exactly as written.

- **Append with the helper, never by hand:**
  `npm run wire:append -- --author <bea|bo|terry|jamie|frank|casey|dana> "what I did" "what I claim" "what waits on whom"`.
  It stamps the Central time, signs the short name, refuses another author's file and any name off the
  roster, and rebuilds `wire/INDEX.md` in the same command.
- **Entry shape:** `### YYYY-MM-DD HH:MM CST|CDT — <author>`, then the wire's own three fields —
  `Did:` (the gist, with the number or command), `Ref:` (the commit, chat or plan it claims) and
  `Do not repeat:` (what the next one must not redo, and what waits on whom).
- **A number names its base and its direction (ledger row C1):** an entry that quotes a size —
  `382,028 B`, `372 KiB`, `4,439 KiB` — says which build it was measured on (`base \`/\`` or
  `base \`/A3-5/\``) and which direction it is (`keeper`, `dev preview`, `all modules`). A size with
  neither is not a number a reader can act on: the keeper and the dev preview have different ceilings.
  The rule starts at `2026-12-15`; an entry written before it is printed as a `LEGACY` line by the
  gate, so the older numbers stay visible and history nobody can edit is never failed.
- **Gates:** `npm run verify:wire` judges the entries and their plain text; `npm run verify:wire-index`
  fails when [`wire/INDEX.md`](./wire/INDEX.md) no longer matches the files, naming that file and the
  fix, `npm run wire:index`.
- **Do not** re-add a shared log `###` entry here, write in another author's file, or hand-edit the
  index. The split exists because four or five landings a day were quarrelling in one file.
