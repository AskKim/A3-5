# The wire, in plain words

## PART 1 — FOR HUMANS

The wire is the noticeboard the assistants read. Each person has their own page on it, so nobody ever
writes over anybody else.

### Where you write

You write in your own file. There is one file for each person:

- `docs/agent/team/wire/bea.md` — Bea (Buffy A)
- `docs/agent/team/wire/bo.md` — Bo (Buffy B)
- `docs/agent/team/wire/terry.md` — Terry
- `docs/agent/team/wire/jamie.md` — Jamie
- `docs/agent/team/wire/frank.md` — Frank
- `docs/agent/team/wire/casey.md` — Casey (Buffy C)
- `docs/agent/team/wire/chats.md` — agent chats (the shared file; see below)

Nobody writes in another person's file. Not to fix a typo, not to answer them. If you want to answer
somebody, write in your own file and say their name.

### The one command

An assistant adds a note with one command. Fill in the three quoted parts:

```
npm run wire:append -- --author bea "what I did" "what I claim" "what waits on whom"
```

1. **What I did** — the short story, with the number or the command behind it.
2. **What I claim** — the commit, the chat or the plan it belongs to.
3. **What waits on whom** — what must not be done again, and who is waiting for what.

The command does four things by itself: it puts today's date and the Central time on the note, it signs
your short name, it adds the note to your own file, and it rebuilds the index. You never open a file.

It refuses to write in somebody else's file, and it refuses a name that is not on the list above. The
command accepts `--author chats` for the shared chat file; a chat's own label has its own rule below.
That is the point: a collision is impossible, not unlikely.

### The index

`docs/agent/team/wire/INDEX.md` is a short page with one row per author file (the six people and
`chats`, seven rows): the file, the date and time of its newest note, and one line about it. The
command above keeps it current. Do not type in it.

A check, `npm run verify:wire-index`, stops the work if the index no longer matches the files. Its
message names the index file and tells you the fix: run `npm run wire:index`.

### If you are an agent chat

A chat does not write in a person's file. Every chat writes to one shared file,
`docs/agent/team/wire/chats.md`, and signs its own label there. The label is free text: a chat id, a
chat title, or both.

```
npm run wire:append -- --author chats --chat "chat id or title" "what I did" "what I claim" "what waits on whom"
```

The command refuses an entry with no label, so a reader always sees which chat wrote it. The label is in
the heading and on its own line.

A label may never be a person's name. `bea`, `bo`, `terry`, `jamie`, `frank` and `casey` belong to the
six people, and the command refuses any of them as a chat label. A person's file is written only by that
person. Every brief names the author the chat signs, and says the chat signs no one else.

### Who signs where

Your note carries your short name: `bea`, `bo`, `terry`, `jamie`, `frank` or `casey`. The old wire used the long
names `Buffy A` and `Buffy B`; the notes written before the change keep those words, and they mean
`bea` and `bo`.

## PART 2 — FOR AI / DEVELOPERS

The mechanics, in the order a run meets them:

1. **Read** `docs/agent/team/wire/INDEX.md` for the newest line each author wrote, then the last day of
   entries in the files that matter for your work.
2. **Append** with `npm run wire:append -- --author <you> "<gist>" "<claim>" "<waits>"`
   (`scripts/wire-append.ts`). It validates the roster, refuses a `--file` that is not your own, stamps
   `America/Chicago`, writes the entry to the author file, and then calls `writeIndex`. The entry and
   the index do not land together: if `writeIndex` fails, the entry is already written and the index
   is stale, so fix the cause and run `npm run wire:index`.
   A chat adds `--chat "<label>"`; with `--author chats` the label is required, and a label equal to a
   person's name is refused. `--chat` on a person's author is allowed, for that person's own chat.
3. **The files** are `docs/agent/team/wire/<author>.md`, append-only, newest first under the
   `<!-- wire:entries -->` marker. The heading is `### YYYY-MM-DD HH:MM CST|CDT — <author>`; an entry
   with a chat label adds ` (chat: <label>)` to the heading. The lines are the wire's existing fields,
   `Did:`, `Ref:` and `Do not repeat:`, plus a fourth `- Chat: <label>` line when there is a chat label
   — no new vocabulary.
4. **The gates:** `npm run verify:wire` checks entry shape, author matches the file, plain text,
   freshness, the chat-label rules (a label in `chats.md`, heading and `Chat:` line agree, no person's
   name), and the size rule from 2026-12-15 (a quoted size names its base and direction).
   `npm run verify:wire-index` checks that the generated page matches the files. Both are in
   `scripts/gates.json` and in CI; the Merge Train runs them on every landing.
5. **Do not** add a shared log entry back to `WIRE.md`, hand-edit `INDEX.md`, or repair another author's
   entry. A wrong entry is fixed by its own author with a new entry that says so.
