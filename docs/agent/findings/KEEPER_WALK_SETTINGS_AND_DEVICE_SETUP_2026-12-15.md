SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: Settings and Device Setup

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked Settings and the Device Setup card as a keeper at phone width (390 × 844) and desktop width
(1280 × 900). The walk ran on the preview build at
`https://askkim.github.io/A3-5/settings/` — `v0.1.0-alpha.3`, build `Zt31DP-N`, commit `c42915fa`,
built 2026-12-15 07:13, base `/A3-5/` — in Chromium 158 with a Windows user agent (the cloud browser's
only user agent, so the 390 views are narrow desktop windows, not phones). The workspace was a fresh
one named `Settings Walk` with Rabbit only and the sample herd accepted: 327 records (293 sample
animals, 1 photo, 1 species, 7 chores, 5 open dated tasks), 1 local vault snapshot, no external backup
exported, `Dark · Woodland`.

I fixed five small copy-truth and hidden-control defects, red first; the rest are findings for Kim,
most important first. The fixes were looked at on a local production build at 390 and 1280 (§ Fixed
findings below). The public preview still serves the old build until the next deploy.

### Findings, most important first

1. **Open — hiding `tasks` still leaves pointers to chores on Home, in the Rabbit hub and in
   Settings (390 and 1280).** In the preview build's Admin → Hide Module Helper I pressed `Test Hide`
   for `tasks`. The task route's navigation and the hub's `Rabbit Master Task List` block are gated
   by `isAppRouteEnabled('tasks')`, but after the hide:
   - Home still showed `Workspace Agenda — Next 7 Days`, `1 overdue · 0 today · 1 upcoming` and
     `Export Agenda .ICS (2)`.
   - Rabbit hub cage cards still showed `5 open tasks: Pre-Kindling Health & Bedding Check: Copper
     Creek Crimson Clover` and `+ Assign...` selects under the animals.
   - Settings → `Calendar Integration & Task Alarms` still showed `5 open dated tasks available`,
     `Export 5 Open Tasks (.ICS)` and `Automatically send newly added tasks to calendar`.

   So a module a keeper hides leaves three obvious doors to its records on screen. `Test Show`
   restores it; the override was removed after the screenshots. Code paths: Home agenda/export and
   cage-card task excerpts and `CalendarSection.tsx` (gated only by `ics-calendar`) do not consult
   `isAppRouteEnabled('tasks')`. Needs Kim: gate these on `tasks` or keep the module's data visible
   by rule.

2. **Open — the Backup section still names sync, transfer status and a Health Library that are not in
   the keeper build (390 and 1280).** Settings section 6 is headed `Backup, Sync, Install & Shortcuts`,
   summarised `1 vault snapshot · Install available · 10 shortcuts`, and subtitled `Multi-device
   transfer status, offline Home Screen setup, and keyboard shortcuts`; the body has a second heading
   `BACKUP, SYNC & HEALTH LIBRARY`. In this build `p2p-sync`, `cloud-sync` and `healthReference` are
   hidden, so no transfer status or health button exists; the section holds only `Open Backup & Export
   Hub`, the install card and the shortcut grid. Left as a finding because changing the heading
   changes the section name quoted in five restore/backup instruction strings.

3. **Open — the install hint says "Home screen" on a Windows desktop, and Settings and the shell
   disagree about the one-tap button (1280; same desktop UA at 390).** At 1280 the wide banner shows
   the Android/Chromium line — `Installing the app adds it to your Home screen and helps this browser
   keep your herd. It also works offline. The browser can still clear its storage, so keep an exported
   backup.` — and its `Install app` button's tap note shows the same line. Settings section 6 also
   heads the card `Install app to Home Screen`. On a Windows desktop the Device Setup card correctly
   says `Install from the address bar` and `Launch it from the taskbar, Dock or applications list`,
   so "Home screen" is untrue for this browser. Separately, the shell banner offers an `Install app`
   button while the Settings card shows the menu route line and no button: the shell's
   `InstallPromptPortProvider` has `canPromptInstall` true, while the Settings card's separate
   `usePWAInstall` instance in `useSettingsSyncBindings.tsx` missed `beforeinstallprompt` and rendered
   the menu line. Needs Kim's desktop wording and a decision on one install-prompt instance.

