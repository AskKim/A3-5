SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-HEALTHREFERENCE — Health Reference row says the reminder engine stays but omits the vet PDF reminder banner and the Settings Backup-section words it hides

**Status:** FIXED — row words corrected in commit `f4289b8c7`, merged as `9d8166fb0` (2026-12-30). Only the row words were fixed; the app itself was not changed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `d23ff0ffe` plus the calendar status-line commit `5d376ea7`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `healthReference` — `Hidden because the local health wiki and vet PDF library are not ready for keepers. No route: hiding it removes the Health Library button from Settings, the animal page and the species dashboard, and closes the Health Library modal. Its module is stubbed out of the build at the next build; the reminder engine stays in the shell.`

`healthReference` ships hidden by default and its panel is build-stubbed, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the `e-legs` and `calendar` walks, then switched `healthReference` with **Test Show** and **Test Hide**.

**Result: FAIL.** The row names the main launchers and modal, but it leaves out two keeper-facing losses in Settings and on Home.

- **The vet PDF backup reminder banner leaves with `healthReference`.** With overdue vet-doc metadata (`pedigree.vetDocsMeta.v1`: folder `Vet PDFs`, last copy and setup `2026-01-01T00:00:00.000Z`, 30-day interval; the unconfigured sample state shows none by default), Home shows `Back up external vet PDFs (363d since last copy)` with `Because local PDF files stay outside app backups, copy "Vet PDFs" to another drive or cloud vault every 30 days.` and the buttons `Mark Backed Up Today`, `Open Vet PDF Folder`, `Snooze 7d` at both 1280 × 900 and 390 × 844. After hiding `healthReference`, the banner and all three buttons are gone at both widths. The reminder engine code stays in the shell, but the banner that uses it is gated on `isAppRouteEnabled("healthReference")` (`src/App.tsx:1382-1430`), so the row's “the reminder engine stays in the shell” does not tell a keeper that the reminder itself disappears.
- **Settings loses a second Health button and the `Health Library` words in the Backup section heading.** In `Settings` → `Backup, Install & Shortcuts` at 1280 × 900, the active section heading is `Backup & Health Library` with buttons `Open Import/Export` and `Health Wikis & Vet PDFs`. After hiding `healthReference`, the heading is `Backup` and only `Open Import/Export` remains; `Health Wikis & Vet PDFs` leaves (`src/components/settings-sync/BackupInstallShortcutsSection.tsx:170`, heading from `settingsSyncTypes.tsx:104-108`). The row's “the Health Library button from Settings” names only the Quick Launchers `Health Library` button (`SettingsOverviewPanel.tsx:315`), which also leaves.

**What goes that the row covers:** the `Health Library` button in Settings → `QUICK LAUNCHERS & SYSTEM TOOLS` (`Import/Export`, `Health Library`, `About` → `Import/Export`, `About`); the `Health Wikis & Vet PDFs` button on the animal page (`Weights & Care Journal (1 entry) | Health Wikis & Vet PDFs | Log weight or care` → `Weights & Care Journal (1 entry) | Log weight or care`) at 1280 × 900 and 390 × 844; the `Health Wikis & Vet PDFs / Care guides & local PDF folder` button on the Rabbit hub at 1280 × 900 and 390 × 844 (the empty-species dashboard route button `Health Wikis & Vet PDFs` is gated by the same flag); and the Health Library modal (`Rabbit Health Library`; `Health Reference Wikis & Offline Veterinary PDFs`; `Online links ready`; `Curated Health Reference Wikis`; `Preferred Wiki Sources (3)`; `Restricted Wiki Sources (1)`; `Local Veterinary PDF Folder Pointer (Offline)`), which opens from the active `Health Library` button and has no opener after hiding.

**What stays:** the phone More sheet has no Health entry before or after (`More screens | Find (quick jump search) | All Species | Tasks | Bench | Memo | Import | Settings | Customize bar | Reset to default`); top nav has no Health entry; the sample herd and other hub actions stay. The panel is route-less (`contentPluginManifest.ts:107`), so a direct URL is not a door.

**Row words are enough:** the app hides these surfaces consistently; no app code change is needed. The row needs words to name the vet PDF reminder banner and its three buttons that leave, the Settings Backup-section `Health Wikis & Vet PDFs` button and its `Backup & Health Library` → `Backup` heading words, and the exact `Health Wikis & Vet PDFs` button labels.

