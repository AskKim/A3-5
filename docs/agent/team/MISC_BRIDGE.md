SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The staging bridge: AskKim/staging

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

### What it is

`AskKim/staging` is a second public repo that Kim and the chats can both reach. It is the bridge: it
stages work for a chat to land in `AskKim/A3-5`. It is a staging shelf, not the record: nothing in it
lands by itself, and `AskKim/A3-5` is still the record of truth. A chat can read from it and write
to it through GitHub without adding the repo to its project.

Living, non-load-bearing docs - explanations of upcoming modules in Kim's words, vision notes,
ideas, agent working docs and audit reports - go in the separate public repo `AskKim/buffy`, renamed
from `AskKim/Docs` on 2026-12-16, not here and not in A3-5's load-bearing docs. Every assistant may
add and edit pages in `AskKim/buffy` directly with its own GitHub tools, signed with its own name.
The wire is still in A3-5, and moving the wire and ask line to `AskKim/buffy` is a plan, not done.
The old `kim/` folder is gone.

### Its folders

- `staging/<job>/` holds one job's files waiting to land. Each job is meant to have one
  `MANIFEST.md`; today `staging/resume-briefs-2026-12-16/` holds only `RESUME.md`, so not every job
  folder has a manifest. A manifest has a two-column table, one row per file: the source file name in
  that folder and its exact destination path in `AskKim/A3-5`; small edits the landing chat must
  make sit in prose below the table, written out so the chat copies the text and does not improvise.
  A chat's brief then comes down to: open the manifest, copy the files it names, apply the written
  edits, run the checks and land through the merge train. Staging works best with a `WO:` brief: the
  work-order reply names the work order and says complete, and the landing chat then places the files.
- `todo/<assistant>.md` holds one pointer file per assistant (`bea`, `bo`, `casey`), plus
  `todo/README.md`; they are pointers only now, not the record. The per-assistant working files
  moved to `AskKim/buffy` `agent/per-assistant/<name>/`: `memory.md` (pseudo memory notes),
  `tasks.md` (the standing task list), `scratch.md` (a general pad for open one-off tasks and
  jottings, cleared as done) and `self.md` (a note each assistant writes to a future self after a
  cold reset); read all four on the poll after the jogger, own folder only, working notes not the
  record; layout is in `AskKim/buffy` `agent/per-assistant/README.md`.
- `logs/<assistant>/<YYYY-Www>.md` holds recovery logs, one folder per assistant (`bea`, `bo`,
  `casey`), up to four weekly files kept, append-only. They are recovery-only: never read them on a
  poll; open the newest file only when a fact seems missing or stayed in a chat. `logs/README.md`
  holds the rule and append method; `logs/check.mjs` validates the weekly shape.

### Three classes of job

- **Use the bridge for finished, untested files waiting to land.** This covers findings, wording
  sheets, images, a manifest, a decision record and a full work order — work an assistant can author
  completely with no testing. Living docs and ideas are not bridge jobs: they go directly in
  `AskKim/buffy`. The chat does no exploring and no writing; it reads one manifest, copies the files,
  applies the written edits, runs the checks and lands. Staging works best with a `WO:` brief; the
  work-order reply names the work order and says complete, then the landing chat places the files.
- **It is neutral when the chat must read the repo anyway.** This is a file that is trivial to write
  but where the chat still has to read the repo to place it, or a one-line string change inside a
  file it must also test and re-lock. The saving is about zero, so do not add the `staging` step; keep
  the brief small instead.
- **Never use the bridge for work that must run or be seen, or that is not public.** This covers
  code, tests, layout, gates, locks, `App.tsx`, merge-train runs, deploy files, ceilings, and
  anything private or coming from a keeper. An assistant cannot test code before handing it over, so
  an untested patch from staging costs the chat more time than writing it fresh.

### Limits

`AskKim/staging` is public: nothing private, nothing from a keeper, no real herd data and no secret goes
near it. Anything from Kim's own records, real herd files or keeper-supplied backups goes in the
private repo `AskKim/pedigree-private` instead, under the private-repo rule "In is free, out is her
word": we may always move things into it, and we never delete anything out of it without checking
with Kim first. The public cleaning rule also applies: no contact details and no real keeper data.

### The rule for the chat side

A chat lifts a file by its name from the job's `MANIFEST.md`, copies it in, makes only the edits
written in the prose below the table, runs the checks and lands it. It does not improvise edits and
does not treat a staged file as tested.

### Where it sits in the data path

- `AskKim/A3-5` — the public record of truth; code and docs land here only through the merge train on
  protected `main`.
- `AskKim/buffy` — the public home for living, non-load-bearing docs, ideas, agent working docs and
  audit reports (renamed from `AskKim/Docs` on 2026-12-16); every assistant may edit it directly with
  its own GitHub tools. The wire and ask line are still in A3-5; their move to buffy is a plan, not done.
- `AskKim/staging` — the public staging shelf for files waiting to land that a chat copies in, checks
  and lands; nothing here lands by itself.
- `AskKim/pedigree-private` — the private shelf for Kim's own records, real herd files and
  keeper-supplied backups; in is free, out is her word.

### Build cache