4. **Open — Device Setup's next step names a backup control by a different label (390 and 1280).**
   The card's `How to proceed` says `Connect a backup folder: Direct folder access lets the app write
   backups straight into a folder you choose.` The Hub control is labelled `Connect Backup Sync
   Folder` under `Pre-Prune Off-App Backup Sync Folder`. The door exists, but the keeper has to match
   two different names.

5. **Fixed in this pass — Settings and Device Setup pointed at hidden `judge` and `reports` modules
   (390 and 1280).** `Enable The Judge's Notebook (show judge bids, contracts, club directory & travel
   expenses module)` was shown in Species, Workspace & Pedigree Standards while `judge` is hidden;
   the shortcut grid listed `Judge's Notebook` (`G`) and `Reports` (`O`) and counted `10 shortcuts`
   while both modules are hidden (the shell's own shortcut map ignores G and O, and pressing them on
   Settings did nothing). Now the checkbox only renders when `isAppRouteEnabled('judge')`, the
   shortcut grid filters each route through `isAppRouteEnabled`, and the summary counts the visible
   entries (`8 shortcuts`; `9` with `judge` switched on).

6. **Fixed in this pass — Farm & Breeder Identity promised weather, BRC and buyer-stock uses for
   contact details the app does not have (390 and 1280).** The card said `Used to populate printed
   pedigree headers/footers, upcoming local weather forecasts, and ARBA / BRC registry formats, as
   well as exported buyer stock catalogs.` Weather uses its own location search; `BRC` appears
   nowhere in the app; the registry worksheet names `ARBA / ADGA / Custom Registry Forms`; buyer
   stock/breeder showcase is the hidden `pedigree-cards` module. Contact fields are used only for the
   breeder line on printed/PDF pedigrees. The copy now reads `Used to populate printed pedigree
   headers and footers, including exported PDF pedigrees.` and the privacy box says `Appears only on
   documents you explicitly export.`

7. **Fixed in this pass — Device Setup called the backup cap yearly when the storage policy is
   monthly (390 and 1280).** The card said `Backups kept for you: 6 a year, 12 you save yourself, 3
   recent copies in this browser, some with small photos.` and the all-tiers list repeated
   `Backups kept: 6 a year · …`. The policy is `monthlyCap: 6` (`deviceCapabilityTiers.ts`), and the
   Hub says `Tier 5 caps: 6 monthly · 3 pre-upgrade · 12 manual … + 3 rolling IndexedDB fallback`.
   Both lines now say `6 monthly`.

8. **Fixed in this pass — the low-power warning named a preset the select does not show (390 and
   1280).** `ImageCompressionNotice` said `choose the smallest compressed preset (Compact · 960px)`
   while the select option reads `960px · Max Space Savings — …`. The notice now names
   `960px · Max Space Savings`.

### The install hint against Kim's rule

- **Bar height at 390:** the phone bar measured **356 × 26 px at x12, y76 before the tap and
  356 × 26 px after it — 0 px taller**. The tap line is a fixed note outside the bar
  (`InstallTapNotice`), not part of the bar. Pass.
- **Words:** the note shown on tap is the settled Android line: it says installing *helps* the
  browser keep the herd, states that the browser can still clear storage, and ends `so keep an
  exported backup`. Offline is stated second. No banned promise words appear. Pass for 390/Android
  wording.
- **Desktop:** the same Android line is what the wide 1280 banner and tap note show on Windows,
  including `adds it to your Home screen` — finding 3.
- **iPhone/Android menu branches:** the source keeps `Share → Add to Home Screen` on iPhone and the
  exact menu line / `Menu → Install app` fallback; they were read from source, not seen on a phone.

### The Device Setup card: what it said, and whether each line is true here

The card was opened in Settings at both widths, and on Home at 1280. It read:

