SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Hide Module fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/HIDE_MODULE.md`](../rules/HIDE_MODULE.md)
on fresh `origin/main` `8e3198ed1`. All 62 lines (46 non-blank) were read word for word. Every
named path, route, module id, command, gate and claim was checked against the tree: the module
registry, the build plugins, the scripts, the CI workflow and the tests. The read did not edit the
source page; no code or copy changed. The follow-up fix is recorded under **Fix status** below.

**Result: 4 breaks.**

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 13 | The Hide Module Helper `"is read-only and outputs the copyable MODULE_STATUS block"`. | The page is not strictly read-only: `ModuleMaintenanceSection` renders per-module `Test Hide` / `Test Show` buttons that call `setSandboxModuleOverride` and save browser-local overrides in `localStorage` (`src/components/ModuleMaintenanceSection.tsx:347-351`, `src/app/moduleHiderIds.ts:692-711`), plus `Show Module Badges`, `Preview hidden panels` and `Highlight heavy sections` switches saved on the device (`src/components/ModuleBadgeInspector.tsx`). It never edits source code or stored records, and it also shows the copyable `MODULE_STATUS` and UI-item blocks. | Say it never edits source or records, and that it shows the copyable block plus browser-local sandbox toggles and display switches. |
| 25, 33-38 | The stubber replaces panels declared in `MODULE_BUILD_STUBS`; "Four Ways a Module Declares How It Leaves the Build" lists a route screen, `MODULE_BUILD_PAYLOADS`, `MODULE_BUILD_STUBS` and `MODULE_SHARED_CODE`, and says every `AppModuleId` "must declare at least one of these". | `MODULE_MOUNTED_PANELS` (`src/app/moduleHiderIds.ts:393`) is a fifth way out: `hiddenBuildStubs()` combines it with `MODULE_BUILD_STUBS` (`:767`), `omitHiddenScreensPlugin` stubs both (`scripts/vite-plugin-omit-hidden-screens.ts:127`), and `moduleHidabilityGaps()` accepts mounted panels (`scripts/module-hidability.ts:81`). `npm run verify:module-hidability` passes with 6 `MODULE_MOUNTED_PANELS` owners, and route-less `wool` and `cages` have no route, payload, `MODULE_BUILD_STUBS` or shared-code row and rely on `MODULE_MOUNTED_PANELS` alone. | Add `MODULE_MOUNTED_PANELS` as the fifth way and name it in the stubber bullet, noting that `wool` and `cages` leave through it. |
| 29 | `npm run changelog:modules -- --write` "strips feature bullets for hidden modules and manages `\"Not in this release\"` entries in `CHANGELOG.md` and Fastlane changelogs". | `scripts/changelog-modules.ts` applies `applyChangelogFixes` only to `CHANGELOG.md`, where the `### Not in this release` notes live (`CHANGELOG.md:32`). For Fastlane it reads only the single highest-numbered file in `fastlane/metadata/android/en-US/changelogs/` and only removes lines that mention hidden-module terms; it adds no "Not in this release" notes there, and the gate does not require them. | Say the `"Not in this release"` notes are managed in `CHANGELOG.md` only and `--write` strips matching lines from the newest Fastlane changelog. |
| 61 | `npm run verify:hidden-builds` runs `verify:hidden-boot` on every hidden build it makes, "because the all-active build hides nothing and the boot rule has nothing to judge there". | The keeper build (`npm run build`) hides 27 ids written as `'hidden'` in `MODULE_STATUS` (plus `admin` compiled hidden in the keeper build) (`src/app/moduleHiderIds.ts:140-213`). CI's `build-size` job runs `npm run build` then `npm run verify:hidden-boot` on that keeper build (`.github/workflows/ci.yml:291-297`). `verify:hidden-builds` makes 3 extra hidden-build flips (`live-screens`, `all-content`, `stub-shapes`) and runs the boot gate on each; only `build:audit` (all modules) hides nothing, and its budget gate does not run boot. | Say the keeper build already hides modules and CI checks boot on it; `verify:hidden-builds` re-runs boot on each extra hidden build it makes, while the all-modules audit build hides nothing. |

### Fix status — applied 2026-12-17

All four breaks are fixed in commit `78bdf47bc` (follow-up WO on fresh `origin/main` `224dd78e8`).
The noted observations stay notes, not breaks. No break needed a ruling and none is left open. No code
changed.

