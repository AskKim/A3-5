SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# `failed-*` branch rescue verdicts — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

**This page is the verdict for every `failed-*` branch whose patch is not on `main` at the snapshot below. It lets the cleanup chat or a later run delete only branches whose work is safe.**

**Looked at:** 2026-12-16 after `git fetch origin 'refs/heads/*:refs/remotes/origin/*' --prune`, on
`origin/main` `a89c85ef7a`. `origin` had **74 `failed-*` branches**: **3 already fully merged into
`origin/main`** (every commit reachable from main), **7 with only patch-equivalent merge history**
(`git cherry` shows no `+`), and **64 with at least one commit whose patch is not on main**.

**Pile movement during this job.** At the 17:43 UTC fetch the pile had 364 `failed-*` branches. The
cleanup workflow (option 2, run by the cleanup chat) deleted merged branches while this job ran, so
the total fell to 74. This rescue job deleted, renamed or pruned no branch and did not run the
cleanup workflow. Main also landed work from failed branches while this job ran: MESSY-5
(`8d7e279a4`, docs `363b4db3f`), the KB refresh (`bfe9dd1`, `b80b6e7`), the MESSY-5 live-preview
proof (`029b00adab`, via merge `7f36db353`) and the delete-restore whole-record finding
(`eec61ea01`, via merge `a89c85ef7`). Those failed branches are now merged into main and are not
among the 64 rows below.

**Verdicts for the 64 unique-work branches:**

| Verdict | Count | Can cleanup delete the branch? |
| --- | ---: | --- |
| **On main** — work already on main by another commit | 52 | Yes, after a fresh `git cherry` shows the same list. |
| **Newly landed** — work rescued through this job | 2 | Yes, after the rescue commit is in `origin/main`. |
| **Obsolete** — superseded, scratch or duplicated on a live branch | 7 | Yes; the evidence names the live branch or the later main work. |
| **Needs a call** — real work not on main, too big or a product choice | 3 | **No: keep these 3 branches until someone decides.** |

**The two named branches:**

- `failed-1797174786868-2df7169` (hands-off list gate): **newly landed** in commit `7eb517ed3c`
  on branch `docs/failed-branch-rescue-2026-12-16`: new `docs/agent/team/HANDS_OFF.md`,
  `scripts/verify-hands-off.ts`, wired into `scripts/gates.json`, `package.json`,
  `.github/workflows/ci.yml`, `scripts/README.md` and `docs/README.md`; `verify:hands-off` PASS.
- `failed-1797425408934-022acf1` (lesson 8 recovery-keys decision row): **newly landed** in commit
  `7eb517ed3c`: decision `2026-12-16-recovery-keys-are-core-identity` is in
  `docs/decisions/decisions.json`; `verify:decisions` PASS with 109 rows.

**Other missing work found later landed on main while this job ran.** `failed-1797442836500-363b4db`
(MESSY-5 unreadable-Sex warning) and the MESSY-5 live-preview proof (`029b00adab` on
`failed-1797444257117-18b14bf` and `failed-1797444593405-10d0213`) landed on main as
`8d7e279a4`/`363b4db3f` and `7f36db353`. `failed-1797444866423-49c1d0b` (docs-only delete and
restore whole-record walk with 21 screenshots) landed on main as `eec61ea01` in `a89c85ef7`. Local
rescues of these were dropped from this branch because main now holds the originals.

**The three branches that need a call** are the shared breeding due-date check and its two follow-up
branches: `failed-1797117143000-baf844964`, `failed-1797117374000-a75228519` and
`failed-1797117766000-a75228519`. The first adds a shared check that main does not have
(due date before a recorded kindling, missing breeding date, and a computed due date through the same
check); the patch no longer applies to current main, and redoing it needs a decision whether those
refusals belong now. The other two carry the same work plus only scratch `out/` screenshots and a
deleted plan file.

**Waiting on Bo and Bea:** the 3 `Needs a call` branches wait on Bo and Bea: `failed-1797117143000-baf844964` adds one shared due-date check for every due date (refuses a due date before a recorded kindling and a missing breeding date in the kindling and breeding dialogs) — smallest question: should main adopt that shared due-date check?; `failed-1797117374000-a75228519` carries the same check plus two scratch `out/` screenshots and a note that the kindling dialog stays open and some fields could not be reached — smallest question: do you want the check, and is the open dialog with unreachable fields a defect to fix?; `failed-1797117766000-a75228519` carries the same check plus two plan lines recording the ultrasound due-date sentence at both widths — smallest question: do you want the check, and should the ultrasound due-date sentence be recorded in the walk plan?

