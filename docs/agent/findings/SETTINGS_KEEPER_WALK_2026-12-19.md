SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Settings walk for a keeper three weeks in — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** one keeper walk of Settings. Docs only. No source, test, rule, prompt, gate, script, deploy workflow or app screen changed.
**Base:** fresh `origin/main` `a5fcd82a1` at walk start (fetched 2026-12-19), pulled fast-forward to `e7fb0f59c` before writing. `main` is **red** at `e7fb0f59c` (CI, Preflight CI and Repo Guardrails pass; **CodeQL fails** on `Analyze java-kotlin`; the earlier tip `a5fcd82a1` also had CI and Deploy to GitHub Pages failing), so nothing was landed through the Merge Train. The work stays on branch `freebuff/7f84c965707e555a6d2da42d`.
**Build walked:** the public preview at `https://askkim.github.io/A3-5/`, build `A4-C-75_` · commit `2ccd948d` · `built 2026-12-19 17:38` as the Settings screen stamp prints it (`build.json`: `builtAt 2026-12-19T22:38:11.917Z`, `commit 2ccd948d`, `dev false`). The deployed preview is behind `main`.

## PART 1 — FOR HUMANS

I walked the app as a rabbit keeper three weeks in. I have about 40 rabbits in the app and one backup file. Today I only wanted to do dull housekeeping: check how much room the app uses, find where my data sits, change a couple of settings, and understand what the app says about its own storage.

I used the app's own screens only and did not read the source to decide what a screen does. I used the public preview at 390 × 844 with touch emulation, and at 1280 × 900. I set the farm up myself: name `Willow Rabbitry`, Rabbit only, "Add your first animal", 40 rabbits added by hand (`Maple` WR-001 with a weight of 4.5 lb, and `WR-001` up to `WR-040`), then one `Complete Backup (.ZIP)` from the Herd banner's "Open Backups" (`pedigree-archive-2026-12-19-180452.zip`).

**Answer to the first question:** Settings is **one tap** from a cold Home screen at both widths (the "Settings" button at the top right on the phone; the Settings link in the top bar on the desktop). On the Settings screen itself, very little is plainly named for a keeper. The screen opens with "App Configuration & Master Preferences", "100% Offline-First", "QUICK LAUNCHERS & SYSTEM TOOLS", "JUMP TO SETTINGS SECTION", "Open All (6 closed)" and "Hide Top Panel". The six cards are named better ("Farm & Breeder Identity", "Appearance & Custom Color Studio", "Backup, Install & Shortcuts"), but their one-line summaries are not ("Storage Model SQLite + local files", "Rabbit · kilograms · USD · 5 Gen", "0.1% quota · 0 photos · 1280px · Crisp & Lean", "TWO-WAY").

Screens: [01-home-390.png](./settings-keeper-walk-2026-12-19/01-home-390.png), [02-settings-top-390.png](./settings-keeper-walk-2026-12-19/02-settings-top-390.png), [30-settings-top-1280.png](./settings-keeper-walk-2026-12-19/30-settings-top-1280.png).

### The housekeeping hour at a glance

| Job | Where I went | Clicks | Did it get done? |
| --- | --- | --- | --- |
| Check how much room the app is using | Settings → Storage & Photos | 3 | I saw a number, but it disagrees with two other screens and I cannot tell how much **my rabbits** take. |
| Find where my data sits | Settings → Storage & Photos, then the bottom link "Privacy and data map" | 1 + scroll to the bottom | Only partly. The plain answer is on the privacy page, not in Settings. |
| Understand the device/setup panel | Storage & Photos → the "Desktop or laptop" card | same screen | No. It gives memory and browser numbers I cannot use to decide anything. |
| Change units | Settings → Species & Units → Kilograms (Metric) | 2 | Yes. Worked well. |
| Change theme | Settings → Appearance → Warm Parchment Light | 2 | Yes. Worked at once; no "saved" message at first, only "Workspace preferences saved locally." |
| Change species | Settings → Species & Units → Add Livestock | 2 | I could not change a species without building one; "Add Livestock Species" is a builder form. |
| Change calendar / reminder | Settings → Calendar & Alarms; Settings → Backup & Shortcuts | 2 | No. The calendar badge contradicts its own choice, and there is **no** backup reminder setting anywhere. |
| Change the backup reminder | Herd banner only: "Snooze 24h" | 1 | It hid the banner with no message and no way back on screen. |

### The problems, worst first

#### 1. Three different answers to "how much room are my rabbits using", and a green "Protected" badge that reads like "my data is safe" — **Fake reassurance / Wording**

**What I saw.** Storage & Photos says "On-Device Storage Quota" with a green **Protected** badge and "9.71 MB / 10249.71 MB (0.1%)" at 390 (9.55 MB / 10249.55 MB on a later desktop load). In the same session the Developer console says "Used: 12.18 MB / 10252.18 MB" and "Database Collection Footprint ~26.0 KB · 3 rolling mirror(s) (79.1 KB)", with the table row "Animals & Pedigrees · 40 · 25.4 KB · 97.6%". The device panel on the same page says "4192 MB memory limit for this app". Nothing anywhere says how much room is **left**. I have 40 rabbits, 0 photos, and 4 local backup snapshots.

So is my herd 26 KB, 9.7 MB or 12.2 MB? The big number includes the app's own copy and snapshots, the 26 KB is the herd, and no line explains the difference. The green "Protected" badge is the worst part: I read "Protected" as "safe", but every other screen says "The browser can clear its storage, so keep an exported backup." The app never says the badge only means "this browser granted a storage lock" (the Developer screen does: "Persistence Lock Granted").

