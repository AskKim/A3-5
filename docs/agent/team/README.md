# A3-5 — Team folder

## PART 1 — FOR HUMANS

This folder holds six short files so a teammate can pick up the work without reading a chat log.

- `STATE_OF_PLAY.md` — where the code is now, the freeze that ended on 2026-12-14, and what lands next.

- `OWNERSHIP.md` — who decides what, and what an agent may do without asking.

- `DECISIONS.md` — the rulings already made, with the reason kept.

- `LANDED.md` — what landed, when, and at which commit.

- `WIRE.md` — the wire's signpost: it points at `wire/`, one append-only file per author, and at `wire/INDEX.md`, the generated index. `WIRE_HOWTO.md` says it in plain words.

- `CHANNEL.md` — how assistants reach each other: the wire, the three ways to wake one, the mail
  recipe, the cursor rule, and what permission may never travel this way.

- `ASK.md` — the ask line's signpost: questions and answers live in `ask/`, one file per author, with a
  generated index. `npm run ask:append` writes one entry.

- `CROSS_TALK_FINDINGS.md` — the shared system's defect list: what broke, how to reproduce it, what it cost, and what was done. No app change lives there.

- `RECAP_TEMPLATE.md` — the shape of a Recap: its title line and its seven sections.

- `RULINGS_<date>.md` — the owner's rulings for one day, in her words, with the reason and where each one is enforced. Today's is `RULINGS_2026-12-13.md`.

These files live in the repo on purpose. An assistant's own notes are private to its account and do not survive a new chat. This folder does.

## PART 2 — FOR AI / DEVELOPERS

- `main` has one writer, the merge-train bot. The GitHub Merge button does not work here. Land with `npm run land`, one branch at a time.

- Judge a landing by ancestry and by the absence of a `failed-*` branch, never by your commit id matching.

- The live repo is `AskKim/Pedigree`. Agents are read-only there, and live deploy is manual.

- Docs pages need both halves and an entry in `docs/README.md`, or `audit:docs` fails the landing.

- Whoever lands something adds a line to `LANDED.md`, and whoever settles a decision adds a line to `DECISIONS.md`, in the same change where it makes sense.

### The ladder

Buffy A (Bea) is senior, Buffy B (Bo) has less time in this code base, and Buffy C (Casey) is junior with the least. Big sticky things go to Bea. Kim says that may not always be true, but Bea has been in it longest.

### A drifting chat is archived, not nursed (2026-12-14)

A chat agent that starts to drift — memory corruption, or the near-hallucination behaviour that is not
quite hallucination — is archived and a new chat is opened, by Kim. It is not nursed.

Her reason: those chats decide to do random things, so a drifting chat is a source of unplanned
change, and the cheap move is to close it and start clean.

This is not how she treats the assistants, so patience with this thread is no licence for an agent's
drift.

### Settling a question

Collect data, always as measurable items and never as opinions. When the item is subjective — the front end, wording, the feel of a screen — send agents to crawl and walk it pretending to be different users, then report what each one met. A junior's number is useful; a senior's judgement decides what the number means.