**No branch was deleted, renamed or pruned by this job. The cleanup workflow was not run by this
job.** `.github/workflows/cleanup-failed-branches.yml`, the cleanup scripts, the never-delete rule
pages and `decision-quarantine-branch-pile` were not edited by this job.

## PART 2 — FOR AI / DEVELOPERS

**Branch and base.** Branch `docs/failed-branch-rescue-2026-12-16`, cut from fresh `origin/main`
`a89c85ef7a` (the branch was reset to current main before the final commits after main moved during
the job). Remote `origin` = `https://github.com/AskKim/A3-5.git`. No branch was deleted, renamed or
pruned by this job; no cleanup workflow was dispatched by this job.

**Count method.** All remote heads listed from `refs/remotes/origin` after the explicit fetch.
For each `failed-*` branch, `git merge-base --is-ancestor origin/<branch> origin/main` decided
fully merged; for the rest, `git cherry origin/main origin/<branch>` gave the `+` commits (unique
work) or none (patch-equivalent merge-only). Same-subject main commits were looked up with
`git log origin/main --fixed-strings --grep=<subject>`; each default verdict below names the main
commit. The 7 patch-equivalent merge-only branches: `failed-1797220914590-b9b4c79`, `failed-1797330768549-9b870f7`, `failed-1797342408637-f4e7197`, `failed-1797346193064-0b27627`, `failed-1797359395474-9ed3cef`, `failed-1797429744327-1048311`, `failed-1797440533169-873178d`.

**Rescued content commit on this branch:** `7eb517ed3c` (hands-off gate and wiring, recovery-keys
decision row). The findings page, state page, LANDED line and one `bo` wire entry are in the
follow-up commit on this branch. Earlier duplicate commits `416112110e`, `47088806c4`, `e08dec1dd`
and `bbe70001a3` were dropped after main landed the same work; they are not on this branch. The
branch `docs/failed-branch-rescue-2026-12-16` is pushed/landed as reported in the wire entry; the
tip above is checkable with `git merge-base --is-ancestor 7eb517ed3c origin/main` once landed.

**Verdict table — one row per unique-work branch (64 rows).**