**What I expected, in my words.** "Your 40 rabbits and their records take about 26 KB. The app and its own copies take about 9.7 MB. This browser has about 10 GB kept for this site. Your data is **not** backed up outside this browser." And a badge that says "Stored in this browser" or nothing at all.

**Did it stop me?** No, but it failed the first job of the hour. I still cannot answer "how much room is my herd using, and how much is left".

Screens: [03-storage-390.png](./settings-keeper-walk-2026-12-19/03-storage-390.png), [31-storage-1280.png](./settings-keeper-walk-2026-12-19/31-storage-1280.png), [21-developer-resets-390.png](./settings-keeper-walk-2026-12-19/21-developer-resets-390.png).

#### 2. "Where does my data sit?" is answered in browser-storage words; the plain answer is hidden at the very bottom of Settings — **Discoverability / Wording**

**What I saw.** The Settings overview card says "Storage Model — SQLite + local files". The device panel says "Database: saved in this browser's private file store (/db)". Import/Export says "Engine: Local SQLite (WASM + IndexedDB)". I know none of those words.

The plain, good answer exists in two places, both hard to reach. First, the small text link "Privacy and data map" at the very bottom of Settings (below "Start over: erase everything in this browser") opens `privacy.html`, which says: "Everything you enter ... stays only in this browser on this device" and has a table, "Animals → Only in this browser on this device". Second, the About dialog says: "Your animals, family trees, care notes and photos are saved in this browser on this device. They do not go to a company." I reached neither from the storage section. On the phone, the "Privacy and data map" link is after a 4,300 px scroll.

**What I expected, in my words.** Inside Storage & Photos, one sentence: "Your rabbits are kept only in this browser on this computer. Nobody else has a copy. If this browser clears its data, they are gone unless you made a backup file." With a button "What is stored on this device" that opens the privacy page.

**Did it stop me?** It did not stop me from using the app, but it stopped me from understanding the answer without hunting. One contradiction to note: the privacy page says "Backups you download — Where you save the file. The app keeps no copy", while Import/Export says "Local Backups 4 snapshots · 1 saved locally · 3 rolling". The app does keep copies in this browser.

Screens: [23-privacy-data-map-390.png](./settings-keeper-walk-2026-12-19/23-privacy-data-map-390.png), [19-about-390.png](./settings-keeper-walk-2026-12-19/19-about-390.png).

#### 3. The device/setup panel prints machine numbers that help a keeper decide nothing — **Wording**

**What I saw.** Inside Storage & Photos, a large card titled "Desktop or laptop · plenty of room for large herds" says: "Measured here: about 16 GB browser memory · 4 processor threads · 4192 MB memory limit for this app · Database: saved in this browser's private file store (/db)", "Browser: Chrome 158 · Windows · Chromium", "Best available", then "How to install here — Install from the address bar", "How to proceed — Connect Backup Folder", "See All 3 Browser Paths", "See All 5 Tiers". It also says "Your Current Local Workspace — 40 saved records · no set record limit" and "A record is one saved entry: an animal, a photo, a breeding, a cage, a task, a care note or a show". The same card appears on the welcome screen and on Home.

It does not help me decide anything: "4 processor threads" and "4192 MB memory limit for this app" changed nothing I could do. Worse, the browser line was wrong in this walk: it said "Windows", while the browser was Chromium running on Linux. The one useful line ("Connect Backup Folder") is a bullet in "How to proceed", not a button.

**What I expected, in my words.** "This computer has plenty of room for your rabbits. Keep a backup file in a folder you choose: [Connect a backup folder]." And, if you must show numbers, say what they mean: "This browser has about 16 GB of memory. The app is allowed to use up to 4 GB of it."

**Did it stop me?** No. I skipped the card once I saw processor threads.

Screens: [05-device-panel-390.png](./settings-keeper-walk-2026-12-19/05-device-panel-390.png), [32-device-panel-1280.png](./settings-keeper-walk-2026-12-19/32-device-panel-1280.png).

#### 4. "Developer" and "Admin" sit one tap from Settings, in the same row and style as "About", with no warning — **Discoverability / risk**

**What I saw.** Under "QUICK LAUNCHERS & SYSTEM TOOLS" are four buttons of the same size: "Import/Export", "Developer", "Admin", "About". Tapping **Developer** opens the "Developer & Troubleshooting Console · v0.1.0-alpha.3 · Schema v6 · Local SQLite (WASM + IndexedDB) · Tab tab-6323031b" with a "Development" badge and the line "Isolated operational diagnostics, OPFS namespace & quota telemetry, connectivity/clock governors, browser capability matrix, sync outbox inspection, and phrase-gated resets." Its sections include "Maintenance & Resets — Photo pruner, DB self-repair, cache recovery & guarded resets", "Sweep Orphan /tmp", "Flush Vault to Sync Folder", "Enable Manual Offline Mode", "Create & Verify Pre-Upgrade Backup" and "Request Persistent Lock". Its text is all developer words ("OPFS", "CRDT/outbox ordering", "Tier 5", "vault", "IndexedDB rolling mirror snapshots").

Tapping **Admin** opens "Admin — The owner's tools in one room. Nothing here changes your records..." with "Project state: FREE / CLAIMED / GATED / DONE TODAY", agent rules ("npm run plans:claim -- claim", "A local commit is not a landing", "AGENTS.md", "LANDING.md") and "Needs the owner (66)". It has a "Back Up Now" button, which is the only keeper-useful thing on it.

