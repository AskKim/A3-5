SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-14: setup, the three start choices, the Device Setup card, the install hint and the first screen

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked the setup steps and the first-animal flow as a keeper at a phone width (390 px) against the
Pages preview. This is a report only: no app code changed.

**Which build I walked.** At first open, the Settings version line read
`v0.1.0-alpha.3 · build C1la6kR4 · 12c12f67 · built 2026-12-14 19:05 · up to date`. The preview
redeployed during the walk; at the end the same line read
`v0.1.0-alpha.3 · build BUspGdKN · d44019fe · built 2026-12-14 19:13 · up to date`. Neither build
touches the setup or first-animal screens (the commits between `12c12f675` and `d44019fe` change
print-preview and herd files). **The preview is older than `main`:** at the end of the walk `main` was
`b9250f3c4`, five non-merge commits ahead of `d44019fe`, and none of those five changes a setup-flow
file. The preview is still the build a keeper opens today.

**Update 2026-12-15 — update-check stale-skew request:** request dated 2026-12-15, branch
`fix/update-check-stale-2026-12-15`, code commit `848378b93`. The build stamp no longer trusts a
persisted clock-skew reading across reload; it re-measures the server `Date` header on load,
manual check and foreground return, keeps a matching build from saying “up to date” when the
measured skew is 5 minutes or more, and shows “This device's clock is off, so this check cannot
confirm the app is current.” The build comparison itself uses commit and entry, not the clock.
Wording updated by `451587a24` (`CLOCK-WORD-DEVICE-1`; see
[`device-words-and-memo-2026-12-15.md`](../state/device-words-and-memo-2026-12-15.md)).
Full record: [`update-check-stale-2026-12-15.md`](../state/update-check-stale-2026-12-15.md).

**How it was seen.** The cloud browser is Chromium 158 with a Windows user agent. Its window caps at
720 px outer / 686 px inner height, so the phone-sized view was **390 px wide** (scrollbar hidden so
the content width was 390) and **686 px tall**. I read document y positions and checked them against
an 844 px first screen and the fixed bottom bar at y 788–844. I could not render the cloud browser
itself at 844 px inner height, and I did not open a real Android or iPhone browser. The phone-only
install and device-card branches below were read from the source files named beside them.

**The short answer.**

- Setup passes: all three steps work, Continue never traps the keeper, a blank name is accepted and
  kept as `My Workspace`, all 11 species are listed with a sample-herd line, and at least one species
  is required by refusing to clear the last box.
- All three start choices finish setup. The add-first-animal path reaches a saved animal, but the
  first-screen invitation takes two clicks to open the form.
- The Device Setup card at 390 is readable and overlaps nothing; it sits below Continue and does not
  cover it. Its smallest lines are 10–11 px, and at 390 in this desktop browser it shows the desktop
  class and desktop install steps.