| Break | Lines | Status | Commit and change |
| --- | --- | --- | --- |
| 1 | 13 | Fixed | `78bdf47bc` — the helper never edits source or records; it shows copyable `MODULE_STATUS` and UI-item blocks plus browser-local sandbox toggles and display switches. |
| 2 | 25, 33-38 | Fixed | `78bdf47bc` — `MODULE_MOUNTED_PANELS` is the fifth way and is named in the stubber bullet; route-less `wool` and `cages` leave through it alone. |
| 3 | 29 | Fixed | `78bdf47bc` — `"Not in this release"` notes are managed in `CHANGELOG.md` only; `--write` strips matching lines from the newest Fastlane changelog. |
| 4 | 61 | Fixed | `78bdf47bc` — the keeper build already hides modules and CI checks boot on it; `verify:hidden-builds` re-runs boot on each extra hidden build, while the all-modules audit build hides nothing. |

**Left open: none.**

### What matched

- The page has no Markdown links. Every named file and folder exists: `src/app/moduleHiderIds.ts`,
  `src/app/ModuleHider.ts`, `src/components/HideModuleHelperPage.tsx`, `src/components/routes/*.tsx`
  (27 route modules), `src/app/moduleSharedCode.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`,
  `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-payloads.ts`,
  `scripts/changelog-modules.ts`, `src/app/moduleChangelog.ts`, `CHANGELOG.md`, the Fastlane
  changelogs folder, `src/domain/__tests__/verifyHiddenBoot.test.ts`, and
  `scripts/fixtures/hidden-boot-eager/`.
- `scripts/hidden-boot-allowlist.json` does not exist at the repo root today; the fixture has its own
  empty `scripts/fixtures/hidden-boot-eager/hidden-boot-allowlist.json`, which is not that path.
- `moduleHiderIds.ts` has zero `import` statements, as the page says. `MODULE_STATUS` has 47 module
  ids (19 `'active'`, 27 `'hidden'`, and `admin` compiled per build) and uses only `'active'` and
  `'hidden'`.
- The Hide Module Helper route is `hider-helper` (`src/components/routes/hider-helper.tsx` declares
  `id: 'hider-helper'`, and `src/components/routes/index.tsx` mounts it there), and Admin has a
  Hide Module Helper door (`src/components/AdminScreen.tsx:68-90,423`).
- `MODULE_OWNERS` ties `prompts`, `suggestions`, `hider-helper` and `workflows` to `admin`. `hide-module`
  has no owner entry, is `'active'` in `MODULE_STATUS`, and `ADMIN_MODULE_REFERENCE['hide-module']`
  has `hideEffect: 'none'` with the "Not hideable" note (`src/app/moduleHiderIds.ts:164,510-515`,
  `src/app/adminModuleReference.ts:174-185`). Its sandbox toggle is locked in the maintenance table.
- `hide-module` and `hider-helper` work as the page describes: the engine keeps running while the
  Admin-owned helper route is omitted through the owner rule, and tests assert that `admin` takes the
  four children while `hide-module` stays active.
- `isAppRouteEnabled` / `isRouteVisibleIn` gate routes, navigation, keyboard shortcuts, dashboard
  cards, launchers and `?route=` deep links (`src/app/ModuleHider.ts:169-204`; the shell comment at
  `src/App.tsx:606-615` names all those surfaces).
- `npm run dev` is `vite`, `npm run build` is `vite build`, `npm run build:audit` is
  `tsx scripts/build-audit.ts` and sets `PEDIGREE_HIDDEN_AUDIT=1` in the child environment
  (`scripts/lib/buildAudit.ts`), and `npm run changelog:modules` is `tsx scripts/changelog-modules.ts
  --write`.
- The screen stubber runs with `apply: 'build'`, reads `src/components/routes/*.tsx`, handles
  `whenAllHidden` rows and dynamic `import()` modals, replaces screens with `export const Name = () =>
  null` virtual stubs, and emits `dist/hidden-omitted.json`; it also runs on Web Worker builds through
  `worker.plugins`.
- The payload pruner runs in `closeBundle`, reads `MODULE_BUILD_PAYLOADS` (`ocr-parser` maps to
  `ocr`), deletes the folder from `dist/`, and appends the removed payloads to
  `dist/hidden-omitted.json`. `verify:hidden-omission` checks the build, emitted assets, service-worker
  precache, payload absence and chunk budgets.
- `verify:hidden-boot` reads the keeper build at base `/`, reads the chunk-to-source map from
  `node_modules/.cache/pedigree/boot-map.json`, attributes code through the registry's owned files and
  module folders, and prints each offender's owner and chunk size. An absent
  `scripts/hidden-boot-allowlist.json` is read as no exemptions; a stale entry, non-hidden id or
  reason shorter than 40 characters fails (`scripts/hidden-boot-closure.ts:88,251-275`).
- `verify:module-hidability` and `verify:changelog-modules` are both listed in `scripts/gates.json`
  (`:6`, `:22`), and CI runs both. `npm run verify:module-hidability` passed on this tree with 47
  registered modules, 27 screens, 1 payload owner, 9 stub owners, 6 `MODULE_MOUNTED_PANELS` owners and
  15 declared shared-code modules.
