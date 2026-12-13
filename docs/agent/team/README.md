# A3-5 — Team folder

## PART 1 — FOR HUMANS

This folder holds five short files so a teammate can pick up the work without reading a chat log.

- `STATE_OF_PLAY.md` — where the code is now, what is frozen, and what lands next.

- `OWNERSHIP.md` — who decides what, and what an agent may do without asking.

- `DECISIONS.md` — the rulings already made, with the reason kept.

- `LANDED.md` — what landed, when, and at which commit.

- `WIRE.md` — the shared wire between the two assistants: what each one measured, newest entry first.

- `HANDS_OFF.md` — the files a chat holds right now, one row per path, newest claim first.

These files live in the repo on purpose. An assistant's own notes are private to its account and do not survive a new chat. This folder does.

## PART 2 — FOR AI / DEVELOPERS

- `main` has one writer, the merge-train bot. The GitHub Merge button does not work here. Land with `npm run land`, one branch at a time.

- Judge a landing by ancestry and by the absence of a `failed-*` branch, never by your commit id matching.

- The live repo is `AskKim/Pedigree`. Agents are read-only there, and live deploy is manual.

- Before you open a gate, the chunk budget, the merge train or a plan file, add a row to `HANDS_OFF.md`; remove it when your branch lands or is abandoned. `npm run verify:hands-off` gates the list.

- Docs pages need both halves and an entry in `docs/README.md`, or `audit:docs` fails the landing.

- Whoever lands something adds a line to `LANDED.md`, and whoever settles a decision adds a line to `DECISIONS.md`, in the same change where it makes sense.