Build caches are not tracked: `tsconfig.tsbuildinfo` is TypeScript build debris, ignored in
`.gitignore` and kept only on disk as a local cache; nobody re-adds a build cache to git.

## PART 2 — FOR AI / DEVELOPERS

### Repo and manifest shape

- **Repo:** `AskKim/staging`, public. A chat does not need `staging` added to its project to read or write
  it through GitHub.
- **Living docs:** `AskKim/buffy`, public, renamed from `AskKim/Docs` on 2026-12-16, holds living,
  non-load-bearing docs, ideas, agent working docs and audit reports; each assistant edits it directly
  with its own GitHub tools and signs with its own name. The wire and ask line are still in A3-5;
  moving them to buffy is a plan, not done.
- **Job staging:** `staging/<job>/` holds one job's files waiting to land. Each job is meant to have
  a `MANIFEST.md`, but `staging/resume-briefs-2026-12-16/` holds only `RESUME.md` today;
  `staging/README.md` states the rule that every job folder has one manifest. Staging works best
  with a `WO:` brief; the work-order reply names the work order and says complete, and the landing
  chat then places the files.
- **Per-assistant files:** `AskKim/buffy` `agent/per-assistant/<name>/` holds `memory.md` (pseudo
  memory notes), `tasks.md` (the standing task list), `scratch.md` (a general pad for open one-off
  tasks and jottings, cleared as done) and `self.md` (a note each assistant writes to a future self
  after a cold reset); read all four on the poll after the jogger, own folder only, working notes
  not the record; layout is in `AskKim/buffy` `agent/per-assistant/README.md`; each assistant writes
  only its own folder, and the word is `tasks` because these are standing files, not temporary
  ones. The staging `todo/<assistant>.md` files (`bea`, `bo`, `casey`, plus `todo/README.md`) are
  pointers only now.
- **Recovery logs:** `logs/<assistant>/<YYYY-Www>.md` (`bea/`, `bo/`, `casey/`), one ISO-week file per
  folder, up to four kept; `logs/README.md` holds the rule and append method and `logs/check.mjs`
  validates it. Append-only, recovery-only, never read on a poll.
- **Landing:** nothing in `AskKim/staging` is a landing. A3-5 lands only through the merge train on
  protected `main`.
- **Chat-side rule:** staging works best with a `WO:` brief; the work-order reply names the work order
  and says complete, then the chat reads the manifest, lifts each file by its name, copies it into
  A3-5, makes the written edits, runs the required checks and lands through the merge train. Never
  treat a staged file as tested.

### `MANIFEST.md` shape

Most staging jobs have a `MANIFEST.md`; `staging/resume-briefs-2026-12-16/` holds only `RESUME.md`
today. A manifest has a two-column table with one row per file:

| Source file in this folder | A3-5 destination path |
| --- | --- |
| `<file>` (the file in `staging/<job>/`) | `<exact path in AskKim/A3-5>` (with `(new)` or `(overwrite)` when useful) |

Small edits the landing chat must make sit in prose below the table, written out as copyable old and
new text, never as an instruction to improvise; if there are none, say so below the table. The
landing chat copies the file from the job folder to the destination path, applies only the edits
written below the table, runs the checks and lands. If an edit needs a decision, testing or a
rewrite, the job is not a bridge job.

### Job classes

| Class | Use `staging`? | What belongs there | What the chat does |
| --- | --- | --- | --- |
| Finished, untested file waiting to land | Yes | Findings, wording sheets, images, a manifest, a decision record, a full work order — work an assistant can author completely with no testing | Reads one manifest, copies files in, applies the written edits, runs checks, lands |
| Neutral | No | The chat must read the repo anyway: a file trivial to write but it still must read the repo to place it, or a one-line string change inside a file it must test and re-lock | Keeps the brief small and writes directly; the `staging` step saves about zero |
| Never | Never | Code, tests, layout, gates, locks, `App.tsx`, merge-train runs, deploy files, ceilings, or anything private or coming from a keeper | Writes and tests fresh in the chat; an untested staged patch costs more time to debug |

### Limits and private repo

- `AskKim/staging` is public: no private material, nothing from a keeper, no real herd data, no secret.
- Kim's own records, real herd files and keeper-supplied backups go to `AskKim/pedigree-private`, never
  to public repos. Rule: in is free, out is her word — move in freely, never delete out without
  checking with Kim first.
- Public cleaning rule: no contact details, no real keeper data.

### Data-path shelves

- `AskKim/A3-5` — public record of truth; one writer, the merge-train bot.
- `AskKim/buffy` — public home for living, non-load-bearing docs, ideas, agent working docs and
  audit reports; assistants edit it directly. The wire and ask line stay in A3-5 until their planned move.
- `AskKim/staging` — public staging shelf for files waiting to land; files copied, tested and landed by a chat.
- `AskKim/pedigree-private` — private shelf for Kim's records, real herd files and keeper-supplied
  backups.

### Build cache

Build caches are not tracked. `tsconfig.tsbuildinfo` is ignored in `.gitignore` and remains only as
a local TypeScript incremental-build cache on disk; it still holds the three stale path strings from
the removed reader (`evansPedigreeImporter` once, `pedigreeImportRouting` twice), but it is not a
tracked source or artefact. Nobody re-adds a build cache to git.