- The install wording is only partly right for a phone: iPhone's `Share → Add to Home Screen` action
  is correct, Chrome Android's wording is close, but the visible phone bar says only `Install app for
  offline use` and hides the storage benefit in a hover title. It does not visibly say what changes
  when the app is installed.
- The first screen after setup invites the next step strongly on **Add your first animal**. On
  **sample herd** and **Import my records** the next real door sat below the first 844 px.
  (**FIXED 2026-12-15**: the sample banner now carries `Open Rabbit herd` at y 243, and the import
  screen opens with its `02 · Imports` section in view and `Merge (.JSON / .ZIP)` at y 392. Finding 5.)

**What passed:** setup steps 1–3 (blank name, 11 species, sample-herd lines, the one-species rule,
all three start choices, and no trapped Continue); the Device Setup card's place and layout at 390;
the add-first-animal save result; the import choice landing on the Import / Export hub; the sample
choice loading the labelled sample herd.

**What failed, worst first:**

1. The phone install bar does not say visibly what installing changes (storage / offline) and relies
   on a title tooltip that touch cannot show. The iPhone wording is right; the Android fallback is
   vague. (Finding 4.)
2. The first screen does not offer the next real step on two of the three start choices: the sample
   screen's `Open Hub` is at y 1012 and the import screen's first import door is at y 1056, both below
   an 844 px screen. (Finding 5. **FIXED 2026-12-15**: the sample banner's own `Open Rabbit herd` sits
   at y 243, and the import screen opens on its `02 · Imports` section with `Merge (.JSON / .ZIP)` at
   y 392. Re-walked below.)
3. `Register your first animal` on the add-choice first screen lands on an empty Goat herd screen
   with a second `Register First Goat` button, instead of opening the Add Goat Record form directly.
   (Finding 2. **FIXED 2026-12-15** in commit `31b974315`: one click from setup to typing, re-walked
   below.)

## PART 2 — FOR AI / DEVELOPERS

Method: cleared `localStorage`, `sessionStorage`, IndexedDB databases, Cache Storage, the service
worker and OPFS entries, then reloaded the live Pages preview. Read the page through the DOM and the
accessibility snapshot at 390 px width; injected one style hiding the desktop scrollbar so the
content width was 390 px. The cloud-browser window itself stops at 686 px inner height, so every
"first screen" claim is a document-y check against 844 px (`getBoundingClientRect().top + scrollY`),
and fixed-bar positions are given for both 686 and 844. Touch, screen-reader speech and a real phone
were not used. Axe was not run.

| # | Result | Control | What I did | What happened |
| --- | --- | --- | --- | --- |
| 1 | Pass (notes) | Setup steps 1–3: `Name`, `Continue`, 11 species checkboxes, `getting-started-mode` radios, `Finish setup` | Cleared storage, walked all three steps, left the name blank, tried to clear the last species, selected all 11, checked each start radio | No trap: blank name kept `My Workspace`; last species cannot be unchecked; 11 species and sample lines are present; `Finish setup` / `Finish and open Import` worked |
| 2 | Pass (one friction) — **FIXED 2026-12-15** | `sample` / `empty` / `import` radios; `Register your first animal` → `Register First Goat` → Add Goat Record → `Save Goat` | Walked each choice from empty storage; added `Walk Test Goat`, saved it | All three finish; add path saves and shows `Walk Test Goat (No ID) saved.` and the new herd row; the first-screen button needed a second click to open the form. The fix makes it one click; the re-walk is inside Finding 2 |
| 3 | Pass (caveat) | Device Setup card `Details` / `Close device capability notice` / `See All 3 Browser Paths` | Read the collapsed card, expanded it, measured its rects, opened the browser paths | Card is readable, starts at y 571 below Continue (ends y 534), overlaps nothing, does not cover Continue; text goes down to 10–11 px and desktop UA shows desktop steps |
| 4 | Fail (low–medium) | `Install app for offline use` bar; `Offline App Installation` in Settings; phone branches in source | Read the visible bar and its title, clicked it, read Settings at 390, read the Android/iOS branches | iPhone action wording is right; visible phone bar does not say storage and its reason is only in `title`; Android fallback is vague; clicked bar produced no in-page change |
| 5 | Partial — **FIXED 2026-12-15** | First screen after `Finish setup` for each choice | Read each first screen at 390 and measured its doors | Add invites with `Register your first animal` at y 178; sample had only `Remove sample data` at y 291, `Open Hub` at y 1012; import had a toast and hub tab, first import buttons at y 1056. The fix puts the sample herd's own door at y 243 and opens the import screen on its imports section; the re-walk is inside Finding 5 |

Each finding with its detail and its fix:

### 1. Pass — the three setup steps never trap Continue, and blank name is kept as My Workspace

**What I did.** From empty browser storage I opened `https://askkim.github.io/A3-5/` and walked steps
1–3. I left `Name` blank and pressed `Continue`. On step 2 I tried to uncheck Rabbit while it was the
only checked species, then checked Goat, unchecked Rabbit, and tried to uncheck Goat while it was the
only checked species. I counted the species rows and read every sample-herd line. On step 3 I checked
the default and selected each of the three radios.

