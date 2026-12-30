SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-BINDER — Binder row says nothing is stubbed and names only the hub block, but hiding it stubs the shared print option bar and changes the Import/Export hub and backup words

**Status:** FIXED — row words corrected in commit `877380a47`, merged as `1ef125e27` (2026-12-30). Only the row words were fixed; the app itself was not changed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `9d8166fb0` plus the healthReference status-line commit `d00cc711`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `binder` — `Hidden because the printable binder is not part of this release. No route: hiding it removes the Binder block from the species dashboard hub and closes its print modal, so a keeper can no longer open the printable per-species reference book from there. Nothing is stubbed — the print modal and the binder generator are shared with screens that stay, which MODULE_SHARED_CODE records.`

`binder` ships hidden by default, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the earlier rows, then switched `binder` with **Test Show** and **Test Hide**.

**Result: FAIL.** The hub block and modal claims hold, but the row's “Nothing is stubbed” is wrong, and the row leaves out the shared print modal loss and the Import/Export and backup word changes.

- **The binder option bar is stubbed, and the shared print modal loses `Ink-Saver (Black & White)` when `binder` is hidden.** `src/app/moduleSharedCode.ts:74-76` says “The binder option bar leaves through MODULE_BUILD_STUBS”; `src/app/moduleHiderIds.ts:204-210` stubs `src/components/print-preview/BinderOptionsPanel` (exports `BinderOptionsPanel`, `Tabs`, `Ink`, `ink`). At 1280 × 900, the staying Pedigree screen's `Export .HTM / Print PDF` dialog has `Print | Ink-Saver (Black & White) | STYLE` with `binder` active; hidden, the same dialog has `Print | STYLE` and the `Ink-Saver (Black & White)` control is gone. The print modal and binder generator stay, but a binder-owned control inside the shared modal leaves.
- **Import/Export changes are not named.** With `binder` active at 1280 × 900, the Import/Export hub shows `Include printable Binder pages in the complete backup`, `Complete Backup + Binders (.ZIP)`, `Include archived / sold in Binder`, and the exporter button `Export Rabbit Printable Binder (.HTM)`. Hidden, the button is `Complete Backup (.ZIP)`, `Include archived / sold in Binder` leaves, and `Export Rabbit Printable Binder (.HTM)` leaves; the other exporter `Export Formal Pedigree (.HTM)` stays. The `Include printable Binder pages in the complete backup` checkbox stays visible at 1280 × 900 and 390 × 844 even though the backup button no longer offers binders, so a keeper sees an option that no longer does anything.
- **Species dashboard hub has two binder doors and a backup word change.** Active at 1280 × 900 and 390 × 844: the pulse card `Printable Binder / Print, PDF or .HTM book`, the header button `Printable Rabbit Binder`, and `Backup Rabbit (.ZIP + Binder)`. Hidden: the pulse card and header button leave, and the backup button becomes `Backup Rabbit (.ZIP)`. The row names only one “Binder block”.

**What goes that the row covers:** the binder print modal `Rabbit Binder` with `Ink-Saver (Black & White)`, `Farm Colors (White Paper)`, `Ink Saver (B&W)`, `Include Archived / Sold / Deceased (282)`, `Pedigree: 3G 4G 5G 6G`, `Cover & Signature Page`, `Index, Schedule & Memo`, `Photos & Captions`, `Medical & Litters`, `Shows, Reg # & Relatives` opens from `Printable Rabbit Binder` when active and has no opener when hidden. The binder HTML generator stays in the shell (`binder` exporter code stays registered in `builtinExporters.ts`).

**What stays:** Home, Settings, and the animal page have no `Binder` words before or after at 1280 × 900; the phone More sheet at 390 × 844 is `More screens | Find (quick jump search) | All Species | Tasks | Bench | Memo | Import | Settings | Customize bar | Reset to default` with no `Binder` either way; the Rabbit hub `Customize` slots list `Bench | Herd | Breeding | Pedigree | Tasks | Memo` at 390 × 844 with no `Binder` either way; Quick-Jump Finder returns `No matches for 'binder'` and `0 matches` active and hidden; Shortcuts Help has no `Binder` word either way; the other Import/Export buttons and other exporters stay.

**Row words can fix this:** the app hides these surfaces consistently; the row needs to say the option bar / `Ink-Saver (Black & White)` toggle is stubbed and leaves shared print modals, name the Import/Export hub changes and the hub header button and `Backup Rabbit (.ZIP + Binder)` → `Backup Rabbit (.ZIP)` change, and drop “Nothing is stubbed”. The dangling `Include printable Binder pages in the complete backup` checkbox is a separate app choice; row words can name that it stays.