Which would a keeper open by mistake? Both. "Developer" could be tapped by someone looking for settings; "Admin" could be tapped by someone who wants to change an admin detail or "back up". Opening either changed nothing: no action ran. But several buttons on the Developer page are destructive or repair tools with names I do not know, reachable with one more tap, and I did not press any of them.

Note for the preview: the Admin room is a dev-preview module and a normal keeper install does not show it (the earlier KEEPER_FIRST_HOUR walk found the same). Developer is a real Settings quick launcher in this build.

**What I expected, in my words.** The keeper's tools under plain names: "Back up my herd", "About this app". Help for a helper should sit inside About, behind a warning like "This is for someone helping you. Nothing here is for daily use." The Developer page should not be in Settings at all, or should ask "Are you sure? This page is for a helper."

**Did it stop me?** No; I closed it with "Back to Settings". It is the riskiest thing I found by accident.

Screens: [20-developer-390.png](./settings-keeper-walk-2026-12-19/20-developer-390.png), [21-developer-resets-390.png](./settings-keeper-walk-2026-12-19/21-developer-resets-390.png), [22-admin-390.png](./settings-keeper-walk-2026-12-19/22-admin-390.png).

#### 5. Calendar & alarms: the badge says "TWO-WAY" and the text talks about Google Calendar, while the chosen mode is "Offline .ICS File Download Only" — **Wording / contradiction**

**What I saw.** The Calendar & Alarms section card reads "Calendar Integration & Task Alarms · TWO-WAY · 08:00 · 1 alarm — The app can read events from Google Calendar and send calendar events with alarms out. The alarm rings only once you import the file or connect Google Calendar." Inside, "Calendar Destination Mode" has three choices, and **the already-checked one is "Offline .ICS File Download Only — Always download standard .ICS calendar files locally with zero external accounts."** I changed it to "Google Calendar Web Links + .ICS Fallback". It saved silently (it was still checked after a reload), but the card still said "TWO-WAY" and still described Google Calendar. So the badge does not follow the setting.

The rest of the section is a manual for Google and for developers: "Pairing titles like RAB - bred Buck x Dam", "species code", "Google Calendar settings → Export and download the zip of .ics files. Google Tasks are not in that zip.", "Entries name animals by: Animal name / Number / tattoo / Full name and number", "Sire first / Dam first", "Task Naming Conventions", "App preview: Palpation Check: Copper Creek Briar (× Copper Creek Marshal)", "No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar." Nothing here says in plain words "remind me about breeding or due dates".

**What I expected, in my words.** "Calendar & reminders: Do you want the app to make calendar entries for your tasks? [Off] [On, open a calendar file] [On, with Google Calendar]." And a badge that matches what I chose.

**Did it stop me?** Yes, for the calendar part of housekeeping. I could not tell what turning it on would do without reading the whole Google export manual, so I changed it back and left it.

Screens: [13-calendar-390.png](./settings-keeper-walk-2026-12-19/13-calendar-390.png).

#### 6. There is no backup reminder setting, and "Snooze 24h" turns the reminder off in silence — **Discoverability**

**What I saw.** I looked for the backup reminder in Settings → Backup, Install & Shortcuts (it only has "4 local backup snapshots / Open Import/Export", "Install app to Home Screen" and the keyboard shortcuts), and in Import/Export (no reminder control; only the status "Backup Recommended — Last: Dec 19, 2026, 6:04 PM (.ZIP)"). The only reminder control in the whole app is the banner "New changes since your last backup — Records updated Dec 19, 2026, 6:10 PM after your Dec 19, 2026, 6:04 PM (.ZIP) backup. [Save to Vault] [Open Backups] [Snooze 24h]". I pressed **Snooze 24h**: the banner disappeared with no message, no toast, and no visible way to un-snooze or change when it comes back.

The phrase "Snooze 24h" is also not a keeper's word, and "Save to Vault" is another unknown word on the same banner.

**What I expected, in my words.** A line in Settings: "Backup reminder: every week / every day / off", and the ability to turn the reminder back on after snoozing it. After pressing snooze: "Backup reminder paused for 24 hours. Turn it back on in Settings → Backup."

**Did it stop me?** Yes, the "change the backup reminder" job cannot be done: there is nothing to change.

Screens: [14-backup-shortcuts-390.png](./settings-keeper-walk-2026-12-19/14-backup-shortcuts-390.png), [15-herd-banner-390.png](./settings-keeper-walk-2026-12-19/15-herd-banner-390.png), [16-after-snooze-390.png](./settings-keeper-walk-2026-12-19/16-after-snooze-390.png).

#### 7. Storage & Photos promises "quotas" but offers no control; it is mostly warnings and one switch, and the phone cuts off the photo size text — **Wording / layout**

**What I saw.** The card promises "Storage quotas, photo compression presets, offloaded animals, and device tier". Inside there is no way to change a quota; the quota is read-only. What a keeper can change is one photo-size dropdown ("1280px · Crisp & Lean — ~85–150 KB / photo") and one switch ("Auto-offload Sold & Deceased animals in this browser — Moves their photos and care logs out of your active herd in this browser to save memory, while keeping all lineage data intact."). At 390 the selected photo preset was cut off to "1280px · Crisp & Lean — ~85–150 K". Above the switch sits a block heading "LOW-POWER DEVICE & STORAGE WARNING" about "oversized photos can quickly fill browser storage or trigger mobile out-of-memory crashes". On this workspace (0 photos, 40 rabbits) the warning is alarming and irrelevant.