**What happened.**

- **Step 1.** Header: `GETTING STARTED · STEP 1 OF 3`, `Welcome to The Free Pedigree Project`, `Everything stays on this device. Nothing is uploaded, and no account is needed. Three short steps and your workspace is ready.`, `Step 1 of 3. 0 done.` Steps list: `1. Workspace — current`, `2. Species — next`, `3. Records — next`. Heading `Name your workspace`; body `This name appears on your dashboard and on printed pedigrees. You can change it any time in Settings.`; label `Name`; placeholder `e.g. Copper Creek Rabbitry or Maple Hill Homestead`; helper `Leave this blank to keep My Workspace.` `Back` is disabled; `Continue` is enabled at x 254, y 490, 107 × 44.
- **Blank name.** `Continue` accepted the empty box at once and moved to step 2 without a warning or an error. The first screen later showed `My Workspace — All Species`, and Settings showed `Workspace Identity — My Workspace`. The helper sentence is accurate.
- **Step 2.** `Step 2 of 3. 1 done.` Heading `Choose your species`; body `Pick every species you keep. Only the species you choose stay in your workspace, and each row shows the sample herd you can explore if you ask for one.` The 11 rows, each with its sample-herd line: Rabbit (`Sample herd: 293 animals · 327 records`, checked by default), Goat (`293 animals · 326 records`), Sheep (`324 animals · 358 records`), Swine / Pig (`324 animals · 358 records`), Cattle (`293 animals · 326 records`), Guinea Pig (`324 animals · 357 records`), Chinchilla (`293 animals · 325 records`), Ferret (`324 animals · 357 records`), Alpaca (`324 animals · 358 records`), Dog (`324 animals · 359 records`), Cat (`324 animals · 359 records`). Summary: `1 of 11 selected. At least one species is required.` The last checked box stayed checked when clicked (Rabbit alone, then Goat alone), so the keeper cannot reach zero species by clicking; `Continue` stayed enabled and moved to step 3 once one species was selected. `Continue` sits at document y 1110 at 390 width, below an 844 px first screen, so the keeper must scroll past the list to reach it.
- **Step 3.** `Step 3 of 3. 2 done.` Heading `Choose how to start`; body `How should this workspace start?` The three choices, exact words: `Explore with a sample herd` / `RECOMMENDED` / `Explore the app with demo records. You can remove them any time.` / `293 demo animals · 326 demo records across 1 species.` (that count was with Goat selected; with Rabbit selected it read `293 demo animals · 327 demo records across 1 species.`) and it is checked by default; `Add your first animal` / `Your chosen species and nothing else. Add the animals you keep, one at a time. Nothing is preloaded.`; `Import my records` / `Finish setup and open Import / Export to bring in a backup, a HerdBoss export or another file.` Footer sentence: `You can add or remove sample data at any time from Home or Settings.` `Back` and the primary button sit at y 706–750. On the default sample choice the primary button says `Finish setup`; when Import is selected it changes to `Finish and open Import` and works. At 844 the buttons are visible above the fixed bar (y 788–844); at 686 they are below the fold.

**What should happen.** Exactly this behavior: no required-name block, the placeholder name is kept, the one-species minimum is enforced, and the primary button always finishes the step. Optional polish, not a defect: the note `At least one species is required.` reads like a warning even after a species is selected, and Continue at step 2 is a long scroll down; a sticky action row or wording like `1 of 11 selected · at least one required` would be clearer.

**The controls.** `Name` textbox, `Back` and `Continue` buttons, the 11 species checkboxes (`Rabbit`, `Goat`, `Sheep`, `Swine / Pig`, `Cattle`, `Guinea Pig`, `Chinchilla`, `Ferret`, `Alpaca`, `Dog`, `Cat`), the three radios `input[name="getting-started-mode"]` (`sample`, `empty`, `import`), and `Finish setup` / `Finish and open Import`.