- The post-build commands `npm run verify:chunks`, `npm run verify:hidden-boot` and
  `npm run verify:hidden-omission` exist and read `dist/`. `verify-hidden-builds` drives its three
  hidden-build scenarios through build, omission, boot and chunks, then builds the all-modules bundle
  for its size gate.
- `src/domain/__tests__/verifyHiddenBoot.test.ts` drives the boot rules on
  `scripts/fixtures/hidden-boot-eager/` (its `boot-map.json`) and writes the fixture chunks to a temp
  folder, with no production build.
- Stored-record claims match the hidden-module render tests, which keep stored values while modules
  are hidden (`cagesHiddenModule.render.test.tsx:260,326`, `woolHiddenModule.render.test.tsx`,
  `animalEditor.deep.render.test.tsx:463`, `animalProfileView.render.test.tsx:1042`,
  `moduleGating.render.test.tsx:611`).

### Notes (not counted as breaks)

- Line 24's "`npm run dev` still serves all screens" is true of the Vite server (the stubber is
  build-only), but the runtime switch still hides hidden routes and panels in dev unless a sandbox
  override is set. Likewise `build:audit` ships all modules while the runtime still reads
  `MODULE_STATUS`; the sandbox preview toggles are what expose them for inspection.
- Line 20's `MODULE_STATUS` is the source switch, but browser-local sandbox overrides can change the
  effective status at runtime (`getEffectiveModuleStatus`). `MODULE_STATUS` remains the single source
  in source code.
- `scripts/vite-plugin-omit-hidden-screens.ts`'s header says dev "still serves every screen"; that
  matches the page's line 24 wording but means the screen modules are served, not that hidden routes
  are open.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `8e3198ed1`; `docs/agent/rules/HIDE_MODULE.md` unchanged from
`66056d1d8` and 62 lines (46 non-blank). Read-only check; no source page, code, copy,
`TAG_READINESS` or `docs/decisions/decisions.json` edited at read time. The follow-up fix is in
`78bdf47bc`.

**Commands run.**

| Command | Result |
| --- | --- |
| `git fetch origin main` and `git rev-parse --short=9 origin/main` | `8e3198ed1` |
| `wc -l docs/agent/rules/HIDE_MODULE.md` / `grep -c .` | 62 lines; 46 non-blank |
| `npx tsx -e` inventory of registry, routes, payloads, stubs, mounted panels, shared code | 47 ids, 27 routes, 1 payload owner, 9 stub owners, 6 `MODULE_MOUNTED_PANELS` owners, 15 shared-code modules; `wool` and `cages` have no route, payload, stub or shared-code row and rely on mounted panels alone |
| `npm run verify:module-hidability` | PASS — 47 registered modules; 27 screens, 1 payload owner (3 vendored files), 9 stub owners, 6 `MODULE_MOUNTED_PANELS` owners, 15 shared-code modules |
| `grep` / source reads on plugins, scripts, CI, `ADMIN_MODULE_REFERENCE`, `MODULE_STATUS`, `MODULE_OWNERS`, `Changelog`, fixture and tests | Results cited above |
| `ls scripts/hidden-boot-allowlist.json` | no such file; fixture copy exists |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-13 | title, Part 1, `hide-module` and `hider-helper` description, Admin link, read-only | break at 13 (sandbox toggles and display switches write browser-local state); route, Admin door, owner and build-omission claims match |
| 15-29 | four parts: switch list/runtime filter, screen/panel stubber, payload pruner, release-note sync | break at 25 (stubber omits `MODULE_MOUNTED_PANELS`) and 29 (Fastlane notes); other paths, scripts and `apply: 'build'` match |
| 31-38 | Four Ways and the static `verify:module-hidability` gate | break at 33-38 (`MODULE_MOUNTED_PANELS` is a fifth way; `wool` and `cages` use it alone) |
| 40-55 | hidden boot rule, three answers, allowlist absent/stale/reasonless rules, fixture test | match with `verify-hidden-boot.ts`, `hidden-boot-closure.ts` and the fixture test |
| 57-62 | static/post-build/hidden-build gates and stored-record claim | break at 61 (keeper build hides 27 ids and CI runs boot on it; all-modules build is only `build:audit`); gates, commands and stored-record claim match |

**Could not verify.** Did not run a production build, `verify:hidden-builds` or `verify:hidden-boot`.
Build-output and boot claims are checked from the plugin and gate source, the CI workflow, and the
existing fixture/tests. The sandbox toggles were checked from source, not by opening the page in a
browser.

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results are
in the landing report. No code or copy change.