**What I expected, in my words.** "Photos take the most room. Choose the size you keep: Small (saves room), Normal (recommended), Large (best detail)." And no warning in capitals unless my storage is actually getting full.

**Did it stop me?** No. I left the photo preset and the switch alone because I have no photos and no sold or deceased rabbits yet.

Screens: [04-storage-warning-390.png](./settings-keeper-walk-2026-12-19/04-storage-warning-390.png), [03-storage-390.png](./settings-keeper-walk-2026-12-19/03-storage-390.png).

#### 8. Changing a setting counts as "new records" and tells me to back up my herd again — **Wording / behaviour**

**What I saw.** After I changed the weight unit, the theme, the start page, or the calendar mode, the top banner and the Settings panel changed to "New changes since your last backup — Records updated Dec 19, 2026, 6:12 PM after your Dec 19, 2026, 6:04 PM (.ZIP) backup", and Import/Export went back to "Backup Status: Backup Recommended". No rabbit record changed; only a preference did. There was no alert that the older backup no longer matches my settings either.

**What I expected, in my words.** Either "Settings changed. Your last backup does not include this change yet" (true and useful), or nothing at all, because my rabbits did not change. Not the word "Records" for a theme.

**Did it stop me?** No, but it made me think my rabbit data was unsaved, and it will make me back up more often than needed.

Screens: [18-settings-overview-390.png](./settings-keeper-walk-2026-12-19/18-settings-overview-390.png), [07-units-kg-390.png](./settings-keeper-walk-2026-12-19/07-units-kg-390.png).

#### 9. Species: a keeper cannot pick a second species without filling in a builder form; the start-page choice uses developer words — **Wording**

**What I saw.** "Default Primary Species" lists only `Rabbit`, the only configured species. The way to get another is the "Add Livestock" button, which opens "Add Livestock Species — Start from a preset template, or define a custom species: name, prefix, gestation/weaning dates, sex terms, breeds, and Master Task List rules". The form shows presets (Rabbit 31d, Goat 150d, ...) but then asks for "Calendar code (2–3 letters or numbers)", "Birth / Hatch Event Term", "Rebreed Check (+Days)", "Maturity Cutoff", "Junior Age", "Male Term / Female Term / Offspring Term", "Optional Default Animal Name Prefix" and "Species Weight Unit Override". On Home it is offered as "Add Species (Configure Livestock & Prefix in Settings)". "Pinned Startup Landing Page" offers "All-Species Home Page (Summary Cards)" (cut off at 390 as "All-Species Home Page (Summary C…") and "Open Directly Inside Rabbit Hub".

I changed the start page to "Open Directly Inside Rabbit Hub" and checked: a cold open of `/A3-5/` landed on `/dashboard/` (the Rabbit Hub), and the toast said "Preferences saved successfully." So the setting works. Tapping the bottom-bar "All Species" home from Settings still opens the All-Species page, which is fine because that button names the all-species page, but the two facts together are not explained.

**What I expected, in my words.** In a first month a keeper mostly wants "Which animals do I keep?" with tick boxes (Rabbits, Goats, ...), and only then the details. "Start page: Home page / Straight to my rabbits" instead of "Pinned Startup Landing Page (Summary Cards)".

**Did it stop me?** Not from using rabbits. It stopped me from adding a second species, which I would have done only for interest.

Screens: [06-species-units-390.png](./settings-keeper-walk-2026-12-19/06-species-units-390.png), [17-add-livestock-390.png](./settings-keeper-walk-2026-12-19/17-add-livestock-390.png), [07-units-kg-390.png](./settings-keeper-walk-2026-12-19/07-units-kg-390.png).

#### 10. Appearance: the theme switch works, but the colour studio is for a designer — **Wording / layout**

**What I saw.** Display Mode "Warm Parchment Light" / "Original Woodland Dark" and four palette presets worked at once (the page went cream, the card read "Light · Warm Parchment Light", and the toast said "Workspace preferences saved locally."). But below them sit "Fine-Grained Color Controls (Dark Mode)" with hex boxes ("Primary Action Fill #8DD6A3", "Warm Copper / Dam Chip #783519", "Sire / Male Accent #88C0E6", "Page Background #0F1611", "Card & Panel Surface #172219", "Sire pedigree Bezier curves & male tags"). I do not know what a hex colour or a Bezier curve is, and the heading still says "(Dark Mode)" while I was in the light theme. On the phone the palette descriptions are cut off ("Deep moss woodland dark mode and sun-warmed…").

**What I expected, in my words.** "Light or dark" and "Pick a colour set" (with the four names), and nothing below that unless I press "More colours".

**Did it stop me?** No. Light mode worked in one tap. I did not touch the hex boxes.

Screens: [11-appearance-390.png](./settings-keeper-walk-2026-12-19/11-appearance-390.png), [12-appearance-light-390.png](./settings-keeper-walk-2026-12-19/12-appearance-light-390.png).

#### 11. The About dialog and the privacy page hold the best keeper words in the app, but they are the hardest to find — **Discoverability**

**What I saw.** "About" (one tap from Settings, opens a dialog on the same page) says: "A free, open-source app for keeping animal records, family trees and farm notes on your own device", "Your records stay on this device ... They do not go to a company", "No account or tracking", "Backups you can keep — A backup file is a full copy of your records and photos ... keep it somewhere safe outside this browser". It also has a quiet "Development — Error logs and repair tools for a helper" link and a "Done" button, and pressing Escape closes it. "Privacy and data map" is a small text link at the bottom of the Settings page and opens a separate plain page (`privacy.html`).

