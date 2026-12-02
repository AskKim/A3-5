SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Sandbox bare repo has no `remote.origin.fetch` (temporary note)

**Last-Edited:** 2026-12-02 · **Lifetime:** temporary — delete this page and its row in
[`README.md`](./README.md) once the workspace provisions a fetch refspec (see *When this note is
done*).

## PART 1 — FOR HUMANS

Every workspace here starts without `origin/main`, so `git status` cannot say whether your branch is
ahead or behind. Fetch the tracking ref explicitly once per run —
`git fetch origin +refs/heads/main:refs/remotes/origin/main` — and do not edit the shared bare
repo's config: it is regenerated on every restore. This page is temporary and goes away when the
workspace provisioning adds the refspec.

## PART 2 — FOR AI / DEVELOPERS

## PART 1 — FOR HUMANS

When this workspace is rebuilt from GitHub, Git on the machine starts without a saved pointer to the
project's shared `main` branch. Ordinary commands then cannot answer "is my work behind?", and a fetch
only leaves a temporary note rather than the usual `origin/main` name. The fix is one command, given
below, run once per restored workspace; the shared setup itself cannot be changed from here.

## PART 2 — FOR AI / DEVELOPERS

## Symptom

An agent workspace here is a linked worktree of a shared bare repo (`/workspace/repo.git`) whose
config holds `remote.origin.url` and nothing else. As a result:

- `git branch --set-upstream-to=origin/main` fails with
  `error: the requested upstream branch 'origin/main' does not exist`
- `git fetch origin` writes `.git/FETCH_HEAD` only; `refs/remotes/origin/*` never appears
- `git status` cannot report ahead/behind — `## <branch>` is the whole line

## Why editing the config does not stick

`/workspace/repo.git/config` is written by the workspace provisioning step, not by git and not by this
repository, and it is regenerated every time the workspace is materialised. On 2026-12-02 its mtime
was the provisioning minute (`13:47`) while `repo.git/HEAD` still carried the archive's
`Nov 30 18:03`. Adding `remote.origin.fetch` there fixes only the current workspace and is reverted
by the next restore. Nothing committed here can carry the setting, because that bare repo exists only
on the VM — restoring the code from GitHub recreates it the same way.

## The way to get `origin/main`

Fetch the tracking ref explicitly, once per run:

```sh
git fetch origin +refs/heads/main:refs/remotes/origin/main
```

That rebuilds `refs/remotes/origin/main` from GitHub every time, survives restores, and is what
`handoff:sync`, `plans:claim` and the landing checks read. Prefer it over editing the shared config.

## When this note is done

Delete it, with its row in [`README.md`](./README.md), as soon as `git config --get
remote.origin.fetch` prints `+refs/heads/*:refs/remotes/origin/*` in a freshly created workspace.
That means the provisioning template was fixed, which is the only fix that persists.