- `A desktop or laptop computer` / `Desktop & Laptop Class`; `There is plenty of room here for a
  large herd, many photos and deep pedigrees.`
- `Pedigree & Archive Headroom`: `Hundreds of animals, many photos, and big backup files.`
- `Backups kept for you: 6 a year, 12 you save yourself, 3 recent copies in this browser, some with
  small photos.` — **false** as "a year" (finding 7); now `6 monthly`.
- `Your Current Local Workspace` / `327 records`; `Plenty of memory here for the records, the photos
  and large backup files.`
- `Measured here: Desktop/Laptop · ~32 GB browser RAM · 16 CPU threads · 4192 MB JS heap limit ·
  Database lane: OPFS /db`. Checked in the page: `navigator.deviceMemory = 32`,
  `navigator.hardwareConcurrency = 16`, `performance.memory.jsHeapSizeLimit = 4192 MiB`, and the
  OPFS root contains `a3-5__tmp`, `a3-5__db`, `a3-5__cold` (the `/db` lane is `a3-5__db`). True.
- `Browser: Chrome 158 · Windows · Chromium` / `Best available`; `Chrome on Windows is one of the
  best ways to run this app.` Checked: UA is `Chrome/158.0.0.0`, platform `Win32`,
  `navigator.userAgentData.platform = Windows`. True.
- `How to install here — Install from the address bar` with steps (`Open the app in Chrome or Edge.` /
  `Use the install icon in the address bar, or menu → Apps → Install this site as an app.` / `Launch
  it from the taskbar, Dock or applications list; it opens in a standalone app frame.`), then
  `Installing helps this browser keep your herd when it cleans up storage. It is not a backup —
  export one to keep a copy outside the browser.` True for Chrome on Windows; the first step tells a
  keeper already in Chrome to open it in Chrome or Edge (minor wording gap, not fixed).
- `How to proceed` / `Connect a backup folder: Direct folder access lets the app write backups
  straight into a folder you choose.` The Hub has a folder control under a different label (finding
  4); the actual folder write was not exercised in this headless walk.
- `On Windows, Chrome and Edge install a standalone app; Firefox 143 or later can only pin the site
  to the taskbar.` Read as a source claim; not verified in Firefox here.
- The browser-paths matrix (opened at both widths) lists the current Chrome path plus Firefox and
  in-app browser paths; the card closes to a compact `Reopen Device Capability Details` strip and
  reopens from it (checked at 390).

### The backup door from Settings

At both widths Settings shows the alert `No external backup exported yet` with `Open Backup Hub`,
the basis `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to
safeguard your records, database, and images.`, and `Last backup: Never exported · Latest change:
… · 1 local vault snapshot`. Pressing `Open Backup Hub` opened `/import-export/` at `SECTION 01 ·
REDUNDANT DISASTER PROTECTION` / `System Backup`, where `Complete Archive (.ZIP)` is visible under
`Downloadable System Archives`. Section 6's `Open Backup & Export Hub` goes to the same section.
Both labels say they open the Hub (which is what they do); the alert body names the download. Pass,
with the Device Setup label mismatch noted in finding 4. The `.ZIP` button itself was not pressed.

### Every Settings section in order