**What I expected, in my words.** This is exactly the wording I wanted inside Storage & Photos. I expected the storage section to link to it with a button: "Where are my records kept?"

**Did it stop me?** No. It was a pleasant surprise at the end of the hour, not where I needed it.

Screens: [19-about-390.png](./settings-keeper-walk-2026-12-19/19-about-390.png), [23-privacy-data-map-390.png](./settings-keeper-walk-2026-12-19/23-privacy-data-map-390.png).

#### 12. Import/Export is the only keeper-useful door but its name is not "backup" — **Wording**

**What I saw.** The first quick launcher is "Import/Export". It opens the screen a keeper needs for backups, with the page header "Offline-First Local Ownership · Engine: Local SQLite (WASM + IndexedDB)", "Local Backups 4 snapshots / 1 saved locally · 3 rolling", "Backup Status: Backup Recommended", and seven download buttons. A keeper looking for a backup is more likely to press "Developer" or "Admin" first than to guess that backups live inside "Import/Export", because nothing on the Settings quick-launcher button says "backup".

**What I expected, in my words.** A button labelled "Back up my herd" (and a smaller "Restore from a backup file").

**Did it stop me?** No; I already knew the door from the Herd banner, but a keeper on Settings alone would not.

### What worked well

- **Settings is one tap from a cold Home screen** at 390 and at 1280.
- **Weight unit** changed in one tap: the card read "Rabbit · kilograms · USD · 5 Gen", the toast said "Preferences saved successfully.", the Add Rabbit weight box changed to "e.g. 1.2 or 1.2 kg" with the unit box on `kg`, and an existing rabbit's 4 lb 5 oz showed as "1.96 kg" on the profile and the Herd row. Changing back to pounds showed `lb/oz` in the edit form again.
- **Theme** changed at once and survived a reload.
- **Start page** change survived a cold load (Home → Rabbit Hub).
- **Units and theme stayed saved after a reload**, and a later reload showed the calendar mode choice kept too.
- **No screen scrolled sideways at 390** (scroll width 380 against a 390 viewport). The only phone-width cutting was inside dropdowns and sentence previews (the photo preset line and the palette descriptions).
- **"Erase everything in this browser"** sits in its own card with a clear warning; I did not press it.

### Words on screen a keeper would not know (Settings walk)

| Screen | Words I would not know |
| --- | --- |
| Settings overview | `App Configuration & Master Preferences`, `100% Offline-First`, `QUICK LAUNCHERS & SYSTEM TOOLS`, `JUMP TO SETTINGS SECTION`, `Open All (6 closed)`, `Hide Top Panel`, `Storage Model — SQLite + local files`, `0.1% quota`, `USD · 5 Gen`, `TWO-WAY`, `Privacy and data map`. |
| Storage & Photos | `On-Device Storage Quota`, `Protected`, `MB`, `quota`, `9.71 MB / 10249.71 MB (0.1%)`, `Image Optimization Profile`, `Crisp & Lean`, `Low-Power Device & Storage Warning`, `low-memory`, `out-of-memory crashes`, `offload`, `Auto-offload Sold & Deceased animals`, `no set record limit`. |
| Device panel | `Device Setup Check`, `4192 MB memory limit for this app`, `processor threads`, `browser memory`, `private file store (/db)`, `Database`, `Best available`, `How to proceed`, `Browser Paths`, `Tiers`. |
| Species & Units | `Add Livestock`, `Default Primary Species`, `Pinned Startup Landing Page`, `(Summary Cards)`, `Report Currency`, `Default Pedigree Depth`, `5 Gen`, `Imperial / Metric`, `Master Task List rules`, `Calendar code`, `Herd / Hatch Event Term`, `Rebreed Check`, `Maturity Cutoff`, `Junior Age`, `Offspring Term`, `Species Weight Unit Override`. |
| Appearance | `Custom Color Studio`, `Display Mode`, `Theme Palette Presets`, `Fine-Grained Color Controls (Dark Mode)`, `Primary Action Fill`, `#8DD6A3`, `Bezier curves`, `hex`, `ARBA`, `show-breeder terms`, `inbreeding percentage`. |
| Calendar & Alarms | `TWO-WAY`, `Calendar Destination Mode`, `Google Calendar Web Links + .ICS Fallback`, `External / Desktop Calendar App`, `Offline .ICS File Download Only`, `.ICS`, `Calendar import — incoming`, `species code`, `Pairing titles`, `RAB - bred Buck x Dam`, `Sire first / Dam first`, `Task Naming Conventions`, `App preview`, `Palpation Check`. |
| Backup & Shortcuts | `Install app to Home Screen`, `Add to Home screen`, `BACKUP — 4 local backup snapshots`, `KEYBOARD NAVIGATION SHORTCUTS`, `Active when not editing fields`. |
| About / Developer / Admin | `Development — Error logs and repair tools for a helper`, `Developer & Troubleshooting Console`, `Schema v6`, `Local SQLite (WASM + IndexedDB)`, `Tab tab-6323031b`, `OPFS namespace`, `quota telemetry`, `clock governors`, `browser capability matrix`, `sync outbox inspection`, `phrase-gated resets`, `Maintenance & Resets`, `DB self-repair`, `cache recovery`, `vault`, `Tier 5`, `5G`, `CRDT/outbox ordering`, `Project state`, `CLAIMED / GATED`, `npm run plans:claim`, `Merge Train`, `AGENTS.md`, `LANDING.md`, `Needs the owner (66)`. |
| Banner | `New changes since your last backup`, `Records updated`, `Save to Vault`, `Snooze 24h`. |