### 2. FIXED 2026-12-15 — all three start choices work; add-first-animal now opens the form on arrival

**What I did.** I walked each start choice from empty storage.

- **Sample herd:** kept Rabbit checked, left the default `Explore with a sample herd` selected, pressed `Finish setup`.
- **Add your first animal:** selected only Goat, chose `Add your first animal`, pressed `Finish setup`, then pressed `Register your first animal`, then `Register First Goat`, typed `Walk Test Goat` in `Animal Name *`, left the default `Doe` and `Active`, and pressed `Save Goat`.
- **Import my records:** selected `Import my records` and pressed the relabelled `Finish and open Import`.

**What happened.**

- **Sample herd.** Setup finished on `/` (`All Species — The Free Pedigree Project`). The toast read `Workspace ready — sample herds loaded for Rabbit.` with `Dismiss`. The sample banner read `Sample data: 327 records across 1 species` / `293 sample animals. These are demo records, not your own — remove them whenever you like.` with the button `Remove sample data — choose a species or all`. Counters read `Species 1`, `Gestations 1`, `Open Chores 5`, `Startup Home`; agenda `1 overdue · 0 today · 1 upcoming`; the livestock card showed `Rabbit`, `SAMPLE · 327`, `#1`, `Open Hub`; alerts showed `1 Doe Due Soon — Copper Creek Crimson Clover (Due in 2 days)` with `View Breeding`, and `1 Due / Overdue Task — Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover` with `Do Tasks`, `Clear Alert`, `Ignore Permanently`; notes showed `Sample Rabbit notes.` with `Open Pad`. The sample herd is real and clearly labelled.
- **Add your first animal.** Setup finished on `/` with `Workspace ready. Register your first animal when you are.`, a sage card headed `Register your first animal`, and a button also named `Register your first animal` at x 29, y 178, 181 × 44. Pressing it went to `/herd/`, where the Goat herd was empty: `No goat in your herd yet. Add the first one to start.` and a second button `Register First Goat`. Pressing `Register First Goat` opened the full-screen dialog `Add Goat Record` (`Species: Goat · Parent links restricted to Goat herd`) with `Animal Name *` required, `Sex` defaulting to `Doe`, `Herd Status` defaulting to `Active`, and `Save Goat` at the bottom of a long form (y 1492 at 390, so it takes a scroll). Saving closed the dialog, stayed on `/herd/`, and showed the toast `Walk Test Goat (No ID) saved.` with `Dismiss`, plus the backup banner `No external backup exported yet — Download a complete .ZIP backup (Settings → Backup, Sync, Install & Shortcuts) to safeguard your records, SQLite database, and images.` with `Save to Vault`, `Open Backups`, `Snooze 24h`. The herd then showed `Active (1)`, `Does (1)`, the row `Walk Test Goat` / `Doe · · Active` / `Unweighed` / `COI 0.0% · 0/14`, and `Viewing 1–1 of 1`. The saved record is visible at once; this walk did not reload after the save to re-check persistence.
- **Import my records.** Selecting the radio changed the primary button to `Finish and open Import`. Pressing it went to `/import-export/` (`Import / Export Hub`), with the toast `Workspace ready. Choose a file or platform to import your records.` and `Dismiss`. The hub opened on the imports view: `02 · Imports` content, native `Merge (.JSON / .ZIP)`, `Restore / Replace (.JSON / .ZIP)`, `Load .SQLITE File`, the external `Spreadsheet & JSON Pedigree Importer`, and `Review a Calendar (.ICS) File`, with `0 animals · 0 breedings`, `1 species · 0 chores`.

**What should happen.** All three choices work; keep the wording and results. Fix the add path's extra stop: pressing `Register your first animal` on the first screen should open the `Add Goat Record` form directly (species already chosen), or the button should say `Open Goat herd` if it is going to land on the empty herd screen. A keeper who has just pressed Register should not have to press Register a second time with a different label (`Register First Goat`).

