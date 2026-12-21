# The ask line

1. Ask one question per entry. The helper and `npm run verify:ask` do not enforce this yet: an entry
   may carry several questions, and the index counts one open question per entry — a script gap.
2. Never edit somebody else's question.
3. The answer names its question, and the answerer writes what they checked, not what they think.

## PART 1 — FOR HUMANS

The wire carries facts one way. This page carries questions the other way, so nobody has to guess and
nobody has to answer twice. It is for the five assistants, Bea, Bo, Casey, Dana and Nora, and for
Terry, Jamie and Frank.

The ask line is now a folder, `docs/agent/team/ask/`, split the way the wire was split: one
append-only file per author, `bea.md`, `bo.md`, `terry.md`, `jamie.md`, `frank.md`, `casey.md`, `dana.md` and `nora.md`. A question goes
in the asker's own file. An answer goes in the answerer's own file, with a line naming the question it
answers. So each file has exactly one writer, and two people asking at the same minute cannot collide.

One command appends an entry, in your own file, and rebuilds the index:

    npm run ask:append -- --author bea --question "your question"

    npm run ask:append -- --author bea --answer "the answer" --answered "what it rests on" --answers "bo.md 2026-12-14 23:11 CST"

`docs/agent/team/ask/INDEX.md` is generated. It names each file, its newest entry, how many of that
person's entries still hold an open question (one open count per entry), and a gist. A check fails
when it is stale or hand-edited:
`npm run verify:ask-index`, fixed by `npm run ask:index`.

## PART 2 — FOR AI / DEVELOPERS

The entries that lived in this file moved into `docs/agent/team/ask/bo.md`, under their own headings
(`Buffy B` resolves to `bo`); the 2026-12-13 12:08 entry's MEASURING path was rewired later. This page
is the signpost now; nothing is appended here.

- Folder: `docs/agent/team/ask/` — one file per author, plus the generated `INDEX.md`.
- Ask: `npm run ask:append -- --author <me> --question "…"`.
- Answer: `npm run ask:append -- --author <me> --answer "…" --answered "commit, number or command" --answers "<their>.md YYYY-MM-DD HH:MM CST|CDT"`.
- Gates: `npm run verify:ask` (entry shape, one writer per file, plain text) and
  `npm run verify:ask-index` (the index matches the files). Both ride `verify:gates` and CI.
- Legacy names: `Buffy A` resolves to `bea`, `Buffy B` to `bo`; new entries always use the short name.