### What I could not check, and why

- **A real phone held in a hand.** I used touch emulation at 390 × 844 in the Cloud browser (desktop Chromium on Linux). I did not test iOS Safari, Android Chrome or the Android wrapper.
- **A keeper-normal install.** The public A3-5 preview is a dev-preview build: it shows the Admin button in the top bar and the Admin quick launcher. A keeper build hides Admin; those two spots are preview-only. Developer was shown in the preview's Settings quick launchers and is reported as found.
- **What the Developer resets and repair buttons do.** I opened the pages and read them; I did not press reset, repair, pruner, orphan sweep or flush, because they can delete data and this walk was read-only on the app's data.
- **Restore from backup, erase everything, and the 2-step update check.** Not pressed; out of scope for this housekeeping walk.
- **Storage on a nearly full device or phone quota.** Only the desktop-sized browser quota (~10 GB) was shown; I did not fill storage or change the quota.
- **Whether "Protected" ever turns to another state.** I saw it only once, with the browser lock granted.
- **A 40-rabbit workspace created through onboarding and the import screen.** My 40 rabbits were added by hand one at a time through the Add Rabbit form; there were no photos, breedings or tasks.
- **The build on `main`.** The walk is on the deployed preview `2ccd948d`, which is behind `main`; the Settings screen itself printed that build in its stamp.

### Screenshots

All screenshots are in `docs/agent/findings/settings-keeper-walk-2026-12-19/`. Phone shots are 390 × 844 (touch emulation on); desktop shots are 1280 × 900 at 1280 px viewport. Taken on `https://askkim.github.io/A3-5/` (build `2ccd948d`).

| File | Where it was taken |
| --- | --- |
| [01-home-390.png](./settings-keeper-walk-2026-12-19/01-home-390.png) | Cold Home at 390 × 844: `Settings` button top right, bottom nav. |
| [02-settings-top-390.png](./settings-keeper-walk-2026-12-19/02-settings-top-390.png) | Top of Settings at 390: build stamp, quick launchers, jump links. |
| [03-storage-390.png](./settings-keeper-walk-2026-12-19/03-storage-390.png) | Storage & Photos open at 390: "On-Device Storage Quota / Protected / 9.71 MB / 10249.71 MB (0.1%)". |
| [04-storage-warning-390.png](./settings-keeper-walk-2026-12-19/04-storage-warning-390.png) | Storage & Photos at 390: low-power warning and the auto-offload switch. |
| [05-device-panel-390.png](./settings-keeper-walk-2026-12-19/05-device-panel-390.png) | Device panel inside Storage & Photos at 390: "Measured here: about 16 GB browser memory · 4 processor threads · 4192 MB memory limit for this app…". |
| [06-species-units-390.png](./settings-keeper-walk-2026-12-19/06-species-units-390.png) | Species & Units open at 390. |
| [07-units-kg-390.png](./settings-keeper-walk-2026-12-19/07-units-kg-390.png) | After choosing "Kilograms (Metric)": card now reads "Rabbit · kilograms · USD · 5 Gen". |
| [08-herd-after-kg-390.png](./settings-keeper-walk-2026-12-19/08-herd-after-kg-390.png) | Herd at 390 after the unit change (rows unweighed at that moment). |
| [09-addrabbit-weight-kg-390.png](./settings-keeper-walk-2026-12-19/09-addrabbit-weight-kg-390.png) | Add Rabbit weight box after the unit change: `e.g. 1.2 or 1.2 kg`, unit `kg`. |
| [10-edit-weight-lb-390.png](./settings-keeper-walk-2026-12-19/10-edit-weight-lb-390.png) | Edit Maple at 390 with pounds set back: weight `4.5`, unit `lb/oz`. |
| [11-appearance-390.png](./settings-keeper-walk-2026-12-19/11-appearance-390.png) | Appearance section at 390: display mode, presets, colour hex controls. |
| [12-appearance-light-390.png](./settings-keeper-walk-2026-12-19/12-appearance-light-390.png) | Appearance after "Warm Parchment Light": page is light; card reads "Light · Warm Parchment Light". |
| [13-calendar-390.png](./settings-keeper-walk-2026-12-19/13-calendar-390.png) | Calendar & Alarms at 390: "TWO-WAY" badge beside radio "Offline .ICS File Download Only" checked. |
| [14-backup-shortcuts-390.png](./settings-keeper-walk-2026-12-19/14-backup-shortcuts-390.png) | Backup, Install & Shortcuts at 390: no reminder control. |
| [15-herd-banner-390.png](./settings-keeper-walk-2026-12-19/15-herd-banner-390.png) | Maple's page at 390 with the "New changes since your last backup … Snooze 24h" banner. |
| [16-after-snooze-390.png](./settings-keeper-walk-2026-12-19/16-after-snooze-390.png) | The same page after "Snooze 24h": banner gone, no message, no un-snooze. |
| [17-add-livestock-390.png](./settings-keeper-walk-2026-12-19/17-add-livestock-390.png) | Add Livestock Species dialog at 390: presets, "Master Task List rules", "Calendar code". |
| [18-settings-overview-390.png](./settings-keeper-walk-2026-12-19/18-settings-overview-390.png) | Settings overview at 390 after reverting the start page, with the backup banner. |
| [19-about-390.png](./settings-keeper-walk-2026-12-19/19-about-390.png) | About dialog at 390: plain storage and backup words. |
| [20-developer-390.png](./settings-keeper-walk-2026-12-19/20-developer-390.png) | Developer & Troubleshooting Console at 390 (opened from the Settings quick launcher). |
| [21-developer-resets-390.png](./settings-keeper-walk-2026-12-19/21-developer-resets-390.png) | Developer console at 390: reset/repair headings and "Used: 12.18 MB / 10252.18 MB". |
| [22-admin-390.png](./settings-keeper-walk-2026-12-19/22-admin-390.png) | Admin room at 390 (preview build): project state, agent rules, owner rows. |
| [23-privacy-data-map-390.png](./settings-keeper-walk-2026-12-19/23-privacy-data-map-390.png) | `/A3-5/privacy.html` from the bottom Settings link: "Where your records go" and the data map table. |
| [30-settings-top-1280.png](./settings-keeper-walk-2026-12-19/30-settings-top-1280.png) | Top of Settings at 1280 × 900. |
| [31-storage-1280.png](./settings-keeper-walk-2026-12-19/31-storage-1280.png) | Storage & Photos at 1280: quota line, photo presets, warning. |
| [32-device-panel-1280.png](./settings-keeper-walk-2026-12-19/32-device-panel-1280.png) | Device panel at 1280 with the memory numbers and browser line. |