**Fixed 2026-12-15 in `31b974315` — one click, not two.** The Home `Register your first animal` button now
leaves a one-shot ask as it opens the herd, and the herd screen reads that ask on arrival, clears it, and
opens the register form through the same guard the `Add Goat` button uses. No route, no module and no
entry-chunk byte was added: the ask is two string literals and a `sessionStorage` entry in the two lazy
screens (`HerdScreen` 131,240 → 131,487 B, `HomeSpeciesScreen` 29,529 → 29,617 B, entry chunk 380,923 B
before and after). The empty-herd door is unchanged for a later visit.

**Re-walk, 2026-12-15, at 390 px on a dev build of that commit.** Fresh storage, setup steps walked with
Goat only and `Add your first animal`, `Finish setup`, then:

| Step | What the keeper does | What the screen does |
| --- | --- | --- |
| 1 | Press `Finish setup` | Lands on `/` with the toast `Workspace ready. Register your first animal when you are.` and the card `Register your first animal` at y 225 |
| 2 | Press `Register your first animal` | Lands on `/herd/` with the full-screen `Add Goat Record` dialog already open (`Register Goat`, `Species: Goat`, `Animal Name *` at the top) |
| 3 | Type the name and press `Save Goat` | The dialog closes, the toast reads `Re-walk Goat (No ID) saved.`, the row shows, and the list reads `Viewing 1–1 of 1` |

**The later landing still has its own door.** With nothing typed, a herd opened from the bottom `Herd` nav (not the card) at 390 shows `No rabbit in your herd yet. Add the first one to start.` and `Register First Rabbit`, and no form: the ask is written by the card only and is cleared as the herd reads it. Screenshots: `docs/agent/state/fix-first-animal-door-2026-12-15-herd-door-390.png` and `…-form-open-390.png`. The state page is `docs/agent/state/fix-first-animal-door-2026-12-15.md`.

**The controls.** `getting-started-mode` radios `sample`, `empty`, `import`; `Finish setup` / `Finish and open Import`; `Register your first animal`; `Register First Goat`; `Add Goat Record` fields `Animal Name *`, `Sex` (`Buck`, `Doe`, `Unknown`), `Herd Status`, `Save Goat`; toast `Dismiss`.

### 3. Pass with a caveat — the Device Setup card at 390 is readable, overlaps nothing and does not cover Continue

**What I did.** On setup step 1 at 390 px width I read the collapsed card, pressed `Details` to expand it, measured the card, Continue and the bottom bar, read the full card text, opened `See All 3 Browser Paths`, and read the matrix.

**What happened.**

