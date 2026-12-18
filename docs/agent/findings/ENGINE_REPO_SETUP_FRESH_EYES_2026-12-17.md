SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Engine repo setup fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of `docs/agent/rules/ENGINE_REPO_SETUP.md` on fresh `origin/main`
`fb42f7be580bbaf115b0271b1d76cb8f44c0a184` (`fb42f7be5`), fetched during the read and fast-forwarded
from `454988c3a` through `4b4b917a1`. The source page is blob
`e270115e7ba1b7385a75ea9e931274b8bc761a38`: 90 lines (65 non-blank), 4,823 B. All 90 lines were read
word for word. Every path, file name, command, gate, repo name, state, quoted wording and pointer was
checked against the current tree, the plan files and live probes. The source page was not edited; docs
only.

**Result: 11 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 4, 28 | Title: "Create the `engine` repository". Name: `engine` — "Short, and it matches what every doc already calls it." | The owner naming rule in `docs/specs/V4_CONCEPT_01_REPO_IDENTITY_AND_OWNER_SETTINGS.md:42-48` says the paired repository names gate C2/C5, share one prefix, and carry neither `pedigree` nor `framework` (examples `<name>-engine` + `<name>-starter`, or `<name>-engine` + `<name>-react-starter`); names are the owner's choice. `docs/plans/handoff-v4-post-extraction-launch-readiness.yaml:11` makes the name decision an `[OWNER-ACTION]` before C2/C5 run and says an agent must not choose a name. `src/domain/humanAttentionRegister.ts:1007-1022` still uses the old `engine`/`starter` labels, so the tree carries both; the newer owner decision wins. | "Create your paired repositories (owner steps)" and "Name: your chosen paired names `<name>-engine` + `<name>-starter` (shared prefix, neither `pedigree` nor `framework`), recorded in the cutover plan before C2/C5." |
| 28 | "`pedigree-engine` is the package name *inside* the repo". | `src/engine/package.framework.json:14` has `"name": "@askkim/pedigree-engine"`, and `scripts/verify-framework-manifest.ts:141-143` fails unless the manifest name is `@askkim/pedigree-engine`. | "`@askkim/pedigree-engine` is the package name inside the repo, not the repo name, so you do not need the prefix twice." |
| 9-10, 17-18 | Repository creation "unblocks P3 here (`handoff-v4-package-shell-and-gate-split`), C2 → C4 in `handoff-v4-boot-lock-shims-and-cutover`, and J3 in `workorder-browser-libs-audit-size-and-c4`." | `docs/plans/handoff-v4-package-shell-and-gate-split.yaml:7` is P3 `[TODO]`: it creates `vitest.engine.config.ts` in this repo, verifies with `npx vitest run --config vitest.engine.config.ts`, and names no engine-repo dependency. P1 (`:5`) says the draft `package.framework.json` needs the engine repo (C2) and P3's standalone config before `npm pack`; C2 (`docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml:6`) copies `vitest.config.ts` from P3; J3 (`docs/plans/workorder-browser-libs-audit-size-and-c4.yaml:12`) is blocked on C2 and P3. Creating the repo unblocks C2; P3 supplies the config the first push needs. | "This unblocks C2 → C4 in `handoff-v4-boot-lock-shims-and-cutover` and, once P3 lands here (`handoff-v4-package-shell-and-gate-split`), J3 in `workorder-browser-libs-audit-size-and-c4`. P3 supplies the standalone config needed by the first push." |
| 34 | "Do **not** create `starter` yet. That is C5, later, and the same choices apply." | `src/domain/humanAttentionRegister.ts:1007-1013` tells the owner to "Create an empty `engine` repository and an empty `starter` repository under your account, then write both URLs into `docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml`." The post-extraction owner row (`handoff-v4-post-extraction-launch-readiness.yaml:11`) is one queue row for both repos; C5 (`handoff-v4-boot-lock-shims-and-cutover.yaml:9`) is the later population row. | "Create both empty repositories now with the chosen paired names and record both URLs in the cutover plan. C2 and C5 populate them later; the visibility and template choices are the same." |
| 39-41 | Branch protection: "require a pull request, one approval (yourself is fine), and tick *Do not allow force pushes*." | GitHub does not let a pull request author approve their own pull request; on a one-person repository a required approval cannot be met unless an admin bypasses it. Requiring zero approvals or adding an explicit bypass is the working solo setup. GitHub Docs, "Approving a pull request with required reviews": "Pull request authors cannot approve their own pull requests." | "Require a pull request and zero required approvals (GitHub does not let authors approve their own pull requests), and tick *Do not allow force pushes*." |
| 44-45 | Pages: "do **not** turn it on yet. The engine gets its own demo only when the starter app lands (C5)." | `docs/plans/handoff-v4-post-extraction-launch-readiness.yaml:18` (X7) says M5 leaves neither repo with a Pages workflow, then X7 creates one in each repo and ships both Pages sites after M5; X7's `[OWNER-ACTION]` enables Pages and presses first publish on each repo and routes that to the owner row (`:11`), which says enable Pages with source GitHub Actions on each. C5 (`docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml:9`) scaffolds the starter template only, not a Pages workflow. | "Leave Pages off for now. C5 scaffolds the starter; X7 adds a Pages workflow and ships the Pages site in each repo after M5, and the owner enables Pages with source GitHub Actions on both." |
| 52-53 | `package.json` is copied from `src/engine/package.framework.json` "with the `src/` prefix removed so paths read `./engine/*` and `./features/*`." | The draft (`src/engine/package.framework.json:22-49`) keeps `./src/engine/*`, `./src/features/*` and `./src/utils/*` as its export targets (the export keys are `./engine/*` and `./features/*`). C2 (`handoff-v4-boot-lock-shims-and-cutover.yaml:6`) copies `src/engine/`, `src/features/` and the `src/utils/` files; C4 (`:8`) and P5 point paths at `packages/engine/src/...`. Removing the `src/` prefix would point the package at folders that were not copied. | "`package.json` — copied from the draft `src/engine/package.framework.json`, keeping its `./src/engine/*`, `./src/features/*` and `./src/utils/*` targets because the copied trees keep their `src/` layout." |
| 54 | "`LICENSE` — the same **AGPL-3.0-or-later** text as this repo, and `THIRD_PARTY_NOTICES.md`." (Only two files listed.) | C2 (`handoff-v4-boot-lock-shims-and-cutover.yaml:6`) requires six files: `LICENSE`, `LICENSE-APACHE`, `CONTRIBUTING.md`, `DCO`, `NOTICE`, `THIRD_PARTY_NOTICES.md`. All six exist at the app root; `LICENSE` is AGPL-3.0, `LICENSE-APACHE` is Apache-2.0, `DCO` is DCO 1.1, and `NOTICE` carries the project copyright. `package.json:4` confirms `AGPL-3.0-or-later`. | "`LICENSE` (AGPL-3.0-or-later), `LICENSE-APACHE`, `NOTICE`, `CONTRIBUTING.md`, `DCO` and `THIRD_PARTY_NOTICES.md` — copied from this repo by C2." |
| 58-59 | First commit carries "`vitest.engine.config.ts` (P3) and a `ci.yml` that runs `npm ci` and `npx vitest run --config vitest.engine.config.ts`." | P3 (`handoff-v4-package-shell-and-gate-split.yaml:7`) is still `[TODO]` and names the source config `vitest.engine.config.ts`; C2 (`handoff-v4-boot-lock-shims-and-cutover.yaml:6`) copies `vitest.config.ts` (from P3) into the engine repo, and C4 (`:8`) expects `packages/engine/vitest.config.ts`. The engine repo destination filename and CI flag do not match C2/C4. | "`vitest.config.ts` (copied from P3's `vitest.engine.config.ts`) and a `ci.yml` that runs `npm ci` and `npx vitest run --config vitest.config.ts`." |
| 50-60 | First commit carries `package.json` from the draft and `ci.yml` runs `npm ci`; no `package-lock.json` or engine devDependencies are listed. | `src/engine/package.framework.json` has no `scripts` and no `devDependencies`; its only runtime dependency is `fflate` and the other entries are optional peers. C2 (`handoff-v4-boot-lock-shims-and-cutover.yaml:6`) verifies `npm ci && npx tsc --noEmit`, and the page's CI runs `npm ci`; `npm ci` needs a committed lockfile and `npx tsc` / `npx vitest` need pinned tooling. `package-lock.json` exists in the app repo but is not in the page's first-commit list. | "Add the pinned `typescript` and `vitest` devDependencies to the engine manifest, generate `package-lock.json`, and carry it in the first commit so `npm ci`, `npx tsc --noEmit` and `npx vitest run` resolve." |
| 72, 75-80 | After C4: `FRAMEWORK_ROOT=packages/engine/ npm run verify:extraction`; "You want the line `[verify:extraction] PASS — isolated … compiled with zero domain/app/storage files`." If it fails, "the first line of the failure names the file it could not find — usually a path that still says `src/engine` where it should say `packages/engine/src/engine`." | `scripts/lib/framework-paths.ts:26-33` makes the trees `packages/engine/src/engine`, `packages/engine/src/features` and `packages/engine/src/utils` when `FRAMEWORK_ROOT=packages/engine/` is set. `scripts/rehearse-engine-extraction.ts:42-53` exits before compiling unless every tree is a prefix in `tsconfig.engine.json`'s `include`; `tsconfig.engine.json:6-12` lists only `src/...` entries. Live probe on `fb42f7be5`: exit 1 with `[verify:extraction] FAIL — tsconfig.engine.json does not include packages/engine/src/engine, so the rehearsal would copy it and never compile it.` The C4 row's changed-file header (`handoff-v4-boot-lock-shims-and-cutover.yaml:8`) does not include `tsconfig.engine.json`. The normal (no `FRAMEWORK_ROOT`) command exits 0 and prints `[verify:extraction] PASS — isolated src/engine + src/features + src/utils compiled with zero domain/app/storage files, and its 52 test file(s) / 697 test(s) passed with no Pedigree layer present.` | "After C4 lands, make `tsconfig.engine.json` include the moved `packages/engine/src/engine`, `packages/engine/src/features` and `packages/engine/src/utils` trees (or teach the rehearsal to map the moved includes) before running `FRAMEWORK_ROOT=packages/engine/ npm run verify:extraction`. Its first failure line is an include error, not a missing file. A green line is `[verify:extraction] PASS — isolated … compiled with zero domain/app/storage files, and its N test file(s) / M test(s) passed with no Pedigree layer present.`" |