**Switch back on:** `binder` returned with **Test Show** after the walk and has no saved override after the final **Test Hide**; the row reads `binder Content Hidden — Test Show`, no sandbox banner.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `d00cc711` (healthReference status-line commit on top of `origin/main` `9d8166fb0`). `dist/build.json`: entry `assets/index-DYhRUrbN.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T14:43:14.167Z`, `commit` `d00cc711`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Switch state was checked in Admin → Hide Module Helper → `The switch`: `binder Content Hidden — Test Show` → **Test Show** → `binder Content Active sandbox — Test Hide` (banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.`, override `{"binder":"active"}`) → **Test Hide** → `binder Content Hidden — Test Show`, no banner, override key removed. Active and hidden surfaces were recorded with the same browser-local override key (`pedigree.dev.moduleStatusOverrides.v1`).

**Row source:** `src/app/moduleReferenceTable.ts:540-541`; manifest panel entry at `src/app/contentPluginManifest.ts:108`; build stub at `src/app/moduleHiderIds.ts:204-210`; shared-code note at `src/app/moduleSharedCode.ts:74-76`.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `binder` active | Exact words after hiding `binder` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `binder` | Admin → Hide Module Helper → `The switch` | 1280 × 900 | Row `binder Content Active sandbox — Test Hide`; banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.` | Row `binder Content Hidden — Test Show`; overrides cleared; no banner. | PASS — switch state. |
| 2 | `binder` | Rabbit hub pulse card, header button, backup button | 1280 × 900 and 390 × 844 | `Printable Binder / Print, PDF or .HTM book`; `Printable Rabbit Binder`; `Backup Rabbit (.ZIP + Binder)`. | Pulse card and header button absent; backup button `Backup Rabbit (.ZIP)`. | **FAIL** — row names only one “Binder block” and omits the header button and backup label change. |
| 3 | `binder` | Rabbit hub → binder modal | 1280 × 900 | Dialog `Rabbit Binder`; `Ink-Saver (Black & White)`; `Farm Colors (White Paper)`; `Ink Saver (B&W)`; `Include Archived / Sold / Deceased (282)`; `Pedigree: 3G 4G 5G 6G`; `Cover & Signature Page`; `Index, Schedule & Memo`; `Photos & Captions`; `Medical & Litters`; `Shows, Reg # & Relatives`. | No `Printable Rabbit Binder` button; no dialog opens; no Binder words on hub. | PASS — print modal leaves as claimed. |
| 4 | `binder` | Pedigree → `Export .HTM / Print PDF` shared print modal | 1280 × 900 | `4-Generation Pedigree — Cinnamon Hollow Ember`; `Save HTML File`; `Save PDF`; `Print`; `Ink-Saver (Black & White)`; `STYLE`. | Same dialog and `Print`; `STYLE`; no `Ink-Saver (Black & White)` control. | **FAIL** — unnamed loss in a staying screen's shared print modal; `moduleHiderIds.ts:204-210` stubs `Ink` inside `PrintPreviewModal.tsx:156`, contradicting “Nothing is stubbed”. |
| 5 | `binder` | Import/Export → System Backup | 1280 × 900 and 390 × 844 | `Include printable Binder pages in the complete backup`; `Complete Backup + Binders (.ZIP)`. | Label `Include printable Binder pages in the complete backup` still present; button `Complete Backup (.ZIP)`. | **FAIL** — unnamed button word loss and a dangling binder option; `HubBackupPanel.tsx:375-400` does not gate the label, while `ImportExportHubScreen` / `useImportExportHubScreenState.ts:180-181` gate the export and button. |
| 6 | `binder` | Import/Export → Exporters | 1280 × 900 | `Include archived / sold in Binder`; `Export Rabbit Printable Binder (.HTM)`; `Export Formal Pedigree (.HTM)`. | `Include archived / sold in Binder` absent; `Export Rabbit Printable Binder (.HTM)` absent; `Export Formal Pedigree (.HTM)` stays. | **FAIL** — unnamed Import/Export exporter loss; `ExportersSection.tsx:105` and `ImportExportHubScreen.tsx:97` gate the exporter through the registry. |
| 7 | `binder` | Home, Settings, animal page | 1280 × 900 | No `Binder` words. | No `Binder` words. | PASS / no change. |
| 8 | `binder` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`. No `Binder`. | Same sheet; no `Binder`. | PASS / no change. |
| 9 | `binder` | Rabbit hub QUICK ACTIONS → `Customize` | 390 × 844 | Slots 1–4 each list `Bench`, `Herd`, `Breeding`, `Pedigree`, `Tasks`, `Memo`. No `Binder`. | Same slot lists; no `Binder`. | PASS / no change. |
| 10 | `binder` | Quick-Jump Finder | 1280 × 900 | Search `binder`: `No matches for 'binder'. Try an ear #, name, or screen.`; `0 matches`. | Same no-match result. | PASS / no change. |
| 11 | `binder` | Shortcuts Help | 1280 × 900 | No `Binder` word. | No `Binder` word. | PASS / no change. |

### Why the `binder` row fails

The row says hiding `binder` removes the Binder block from the species dashboard hub and closes its print modal, and that “Nothing is stubbed — the print modal and the binder generator are shared with screens that stay, which `MODULE_SHARED_CODE` records.” The hub modal and the generator claim hold, but `MODULE_SHARED_CODE` actually records that the binder option bar leaves through `MODULE_BUILD_STUBS` (`moduleHiderIds.ts:204-210`), and hiding `binder` removes the `Ink-Saver (Black & White)` control from the staying Pedigree print preview. The row also omits the Import/Export hub changes — the `Complete Backup + Binders (.ZIP)` → `Complete Backup (.ZIP)` button, the lost `Export Rabbit Printable Binder (.HTM)` exporter and `Include archived / sold in Binder` checkbox, and the staying `Include printable Binder pages in the complete backup` checkbox — plus the `Printable Rabbit Binder` hub header button and the `Backup Rabbit (.ZIP + Binder)` → `Backup Rabbit (.ZIP)` change. No app code change is required for the row-words fix; the dangling binder checkbox is an app choice worth a separate look.

**Row words corrected:** the `binder` row now names the `Printable Binder` pulse card, the `Printable Rabbit Binder` header button, the `Backup Rabbit (.ZIP + Binder)` → `Backup Rabbit (.ZIP)` button change, the `Rabbit Binder` modal, the build-stubbed option bar and `Ink-Saver (Black & White)` loss in shared print previews, the Import/Export backup, exporter and label changes, and the staying `Include printable Binder pages in the complete backup` checkbox (follow-up docs commit).
