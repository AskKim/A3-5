SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: landing three finished branches on 2026-12-14

**Last-Edited:** 2026-12-14

## PART 1 — FOR HUMANS

This page follows one job: land three finished branches on `main`, one at a time, in the order
`fix/sample-count-gap`, `fix/f10-4-breed-default`, `fix/f10-5-pedigree-counts`. `AskKim/A3-5` is the
dev copy; `AskKim/Pedigree` is the live repo and is not touched.

`main` moved while the job ran. Read the live tip with `git log --oneline -1 origin/main`; never trust
a hash written here.

| # | Branch | Result | Gates on the landed tip |
| --- | --- | --- | --- |
| 1 | `fix/sample-count-gap` | in flight | — |
| 2 | `fix/f10-4-breed-default` | not started | — |
| 3 | `fix/f10-5-pedigree-counts` | not started | — |

## PART 2 — FOR AI / DEVELOPERS

### How each branch lands

1. Merge `origin/main` into the branch with `--no-commit`, resolve per file, and regenerate the
   renders (`npm run knowledge:write`, `npm run rules:load`, `npm run wire:index`, `npm run
   plans:index`) when a generated file conflicts.
2. Write the `docs/agent/team/LANDED.md` bullet at the **end** of the `### 2026-12-14` section, and
   update this page, in that same merge commit.
3. Run `npm run verify:gates` and `npm run audit:docs -- --check` on the merge commit.
4. `npm run land` cannot push from this sandbox, so the commit goes to a
   `queue-<unix_ms>-<shortsha>` branch through the chat's cloud git. Poll with `git fetch` and
   `git merge-base --is-ancestor`, and read the `merge-train` commit status.
5. A `failed-*` result is a quarantine: read the reason, merge current `origin/main` into the branch,
   fix, re-queue once. Never force, never edit `main`, never reuse the failed branch.

### Branch 1 — `fix/sample-count-gap` (tip `acf61fbb9`)

- What it does: the "Explore more" sample door now writes the sample photo and the fleece, so Goat
  arrives at 326 of 326 and Alpaca at 358 of 358. One test covers all 11 species. Walked at 390 px.
- Landed: not yet.
- Gates on the landed tip: not yet.

### Branch 2 — `fix/f10-4-breed-default` (tip `f557953db`)

- What it does: the Breed field on Add Animal starts empty instead of `New Zealand`, and a save adopts
  the herd's own spelling of the same breed. The breed-alias decision is left as a written finding.
- Landed: not yet.
- Gates on the landed tip: not yet.

### Branch 3 — `fix/f10-5-pedigree-counts` (tip `b019c7c63`)

- What it does: the ARBA readiness card says `15 things to fix in the 3-gen tree` with a line naming
  both parts (1 animal missing fields + 14 empty slots), instead of `15 3-gen nodes not filled` beside
  `14 missing ancestor slots`. No drawing or counting rule changed.
- Landed: not yet.
- Gates on the landed tip: not yet.

### Left to do

- Nothing yet.
