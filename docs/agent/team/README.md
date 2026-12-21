# A3-5 — Team folder

## PART 1 — FOR HUMANS

This folder holds the team files so a teammate can pick up the work without reading a chat log.

- `AskKim/buffy` `agent/team/STATE_OF_PLAY.md` — where the code is now, the freeze that ended on 2026-12-14, and what lands next.

- `AskKim/buffy` `agent/team/OWNERSHIP.md` — who decides what, and what an agent may do without asking.

- `DECISIONS.md` — the rulings already made, with the reason kept.

- `AskKim/buffy` `agent/team/LANDED.md` — what landed, when, and at which commit.

- `AskKim/buffy` `agent/team/WIRE.md` — the wire's signpost: it points at `wire/`, one append-only file per author, and at `wire/INDEX.md`, the generated index. `AskKim/buffy` `agent/team/WIRE_HOWTO.md` says it in plain words.

- `AskKim/buffy` `agent/team/CHANNEL.md` — how assistants reach each other: the wire, the three ways to wake one, the mail
  recipe, the cursor rule, and what permission may never travel this way.

- `AskKim/buffy` `agent/team/MISC_BRIDGE.md` — the public staging bridge `AskKim/staging` beside the private repo: what it is, its
  folders, the three classes of job, the public-only limits and the chat-side lift-and-check rule.

- `HANDS_OFF.md` — the files a chat holds (gates, chunk budget, merge train, plans): read it before
  you open one of those, add a row when you take one, and remove it when your branch lands or is
  abandoned. It warns and never grants permission.

- `ASK.md` — the ask line's signpost: questions and answers live in `ask/`, one file per author, with a
  generated index. `npm run ask:append` writes one entry.

- `AskKim/buffy` `agent/team/RULINGS_<date>.md` — the owner's rulings for one day, in her words, with the reason and where each one is enforced. The newest is `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md`.

Team prose moved to `AskKim/buffy`: on 2026-12-17 the shared system's defect list at `agent/CROSS_TALK_FINDINGS.md` (no app change lives there) and the Recap template at `agent/RECAP_TEMPLATE.md` (its title line and ten sections); on 2026-12-18 Batch 4 moved the rest of the Buffy team pages out of A3-5, listed in `AskKim/buffy` `agent/MOVED_FROM_A3_5.md` (`STATE_OF_PLAY.md`, `OWNERSHIP.md`, `LANDED.md`, `CHANNEL.md`, `MISC_BRIDGE.md`, `WIRE_HOWTO.md`, the rulings pages, the seven `rules/` Buffy pages and the start pages). Who writes a Recap, when, and where it is kept: `AskKim/buffy` `agent/RECAP.md`. This folder keeps only what the build, a check or a poll reads.

These files live in the repo on purpose. An assistant's own notes are private to its account and do not survive a new chat. This folder does.

## PART 2 — FOR AI / DEVELOPERS

- `main` has one writer, the merge-train bot. The GitHub Merge button does not work here. Land with `npm run land`, one branch at a time; in a cloud chat, push the `queue-*` branch through the connected GitHub push and the train lands it ([`LANDING.md`](../rules/LANDING.md) Part 2).

- Judge a landing by ancestry and by the absence of a `failed-*` branch, never by your commit id matching.
- A `failed-*` branch is kept until the cleanup workflow proves all its changes are already on current `origin/main` (an ancestor, a patch-equivalent or a merge-only branch whose `git cherry` shows no `+` line). Any branch with a `+` line, a fetch or ref error, the two named ones or a recent one stays. The cleanup workflow writes one rolling issue with the kept-unmerged list.

- The live repo is `AskKim/Pedigree`. Agents are read-only there, and live deploy is manual.

