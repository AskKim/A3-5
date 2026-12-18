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
| 1 | `fix/sample-count-gap` | landed as merge `076e52262` | `verify:gates` PASS, `audit:docs -- --check` 0 findings on `b797a17ca` |
| 2 | `fix/f10-4-breed-default` | landed as merge `ae455c3b2` | `verify:gates` PASS, `audit:docs -- --check` 0 findings on `ae455c3b2` |
| 3 | `fix/f10-5-pedigree-counts` | landed as merge `ce6dfd4fc` | `verify:gates` PASS, `audit:docs -- --check` 0 findings on `ce6dfd4fc` |

All three are in. The last main tip this page was read on is `ce6dfd4fc`; the tip moves with every
landing, so read it with `git fetch origin main` and `git log --oneline -1 origin/main`.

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
- Landed: merge `076e52262` on `main` (queue branch `queue-1797286767745-abe14c0a6`, landed commit
  `abe14c0a6`; the train reported `Landed on main as aee256f`, and the ancestry check
  `git merge-base --is-ancestor abe14c0a6 origin/main` passes).
- Gates on the landed tip `b797a17ca`: `npm run verify:gates` PASS, `npm run audit:docs -- --check`
  0 findings over 2,328 files.
- Conflicts on the merge of `origin/main`: none.

### Branch 2 — `fix/f10-4-breed-default` (tip `f557953db`)

- What it does: the Breed field on Add Animal starts empty instead of `New Zealand`, and a save adopts
  the herd's own spelling of the same breed. The breed-alias question was ruled on 2026-12-14: Option C,
  warn on the form first (`2026-12-14-breed-alias-warns-on-the-form-first`, landed `e427e6403`); an
  alias table stays a later path and the warning is not in source yet.
- Landed: merge `ae455c3b2` on `main` (queue branch `queue-1797287433985-575baf6dc`, landed commit
  `575baf6dc`; the train reported `Landed on main as ae455c3`).
- Gates on the landed tip `ae455c3b2`: `npm run verify:gates` PASS, `npm run audit:docs -- --check`
  0 findings over 2,333 files.
- Conflicts on the merge of `origin/main`: one, `docs/agent/rules/AGENT_READING_MAP.md` (a generated
  table of file sizes). It was taken from `origin/main` and re-measured with `npm run
  regen:agent-config`. Three gates were red at the first check (`verify:modules`,
  `verify:inventory`, `verify:agent-config`) because the branch's renders were built on an older
  `main`; they were rebuilt with the repo's own write commands (`npx tsx scripts/list-modules.ts
  --write`, `npx tsx scripts/verify-inventory.ts --write`, `npm run knowledge:write`, `npm run
  regen:agent-config`) and `verify:gates` went green. No ceiling or gate file was touched.

### Branch 3 — `fix/f10-5-pedigree-counts` (tip `b019c7c63`)

- What it does: the ARBA readiness card changed from `15 3-gen nodes not filled` beside
  `14 missing ancestor slots` to name both parts of the total; it now reads
  `Not eligible for ARBA show registration yet — X/14 Gen 1–3 ancestors named` and
  `15 still needed: 1 recorded animal missing ARBA fields · 14 empty Gen 1–3 ancestor slots in the
  tree`. No drawing or counting rule changed.
- Landed: merge `ce6dfd4fc` on `main` (queue branch `queue-1797287805447-332b61779`, landed commit
  `332b61779`; the train reported `Landed on main as ce6dfd4`).
- Gates on the landed tip `ce6dfd4fc`: `npm run verify:gates` PASS, `npm run audit:docs -- --check`
  0 findings over 2,334 files.
- Conflicts on the merge of `origin/main`: one, `docs/README.md` (two landing rows at the same place).
  It was resolved by keeping every row, then the renders were rebuilt with the repo's own write
  commands. No ceiling or gate file was touched.

### Left to do

- Nothing. The three branches are on `main`, and the final state of this page landed as one small
  docs change after the third one.
- Recorded, not open: the breed-alias question in `docs/agent/findings/BREED_SPELLING_F10-4.md` was
  ruled on 2026-12-14 as Option C (`2026-12-14-breed-alias-warns-on-the-form-first`, landed
  `e427e6403`), with an alias table left as a later path and the warning not in source yet; the
  `ARBA Reg (15)` chart badge was later changed to name what it counts (`15 things to fix in the
  3-gen tree`), fixed in `29566336e` and pinned in `2b2e87c78`.
- No budget, ceiling or gate file was changed in any of the three landings. No branch was quarantined
  on a size or budget check.
