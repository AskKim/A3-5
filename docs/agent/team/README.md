# A3-5 — Team folder

This folder holds the four things a human teammate or a fresh agent needs before touching the queue. Read them in this order.

- `STATE_OF_PLAY.md` — where `main` is, what the freeze is, what lands next, and what waits on Kim.

- `OWNERSHIP.md` — who owns what, and who may do what without asking.

- `DECISIONS.md` — the rulings Kim has made, with the reason kept.

- `LANDED.md` — what landed, when, and at which tip.

These files are the record. An assistant's own notes and chat history do not survive, and a different account cannot open them. If something matters, it goes here.

## Read this before you send work

- `main` has one writer, the merge-train bot. The GitHub Merge button does not work in this repo. Land with `npm run land`, one at a time.

- Judge a landing by ancestry and by the absence of a `failed-*` branch, never by your commit id matching.

- The live repo is `AskKim/Pedigree`. Agents are read-only there. Every deploy order says so.

- Live deploy is manual and stays that way.

## Keeping it current

Whoever lands something or settles a decision adds a line here, in the same pull request if the change allows it. A short line is enough: the date, what changed, the tip.