**Switch back on:** `healthReference` returned with **Test Show** after the walk and has no saved override after the final **Test Hide**; the row reads `healthReference Content Hidden — Test Show`, no sandbox banner.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `5d376ea7` (calendar status-line commit on top of `origin/main` `d23ff0ffe`). `dist/build.json`: entry `assets/index-D8k8CW5h.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T13:40:44.200Z`, `commit` `5d376ea7`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Switch state was checked in Admin → Hide Module Helper → `The switch`: `healthReference Content Hidden — Test Show` → **Test Show** → `healthReference Content Active sandbox — Test Hide` (banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.`, override `{"healthReference":"active"}`) → **Test Hide** → `healthReference Content Hidden — Test Show`, no banner, override key removed. Active and hidden surfaces were recorded with the same browser-local override key (`pedigree.dev.moduleStatusOverrides.v1`).

**Row source:** `src/app/moduleReferenceTable.ts:529-530`; manifest default hidden and panel entry at `src/app/contentPluginManifest.ts:107`; lazy panel stub at `src/app/moduleHiderIds.ts:192-197`; shared-code note claiming only the modal can leave at `src/app/moduleSharedCode.ts:69-73`.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `healthReference` active | Exact words after hiding `healthReference` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `healthReference` | Admin → Hide Module Helper → `The switch` | 1280 × 900 | Row `healthReference Content Active sandbox — Test Hide`; banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.` | Row `healthReference Content Hidden — Test Show`; overrides cleared; no banner. | PASS — switch state. |
| 2 | `healthReference` | Home vet PDF reminder banner (overdue `pedigree.vetDocsMeta.v1`: folder `Vet PDFs`, last copy `2026-01-01T00:00:00.000Z`, 30-day interval) | 1280 × 900 and 390 × 844 | `Back up external vet PDFs (363d since last copy)`; `Because local PDF files stay outside app backups, copy "Vet PDFs" to another drive or cloud vault every 30 days.`; buttons `Mark Backed Up Today`, `Open Vet PDF Folder`, `Snooze 7d`. | Banner and all three buttons absent. | **FAIL** — unnamed loss; `App.tsx:1382-1430` gates the banner on `isAppRouteEnabled("healthReference")`, so the reminder itself leaves even though the engine stays. |
| 3 | `healthReference` | Settings → `QUICK LAUNCHERS & SYSTEM TOOLS` | 1280 × 900 | `Import/Export`; `Health Library`; `About`. | `Import/Export`; `About`; no `Health Library`. | PASS — launcher leaves as claimed (`SettingsOverviewPanel.tsx:315`). |
| 4 | `healthReference` | Settings → `Backup, Install & Shortcuts` section | 1280 × 900 | Heading `Backup & Health Library`; buttons `Open Import/Export`; `Health Wikis & Vet PDFs`. | Heading `Backup`; button `Open Import/Export` only; no `Health Wikis & Vet PDFs`. | **FAIL** — unnamed second Settings button and heading word loss (`BackupInstallShortcutsSection.tsx:170`; `settingsSyncTypes.tsx:104-108`). |
| 5 | `healthReference` | Settings → `Health Library` button opens modal | 1280 × 900 | Dialog `Rabbit Health Library`; `Health Reference Wikis & Offline Veterinary PDFs`; `Online links ready`; `Curated Health Reference Wikis`; `Preferred Wiki Sources (3)`; `Restricted Wiki Sources (1)`; `Local Veterinary PDF Folder Pointer (Offline)`. | No `Health Library` button and no dialog opener; route-less panel has no URL door. | PASS — modal closes with the module (`App.tsx:718-721`; `ShellModals.tsx:272`). |
| 6 | `healthReference` | Rabbit hub actions | 1280 × 900 and 390 × 844 | Button `Health Wikis & Vet PDFs` / `Care guides & local PDF folder`. | Button absent; hub otherwise unchanged. | PASS — dashboard button leaves as claimed (label is `Health Wikis & Vet PDFs`; `SpeciesPulseStrip.tsx:369`). |
| 7 | `healthReference` | Herd → `Copper Creek Firestorm` → Weights & Care Journal | 1280 × 900 and 390 × 844 | `Weights & Care Journal (1 entry)`; button `Health Wikis & Vet PDFs`; `Log weight or care`. | `Weights & Care Journal (1 entry)`; `Log weight or care`; no `Health Wikis & Vet PDFs`. | PASS — animal-page button leaves as claimed (`HerdCareJournal.tsx:237`). |
| 8 | `healthReference` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`. No Health entry. | Same sheet; no Health entry. | PASS / no change. |

### Why the `healthReference` row fails

The row says hiding `healthReference` “removes the Health Library button from Settings, the animal page and the species dashboard, and closes the Health Library modal. Its module is stubbed out of the build at the next build; the reminder engine stays in the shell.” The launcher and modal claims hold, but the row omits the vet PDF backup reminder banner (`Back up external vet PDFs (… since last copy)`, `Mark Backed Up Today`, `Open Vet PDF Folder`, `Snooze 7d`) that is gated on the same module and leaves with it, and it omits the Settings Backup-section `Health Wikis & Vet PDFs` button plus the `Backup & Health Library` → `Backup` heading words. Saying only that the reminder engine stays reads as if the reminder stays. All changes are row-words only; no app code change is needed.

**Row words corrected:** the `healthReference` row now names the Home vet PDF backup reminder banner with its `Mark Backed Up Today`, `Open Vet PDF Folder` and `Snooze 7d` buttons, the Settings → `Backup, Install & Shortcuts` `Health Wikis & Vet PDFs` button and the `Backup & Health Library` → `Backup` heading change, and says the vet PDF reminder leaves while the engine stays (follow-up docs commit).