| Branch | Tip | Unique commit(s) and what it did | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| `failed-1796791294452-cec8a49` | `cec8a4944e` | `cec8a4944e` Cut pre-V3 Vitest overhead and decouple routine slices from coverage | **On main** | Covered by main `86121ae35` (memoize sql.js and run 12 DOM-free suites in node) and `test:changed` in `package.json`; the branch's Vitest changes are already there. |
| `failed-1796879838358-faaeb35` | `faaeb35448` | `faaeb35448` test(hooks): exercise every species selector on two species | **On main** | Same subject on main: main `3909953718` — `test(hooks): exercise every species selector on two species` |
| `failed-1796884255253-99af2d6` | `99af2d68cc` | `99af2d68cc` test(storage): close the opfsNamespaceAndCanary coverage row | **On main** | Same subject on main: main `79e9e14f2b` — `test(storage): close the opfsNamespaceAndCanary coverage row` |
| `failed-1796889677656-fe2a310` | `fe2a3108f8` | `fe2a3108f8` test(utils): close the lazy route boundary coverage row | **On main** | Same subject on main: main `0b3e29f4f8` — `test(utils): close the lazy route boundary coverage row` |
| `failed-1796889775055-8700bed` | `8700bed190` | `8700bed190` test(utils): close the lazy route boundary coverage row | **On main** | Same subject on main: main `0b3e29f4f8` — `test(utils): close the lazy route boundary coverage row` |
| `failed-1796890053445-2605a30` | `2605a307c7` | `2605a307c7` test(components): close the async error toast coverage row | **On main** | Same subject on main: main `e7fe3a3c72` — `test(components): close the async error toast coverage row` |
| `failed-1796914215225-b9e0c6c` | `b9e0c6c953` | `b9e0c6c953` chore(plans): release the quiet coverage storage claim | **Obsolete** | Plan `docs/plans/handoff-coverage-storage.yaml` is gone from main; releasing its claim no longer applies. |
| `failed-1796945353862-cd0861b` | `cd0861b795` | `cd0861b795` feat(shows): finish the show, leg and calendar split | **On main** | Same subject on main: main `88ac35b9e9` — `feat(shows): finish the show, leg and calendar split` |
| `failed-1796945428143-3d0537f` | `3d0537fc1b` | `cd0861b795` feat(shows): finish the show, leg and calendar split | **On main** | Same subject on main: main `88ac35b9e9` — `feat(shows): finish the show, leg and calendar split` |
| `failed-1796945926109-4fae0e7` | `4fae0e7cb1` | `cd0861b795` feat(shows): finish the show, leg and calendar split | **On main** | Same subject on main: main `88ac35b9e9` — `feat(shows): finish the show, leg and calendar split` |
| `failed-1796947821476-c5a0443` | `c5a04437ab` | `c5a04437ab` Check dev-repo push permission before the copy | **On main** | Covered by main `2e7b6efc9`; `.github/workflows/push-to-dev-repo.yml` already checks the token push permission before the copy. |
| `failed-1796948075751-170453d` | `170453d68b` | `c5a04437ab` Check dev-repo push permission before the copy | **On main** | Covered by main `2e7b6efc9`; `.github/workflows/push-to-dev-repo.yml` already checks the token push permission before the copy. |
| `failed-1797012475681-379b89b` | `379b89b9a7` | `379b89b9a7` test(bench): follow the queue the screen builds, not a pinned five | **On main** | Covered by main `299a14e68` (`test(bench): read the queue size from the rendered header`); `reportsJournalBench.render.test.tsx` reads `Bench Queue: (\d+) animals`. |
| `failed-1797016914000-679b993` | `679b993a37` | `679b993a37` Fold same-day breeding due pills, count every calendar pill once, gate shows | **On main** | Same subject on main: main `0b90d1353d` — `Fold same-day breeding due pills, count every calendar pill once, gate shows` |
| `failed-1797026000000-ff7e4add` | `ff7e4add20` | `ff7e4add20` test(coverage): repair the six stale breeding tests and record the floor on main | **On main** | Covered by main `3679691f2` (`test: catch the six stale breeding tests up to the 2026-12-12 changes`). |
| `failed-1797026520000-5918cfc3` | `5918cfc3f1` | `5c25455f63` perf(pwa): keep the developer console and the hide-module helper out of the precache | **On main** | Covered by main `910ebf872` (`perf(pwa): keep the developer console out of the precache, with the Admin toolkit`); current `vite.config.ts` excludes `DevelopmentRouteView-*` and `HideModuleHelperPage-*` from the precache. |
| `failed-1797073976176-4f3516b` | `4f3516beab` | `4f3516beab` feat(pdf): save the pet Birth Certificate as a real .PDF | **On main** | Same change at main `f2cac8c7a`; branch-only `src/app/adminPlanRunSummary.ts` is a generated plan summary for a deleted plan. |
| `failed-1797092433-1fa08b17` | `1fa08b1779` | `1fa08b1779` Ask for the weather forecast once and name the kindling units | **On main** | Same subject on main: main `e5b1f570a2` — `Ask for the weather forecast once and name the kindling units` |
| `failed-1797095858-1abb00af` | `1abb00afd2` | `1abb00afd2` Fold the backlog audit note behind one readable line | **On main** | Same subject on main: main `0825e00ce8` — `Fold the backlog audit note behind one readable line`; branch-only generated/plan files are stale. |
| `failed-1797096109-411cb74f` | `411cb74f80` | `1abb00afd2` Fold the backlog audit note behind one readable line; `411cb74f80` Give the Admin page a real anchor target | **On main** | Same subject on main: main `0825e00ce8` — `Fold the backlog audit note behind one readable line`; main `8f8e717141` — `Give the Admin page a real anchor target`; branch-only generated/plan files are stale. |
| `failed-1797096328-8a605164` | `8a605164b1` | `1abb00afd2` Fold the backlog audit note behind one readable line; `411cb74f80` Give the Admin page a real anchor target; `8a605164b1` Give back bytes and drop a keyboard trap from the tab pass | **On main** | Same subject on main: main `0825e00ce8` — `Fold the backlog audit note behind one readable line`; main `8f8e717141` — `Give the Admin page a real anchor target`; main `19d2f9d91a` — `Give back bytes and drop a keyboard trap from the tab pass`; branch-only generated/plan files are stale. |
| `failed-1797098156-23dd5fd1` | `23dd5fd135` | `23dd5fd135` Read a workflow id from the hash and name an unknown one | **On main** | Same subject on main: main `5f36ae33b5` — `Read a workflow id from the hash and name an unknown one` |
| `failed-1797098843-76f5125c` | `76f5125c6d` | `76f5125c6d` Remove the phone header drop-down that covered every screen | **On main** | Same subject on main: main `2d3a1e0763` — `Remove the phone header drop-down that covered every screen` |
| `failed-1797099897-e2479ef4` | `e2479ef42d` | `e2479ef42d` Keep a copy of a database the app cannot read | **On main** | Same subject on main: main `5d0e8423fe` — `Keep a copy of a database the app cannot read` |
| `failed-1797100247-286b9811` | `286b98116a` | `e2479ef42d` Keep a copy of a database the app cannot read; `286b98116a` Say what a Junior Kit is under the offspring list | **On main** | Same subject on main: main `5d0e8423fe` — `Keep a copy of a database the app cannot read`; main `3fd02d1711` — `Say what a Junior Kit is under the offspring list` |
| `failed-1797100847-82458abf` | `82458abfd1` | `82458abfd1` chore(plans): close the dogfood survey and free the storage order | **On main** | Same subject on main: main `4fe2226fe1` — `chore(plans): close the dogfood survey and free the storage order` |
| `failed-1797101262000-d43a4994` | `d43a4994cc` | `d43a4994cc` docs(plans): survey which flags every animal count honours | **On main** | Same change landed on main at `7f8d3c631` (`docs(plans): survey which flags every animal count honours (re-queued)`). |
| `failed-1797102078-359e70c7` | `359e70c74c` | `29ef339ad9` Tell the keeper when the device refuses a save; `605f0c56ab` Say when the database driver will not start | **On main** | Same subject on main: main `83b189cdc1` — `Tell the keeper when the device refuses a save`; main `1497be1184` — `Say when the database driver will not start`; branch-only generated/plan files are stale. |
| `failed-1797103517000-279aa35f` | `279aa35fcc` | `279aa35fcc` feat(engine): draft the framework package and guard its exports | **On main** | Same subject on main: main `9ad53c5743` — `feat(engine): draft the framework package and guard its exports` |
| `failed-1797109592-13418159` | `1341815983` | `1341815983` Let the kindling history leave the app as a spreadsheet | **On main** | Same subject on main: main `d25c0a0ef0` — `Let the kindling history leave the app as a spreadsheet` |
| `failed-1797110972-c0022744` | `c002274456` | `c002274456` Put the precache ceiling back and fit the kindling card under it | **Obsolete** | Superseded by later main kindling CSV work (`d25c0a0ef`, `18ec15adb`): current main keeps `exportBreedingsCsv` in `src/domain/csvExport.ts` and its precache ceiling is 4,439 KiB in `scripts/chunk-budget.json`; the branch's 4,488 KiB budget and inlined builder no longer fit. |
| `failed-1797111495-f1dcaa1b` | `f1dcaa1b94` | `f1dcaa1b94` Put the precache ceiling back and fit the kindling card under it | **Obsolete** | Same kindling-card/budget work as `failed-1797110972-c0022744`, plus shorter warning text and class changes; superseded by later main kindling CSV (`d25c0a0ef`, `18ec15adb`) and the current 4,439 KiB precache ceiling. |
| `failed-1797113785-645d8fd6` | `645d8fd692` | `645d8fd692` Bring the kindling CSV back in, and make the import speak | **On main** | Same subject on main: main `18ec15adb0` — `Bring the kindling CSV back in, and make the import speak` |
| `failed-1797117143000-baf844964` | `baf844964f` | `baf844964f` One shared check for every due date | **Needs a call** | Not on main: current `src/domain/models/breedingDateRules.ts` (`dfb143446`, `02379da63`, `9e951d805`) lacks the branch's `breedingDateImpossibility`, `isDueDatePossible`, `dueDateImpossibility`, `DUE_BEFORE_KINDLING_MESSAGE` and `BREEDING_DATE_MISSING_MESSAGE`, and current source has none. Patch no longer applies (`git apply --check` fails on 6 files). Redo would add the shared due-before-kindling/missing-bred-date check to current rules and wire it into `LitterOutcomeModal.tsx`, `useBreedingBindings.tsx`, `useBreeding.ts` plus tests and a 390×844 look; needs a decision whether those refusals belong now. |
| `failed-1797117374000-a75228519` | `a752285192` | `baf844964f` One shared check for every due date; `a752285192` Record the kindling dialog stays open and the fields my run could not reach | **Needs a call** | Carries the same missing `baf844964` work plus commit `a752285192`, which only adds two scratch `out/` screenshots; decide or redo `baf844964` first. |
| `failed-1797117766000-a75228519` | `c8caf91231` | `baf844964f` One shared check for every due date; `a752285192` Record the kindling dialog stays open and the fields my run could not reach; `c8caf91231` Record the ultrasound due-date sentence at both widths | **Needs a call** | Carries the same missing `baf844964` work plus `a752285192` `out/` screenshots and `c8caf91231`, which only edits the now-deleted `docs/plans/workorder-first-run-walk-fixes.yaml`; decide or redo `baf844964` first. |
| `failed-1797153769659-bca31f3` | `bca31f335b` | `ae6e122861` fix(import): tell the breeder what an import did; `479189be8c` fix(merge): render the plan summary before the knowledge base; `bca31f335b` chore(merge): rebuild the renders the landing merge left stale | **On main** | Earlier commits landed on main as `deec0f7c11` and `d3ce7feeec`; unique tip `bca31f335b` only rebuilds generated renders (`KNOWLEDGE_BASE.md`, `REMAINING_WORK.md`, `adminPlanRunSummary.ts`) that main has regenerated since. |
| `failed-1797154069477-bca31f3` | `bca31f335b` | `ae6e122861` fix(import): tell the breeder what an import did; `479189be8c` fix(merge): render the plan summary before the knowledge base; `bca31f335b` chore(merge): rebuild the renders the landing merge left stale | **On main** | Earlier commits landed on main as `deec0f7c11` and `d3ce7feeec`; unique tip `bca31f335b` only rebuilds generated renders (`KNOWLEDGE_BASE.md`, `REMAINING_WORK.md`, `adminPlanRunSummary.ts`) that main has regenerated since. |
| `failed-1797154823716-ed24e09` | `ed24e09b06` | `1c72c49cd8` fix(herd): refuse a weigh-in with no readable number | **On main** | Superseded by main `6b7e779c52`, the later complete fix for the same weigh-in bug: it reads a named unit (`7lb` as seven pounds) and shows the reading before save, while the branch's earlier iteration refused `7lb`; main's tests cover the refusals and units. |
| `failed-1797155489714-d7193ae` | `d7193ae49d` | `1c72c49cd8` fix(herd): refuse a weigh-in with no readable number; `65ce51b079` fix(herd): refuse a weigh-in with no readable number | **On main** | Superseded by main `6b7e779c52`, the later complete fix for the same weigh-in bug: it reads a named unit (`7lb` as seven pounds) and shows the reading before save; both branch commits are earlier iterations of that fix. |
| `failed-1797155995939-9dd1528` | `9dd152847a` | `1c72c49cd8` fix(herd): refuse a weigh-in with no readable number; `65ce51b079` fix(herd): refuse a weigh-in with no readable number | **On main** | Superseded by main `6b7e779c52`, the later complete fix for the same weigh-in bug: it reads a named unit (`7lb` as seven pounds) and shows the reading before save; both branch commits are earlier iterations of that fix. |
| `failed-1797156386586-9045ee1` | `9045ee12ba` | `9045ee12ba` fix(herd): refuse a weigh-in with no readable number | **On main** | Same subject on main: main `6b7e779c52` — `fix(herd): refuse a weigh-in with no readable number` |
| `failed-1797156770805-dde575f` | `dde575f18e` | `dde575f18e` fix(herd): refuse a weigh-in with no readable number | **On main** | Same subject on main: main `6b7e779c52` — `fix(herd): refuse a weigh-in with no readable number` |
| `failed-1797173386933-5af885d` | `5af885dcd7` | `5af885dcd7` fix(gate): decide the page exclusions from the build, not the config text | **On main** | Same subject on main: main `f5775404a7` — `fix(gate): decide the page exclusions from the build, not the config text` |
| `failed-1797173867173-b76d123` | `b76d123198` | `5af885dcd7` fix(gate): decide the page exclusions from the build, not the config text | **On main** | Same subject on main: main `f5775404a7` — `fix(gate): decide the page exclusions from the build, not the config text` |
| `failed-1797174786868-2df7169` | `2df71695fa` | `2df71695fa` feat(gates): add the hands-off list so two chats never lose work on one file | **Newly landed** | Rescued in commit `7eb517ed3c`: new `docs/agent/team/HANDS_OFF.md`, `scripts/verify-hands-off.ts`, wired into `scripts/gates.json`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md` and `docs/README.md`; `verify:hands-off` PASS. The `docs/agent/team/README.md` bullet was left out because another chat is editing the never-delete rule pages. |
| `failed-1797185202449-c83dc12` | `c83dc12bb9` | `c83dc12bb9` knowledge: regenerate after the merge | **Obsolete** | `KNOWLEDGE_BASE.md` render only; regenerated many times since. |
| `failed-1797185538119-7bfdafa` | `7bfdafafe2` | `c83dc12bb9` knowledge: regenerate after the merge | **Obsolete** | Same commit `c83dc12bb9` as `failed-1797185202449-c83dc12`; `KNOWLEDGE_BASE.md` render only. |
| `failed-1797185550603-a19e47a` | `a19e47a6ae` | `5c6071a784` fix(home): a first keeper can register the first animal from the first screen After setup the screen said "Register your first animal when you are" and offered no button: the species card that opens the herd sat 1,304 px down at 390, and at 1280 the expanded device card filled the first screen. An empty workspace now opens with a "Register your first animal" card and button above the sample nudge and the device card.; `fac2e8d499` docs(floor): the three fixed findings as musts, and where a data set can live Adds M8, M9 and M10 for the first-time walk's three worst findings, closes C12 into M10, records the three fixes in the walk doc with what a keeper sees now, and notes that AskKim/registration-samples is private so a walk data set has somewhere to be shelved. | **On main** | Covered by main `b0d9ea3dc` (same first-screen fix) and the floor doc in `docs/agent/state/FRIEND_READY_FLOOR.md` (M8, M9 and M10, with `c822702f4` and `a9994c64f` on main). |
| `failed-1797217669387-5ff6ad8` | `5ff6ad855e` | `5ff6ad855e` Point the pedigree tests at the five-generation floor | **On main** | Covered by main `edc91f189` (`test(pedigree): read the five-generation floor and its note`). |
| `failed-1797218912096-ddaaf4d` | `ddaaf4d667` | `ddaaf4d667` Give the controllerchange test a page that booted under a worker | **On main** | Covered by main `fc43bea26`; `es2018AndPwaUpdate.test.ts` tests the page that booted under a worker at lines 265-295. |
| `failed-1797234804244-6379a85` | `6379a85a32` | `6379a85a32` docs(red-tests): say which reds are real, which are the machine, and why | **On main** | Same subject on main: main `a8af37a178` — `docs(red-tests): say which reds are real, which are the machine, and why` |
| `failed-1797235452598-6379a85` | `6379a85a32` | `6379a85a32` docs(red-tests): say which reds are real, which are the machine, and why | **On main** | Same subject on main: main `a8af37a178` — `docs(red-tests): say which reds are real, which are the machine, and why` |
| `failed-1797236923603-2ac15e1` | `2ac15e10ce` | `2ac15e10ce` wire(bea): rule the heap seed as a restored .JSON, not a visible importer | **On main** | Same subject on main: main `d75ae5c733` — `wire(bea): rule the heap seed as a restored .JSON, not a visible importer` |
| `failed-1797237252837-bb175b0` | `bb175b0e87` | `bb175b0e87` wire(bea): rule the heap seed as a restored .JSON, not a visible importer | **On main** | Same subject on main: main `d75ae5c733` — `wire(bea): rule the heap seed as a restored .JSON, not a visible importer` |
| `failed-1797248792945-1b464c7` | `1b464c7e50` | `1b464c7e50` ask: Bea rules forgetPhoto may sit on HerdScreenStore | **On main** | Covered by main `9306084ee`; the `docs/agent/team/ask/bo.md` 05:14 CST question it also carried is already on main at `ask/bo.md:43`. |
| `failed-1797345631077-5b2756b` | `5b2756bf33` | `5b2756bf33` chore(landing): record bo wire entry and LANDED line for shows fixes | **On main** | Main has `docs/agent/state/shows-awards-legs-fixes-2026-12-15.md` (landed in `3a68d7bd5` and later commits), the LANDED line for the Shows fixes and the `bo.md` entry at line 466. |
| `failed-1797356336034-73cc156` | `73cc156aa6` | `73cc156aa6` docs(wire): record BREED-CHORES-MISSING-1 proof and regression test | **On main** | Same subject on main: main `4814f22473` — `docs(wire): record BREED-CHORES-MISSING-1 proof and regression test` |
| `failed-1797356690189-5eb25f8` | `5eb25f8ed4` | `73cc156aa6` docs(wire): record BREED-CHORES-MISSING-1 proof and regression test; `502d3934c7` Revert "docs(wire): record BREED-CHORES-MISSING-1 proof and regression test"; `5eb25f8ed4` docs(wire): record BREED-CHORES-MISSING-1 proof and regression test | **Obsolete** | Branch tip is an older wire snapshot with buried revert `502d3934c7` of the old duplicate record; main already has `4814f2247` (the record) and later wire entries, so relanding would drop later entries. |
| `failed-1797367089861-1f0f5dd` | `1f0f5dd26c` | `b2cc978eb9` feat: add the welcome-back door to Getting Started; `1f0f5dd26c` docs: record the welcome-back door proof and findings | **On main** | Same subject on main: main `c49f0b36e8` — `feat: add the welcome-back door to Getting Started`; main `090c8e731e` — `docs: record the welcome-back door proof and findings` |
| `failed-1797425408934-022acf1` | `022acf12d2` | `022acf12d2` docs: log lesson 8 recovery-keys decision row | **Newly landed** | Rescued in commit `7eb517ed3c`: decision row `2026-12-16-recovery-keys-are-core-identity` added to `docs/decisions/decisions.json` (`verify:decisions` PASS, 109 rows); decision text names `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md`. |
| `failed-1797431620875-3ef9b51` | `3ef9b51998` | `3ef9b51998` docs: scratch to-do files in Misc and free-time pages memory line | **Obsolete** | Duplicate of live non-failed branch `docs/scratch-todo-and-idle-pages-2026-12-16` (tip `43a5b8ddc`, which contains `3ef9b51998`); work is held on that branch, not lost; failed copy safe to delete. |
| `failed-1797442334429-752e714` | `752e714ba5` | `f126c708f5` fix(calendar): report an impossible date as a skipped row (MESSY-6); `19f238ad35` docs(calendar): record MESSY-6 fix, state page and browser proof | **On main** | Covered by main `93e65e2e6` (`fix(import/calendar): fix MESSY-1 and MESSY-6, keep MESSY-4 guard`): an impossible date is skipped with `The date in this entry could not be read, so there is no bred date to save.` and the review names `1 entry has a date that could not be read. It was left out.`; the branch's alternate skipped-row tests and sentence are not needed. |
| `failed-1797444162515-5542bb3` | `5542bb38bf` | `f126c708f5` fix(calendar): report an impossible date as a skipped row (MESSY-6); `19f238ad35` docs(calendar): record MESSY-6 fix, state page and browser proof | **On main** | Same commits as `failed-1797442334429-752e714`; covered by main `93e65e2e6` (`fix(import/calendar): fix MESSY-1 and MESSY-6, keep MESSY-4 guard`): an impossible date is skipped with `The date in this entry could not be read, so there is no bred date to save.` and the review names `1 entry has a date that could not be read. It was left out.`; the branch's alternate skipped-row tests and sentence are not needed. |
