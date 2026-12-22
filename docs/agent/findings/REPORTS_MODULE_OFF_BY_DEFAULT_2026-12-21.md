SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Reports is off by default in the keeper build, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** answer why the Reports module is off in a normal keeper build, where its default lives, whether a keeper can turn it on, and whether a coded report is unreachable. The answer is: it is off on purpose; no app code changed.
**Base:** fresh `origin/main` `feed7bde2` from `AskKim/A3-5`.
**Build checked:** keeper production build (`npm run build`, base `/`) from this tree, served by `vite preview`; fresh empty workspace after finishing setup.

## PART 1 — FOR HUMANS

1. **Where the default lives and what it is.** It is one word in `src/app/moduleHiderIds.ts`: `MODULE_STATUS.reports` is `HIDDEN` (`'hidden'`). That is the default for every new keeper, in every species and every workspace. It is not a sample-data or profile setting, and no stored setting changes it: a fresh browser has no module override.
2. **Can a keeper turn Reports on themselves?** No, not from inside a keeper build. Settings has no module switch. The only switch is Admin → Hide Module Helper → Test Show `reports`, and the Admin room is hidden in a keeper build (`admin` is compiled `hidden`, and `hider-helper` follows it through `MODULE_OWNERS`). The owner's dev preview build (A3-5, where `admin` is compiled `active`) shows that switch; it writes a browser-local override (`pedigree.dev.moduleStatusOverrides.v1`). The reports screen is still omitted from the dev preview build; the 2026-12-15 Reports walk ran an audit build (`PEDIGREE_HIDDEN_AUDIT=1 npm run build`) to use it. To turn Reports on for all keepers, a build change must flip `reports` to `ACTIVE` in `MODULE_STATUS` (and rebuild; the changelog note and the module's door follow the switch).
3. **Does the keeper preview build turn it off by flag, stored setting or sample workspace?** By the same shared module status, not by a separate flag, stored setting or sample workspace. The dev preview check (`isDevPreviewRepo`) flips only the `admin` word in `vite.config.ts`; `reports` stays `hidden` in both builds. A fresh keeper workspace had no module override and no switch on Settings.
4. **Is a coded report unreachable for a normal keeper?** Yes. `ReportsScreen`, the report generators and the roster report's scope note exist in code, but the keeper build omits the Reports screen and its `Printable Reports` door, and `/reports/` says “Reports is not switched on in this build.”

**Why it is off by default.** Reports was switched off on 2026-12-07 in commit `d8a2db74b` (“Hide feed tracking and the health library, and scope the herd list by status”) and is listed in the V3 release notes: `CHANGELOG.md` line 38, “Reports is not in this build (`reports` is switched off for now).” The walks record it as a screen switched off by choice. It is a scope cut for this release, not a fault, so it is not on `docs/agent/state/MODULE_KEEP_OFF.md` (that list holds modules taken off by a ruling or an unproven claim).

## PART 2 — FOR AI / DEVELOPERS

- **Default word:** `src/app/moduleHiderIds.ts` — `MODULE_STATUS.reports: HIDDEN`; `moduleStatusForBuild(false)` returns it unchanged; `hiddenModuleIdsForBuild` includes it.
- **Build difference:** `vite.config.ts` defines `__PEDIGREE_ADMIN_STATUS__` from `isDevPreviewRepo()` (`scripts/siteIdentity.ts`), and `moduleStatusForBuild(true)` flips only `admin`. `reports` stays hidden in the keeper and the dev preview build.
- **Only switch in the app:** `src/components/ModuleMaintenanceSection.tsx` `Test Show` calls `setSandboxModuleOverride`, which writes `pedigree.dev.moduleStatusOverrides.v1` in `localStorage`. `getEffectiveModuleStatus` reads that override; a fresh keeper had `null`.
- **Why the keeper cannot reach it:** `MODULE_OWNERS` sets `hider-helper: 'admin'`; `admin` is compiled `hidden` in keeper builds (`vite.config.ts:683`), and `MODULE_MOUNTED_PANELS.reports` stubs `src/components/hub/PrintableReportsButton` out of the build.
- **Coded report and scope note:** `src/domain/reportGenerators/reports/rosterReports.ts` builds the roster `scopeNote`; `src/components/ReportsScreen.tsx` renders it. Neither is in the keeper bundle.
- **Keeper build proof:** `dist/hidden-omitted.json` lists `reports` → `../ReportsScreen`; `dist/reports/` does not exist; `dist/404.html` lists `reports` in its off-screen names; `grep -rl 'Printable Reports' dist/assets/*.js` finds nothing.
- **Running-app proof:** on the keeper preview build, after setup in a fresh workspace: `/reports/` showed “This page is not here … Reports is not switched on in this build…”; `/admin/` showed “This page is not here.”; `/settings/` had no “module” or “reports” switch; `localStorage['pedigree.dev.moduleStatusOverrides.v1']` was `null`.
- **How the owner enabled it in the 2026-12-15 walk:** `docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md` (audit build `PEDIGREE_HIDDEN_AUDIT=1 npm run build`, Settings → Admin → Hide Module Helper → Test Show `reports`, browser-local override `{"reports":"active","economics":"active"}`).
- **Why not on the keep-off list:** `docs/agent/state/MODULE_KEEP_OFF.md` says the list is for a ruling or an unproven claim, not a scope cut. Reports was cut for this release (commit `d8a2db74b`, `CHANGELOG.md:38`); the existing hidden-omission test comment (`src/app/__tests__/hiddenOmissionPlan.test.ts:214-218`) pins it as hidden in the keeper build.