### Fix status — 2026-12-17

All 11 breaks were still present on fresh `origin/main` `14462f2a3` when the fix started; none was
moot. Plan rows P1/P3/C2/C4/C5, the spec, draft manifest, rehearsal script and tsconfig were unchanged
on that fresh tip right before editing; the owner register shifted to lines 1028-1043 because later
owner rows were added. The source page was fixed in commit `664bef4fd`
(`664bef4fdcaf00b8eb5c572c1cc46be93522f693`); it is now 106 lines (79 non-blank), 6,393 B, blob
`b788c4fae5792ad863d924a2d26657d159c1fdea`. No app code, copy, gate, plan YAML, owner register or other
rules page was changed.

| Break | Lines in the read | Status | Evidence |
| --- | --- | --- | --- |
| 1 | 4, 28 | Fixed | Title is `Create your paired repositories (owner steps)`. The Name cell gives `<name>-engine` + `<name>-starter` placeholders with a shared prefix, neither `pedigree` nor `framework`, owner's choice recorded in the cutover plan before C2/C5; no name was chosen. Intro and creation line now use two repositories. |
| 2 | 28 | Fixed | Page separates package name from repo names: draft `src/engine/package.framework.json` carries `@askkim/pedigree-engine`, and `scripts/verify-framework-manifest.ts` fails on any other name. It does not pick a new package name; an npm `@askkim/...` release stays deferred and is the owner's choice. |
| 3 | 9-10, 17-18 | Fixed | Page says repo creation unblocks C2 → C4 and, once P3 lands here, J3; P3 supplies the standalone config needed by the first push. Fresh check: P3 line 7 `[TODO]`, P1 line 5, C2 line 6 and J3 line 12 confirmed. |
| 4 | 34 | Fixed | Page says create both empty repositories now with the chosen paired names and record both URLs in the cutover plan; C2 and C5 populate them later, with the same visibility and template choices. Fresh register row 1028-1043 asks for both; C5 line 9 is the later population row. |
| 5 | 39-41 | Fixed | Page requires a pull request and zero required approvals (GitHub does not let authors approve their own pull requests), plus ticking *Do not allow force pushes*. |
| 6 | 44-45 | Fixed | Page leaves Pages off for now; C5 scaffolds the starter; X7 adds a Pages workflow and ships the Pages site in each repo after M5, and the owner enables Pages with source GitHub Actions on both. Fresh X7 line 18 and owner row line 11 confirmed. |
| 7 | 52-53 | Fixed | Package bullet keeps `./src/engine/*`, `./src/features/*` and `./src/utils/*` targets because the copied trees keep their `src/` layout. Fresh draft lines 22-49 and C2 line 6 confirmed. |
| 8 | 54 | Fixed | Page lists `LICENSE` (AGPL-3.0-or-later), `LICENSE-APACHE`, `NOTICE`, `CONTRIBUTING.md`, `DCO` and `THIRD_PARTY_NOTICES.md`, copied from this repo by C2; all six exist and fresh C2 line 6 lists the same six. |
| 9 | 58-59 | Fixed | Page uses `vitest.config.ts` (copied from P3's `vitest.engine.config.ts`) and a `ci.yml` that runs `npm ci` and `npx vitest run --config vitest.config.ts`. Fresh P3 line 7 `[TODO]`, C2 line 6 and C4 line 8 confirmed. |
| 10 | 50-60 | Fixed | First-commit list adds `package-lock.json` after pinned `typescript` and `vitest` devDependencies so `npm ci`, `npx tsc --noEmit` and `npx vitest run` resolve. Fresh draft still has no scripts or devDependencies; C2 line 6 still verifies `npm ci && npx tsc --noEmit`. |
| 11 | 72, 75-80 | Fixed | Section 5 adds the C4 requirement that `tsconfig.engine.json` include the moved `packages/engine/src/engine`, `packages/engine/src/features` and `packages/engine/src/utils` trees (or teach the rehearsal to map the moved includes). PASS quote includes `N` test file(s) / `M` test(s); failure text says an include error, not a missing file. Fresh probe on `14462f2a3`: normal run exit 0, PASS 52 test files / 697 tests; `FRAMEWORK_ROOT=packages/engine/` exit 1 with the same include failure; guard at `scripts/rehearse-engine-extraction.ts:49-55`; `tsconfig.engine.json` still lists only `src/...`; C4 line 8 omits `tsconfig.engine.json`. |

### What matched

- Shape and history: SPDX lines 1-2, title, PART 1 and PART 2 are present, 90 lines (65 non-blank),
  4,823 B; created in `6062baa29` on 2026-12-12 21:10:33 UTC and last changed in `ad82a13d3` on
  2026-12-14 (docs sort). The page names neither `AskKim/Misc` nor `AskKim/staging`, so the bridge
  repo rename leaves nothing stale.
- Plan names and status: all three named plans exist; P3 is `[TODO]`, P1/P2/P4/P5 are `[DONE]`; C1,
  C3 and C6 are `[DONE]`, C2/C4/C5 are open; J3 is `[TODO]` and blocked on C2 and P3.
- Create table: owner `AskKim`, the `packages/engine` submodule path, public visibility, and an
  empty repo with no README or licence template match the current plans and GitHub's public-Pages
  constraint.
- Settings count: "three switches" (lines 8, 14) fits the three changed settings in section 2
  (default branch, branch protection, Actions permissions); Pages and Secrets are left unchanged.
  The Actions permission and "nothing yet" secrets lines match the first-push workflow needs.
- Package behavior: React under `./react` only and the SQLite drivers as optional peers match
  `src/engine/package.framework.json` (`peerDependenciesMeta` marks `react`, `react-dom`, `sql.js`
  and `@sqlite.org/sqlite-wasm` optional) and `scripts/verify-framework-manifest.ts`.
- Paths and files: `.gitignore`, `.nvmrc` (22), `tsconfig.json`, `package.json`,
  `src/engine/package.framework.json`, `scripts/rehearse-engine-extraction.ts`,
  `scripts/lib/framework-paths.ts`, `scripts/lib/extraction-packages.ts`, `tsconfig.engine.json`,
  and all six licence files exist; `package.json` has `"license": "AGPL-3.0-or-later"` and
  `verify:extraction` runs `tsx scripts/rehearse-engine-extraction.ts`.
- C4 cutover: one commit, never two, and the `packages/engine` mount plus alias repoint match the C4
  row (`handoff-v4-boot-lock-shims-and-cutover.yaml:8`).
- The page's PASS prefix is real: a normal `npm run verify:extraction` exits 0 and prints the PASS
  line quoted in the commands table below; the page's quote is a prefix of that line.

### Notes (not counted as breaks)

- On fresh `origin/main` `14462f2a3` the current PASS line still reports `52 test file(s) / 697 test(s)`,
  and the rehearsal runs both `tsc -p tsconfig.engine.json --noEmit` and the framework Vitest suite.
  The fixed page now includes the test half with `N` test file(s) / `M` test(s) placeholders.
- `src/engine/package.framework.json` also exports `./react/lazyRoute` (targeting
  `src/utils/lazyRoute.tsx`), `./react/useSpeciesReset` and `./react/useActionNotice`, while C2
  says DO NOT copy `lazyRoute.tsx` and lists four React hooks (`useKeyboardInset`,
  `useAccessibleDialog`, `useAsyncSubmitLock`, `useVirtualWindow`). The page defers to C2, so this
  is a tree inconsistency rather than a page break, but C2 should be reconciled before the first
  push or the exports map will point at missing files. Re-checked on fresh `origin/main` `14462f2a3`:
  the draft still exports those three entries and C2 still says DO NOT copy `lazyRoute.tsx` and lists
  the same four hooks.
- `src/domain/humanAttentionRegister.ts:1028-1043` (1007-1022 at the read basis; shifted by later
  owner rows) still uses the old `engine`/`starter` names while `V4_CONCEPT_01` and the post-extraction
  owner row require paired owner-chosen names. The fixed page uses paired placeholders and leaves the
  names to the owner; the register and plan YAML were not edited in this docs-only fix.
- P3 is still `[TODO]` on fresh `origin/main` `14462f2a3` and the standalone config file does not
  exist yet; the fixed page states that P3 supplies the config needed by the first push.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `fb42f7be580bbaf115b0271b1d76cb8f44c0a184` (`fb42f7be5`), fetched
during the read; the read began on `454988c3a` and the work branch was fast-forwarded `454988c3a` →
`4b4b917a1` → `fb42f7be5`. `docs/agent/rules/ENGINE_REPO_SETUP.md` is blob
`e270115e7ba1b7385a75ea9e931274b8bc761a38`, 90 lines (65 non-blank), 4,823 B; created in
`6062baa29` on 2026-12-12 21:10:33 UTC, last changed in `ad82a13d3` on 2026-12-14 (docs sort).
The source page and the other probed files are unchanged across those refreshes; the only diff in
the relevant file set is an unrelated new owner-row entry at
`src/domain/humanAttentionRegister.ts:857-877`, leaving `settings-owner-created-repos` at lines
1007-1022. No source-page edit, code or copy change; docs only.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `cloud_git fetch`; `git rev-parse origin/main`; `git merge --ff-only origin/main` | tip `fb42f7be580bbaf115b0271b1d76cb8f44c0a184`; branch fast-forwarded `454988c3a` → `4b4b917a1` → `fb42f7be5` |
| `wc -l -c`, non-blank count, `git hash-object` on the source page | 90 lines, 65 non-blank, 4,823 B, blob `e270115e7ba1b7385a75ea9e931274b8bc761a38` |
| `git log --follow --format='%h %cI %s' -- docs/agent/rules/ENGINE_REPO_SETUP.md`; `--diff-filter=A` | created `6062baa29` 2026-12-12 21:10:33 UTC; last changed `ad82a13d3` 2026-12-14 16:24:35 UTC (docs sort) |
| `rg -n "Misc\|staging" docs/agent/rules/ENGINE_REPO_SETUP.md` | no matches (neither old nor new bridge repo name appears) |
| `npm run verify:extraction` | exit 0: `[verify:extraction] PASS — isolated src/engine + src/features + src/utils compiled with zero domain/app/storage files, and its 52 test file(s) / 697 test(s) passed with no Pedigree layer present.` |
| `FRAMEWORK_ROOT=packages/engine/ npm run verify:extraction` | exit 1, stderr: `[verify:extraction] FAIL — tsconfig.engine.json does not include packages/engine/src/engine, so the rehearsal would copy it and never compile it.` |
| `node -e` on `src/engine/package.framework.json` | `name=@askkim/pedigree-engine`; `has scripts false`; `has devDeps false`; `./engine/*` target `{ types: './src/engine/*', import: './src/engine/*' }`; `./features/*` target `{ types: './src/features/*', import: './src/features/*' }` |
| `rg` and `ls` on licence/config files | `LICENSE`, `LICENSE-APACHE`, `CONTRIBUTING.md`, `DCO`, `NOTICE`, `THIRD_PARTY_NOTICES.md`, `.gitignore`, `.nvmrc`, `tsconfig.json`, `package-lock.json` all exist; `LICENSE` AGPL-3.0; `LICENSE-APACHE` Apache-2.0; `DCO` DCO 1.1; `package.json:4` `AGPL-3.0-or-later` |
| `rg -n` plan/spec/register lines | `V4_CONCEPT_01_REPO_IDENTITY_AND_OWNER_SETTINGS.md:42-48`; `handoff-v4-post-extraction-launch-readiness.yaml:11,18`; `handoff-v4-boot-lock-shims-and-cutover.yaml:6-9`; `handoff-v4-package-shell-and-gate-split.yaml:5,7,8`; `workorder-browser-libs-audit-size-and-c4.yaml:12`; `humanAttentionRegister.ts:1007-1022`; `verify-framework-manifest.ts:141-143` |
| `nl -ba scripts/rehearse-engine-extraction.ts`; `tsconfig.engine.json` | guard at `scripts/rehearse-engine-extraction.ts:42-53` requires each `EXTRACTION_TREES` entry to prefix a `tsconfig.engine.json` `include` entry; `tsconfig.engine.json` includes only `src/...`; C4 changed-file header at cutover line 8 omits `tsconfig.engine.json` |
| External check of GitHub review rule | GitHub Docs, "Approving a pull request with required reviews": "Pull request authors cannot approve their own pull requests." |
| `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | run on this branch after writing and before landing; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-7 | SPDX header, title, Part 1 heading | header/shape match; title's fixed `engine` name is break 1 |
| 8-18 | Part 1/Part 2 intro, "three switches", plan pointers | break 3 at 9-10, 17-18 (P3 dependency order); plan names exist; "three switches" matches the three changed settings; C2/C4/J3 status matches |
| 20-34 | Create table, package name, owner, visibility, starter line | breaks 1, 2, 4 at lines 4/28/28/34; owner/visibility/README/licence-template choices match; the older register still uses `engine`/`starter` |
| 36-46 | Five settings | breaks 5 and 6 at 39-41 and 44-45; default branch, Actions permissions, Secrets and Pages-off guidance otherwise match |
| 48-60 | First-push list | breaks 7, 8, 9, 10 at 52-53, 54, 58-59, 50-60; `.gitignore`, `.nvmrc`, `tsconfig.json`, README description and C2 source trees otherwise match |
| 62-65 | C4 cutover | matches the one-commit rule and `packages/engine` mount/alias repoint |
| 67-80 | `verify:extraction` command, PASS quote, failure text | break 11 at 72, 75-80; normal-run PASS prefix matches; the `FRAMEWORK_ROOT` probe fails on the tsconfig guard; the current PASS line also reports 52 test files / 697 tests |
| 82-90 | Owner/agent table | owner/agent role split, repo URL line, first push/submodule/alias work and read-only `verify:extraction` match; line 86's "choose name" agrees with the owner naming rule even though line 28 hard-codes `engine` |

**Checks for this findings page.** On this branch before landing: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check`; exit codes and counts are in the landing
report. No source-page edit, code or copy change.
