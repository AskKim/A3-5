SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The staging bridge: AskKim/Misc

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

### What it is

`AskKim/Misc` is a second public repo that Kim and the chats can both reach. It is a staging shelf,
not the record: nothing in it lands by itself, and `AskKim/A3-5` is still the record of truth. A chat
can read from it and write to it through GitHub without adding the repo to its project.

### Its folders

- `kim/` holds files the owner downloads herself.
- `staging/<job>/` holds one job's files, with a `MANIFEST.md` inside that names each source file and
  its exact destination path in A3-5. A chat's brief then comes down to: copy the files named in that
  manifest, run the checks and land through the merge train.

### Three classes of job

- **Token-bearing jobs use the bridge.** These are files an assistant can author completely with no
  testing: docs, findings, wording already decided, images, a manifest and a work order written in
  full. The chat does no exploring and no writing; it reads one manifest, copies the files, runs the
  checks and lands.
- **Neutral jobs skip it.** This is a file that is trivial to write but where the chat still has to
  read the repo to place it, or a one-line string change inside a file it must also test and re-lock.
  The saving is about zero, so do not add the `Misc` step; keep the brief small instead.
- **Jobs that need running or seeing never use it.** This covers code, tests, layout, gates, build or
  lock files, anything in `App.tsx`, the merge train, the deploy files and a ceiling. An assistant
  cannot test code before handing it over, so an untested patch from staging costs the chat more time
  than writing it fresh.

### Limits

`AskKim/Misc` is public: nothing private, nothing from a keeper, no real herd data and no secret goes
near it. Anything from Kim's own records, real herd files or keeper-supplied backups goes in the
private repo `AskKim/pedigree-private` instead, under the private-repo rule "In is free, out is her
word": we may always move things into it, and we never delete anything out of it without checking
with Kim first. The public cleaning rule also applies: no contact details and no real keeper data.

### The rule for the chat side

A chat lifts a file by its path from the job's `MANIFEST.md`, copies it in, runs the checks and lands
it. It does not treat a staged file as tested.

### Where it sits in the data path

- `AskKim/A3-5` — the public record of truth; code and docs land here only through the merge train on
  protected `main`.
- `AskKim/Misc` — the public staging shelf for fully authored public files that a chat copies in,
  checks and lands; nothing here lands by itself.
- `AskKim/pedigree-private` — the private shelf for Kim's own records, real herd files and
  keeper-supplied backups; in is free, out is her word.

### Build cache

Build caches are not tracked: `tsconfig.tsbuildinfo` is TypeScript build debris, ignored in
`.gitignore` and kept only on disk as a local cache; nobody re-adds a build cache to git.

## PART 2 — FOR AI / DEVELOPERS

### Repo and manifest shape

- **Repo:** `AskKim/Misc`, public. A chat does not need `Misc` added to its project to read or write
  it through GitHub.
- **Owner downloads:** `kim/` holds files for Kim to download herself.
- **Job staging:** `staging/<job>/` holds one job's files; `staging/<job>/MANIFEST.md` names each
  source file and its exact destination path in A3-5. `staging/README.md` states the same rule.
- **Landing:** nothing in `AskKim/Misc` is a landing. A3-5 lands only through the merge train on
  protected `main`.
- **Chat-side rule:** read the manifest, lift each file by its path, copy it into A3-5, run the
  required checks and land through the merge train. Never treat a staged file as tested.

### Job classes

| Class | Use `Misc`? | What belongs there | What the chat does |
| --- | --- | --- | --- |
| Token-bearing | Yes | Docs, findings, wording already decided, images, a manifest, a work order written in full — work an assistant can author completely with no testing | Reads one manifest, copies files in, runs checks, lands |
| Neutral | No | A file trivial to write but the chat still must read the repo to place it, or a one-line string change inside a file it must test and re-lock | Keeps the brief small and writes directly; the `Misc` step saves about zero |
| Needs running or seeing | Never | Code, tests, layout, gates, build or lock files, anything in `App.tsx`, merge train, deploy files, a ceiling | Writes and tests fresh in the chat; an untested staged patch costs more time to debug |

### Limits and private repo

- `AskKim/Misc` is public: no private material, nothing from a keeper, no real herd data, no secret.
- Kim's own records, real herd files and keeper-supplied backups go to `AskKim/pedigree-private`, never
  to public repos. Rule: in is free, out is her word — move in freely, never delete out without
  checking with Kim first.
- Public cleaning rule: no contact details, no real keeper data.

### Data-path shelves

- `AskKim/A3-5` — public record of truth; one writer, the merge-train bot.
- `AskKim/Misc` — public staging shelf; files copied, tested and landed by a chat.
- `AskKim/pedigree-private` — private shelf for Kim's records, real herd files and keeper-supplied
  backups.

### Build cache

Build caches are not tracked. `tsconfig.tsbuildinfo` is ignored in `.gitignore` and remains only as
a local TypeScript incremental-build cache on disk; it still holds the three stale path strings from
the removed reader (`evansPedigreeImporter` once, `pedigreeImportRouting` twice), but it is not a
tracked source or artefact. Nobody re-adds a build cache to git.