## PART 2 — FOR AI / DEVELOPERS

### Base, build and method

- **Branch:** `freebuff/7f84c965707e555a6d2da42d`, forked at `origin/main` `a5fcd82a1` and fast-forwarded to `e7fb0f59c` before this page was written. Nothing landed: `main` is red (`CodeQL` fails on `Analyze java-kotlin` at `e7fb0f59c`; `CI` and `Deploy to GitHub Pages` failed at `a5fcd82a1`), so the page and the wire entry stay on this branch by instruction.
- **Walked build:** `https://askkim.github.io/A3-5/` served `assets/index-A4-C-75_.js` (`build.json`: `entry assets/index-A4-C-75_.js`, `appVersion 0.1.0-alpha.3`, `builtAt 2026-12-19T22:38:11.917Z`, `commit 2ccd948d`, `dev false`). The Settings screen stamp read `v0.1.0-alpha.3 · build A4-C-75_ · 2ccd948d · built 2026-12-19 17:38 · up to date`. `2ccd948d` is behind `main`. No source file was read to decide what any screen does; every finding comes from the rendered screens, their text and their DOM state.
- **Environment:** Freebuff Cloud browser (Linux Chromium). At 390 × 844 with `Emulation.setTouchEmulationEnabled` and at 1280 × 900. Note: the browser viewport reset to 1024 between some tool calls, so the viewport was set again inside each screenshot call; every phone screenshot is 390 × 844 and every desktop screenshot is 1280 × 900 (PNG sizes checked).
- **Workspace:** fresh, farm `Willow Rabbitry`, Rabbit only, start mode `empty` ("Add your first animal"). 40 animals added through the Add Rabbit dialog (`Maple` WR-001, breed `New Zealand Red`, variety `Red`; then 39 more by looping the same form, WR-002 to WR-040). One weight set on Maple: 4.5 lb (`4 lb 5 oz`). One backup: Herd banner → `Open Backups` → `Complete Backup (.ZIP)` downloaded `pedigree-archive-2026-12-19-180452.zip`; Import/Export then showed `4 snapshots / 1 saved locally · 3 rolling` and `Backup Status: Protected & Current · Last: Dec 19, 2026, 6:04 PM (.ZIP)`. No photos, breedings, tasks or Admin actions.
- **What changed in the app state during the walk:** weight unit kg → lb → kg; display mode light → dark; start page "Open Directly Inside Rabbit Hub" → back to All-Species; calendar mode Offline → Google Calendar Web Links; Herd banner snoozed 24h; theme and calendar choice checked after a reload. No data was deleted and no reset was pressed.
- **Numbers observed (same workspace):** Storage & Photos quota line `9.71 MB / 10249.71 MB (0.1%)` at 390 and `9.55 MB / 10249.55 MB (0.1%)` at 1280 on a later load; Developer `Used: 12.18 MB / 10252.18 MB`, `Persistence Lock: Granted`, `Database Collection Footprint ~26.0 KB · 3 rolling mirror(s) (79.1 KB)`, table `Animals & Pedigrees · 40 · 25.4 KB · 97.6%`, `Species Configurations · 1 · 640 B · 2.4%`; device panel `about 16 GB browser memory · 4 processor threads · 4192 MB memory limit for this app`. A keeper cannot reconcile these without the Developer console.
- **Files added by this job:** this page, its screenshot folder `docs/agent/findings/settings-keeper-walk-2026-12-19/` (26 PNG files), one additive row in `docs/agent/README.md` (findings table), one additive row in `docs/README.md` (Read this first table), and the wire entry (`npm run wire:append -- --author bo ...`). No `src/`, test, rule, prompt, gate, script, workflow, `release` or deploy file was touched; `src/main.tsx`, `src/App.tsx`, `index.html`, `prompts/master_system_prompt.md`, `release` and the two deploy workflows were not opened for edit.

### Finding to evidence