- The public staging bridge is `AskKim/buffy` `agent/team/MISC_BRIDGE.md`: `AskKim/staging` shelves public,
  fully authored work for a chat to copy, check and land; it is not the record and nothing there
  lands by itself. Living docs and ideas go in `AskKim/buffy`; files waiting to land go in
  `AskKim/staging` `staging/<job>/`; per-assistant `memory.md`, `tasks.md`, `scratch.md` (a general
  pad for open one-off tasks and jottings, cleared as done) and `self.md` (a note each assistant
  writes to a future self after a cold reset) live in `AskKim/buffy` `agent/per-assistant/<name>/`
  (read all four on the poll after the jogger, own folder only, working notes not the record, layout
  in `AskKim/buffy` `agent/per-assistant/README.md`; the staging `todo/<assistant>.md` files are
  pointers only now) and recovery-only logs
  are `AskKim/staging` `logs/<assistant>/`; neither belongs in A3-5's load-bearing docs. Kim's own records, real herd files and keeper-supplied backups go to
  `AskKim/pedigree-private` instead, under the private-repo rule in
  `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` ("In is free, out is her
  word"), and the public cleaning rule still applies.

- Docs pages need both halves and an entry in `docs/README.md`, or `audit:docs` fails the landing.

- Whoever lands something adds a line to `AskKim/buffy` `agent/team/LANDED.md`, and whoever settles a decision adds a line to `DECISIONS.md`, in the same change where it makes sense.

### The ladder

Today's team has eight people: Bea and Bo are the assistants; Casey, Terry, Jamie, Frank, Dana and Nora work the queue with Kim. Bea, Bo, Casey, Dana and Nora are Kim's coding team: Bea is senior, Bo has less time in this code base, and Casey, Dana and Nora are junior with the least. That is a position, not an analogy. Big sticky things go to Bea. Kim says that may not always be true, but Bea has been in it longest.

### How a taste call ends (2026-12-14)

The order is three steps. The assistant solves it if it can. If it cannot, and there is a disagreement,
the five coding assistants discuss it and try to settle it among themselves. Only if that fails does it go up,
and the final authority for that class of decision is Bea.

Kim's reason, in her words: Bea's filter is good at this level, and she will bounce anything that
actually matters back to Kim, so small calls stop at Bea and big ones still reach Kim.

A split that arrives at Bea carries the evidence: a split with numbers under it is a decision, and a
split of two opinions is noise.

### The two-round rule on pushback (2026-12-14)

The rule is not "say it once, then follow the call" at every size. Kim is a verbal and auditory
processor: she has to talk a thing through, and a fast first decision sometimes has not been dug into.
So a second round is wanted, especially when the thing could break something or could break a central
tenet of the project.

The second round names what is at stake — the tenet or the break — not the same argument louder. If no
tenet and no break can be named, it was not a second-round question, and the call stands.

Silence is never the right answer on a real risk. Saying it once and letting it go because she answered
quickly is the failure this rule exists to prevent.

### A drifting chat is archived, not nursed (2026-12-14)

A chat agent that starts to drift — memory corruption, or the near-hallucination behaviour that is not
quite hallucination — is archived and a new chat is opened, by Kim. It is not nursed.

Her reason: those chats decide to do random things, so a drifting chat is a source of unplanned
change, and the cheap move is to close it and start clean.

This is not how she treats the assistants, so patience with this thread is no licence for an agent's
drift.

### Chat hygiene (2026-12-14)

A work chat that is finished and fully covered is archived, not left to sit. An hour or three of sitting
is fine; past about three hours with nothing left to do, archive it. Archive is restorable, so the bar is
low. A chat that still holds an open question, an unlanded page or work in flight stays put.

Casey's rule. The reason: a finished chat left open is another place the same work gets re-read or
re-done, and archiving costs one press because the record survives.

### Settling a question

Collect data, always as measurable items and never as opinions. When the item is subjective — the front end, wording, the feel of a screen — send agents to crawl and walk it pretending to be different users, then report what each one met. A junior's number is useful; a senior's judgement decides what the number means.