- **Collapsed (the setup default).** At 390 the card is one row, `Device Setup Check` / `A desktop or laptop computer`, with `Details` and `Close` (the close button's accessible name is `Close device capability notice`). It starts just below the setup form at y 571. Continue occupies x 254–361, y 490–534. The card does not touch the form or the buttons and does not cover Continue.
- **Expanded.** Pressing `Details` expands the card in normal document flow: section `aria-label="Device Capability & Memory Profile"` measured x 12, y 571, 366 × 843 before the browser matrix; with `See All 3 Browser Paths` open the section reached 1393 px tall and the document 2067 px. It still starts below Continue and does not move over it. The fixed bottom navigation sits at y 630–686 in the 686 px window (y 788–844 at 844) and covers the lower part of the expanded card when the card scrolls under it; it never covers Continue, which is at y 490.
- **Readability.** The card fits 366 px width and wraps without clipping. Its body copy is 12 px; several notes are 11 px; the `Measured here:` line and platform note are 10 px monospaced and are the smallest text on the screen. The long measured line read `Measured here: Desktop/Laptop · ~32 GB browser RAM · 12 CPU threads · 4192 MB JS heap limit · Database lane: OPFS /db`, and the browser line read `Browser: Chrome 158 · Windows · Chromium`. Key headings include `Desktop & Laptop Class`, `Pedigree & Archive Headroom`, `Your Current Local Workspace`, `How to install here — Install from the address bar`, `How to proceed`, `Connect a backup folder`, `This is the strongest browser path on this device.`
- **At 390 it is the desktop card.** Because the cloud browser reports Chrome 158 on Windows, the card says `Desktop & Laptop Class` and shows desktop install steps (`Open the app in Chrome or Edge`, the address-bar install icon, taskbar/Dock). A real Android or iPhone user agent takes the phone branch in `browserRuntimeSurfaces.ts`; the width alone does not change the class. This is expected for UA detection, but it means the 390 px desktop view cannot show a keeper the phone wording.

**What should happen.** Keep the card collapsed below the form on a phone width, as it is now, and keep Continue clear. Consider moving the 10 px `Measured here` line and the 10 px platform note up to 11–12 px for a keeper with weak eyes; everything else reads well. No overlap or blocked control was found.

**The controls.** `Details` (button in the card), `Close device capability notice`, `See All 3 Browser Paths` / `Hide Browser Paths`, `Image & Backup Settings`, `See All 5 Tiers`, section `Device Capability & Memory Profile` (`src/components/DeviceCapabilityCard.tsx`).

### 4. Fail (low–medium) — the install hint is partly right for a phone and does not visibly say what changes

**What I did.** On the first screen at 390 I read the install bar and its `title`, clicked the bar with a real click, read
`Settings → Backup, Sync, Install & Shortcuts → OFFLINE APP INSTALLATION` at 390, and read the Android
and iPhone branches in the source (`src/components/PwaInstallBanner.tsx`,
`src/engine/primitives/browserRuntimeSurfaces.ts`, `src/components/settings-sync/BackupInstallShortcutsSection.tsx`).

**What happened.**

- **Visible phone bar (walked at 390):** `Install app for offline use`, with an X button named
  `Dismiss install offer`. The visible line names offline use only. Its `title` attribute is
  `Add The Free Pedigree Project to your home screen for airplane-mode access and elevated storage lock.`
  A phone has no hover, so the home-screen wording and the storage-lock benefit are not available from
  the visible line. Clicking the bar produced no change on the page; the browser's native install
  prompt is outside the DOM and could not be confirmed in this walk.
- **Visible Settings section (walked at 390 on the Windows UA):** heading `OFFLINE APP INSTALLATION`,
  `Install App to Home Screen (Offline Mode)`, and the sentence `Use your browser address bar install
  icon or menu (⋮) → Install App / Add to Home screen so Pedigree works reliably in Airplane Mode.`
  This names the right browser action and says offline (Airplane Mode), but does not mention storage
  protection in the visible sentence.
- **iPhone branch (read from source, not seen on screen):** the phone bar shows the visible span
  `Share → Add to Home Screen`; its `title` is `Tap Share, then Add to Home Screen in Safari, so your
  offline database stays immune to 7-day tab cleanup.` The Settings iOS block says `Tap the Share icon
  in the Safari toolbar.` / `Scroll and choose Add to Home Screen.` / `Launch from your Home Screen to
  prevent iOS 7-day storage purges.` The `Add to Home Screen` label matches Safari's share action and
  is right; the storage reason is in the title and Settings list, not in the visible first-screen line.
- **Chrome Android branch (read from source, not seen on screen):** the device card says `Install from
  Chrome`, steps `Open the app in Chrome.` / `Tap the install prompt, or menu → Add to Home screen →
  Install.` / `Launch it from the Home Screen or app drawer; Chrome installs a real Web App (WebAPK),
  not a bookmark.` Its storage note says `A WebAPK install plus a persistent-storage grant makes
  eviction unlikely, though not impossible.` The card is clear about storage. On Chrome Android the
  phone bar says `Install app for offline use` when the prompt is available; when the prompt is not
  available the fallback visible line is `Install from your browser menu`, which names neither the
  menu item nor the benefit.
- **Why this is a fail, not a pass:** for Chrome Android the card's menu path is close enough to
  Chrome's menu (`Add to Home screen` / `Install app`), and for Safari iPhone `Share → Add to Home
  Screen` is the right action. But the first-screen phone bar a keeper actually sees gives the action
  only vaguely on Android (`Install app for offline use`) or not at all in the iOS fallback, and it
  does not visibly say what changes when installed (offline copy is named; storage protection and the
  iOS 7-day cleanup are only in a hover title or the expanded card/Settings).

**What should happen.** Put the reason in the visible phone bar, not only in `title`: for Chrome
Android say that installing keeps a copy offline and makes browser cleanup much less likely; for
Safari iPhone say that `Share → Add to Home Screen` opens from the icon, works offline and avoids
Safari's 7-day tab cleanup. Keep the action name consistent: `Install app` / `Add to Home screen` on
Chrome Android (matching Settings) and `Share → Add to Home Screen` on Safari iPhone. Do not rely on
a hover `title` for any part of the instruction on touch.

**Fixed 2026-12-15 in `279c849a5` — the Android fallback is reachable.**
`showInstallReminder` required `canPromptInstall || isIos`, so an Android browser that never fired
`beforeinstallprompt` showed neither the reminder nor its fallback. The gate now also shows on an
Android browser with a menu install path (excluding WebViews and in-app browsers), and the compact
fallback is `Menu → Install app` (18 characters, replacing the 31-character
`Install from your browser menu`). iPhone, Android with a prompt, native/installed and desktop
states are unchanged. State page:
`docs/agent/state/install-hint-android-fallback-2026-12-15.md`. The wording options are in
[INSTALL_HINT_WORDING_OPTIONS_2026-12-15.md](./INSTALL_HINT_WORDING_OPTIONS_2026-12-15.md);
candidate (a)'s Android no-prompt fallback has landed as a stopgap, while the tap line and Device
Setup wording wait on Kim.

**The controls.** `Install app for offline use` button and `Dismiss install offer` on the first screen
(`src/components/PwaInstallBanner.tsx`); `OFFLINE APP INSTALLATION` / `Install App to Home Screen
(Offline Mode)` in `BackupInstallShortcutsSection.tsx`; the `Device Capability & Memory Profile` card
and its `See All 3 Browser Paths` matrix (`src/engine/primitives/browserRuntimeSurfaces.ts`).

### 5. FIXED 2026-12-15 — the first screen now offers the next step on all three start choices

**What I did.** After each `Finish setup` I read the first screen at 390 and measured the position of
every visible button against an 844 px first screen (fixed bottom bar at y 788–844).

**What happened.**

- **Add your first animal — Pass.** The first screen puts the sage card headed `Register your first
  animal` directly under the header, with the button `Register your first animal` at x 29, y 178,
  181 × 44, and the toast `Workspace ready. Register your first animal when you are.` names the same
  action. A secondary card offers `Load a sample herd`. The keeper is clearly invited; the only
  friction is that the button lands on the empty herd screen and needs a second click (`Register
  First Goat`) before the form, as Finding 2 says.
- **Sample herd — Partial.** The first screen is headed `My Workspace — All Species`, with the toast
  `Workspace ready — sample herds loaded for Rabbit.` and the sample banner whose only button is
  `Remove sample data — choose a species or all` at y 291. The device card and footer follow. The
  livestock card's `Open Hub` is at y 1012, below the first 844 px screen; the keeper who chose the
  sample herd to explore sees how to remove it, not how to open it.
- **Import my records — Partial.** The app opens `/import-export/` directly, and the toast says
  `Workspace ready. Choose a file or platform to import your records.` The hub tabs are at y 581–690
  (visible at 844 above the fixed bar), but the actual import buttons begin at y 1056 (`Merge (.JSON /
  .ZIP)`), with `Restore / Replace` at 1110, `Load .SQLITE File` at 1164, and the external importer
  further down at 1580. At the 686 px window even the second row of tabs is under the fixed bottom
  bar. The invitation is a sentence and a selected tab; no import door is on the first screen.

**What should happen.** On the sample first screen, put an `Open Rabbit hub` / `Explore sample herd`
button in the sample banner (next to or above `Remove sample data`) so the chosen exploration starts
on the first screen. On the import first screen, make the toast name or focus the first import door
(or scroll the `02 · Imports` section into view and put `Merge` / `Select CSV / JSON / .ZIP File(s)`
inside the first 844 px); a keeper who chose Import should not have to scroll to find the first file
button. Both fixes are wording and placement, not new features.

**Fixed 2026-12-15 in `0391d7301` — both doors are on the first screen.** The sample banner gained one
button, `Open {species} herd`, which opens the sample herd itself (the walk's `Explore sample herd`
idea, using the herd route the app already has). The import screen now brings the section the keeper
chose into view when it opens, so the `02 · Imports` heading and its `Merge (.JSON / .ZIP)` door are
on the first screen; no copy was added there, and the unified `All Sections` view is unchanged.

**Label settled 2026-12-15.** Kim accepted `Open {species} herd` as the label. It reads that way because
it opens the sample herd itself, and it does not reuse the hub's accessible name (`Open {species} hub`),
because two buttons with one name confuse a screen reader.

**Re-walk, 2026-12-15, at 390 × 844 in the cloud browser** (`window.innerWidth` 390 and
`window.innerHeight` 844 read back at each measurement, so this is a real 844 px first screen, not the
document-y check the 2026-12-14 walk had to use at its 686 px window):

| Screen | Before | After |
| --- | --- | --- |
| Sample, first usable control | `Remove sample data` at y 243 (the only control); `Open Hub` at y 997 | `Open Rabbit herd` at y 243; `Remove sample data` at y 287; `Open Hub` at y 1041 |
| Import, first import door | `Merge (.JSON / .ZIP)` at y 1155 (tabs at 681–740, panel at 835) | `Merge (.JSON / .ZIP)` at y 392, with `Restore / Replace` at 446 and `Load .SQLITE File` at 500; the page opens scrolled to the imports section (`scrollY` 689) |

Screenshots: `docs/agent/state/fix-finding-5-sample-390.png` and
`docs/agent/state/fix-finding-5-import-390.png`. State page:
`docs/agent/state/fix-finding-5-first-screens-2026-12-15.md`. The sample banner grew one row, which
moves everything below it down 44 px; nothing else on Home moved. Finding 4 (the install hint's
wording) stays open and is Kim's call.

**The controls.** First-screen buttons `Register your first animal`, `Load a sample herd`, `Remove
sample data — choose a species or all`, `Open Hub`; toast `Dismiss`; hub tabs `All Sections`, `01 ·
System Backup`, `02 · Imports`, `03 · Exporters`; import buttons `Merge (.JSON / .ZIP)`, `Restore /
Replace (.JSON / .ZIP)`, `Load .SQLITE File`, `Select CSV / JSON / .ZIP File(s)`.

### What this walk does not prove

- Nothing about a real Android phone, iPhone, on-screen keyboard, touch taps or screen-reader speech.
- Nothing about the native install prompt: clicking the install bar changed nothing in the page and
  the prompt is browser chrome outside the DOM.
- Nothing about live layout at 844 px inner height in the cloud browser: the window capped at 686 px
  inner height, so 844 px checks are document-y measurements with the fixed bar placed at 788–844.
- Nothing about reload persistence of the saved animal: the herd row and the `saved.` toast were seen,
  then the workspace was cleared for the next start choice.
- Nothing about the phone-only Device Setup branches on screen: they were read from the source, not
  rendered in this Windows-user-agent cloud browser.