| # | Finding | Where it was seen (screen text and state) |
| --- | --- | --- |
| 1 | Storage numbers disagree; `Protected` badge reads as safe | Settings → Storage & Photos quota line (`Protected`, `9.71 MB / 10249.71 MB`); Developer → `Storage Protection & Quota Pre-Flight` (`Used: 12.18 MB / 10252.18 MB`, `Persistence Lock Granted`); Developer → `Database Collection Footprint` (`~26.0 KB`); device panel `4192 MB memory limit for this app`; the app's own line `The browser can still clear its storage, so keep an exported backup`. |
| 2 | Where data sits is in browser-storage words; the plain answer is at the bottom | Overview `Storage Model — SQLite + local files`; device panel `Database: saved in this browser's private file store (/db)`; Import/Export `Engine: Local SQLite (WASM + IndexedDB)`; `privacy.html` via the Settings bottom link `Privacy and data map` (`Animals → Only in this browser on this device`); About dialog (`Your animals, family trees, care notes and photos are saved in this browser on this device. They do not go to a company.`); privacy page `Backups you download … The app keeps no copy` against Import/Export `Local Backups 4 snapshots`. |
| 3 | Device panel gives developer numbers only | `Measured here: about 16 GB browser memory · 4 processor threads · 4192 MB memory limit for this app · Database: saved in this browser's private file store (/db)`; `Browser: Chrome 158 · Windows · Chromium` in a Linux Chromium session; `See All 3 Browser Paths`, `See All 5 Tiers`; `Connect Backup Folder` is a bullet, not a button. |
| 4 | Developer and Admin one tap away, same style as About | Quick launchers row: `Import/Export`, `Developer`, `Admin`, `About` (same button style). Developer opens `Developer & Troubleshooting Console` with `Maintenance & Resets — Photo pruner, DB self-repair, cache recovery & guarded resets`, `Sweep Orphan /tmp`, `Flush Vault to Sync Folder`, `Enable Manual Offline Mode`; Admin opens in the preview build and shows `Project state`, `npm run plans:claim`, `Merge Train`, `Needs the owner (66)` and `Back Up Now`. Admin is a preview-flavor module (`admin` compiled active); Developer is in the Settings quick launchers. |
| 5 | Calendar badge contradicts the chosen mode | Card `Calendar Integration & Task Alarms · TWO-WAY · 08:00 · 1 alarm`; radios under `Calendar Destination Mode` with `Offline .ICS File Download Only` checked on open; choosing `Google Calendar Web Links + .ICS Fallback` persisted across a reload while the card still read `TWO-WAY` and the same Google description. |
| 6 | No backup reminder setting; Snooze silent | Settings → Backup, Install & Shortcuts contains only `BACKUP — 4 local backup snapshots`, `INSTALL APP`, `KEYBOARD NAVIGATION SHORTCUTS`; Import/Export has no reminder control; only the banner button `Snooze 24h` (Herd profile and Settings banner). Pressing it removed the banner; no toast, no un-snooze control found in Settings or Import/Export. |
| 7 | Storage & Photos offers no quota control; phone cuts the photo preset text | Section summary `Storage quotas, photo compression presets, offloaded animals, and device tier`; controls present: photo preset select (`960px · Max Space Savings — ~45–85 KB / photo`, `1280px · Crisp & Lean — ~85–150 KB / photo`, `1600px · High Detail — ~145–240 KB / photo`, cut to `~85–150 K` at 390) and `Auto-offload Sold & Deceased animals in this browser`; `LOW-POWER DEVICE & STORAGE WARNING` block. |
| 8 | Settings changes count as new records | After each preference change the banner and Settings panel switched to `New changes since your last backup — Records updated … after your … (.ZIP) backup`, and Import/Export returned to `Backup Recommended`. |
| 9 | Species needs a builder form; start-page words | `Default Primary Species` select holds only `Rabbit`; `Add Livestock` opens `Add Livestock Species` (`Master Task List rules`, `Calendar code`, `Rebreed Check`, `Maturity Cutoff`, `Species Weight Unit Override`, 10 presets); `Pinned Startup Landing Page` select options `All-Species Home Page (Summary Cards)` (cut at 390) and `Open Directly Inside Rabbit Hub`; the latter redirected a cold `/A3-5/` load to `/A3-5/dashboard/` with toast `Preferences saved successfully.`. |
| 10 | Appearance colour studio is designer-only | After `Warm Parchment Light` the page background changed from `rgb(15, 22, 17)` to `rgb(242, 233, 218)`, the card to `Light · Warm Parchment Light`, toast `Workspace preferences saved locally.`; `Fine-Grained Color Controls (Dark Mode)` with hex values `#8DD6A3`, `#783519`, `#88C0E6`, `#0F1611`, `#172219`; palette descriptions cut at 390; selecting dark again returned the background to `rgb(15, 22, 17)` and the change survived a reload. |
| 11 | Best plain words sit in About and privacy.html | About dialog text (quoted in PART 1) opened by the `About` quick launcher, closed by `Close About dialog` or Escape; `Privacy and data map` link at the bottom of Settings opens `/A3-5/privacy.html` (`Data map` table, `Where your records go`). |
| 12 | Import/Export label does not say backup | First quick launcher `Import/Export` opens `/A3-5/import-export/`, whose header card carries `Offline-First Local Ownership · Engine: Local SQLite (WASM + IndexedDB)` and the seven backup buttons. |

### Checks run

- Docs-only change: `npm run verify:gates` and `npm run verify:wire` (see the final report for the run result). Full `verify:coverage` is CI-owned and was not run (docs only, and `main` is red).
- No build, typecheck or browser test was run for the app because no app file changed; the browser work was the walk itself.