At 390 the top read `Settings & Preferences`, `Manage your farm identity, species & unit defaults,
appearance, calendar alerts, storage, and quick links to the tools.`, quick launchers `Import / Export
& Backup`, `Developer`, `About` (the preview build also showed `Admin`, because `admin` is active in
the dev preview build; the keeper build's local copy does not), the six jump buttons and the four
workspace identity tiles. `Open All (6 closed)` opened all six sections; the sticky Save bar offers
`Save Workspace Preferences` with `Changes to identity, species preferences, and units are saved to
your local database.`

| # | Section at 390 / 1280 | What was read and seen | Result |
| --- | --- | --- | --- |
| 1 | `Farm & Breeder Identity` | Workspace/farm name, breeder name, logo upload/remove, optional address/contact block, `100% Local Privacy` box, hidden showcase tagline because `pedigree-cards` is hidden | Contact promise false (finding 6, fixed) |
| 2 | `Species, Workspace & Pedigree Standards` | Species select, pinned landing, `Add Livestock`, view summary checkbox, hidden `judge` checkbox (finding 5, fixed), weight units, currency, `5 Gen`/`6 Gen`, photo-on-pedigree checkbox, `Developer` — `Show show-breeder terms (ARBA)` with its explanation | Hidden judge control (finding 5, fixed); source-read `showShowBreederTerms` feeds the animal profile and pedigree controls, not toggled in the browser |
| 3 | `Device Storage, Photos & Memory` | Quota `7.70 MB / 10247.70 MB (0.1%)` at preview, `1 photo · 313 B`, `Image Optimization Profile` (`1280px · Crisp & Lean`), `ImageCompressionNotice` (finding 8, fixed), OPFS auto-offload checkbox, Device Setup card, `Start over: erase everything in this browser` | Card truthful except yearly cap (finding 7, fixed); erase not pressed |
| 4 | `Appearance & Custom Color Studio` | `Dark · Woodland`, light/dark displays, palette presets, custom color pickers, `Reset Default` | Copy matches controls |
| 5 | `Calendar Integration & Task Alarms` | `OUTGOING`, `08:00 · 1 alarm`, `Outgoing only: the app makes a calendar event with an alarm. The alarm rings only once you import the file or connect Google Calendar.`, destination radios, calendar import/review, auto-send checkbox, alarm lead times, `5 open dated tasks available`, `Export 5 Open Tasks (.ICS)` | Copy matches controls; with `tasks` hidden the task rows remain (finding 1) |
| 6 | `Backup, Sync, Install & Shortcuts` | `1 vault snapshot · Install available · 10 shortcuts` (now 8), subtitle mentioning multi-device transfer, `Open Backup & Export Hub`, install card, shortcut grid, `Judge's Notebook`/`Reports` pointers | Open finding 2; hidden controls fixed (finding 5) |

At 1280 the same six sections are laid out in two columns (left: Farm & Identity, Species, Storage;
right: Appearance, Calendar, Backup) in the same DOM order.

### Fixed findings and their proof

1. **Hidden judge checkbox and judge/reports shortcut rows — red first.**
   - New failing-first tests in `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`:
     `hides the Judge's Notebook checkbox while the judge module is hidden and shows it when active`
     and `lists only shortcuts whose screens are enabled, with an honest count`. Both failed on the
     old tree (checkbox present; `10 shortcuts`, `Judge's Notebook` and `Reports` rows).
   - Fix: `SpeciesStandardsSection.tsx` gates the checkbox on `isAppRouteEnabled('judge')`;
     `BackupInstallShortcutsSection.tsx` filters route entries through `isAppRouteEnabled` and
     derives the count from the visible entries.
   - Local-build check at 390 and 1280: Species has no `Enable The Judge's Notebook`; Backup shows
     `8 shortcuts` with neither `Judge's Notebook` nor `Reports`.

2. **Identity contact/privacy copy — red first.**
   - New failing test: `states only the real uses of contact details and the real export scope` (it
     failed because the old weather/BRC/buyer-stock sentence was on screen).
   - Fix: `IdentitySection.tsx` now reads `Used to populate printed pedigree headers and footers,
     including exported PDF pedigrees.` and `Appears only on documents you explicitly export.`

3. **Device Setup monthly cap — red first.**
   - New failing test: `calls the backup cap monthly, not yearly` in
     `src/components/__tests__/DeviceCapabilityCard.test.tsx` (failed on `6 a year`).
   - Fix: both `DeviceCapabilityCard.tsx` lines now say `6 monthly`.
   - Local-build check: `Backups kept for you: 6 monthly, 12 you save yourself, 3 recent copies in
     this browser, some with small photos.` at 390 and 1280.

4. **Low-power warning preset name — red first.**
   - New failing test: `names the compact preset by the label its select shows` (failed on
     `Compact · 960px`).
   - Fix: `ImageCompressionNotice.tsx` now says `960px · Max Space Savings`.
   - Local-build check at 390 and 1280: the alert contains `960px · Max Space Savings` and no
     `Compact · 960px`.

### Screenshot set — 390 × 844

Preview build `Zt31DP-N` (before the fixes):

- [Settings top, install bar dismissed](./settings-device-setup-2026-12-15/10-settings-top-390.png)
- [Settings install tap note](./settings-device-setup-2026-12-15/11-settings-install-tap-390.png)
- [Identity section](./settings-device-setup-2026-12-15/12-settings-identity-390.png)
- [Species, Workspace & Pedigree Standards, with the Judge's Notebook checkbox](./settings-device-setup-2026-12-15/12-settings-species_standards-390.png)
- [Device Storage, Photos & Memory, including the low-power notice and Device Setup card](./settings-device-setup-2026-12-15/12-settings-storage_memory-390.png)
- [Appearance & Custom Color Studio](./settings-device-setup-2026-12-15/12-settings-appearance-390.png)
- [Calendar Integration & Task Alarms](./settings-device-setup-2026-12-15/12-settings-calendar-390.png)
- [Backup, Sync, Install & Shortcuts, showing 10 shortcuts and hidden-module shortcuts](./settings-device-setup-2026-12-15/12-settings-backup_install_shortcuts-390.png)
- [Device Setup card, expanded](./settings-device-setup-2026-12-15/13-device-setup-card-390.png)
- [Device Setup browser paths matrix](./settings-device-setup-2026-12-15/14-device-setup-browser-paths-390.png)
- [Device Setup closed, with reopen strip](./settings-device-setup-2026-12-15/15-device-setup-closed-390.png)
- [Backup Hub opened from the Settings alert](./settings-device-setup-2026-12-15/16-backup-hub-from-alert-390.png)
- [Admin quick launcher](./settings-device-setup-2026-12-15/17-admin-390.png)
- [Hide Module Helper switch](./settings-device-setup-2026-12-15/18-hide-module-helper-switch-390.png)
- [tasks hidden in the switch list](./settings-device-setup-2026-12-15/19-module-tasks-hidden-390.png)
- [Home after tasks hidden: agenda strip still present](./settings-device-setup-2026-12-15/20-home-after-tasks-hidden-390.png)
- [Settings calendar after tasks hidden: task rows still present](./settings-device-setup-2026-12-15/21-settings-calendar-tasks-hidden-390.png)
- [Rabbit hub after tasks hidden](./settings-device-setup-2026-12-15/22-hub-tasks-hidden-390.png)
- [Rabbit hub cage card after tasks hidden: `5 open tasks:` and `+ Assign...`](./settings-device-setup-2026-12-15/23-hub-tasks-hidden-pointer-390.png)
- [Species section showing the hidden judge checkbox](./settings-device-setup-2026-12-15/24-settings-species-judge-390.png)

Local production build after the fixes:

- [Fixed Settings top at 390](./settings-device-setup-2026-12-15/50-fixed-settings-top-390.png)
- [Fixed identity contact and privacy copy](./settings-device-setup-2026-12-15/51-fixed-identity-390.png)
- [Fixed Species section without the hidden judge checkbox](./settings-device-setup-2026-12-15/52-fixed-species-390.png)
- [Fixed storage section with `960px · Max Space Savings`](./settings-device-setup-2026-12-15/53-fixed-storage-390.png)
- [Fixed shortcut grid with `8 shortcuts`](./settings-device-setup-2026-12-15/54-fixed-shortcuts-390.png)
- [Fixed Device Setup card with `6 monthly`](./settings-device-setup-2026-12-15/55-fixed-device-setup-390.png)

### Screenshot set — 1280 × 900

Preview build `Zt31DP-N` (before the fixes):

- [Settings top with the wide install banner saying "Home screen"](./settings-device-setup-2026-12-15/30-settings-top-banner-1280.png)
- [Settings top with all sections open](./settings-device-setup-2026-12-15/32-settings-open-top-1280.png)
- [Farm & Breeder Identity](./settings-device-setup-2026-12-15/31-settings-identity-1280.png)
- [Species, Workspace & Pedigree Standards](./settings-device-setup-2026-12-15/31-settings-species_standards-1280.png)
- [Device Storage, Photos & Memory](./settings-device-setup-2026-12-15/31-settings-storage_memory-1280.png)
- [Appearance & Custom Color Studio](./settings-device-setup-2026-12-15/31-settings-appearance-1280.png)
- [Calendar Integration & Task Alarms](./settings-device-setup-2026-12-15/31-settings-calendar-1280.png)
- [Backup, Sync, Install & Shortcuts with `10 shortcuts`](./settings-device-setup-2026-12-15/31-settings-backup_install_shortcuts-1280.png)
- [Device Setup card at 1280](./settings-device-setup-2026-12-15/33-device-setup-card-1280.png)
- [Device Setup browser paths at 1280](./settings-device-setup-2026-12-15/34-device-setup-browser-paths-1280.png)
- [Settings backup alert at 1280](./settings-device-setup-2026-12-15/35-settings-backup-alert-1280.png)
- [Backup Hub opened from the alert at 1280](./settings-device-setup-2026-12-15/36-backup-hub-from-alert-1280.png)
- [Hide Module Helper at 1280](./settings-device-setup-2026-12-15/39-hide-module-helper-1280.png)
- [Module switch list with `tasks` hidden in sandbox](./settings-device-setup-2026-12-15/40-module-switch-list-1280.png)
- [Home after tasks hidden: Workspace Agenda still present](./settings-device-setup-2026-12-15/41-home-tasks-hidden-1280.png)
- [Settings calendar after tasks hidden: task rows still present](./settings-device-setup-2026-12-15/42-settings-calendar-tasks-hidden-1280.png)
- [Rabbit hub top after tasks hidden](./settings-device-setup-2026-12-15/43-workspace-tasks-hidden-1280.png)
- [Rabbit hub cage cards after tasks hidden: `5 open tasks:` and `+ Assign...`](./settings-device-setup-2026-12-15/44-hub-tasks-hidden-pointer-1280.png)

Local production build after the fixes:

- [Fixed Settings top at 1280](./settings-device-setup-2026-12-15/60-fixed-settings-open-top-1280.png)
- [Fixed identity copy at 1280](./settings-device-setup-2026-12-15/61-fixed-identity-1280.png)
- [Fixed Species section at 1280](./settings-device-setup-2026-12-15/62-fixed-species-1280.png)
- [Fixed storage section at 1280](./settings-device-setup-2026-12-15/63-fixed-storage-1280.png)
- [Fixed shortcut grid at 1280](./settings-device-setup-2026-12-15/64-fixed-shortcuts-1280.png)

### What was not checked

- A real phone or tablet, touch input, iOS Safari or Android Chrome; those install branches were
  read from source only. The cloud browser reports a Windows desktop user agent at both widths.
- The browser install dialog was not accepted and the app was not installed. After tapping Install
  app at 390 the fixed note appeared and the bar stayed 26 px tall; later clicks in that tab were
  ignored until a reload (most likely the native prompt was open); this is not counted as a defect.
- `Start over: erase everything in this browser` was not pressed; it erases the workspace.
- `Show show-breeder terms (ARBA)` and the OPFS auto-offload checkbox were read from source and not
  toggled in the browser. The `Connect Backup Sync Folder` folder picker was not opened and no
  folder write was exercised. `Complete Archive (.ZIP)` was not clicked. The Firefox-pin claim was
  not verified.
- The fixed copy was checked on a local production build (`http://localhost:3009/settings/` via the
  chat preview hostname) at 390 and 1280; the public preview was not redeployed by this walk.

## PART 2 — FOR AI / DEVELOPERS

Method: cloud-browser Playwright (`preview_playwright`) against `https://askkim.github.io/A3-5/`
for the preview walk and against the local production build (`vite preview`, port 3009, base `/`)
for the fixed copy. `preview_playwright` resets the viewport each call, so each script set
`390 × 844` or `1280 × 900` explicitly; earlier captures taken at the default 1008 × 693 viewport
were deleted and recaptured. Preview build: `v0.1.0-alpha.3`, build `Zt31DP-N`, commit `c42915fa`
(equal to local HEAD at the start), built 2026-12-15 07:13, base `/A3-5/`. Local branch:
`freebuff/e0ae30591ca545bc5ae16d55` from `c42915fa`. Workspace on both: `Settings Walk` / `Fix
Check` style fresh onboarding with Rabbit and the sample herd accepted (327 records; 293 sample
animals; 1 photo; 1 species; 7 chores; 5 open dated tasks; 1 local vault snapshot).

| Step | Reached at | Result |
| --- | --- | --- |
| Settings order and copy | 390, 1280 | Header, quick launchers, jump nav, backend alert, sample notice, six sections in order; sticky Save bar; 1280 renders the six sections in two columns |
| Device Setup identity | 390, 1280 | Desktop & Laptop Class; measured values match `navigator.deviceMemory=32`, `hardwareConcurrency=16`, `performance.memory.jsHeapSizeLimit=4192 MiB`, UA `Chrome/158.0.0.0`, `Win32`/`Windows`, OPFS entries `a3-5__tmp`, `a3-5__db`, `a3-5__cold` |
| Device Setup close/reopen | 390 | Close → `Reopen Device Capability Details` strip → reopen; same state at 1280 by source and shared component |
| Install hint bar | 390 | Preview phone bar 356 × 26 px at x12,y76 before and after tap; fixed `InstallTapNotice` outside the bar; exact Android prompt line |
| Wide install hint | 1280 | Banner 1222 × 44.66 px at x24,y76; uses the Android line and says `Home screen` on Windows; no desktop variant |
| Settings install card vs shell | 390, 1280 | Shell offers `Install app`; Settings card shows the menu line and no button (`canPromptInstall` mismatch between the provider and the bindings) |
| Backup door | 390, 1280 | `Open Backup Hub` → `/import-export/` Section 01 System Backup; `Complete Archive (.ZIP)` present; `Open Backup & Export Hub` in section 6 targets the same section |
| Module switch `tasks` | 390, 1280 | Admin → Hide Module Helper → `Test Hide`; task block/nav gated, but Home agenda, Rabbit cage-card tasks and `+ Assign...`, and Settings calendar task rows remain; override removed after capture |
| Hidden `judge`/`reports` pointers | 390, 1280 | Species Judge checkbox present; shortcut grid `10 shortcuts` with Judge (`G`) and Reports (`O`); G/O do nothing in Settings (`App.tsx:502` filters hidden routes; route guard at `App.tsx:609`) |
| Fixed copy on local build | 390, 1280 | Identity sentence/privacy, Species checkbox absent, `960px · Max Space Savings`, `8 shortcuts` with no Judge/Reports, `6 monthly`; looked at screenshots `50`, `55`, `64` and read the other section DOM |

### Commands and exit codes

Red-first run before the source edits:

- `npx vitest run src/components/__tests__/DeviceCapabilityCard.test.tsx src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` → exit **1**; 5 failed, 44 passed (the five new assertions failed: `6 a year`, old identity sentence, `Compact · 960px`, Judge checkbox present, `10 shortcuts`).

After the edits:

- `npx vitest run src/components/__tests__/DeviceCapabilityCard.test.tsx src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx src/components/__tests__/healthAndSettingsPanels.render.test.tsx` → exit **0**; 4 files, 62 tests passed.
- `npx tsc --noEmit` → exit **0**.
- `npm run build` → exit **0**; Vite 8.4.2, 2,772 modules transformed, PWA precache 128 entries / 4,410.51 KiB.
- `npm run verify:chunks` → exit **0**; 108 chunks, 620 static edges, 0 cycles, every budget held (boot 25 chunks / 1,203 KiB).
- `npm run verify:gates` first run → exit **1**, 3 of 56 red: `verify:knowledge-base` (source/test line counts moved after the edits), `verify:remaining-work` (quiet-claim counts moved with time), `verify:agent-config` (no rules receipt in the sandbox). After `npm run rules:load` (exit 0), `npm run knowledge:write` (exit 0, KNOWLEDGE_BASE.md re-rendered), and `npm run plans:index -- --write` (exit 0, REMAINING_WORK.md re-rendered), the gate run was repeated after this page, the docs index row and the wire entry were written; see the final proof below.

### Code paths for the open findings

- **Tasks leftovers:** `src/components/HomeSpeciesScreen.tsx` and its agenda/export helpers render the 7-day agenda without `isAppRouteEnabled('tasks')`; `src/components/speciesDashboard/SpeciesCageBoard`/`SpeciesHubBlocks` render cage-card task excerpts and `+ Assign...` directly from `snapshot.tasks`; `src/components/settings-sync/CalendarSection.tsx` shows the task count, export button and auto-send controls while `isAppRouteEnabled('ics-calendar')` is true, independent of `tasks`. `SpeciesDashboardScreen.tsx:810` and `SpeciesPulseStrip.tsx:114` do gate their own task doors.
- **Section 6 naming:** `BackupInstallShortcutsSection.tsx` heading/subtitle and `BACKUP, SYNC & HEALTH LIBRARY` string; `peerSyncModuleEnabled`/`cloudFoldersEnabled` only gate the preview notice, not the heading. Same section name appears in restore/backup copy in `src/domain/backupArchive.ts` and related tests.
- **Install mismatch:** `src/storage/storageProtection.ts` `usePWAInstall` is called both by the shell port (`InstallPromptPortProvider`) and by `src/components/settings-sync/useSettingsSyncBindings.tsx`; the card in `BackupInstallShortcutsSection.tsx` uses the latter while the banner in `PwaInstallBanner.tsx` uses the shell's props. The banner's `hint` has only iOS vs Android branches.
- **Device Setup next step:** `src/engine/primitives/browserRuntimeSurfaces.ts` desktop `nextActions` step for `chrome-desktop` says `Connect a backup folder`; the Hub button in `UnifiedBackupVaultPanel.tsx` says `Connect Backup Sync Folder`.

### Fixed files and tests

- `src/components/settings-sync/SpeciesStandardsSection.tsx`
- `src/components/settings-sync/BackupInstallShortcutsSection.tsx`
- `src/components/settings-sync/IdentitySection.tsx`
- `src/components/DeviceCapabilityCard.tsx`
- `src/components/ImageCompressionNotice.tsx`
- `src/components/__tests__/DeviceCapabilityCard.test.tsx`
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`
- Generated: `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` (from the proof run; no plan YAML touched).

### Final proof on the merged tree

The walk and fixes commit is `244c7005e`. The branch was merged with `origin/main` at `62b18768d`
(merge commit `7b9e2f8b3`) and the proof repeated:

- `npx vitest run src/components/__tests__/DeviceCapabilityCard.test.tsx src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx src/components/__tests__/healthAndSettingsPanels.render.test.tsx` → exit **0**; 4 files, 62 tests passed.
- `npx tsc --noEmit` → exit **0**.
- `npm run build` → exit **0**; Vite 8.4.2, PWA precache 128 entries / 4,410.72 KiB.
- `npm run verify:chunks` → exit **0**; 108 chunks, 620 static edges, 0 cycles, largest code chunk 372 KiB, boot 25 chunks / 1,203 KiB.
- `npm run verify:gates` → exit **0**; every gate in this half green (`verify:coverage` is not run by this command).
- `npm run rules:load`, `npm run knowledge:write`, `npm run plans:index -- --write` and `npm run wire:index` → exit **0** each; `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and `docs/agent/team/wire/INDEX.md` are generated, and the wire entry is signed `bo`.

Landing uses `npm run land` only when `origin/main`'s CI is green; the landing result is recorded on the
wire.
