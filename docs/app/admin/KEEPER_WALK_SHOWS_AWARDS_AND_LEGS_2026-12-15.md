SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: Shows, awards and legs, from the herd with no address

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

I walked Shows, awards and legs as a keeper, start to finish, at 390 × 844 and 1280 × 900. Setup,
calendar, focus and import/export have been walked before; this is the first end-to-end walk of
Shows and the leg data that lives on the animal. I started from a **fresh workspace with no
records** (wizard name `Show Walk`, Rabbit only, `0 records`), turned `shows`, `e-legs` and
`leg-entry` on through the app's own Hide Module Helper `Test Show` switches, entered a show with
date, place and one animal, recorded an award and a leg, checked the awkward states, then looked at
the animal profile and the pedigree with the modules on and again with them off.

The walk found **two small defects that are fixed and landed** (the hub's Shows card gated on the
hidden judge module; a spaces-only show name saving in silence) and **a longer list of promises the
app does not keep yet**. The biggest three are: deleting a show is one unlabeled trash click with
no confirmation and removes its awards, judge note and show legs; one leg recorded in both Show
Results and E-Legs is counted twice; and “GC Eligible” can be earned by typing `3` into `Show Legs
Won` with no show and no judge.

**What passed:**

- The E-Legs screen itself is a truthful read of the animal's leg: after a reload the animal profile
  showed `Show Legs / GC 1`, `1/3 legs`, the show card with `1st Sr. Doe of 6`, `BOB`, `Judge: M.
  Rivera`, and the care journal entry `E-48219+1 Leg · Dec 20, 2026 · Show / Leg · E-48219`.
- A leg with no date is refused in plain words: `Pick the show date first.`
- The ARBA registration number is identity and survives the modules being switched off: with the
  sandbox overrides cleared the animal profile still showed `Registration / GC WR-ARBA-4471`, the
  pedigree screen still showed `Show Honors: 1/3 legs`, and the exported pedigree still contained
  `Reg #: WR-ARBA-4471` and `Legs / GC: 1/3 legs`.
- After the hub fix, the species hub shows the `Shows & Events` card (`Shows & Events #4`,
  `1 upcoming · 1 recorded for Rabbit`, button `Open Shows & Events`) with Shows on and judge off.
- After the show-name fix, a spaces-only name shows `Add a show name to save.` in the editor and
  keeps the dialog open.

### How I got in (step 1): doors and exact words

**Setting.** A fresh workspace has no animals, so the Herd toolbar first shows `Add Rabbit` and the
empty card `Register First Rabbit`; I added one animal through the normal editor: name
`Show Walk Doe`, tattoo `SW-001`, sex `Doe`, status `Active`, saved with the toast
`Show Walk Doe (SW-001) saved.`.

**The module switch.** On the dev server I opened Settings → `Admin` → `Hide Module Helper` →
`The switch` and clicked the rows' `Test Show` buttons (accessible name
`Sandbox toggle shows to active`, `Sandbox toggle e-legs to active`,
`Sandbox toggle leg-entry to active`). The page banner read `Sandbox preview active (3 overrides)
— local to this browser only; source code is unchanged.` The Admin door itself had to be made
reachable first with the same sandbox-override storage key (`{"admin":"active"}`) because the dev
server did not substitute `__PEDIGREE_ADMIN_STATUS__` in `moduleHiderIds.ts` (development-only
note, not a keeper finding); no source `MODULE_STATUS` or module switch was changed.

**Doors from the herd, without an address:**

| What I wanted | Door path (exact words) | What a keeper sees |
| --- | --- | --- |
| E-Legs | Herd toolbar `E-Legs` | The button appears only after **both** `e-legs` and the separate `leg-entry` stub are on. With only `e-legs` on, the Herd has **no** E-Legs button at all. |
| Shows | `Dashboard` → species hub → `Cages / Shows` (counts tile in the summary strip) | The tile opens `Shows & Events` (`Show strings, entries, placements, awards and E-Legs for Rabbit`) with `Add Show` and `Back to Rabbit Hub`. Before the hub fix, the hub had no `Shows & Events` card at all (the block filter wrongly checked hidden `judge`); after the fix it also has the `Shows & Events` card and `Open Shows & Events` button. |

Answer to “can a keeper get there from where they are standing?”: **partly**. A keeper standing
on the Herd who turns on Shows and the E-Legs module and nothing else cannot open E-Legs: the
legs screen's button belongs to a second hidden stub, `leg-entry`. Shows has a working door one
screen away through Dashboard (`Cages / Shows`), and the intended `Shows & Events` hub card was
missing until the hub fix above.

### Step 2: enter a show, then record an award

The editor is titled `Log Rabbit Show, Results & E-Legs` and says `Record class placements,
BOB/BOS/BIS/GCH awards, judge notes, earned legs/points, and compressed E-Leg certificates.`

What it asked for:

- `Show Name *` (required; placeholder `e.g. Heartland Fall Classic Double Open`)
- `Location / Fairgrounds` (optional; placeholder `City, State`)
- `Sanctioning Body` (select: `ARBA`, `ADGA / AGS`, `4-H / FFA`, `Specialty Club`, `County / State
  Fair`, `Other`; default `ARBA`)
- `Event Date *` (required; defaults to the device's local today — in this VM `2026-12-14`)
- `Entry Deadline`, `General Show Notes`
- `Show String (0 entered)` with a checkbox for `Show Walk Doe (SW-001)`
- `Save Show` / `Cancel`

I saved `Heartland Fall Classic`, location `Springfield, IL`, `ARBA`, date `2026-12-20`, with
`Show Walk Doe (SW-001)` ticked. The toast said `Show "Heartland Fall Classic" saved.` and the
show row showed `Heartland Fall Classic` / `ARBA · Dec 20, 2026 · Springfield, IL`, with buttons
`Entry Form`, `Remark Cards`, `Results` and the animal link `Show Walk Doe (SW-001)`.

`Results` opens `Edit Show & Results — Rabbit`. For the animal it shows: `Class Placement (e.g. 1st
Sr. Buck of 8)`, `Judge Name`, award toggle buttons `Awards:` `BOB` `BOS` `BIS` `GCH` `BOV` `BOSV`
`RIS`, `Legs Earned`, `Show Points`, `E-Leg Cert #`, `E-Leg Certificate Vault (0/6)`, `Attach
E-Leg Photo`, judge remarks, `Remove from Show`, `Save Show & Results` / `Cancel`.

I clicked `BOB`, typed `1st Sr. Doe of 6` and judge `M. Rivera`, and saved. The show row then
showed `1st Sr. Doe of 6`, `BOB`, `Judge: M. Rivera`.

**What it assumes.** One show has one name, one date and one sanctioning body; an animal has one
results row per show; awards are a set of seven codes; legs and points are typed by hand; judge
name is optional.

**What it accepted that it should not.**

- A **future** show date (`Dec 20, 2026`, six days after the device's local date at the time) with
  an award, judge and results already recorded — no warning.
- A **show with no animals** (`County Fair Empty`, `Dec 22, 2026`, `Shelbyville, IL`): saved with
  the normal toast and listed with no “0 entered” marker or warning.
- **No place**: `Location / Fairgrounds` has no asterisk and saves blank; the card then silently
  omits the location.
- **Any combination of award codes**: all seven toggles can be on together (BOB + BOS + BIS + GCH
  + …), with no consistency check against placement, points, legs or judge; `GCH` alone is treated
  as Grand Champion (`src/domain/showResults.ts`).
- **`GCH` and `Legs Earned`/`Show Points` are independent**: a leg can be 20 with no judge; an
  award can exist with no placement.
- **Spaces-only Show Name** passed the browser's `required` check and `Save Show` did nothing at
  all — no message, dialog stayed open. **Fixed 2026-12-15** (see fixes below).

### Step 3: record a leg on the animal

`E-Legs — Rabbit` opened from the Herd `E-Legs` button. Its header read:
`1 animal · 0 at 3 legs or more · 0 certificates in the vault. Legs are the highest of the
imported count, show legs and logged legs.`

I clicked `Log a leg`. The inline form asked for `Show date` (prefilled with the device's local
today, `2026-12-14`) and `Judge, club or certificate number (optional)`, with `Save leg` and
`Cancel`.

- First I cleared the date and clicked `Save leg`: the form showed the alert `Pick the show date
  first.` and did not save. **This awkward case passes.**
- Then I set the date to `2026-12-20`, typed `E-48219`, and clicked `Save leg`: toast
  `Show / Leg logged.`; the row changed to `1/3 legs to GC` and `1/3 legs`; the header stayed
  `0 at 3 legs or more · 0 certificates in the vault`; the card still said `Judges: M. Rivera` and
  `Certificates: none yet` / `No E-Leg certificates stored.`

**Did it land on the animal, and is the count right?** After a reload (which returned to the Herd
because the address bar stayed `/herd/`), I opened the animal row. The profile showed:
`Show Legs / GC 1`, `1/3 legs`, `Show Honors, GC Progress & E-Leg Vault` → `1/3 legs to GC`,
`Shows: 1 · Awards: BOB`, `33% toward 3-leg GC`, the show card with `Heartland Fall Classic · ARBA
· Dec 20, 2026 · Springfield, IL`, `1st Sr. Doe of 6`, `BOB`, `Judge: M. Rivera`, and the journal
`Weights, Show Legs & Care Journal (1 entry)` → `E-48219+1 Leg`, `Dec 20, 2026 · Show / Leg ·
E-48219`. The editor's `Show Legs Won` field read `1`. So yes: it is on the animal, not in a
separate cup, and the animal's own screen shows it after a reload.

**But the count is only right for one of the two entry paths.** I then edited Heartland's Results
to `Legs Earned = 1` and saved. The show row got a `1 Leg` badge and `+1 Leg`, the editor's `Current
legs` (before save) had been `1`, and after save the profile jumped to `Show Legs / GC 2`,
`2/3 legs to GC (1 judge)`, `67% toward 3-leg GC`, while E-Legs still had one care-log entry and
one show leg. The E-Legs header promises “the highest of the imported count, show legs and logged
legs”; the store actually **adds** the show leg and the care-log leg into `Animal.legsCount`, so
the same leg entered both ways is counted twice. Also, the care-log `E-48219` note never counts as
a certificate number or a judge; only show results feed `Judges` and `Certificates`.

### Step 4: awkward states, and what the app says

| Awkward state | What I did | What the app said / did |
| --- | --- | --- |
| Award with no show — blank name | Opened `Add Show`, ticked the animal, clicked `BOB`, left `Show Name *` blank, clicked `Save Show` | Browser validation bubble `Please fill out this field.`; nothing saved. |
| Award with no show — spaces name | Filled `Show Name *` with three spaces, ticked animal, clicked `BOB`, clicked `Save Show` | Before fix: **nothing at all** (dialog stayed open, no alert, no save). After fix: alert `Add a show name to save.` dialog stays open. |
| Championship with no show | Edited the animal, opened `More details (optional) — genetics, registry numbers and notes`, set `Grand Champion #` to `GC-20418` (0 shows, 1 leg), saved | Profile: `Registration / GC WR-ARBA-4471 · GC-20418`, `Show Legs / GC 1 / GC #20418`, `Show Honors… Grand Champion #GC-20418 (1 leg)`, `Shows: 0`, `100% toward 3-leg GC`. E-Legs header still counted `0 at 3 legs or more` while its row said `Grand Champion #GC-20418 (1 leg)`. |
| Leg with no date | Clicked `Log a leg`, cleared `Show date`, clicked `Save leg` | Alert `Pick the show date first.`; no leg saved. **Pass.** |
| Show with no animals | Saved `County Fair Empty` with no animal ticked | Toast `Show "County Fair Empty" saved.`; row listed with date, place, `Entry Form`, `Remark Cards`, `Results`; no “0 entered” marker, no warning. |
| Deleting the show after a leg is recorded | On `Shows & Events`, clicked the bare trash icon (aria-label `Remove Heartland Fall Classic`) | No confirmation dialog. Toast `Show removed.`. Heartland disappeared; the profile went from `2/3 legs to GC (1 judge)` to `1/3 legs to GC`, `Shows: 0`, and its `BOB` award and judge disappeared; the journal entry `E-48219+1 Leg` stayed. E-Legs row went to `Judges: none yet`, `Certificates: none yet`, `1/3 legs`. The app never said what the delete would take with it. |
| E-Legs `Add certificate` when the only show has no animals | In E-Legs clicked `Add certificate`; the form said `Add certificate — Show Walk Doe`, `Show` only offered `County Fair Empty — Dec 22, 2026`, and `6 slots left for this animal at this show. Photos are shrunk before they are stored.` I uploaded a 320×220 PNG and clicked `Save certificate` | Toast `Show "County Fair Empty" saved.`; E-Legs header changed to `1 certificate in the vault`; the animal row still said `Certificates: none yet` (that line counts certificate *numbers*, not photos) and showed the photo thumbnail; the show row became `County Fair Empty / 1 E-Leg Vault / … / Show Walk Doe (SW-001)` — the animal was silently entered in the show. No screen said the animal was not entered or that saving would enter it. |

After deleting Heartland, the next edit of the animal's `Show Legs Won` to `3` (with `Shows: 0`,
no judges) produced `GC Eligible (3/3)`, `GC Eligible (3/3 legs)`, `Shows: 0`, and `100% toward
3-leg GC` on the profile. The E-Legs header reads `0 at 3 legs or more` for an animal whose row
says `Grand Champion #GC-20418 (1 leg)`. Both are promises the screen does not keep.

### Step 5: under the flag of the modules

- **Animal profile, modules on:** `Registration / GC WR-ARBA-4471`; `Show Legs / GC 1` / `1/3
  legs`; `Show Honors, GC Progress & E-Leg Vault`; show card; care journal; E-Leg certificate
  vault. The `Registration #` and `Grand Champion #` inputs live under a collapsed `More details
  (optional) — genetics, registry numbers and notes` section in the editor (labels exactly
  `Registration #`, `Grand Champion #`) — visible once expanded, and the profile shows
  `Registration / GC` near the top.
- **Modules off** (all sandbox overrides cleared, reloaded, keeper build defaults): the Herd had no
  `E-Legs` button; the profile still showed `Registration / GC WR-ARBA-4471`, `Show Legs / GC 1`,
  `1/3 legs`, and the `Show Honors…` section and care journal. The pedigree selector still showed
  `Show Honors: 1/3 legs`; `Export .HTM / Print PDF` still produced an iframe containing `Reg #:
  WR-ARBA-4471` and `Legs / GC: 1/3 legs`. The ARBA registration number was not lost or hidden by
  the modules.
- **Pedigree, modules on:** selector showed `Show Honors: 1/3 legs · BOB`; subject card showed
  `Show Walk Doe`, `Reg!`/`ARBA` badge, `SW-001`, `Missing: Breed, Variety, Weight, DOB, 3-Gen
  0/14`; `ARBA registration readiness — 15 things to fix in the 3-gen tree`; exported pedigree
  iframe had `Reg #: WR-ARBA-4471`, `Legs / GC: 1/3 legs`, `Show Wins: BOB`. The registration
  number itself is only readable in the export/profile, not as text on the canvas card (the badge
  `Reg!` marks presence).

### Step 6: promises the app does not keep

| Promise (exact words or screen) | What I saw | Where |
| --- | --- | --- |
| `Legs are the highest of the imported count, show legs and logged legs.` | One care-log leg plus one show leg both dated Dec 20, same judge/cert, display `2/3 legs to GC`, not 1. The store adds both into `Animal.legsCount`; deleting the show only subtracts its delta. Care-log legs count toward the total but not toward judges. | E-Legs header / `useCareLogActions.ts` line 98; `showResults.ts` effectiveLegs max; profile. |
| `GC Eligible (3/3)` | Typing `3` into the animal's `Show Legs Won` field with `Shows: 0` and no judge gives `GC Eligible (3/3)`, `GC Eligible (3/3 legs)`, `100% toward 3-leg GC` on the profile; eligibility checks only `effectiveLegs >= 3`, not `distinctJudgesCount` (which the summary still collects). | Animal editor → profile → pedigree `Show Honors`. |
| `Grand Champion #GC-20418 (1 leg)` / `100% toward 3-leg GC` | Typing `GC-20418` in `Grand Champion #` with 0 shows and 1 leg gives Grand Champion status and 100%; the GCH award toggle is also counted as Grand Champion (`isGrandChampion = Boolean(gcNumber) || awardCounts.GCH > 0`). | Animal editor → profile `Show Honors`; E-Legs row. |
| `0 at 3 legs or more` (E-Legs header) | For an animal whose own row says `Grand Champion #GC-20418 (1 leg)` the header counts 0 at 3 legs or more. | E-Legs header vs row. |
| `Awards:` `BOB` `BOS` `BIS` `GCH` `BOV` `BOSV` `RIS` / `Record class placements, BOB/BOS/BIS/GCH awards…` | Only bare codes appear; no expansion or legend anywhere in the editor, show row or profile, and the intro names four of seven. | `Edit Show & Results`, show row, profile, pedigree. |
| `Certificates: none yet` vs `1 certificate in the vault` | After uploading a certificate photo, E-Legs header counts `1 certificate in the vault` while the animal row still says `Certificates: none yet` because that row counts certificate *numbers*, not photos. | E-Legs screen. |
| `Judge, club or certificate number (optional)` | A value typed there (`E-48219`) lands in the care-log title/notes; E-Legs still says `Judges: none yet` and `Certificates: none yet`, and no certificate number is associated with the certificate photo. | `Log a leg` → animal journal/E-Legs row. |
| `Registration / GC` identity | The ARBA registration number is entered under a collapsed `More details (optional)` disclosure with the generic label `Registration #`; the profile and export keep it, but a keeper looking at the editor first sees it under “optional” alongside genetics and notes. | Animal editor; profile; pedigree; export. |

### What failed, worst first — findings and register rows

1. **Fixed `56b6e153e` — deleting a show no longer loses awards, judge notes and show legs in silence.** `SpeciesShowsList` now gives the delete control the visible label `Remove` and, when a show holds any typed result, refuses the press with one inline `role="alert"` sentence naming every record that would be lost, ending `keep the show instead.` (a show with no results still deletes in one press). Proof: `showDeleteLossMessage` in `src/components/speciesDashboard/SpeciesShowsList.tsx`; the refusal and empty-show tests in `src/components/__tests__/showsScreen.render.test.tsx` failed first, then passed; screenshots `docs/agent/state/shows-awards-legs-fixes-2026-12-15/390-shows-delete-refusal.webp` and `1280-shows-delete-refusal.webp`; focused suite 215 passed across 16 files on the merged tree (`origin/main` `41338ace9`, then `ad351e1b0`), `npx tsc --noEmit`, `npm run build`, `npm run verify:chunks` and `npm run verify:gates` green. **Register row: `decision-shows-delete-confirm`.** Landed `cdc3c0287`.
2. **Fixed `56b6e153e` — `e-legs` now owns the Herd E-Legs door; one switch is enough.** The button sits in `ModuleOwned moduleId="e-legs"` and `MODULE_MOUNTED_PANELS['e-legs']`, the `leg-entry` stub is retired from the module ids, status, panels, Admin reference, changelog, crosstalk, keep-off and field-home rules, and the route-door row now names `gatedBy: 'e-legs'`. With only `e-legs` active and `shows` hidden, the Herd showed `E-Legs` and opened the screen; with `e-legs` off, no button. Proof: `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` (Herd door test failed first, then passed), `src/domain/__tests__/routeDoors.test.ts`, `src/components/__tests__/moduleGating.render.test.tsx`; screenshots `390-herd-elegs-door.webp` and `1280-herd-elegs-door.webp`; focused suite, tsc, build, chunks and gates green. **Register row: `decision-shows-elegs-door-and-certificate-entry`.** Landed `cdc3c0287`.
3. **Fixed `56b6e153e` — a leg logged from E-Legs is stored once and counted once.** `addCareLogAction` in `src/hooks/workspaceStore/useCareLogActions.ts` no longer increments `Animal.legsCount` for `showLegEarned`; the care log is the stored record and `computeAnimalShowSummary` in `src/domain/showResults.ts` is the one count rule that reads it beside show legs. Proof: `src/hooks/__tests__/careLogActions.test.ts` (`stores a logged leg without adding it to Animal.legsCount, and the summary counts it once beside a show leg`, red first, then green), `src/hooks/__tests__/taskAndCareLogWrites.test.tsx`, `src/domain/__tests__/showResults.test.ts`; in the browser the show result leg plus the same leg/date logged in E-Legs stayed `1/3 legs to GC (1 judge)` at 390 × 844 and 1280 × 900 (`390-elegs-one-leg-counted-once.webp`, `1280-elegs-one-leg-counted-once.webp`); focused suite, tsc, build, chunks and gates green. **Register row: `decision-shows-legs-count-rule`.** Landed `cdc3c0287`.
4. **Fixed `56b6e153e` — a new Grand Champion number or a changed GC Eligible leg count is refused with one sentence beside the field unless the animal has a recorded show with a judge.** `grandChampionEntryMessage` and `showLegsEntryMessage` in `src/domain/models/animalEditorGuards.ts` return `Record a show with a judge before adding a Grand Champion number.` or `Record a show with a judge before claiming GC Eligible.`; `AnimalEditorModal` shows it as a `role="alert"` with `aria-invalid` and `aria-describedby` and refuses Save, while unchanged imported values still save when another field is edited and a recorded show with a judge allows `3`. Proof: `src/components/herd/__tests__/editorValidation.test.ts` and `src/components/__tests__/animalEditor.deep.render.test.tsx` (refusal tests failed first, then passed); `HerdOverlays` passes the species shows into the editor; screenshots `390-animal-editor-gc-refusal.webp`, `1280-animal-editor-gc-refusal.webp`, `390-animal-editor-legs-refusal.webp`, `1280-animal-editor-legs-refusal.webp`; focused suite, tsc, build, chunks and gates green. **Register row: `decision-shows-gc-eligibility-and-copy`.** Landed `cdc3c0287`.
5. **Fixed `56b6e153e` — `Add certificate` offers only shows the animal is entered in and never enters it in another show.** `ELegsScreen` filters both the upload picker and the first default to shows whose `enteredAnimalIds` or results include the animal; with none, the button is disabled and the row says `Enter this animal in a show before adding a certificate.` Saving keeps the show's string unchanged. Proof: tests in `src/components/__tests__/eLegsScreen.render.test.tsx` (`offers only shows the animal is entered in...`, `does not let an animal in no show add a certificate`, red first, then green), plus the upload flow tests in `src/components/__tests__/componentsScreenResiduals.test.tsx`; browser showed only the entered Heartland show in the picker (`390-elegs-entered-only-show.webp`, `1280-elegs-entered-only-show.webp`) and a disabled button with the sentence on the unentered animal (`390-elegs-no-show-refusal.webp`, `1280-elegs-no-show-refusal.webp`); focused suite, tsc, build, chunks and gates green. **Register row: `decision-shows-elegs-door-and-certificate-entry`.** Landed `cdc3c0287`.
6. **Fixed `56b6e153e` — Shows and E-Legs now update the address bar and survive a reload.** `shows` and `e-legs` are in `DEEP_LINKABLE_ROUTE_NAMES`, with matching `ROUTE_DESCRIPTIONS`, prerender copy, sitemap rows, Android `DEEP_LINKABLE_ROUTES` mirror, and quoted-key parsing in the reflow route readers; navigating writes `/shows/` and `/e-legs/`. Proof: tests in `src/domain/__tests__/deepLinkRoutes.test.ts`, `src/domain/__tests__/routePaths.test.ts`, `src/app/__tests__/routeHeadMetadata.test.ts` and `src/hooks/__tests__/workspaceStoreIntegration.test.tsx` failed first (4 failures) then passed; in the browser Herd → E-Legs moved the URL to `/e-legs/` and reload stayed on E-Legs, and `/shows/` loaded directly; focused suite 215 passed across 16 files on the merged tree (`origin/main` `41338ace9`, then `ad351e1b0`), tsc, build, chunks and gates green. **Register row: `decision-shows-module-routes-address`.** Landed `cdc3c0287`.
7. **Fixed `56b6e153e` — results for a show dated after today are refused beside the Event Date field, while an upcoming show with no results still saves.** `SHOW_RESULTS_FUTURE_DATE_MESSAGE` and `showResultsAfterTodayMessage` in `src/domain/showResults.ts` return `Results cannot be saved for a show dated after today.`; `ShowsScreen` validates clean results against `today` and `SpeciesShowFieldsGrid` shows the sentence with `role="alert"`, `aria-invalid` and `aria-describedby`. Proof: tests in `src/domain/__tests__/showResults.test.ts` and `src/components/__tests__/showsScreen.render.test.tsx` (future date with BOB refused, upcoming no-results show saved) failed first, then passed; screenshots `390-shows-future-results-refusal.webp` and `1280-shows-future-results-refusal.webp`; focused suite, tsc, build, chunks and gates green. Landed `cdc3c0287`.
8. **Fixed 2026-12-20 — an empty show is refused, `Location` is required and marked, and no
   show-form field is dropped in silence.** `validateShowDraft` in `src/components/ShowsScreen.tsx`
   now refuses a show with no animals with the sentence `Add at least one animal to the show string
   to save.` and refuses a blank or spaces-only location with `Add a show location to save.`, both
   in the editor's `role="alert"` beside the fields while the dialog stays open. This mostly matches how
   the rest of the app treats a contentless record: it refuses it with one plain sentence and keeps
   the form open (blank or spaces-only Show Name, blank animal name, and `nothing to save` in the
   calendar import). A blank Task title only gets the browser's `required` check, and a spaces-only
   Task title returns without a message, rather than storing an empty shell. Existing stored
   shows with no animals (from older data or imports) now carry the plain line `No animals entered
   in this show.` in the list. `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx` marks every field the app enforces: `Show
   Name *`, `Location / Fairgrounds *`, `Sanctioning Body *`, `Event Date *` and `Show String * (0
   entered)`; `Entry Deadline` and `General Show Notes` stay unstarred and optional. `Location` and
   `Sanctioning Body` inputs now carry `required`, and the location is saved as typed (trimmed)
   instead of being dropped. Proof: focused tests in
   `src/components/__tests__/showsScreen.render.test.tsx` (empty show refusal, blank-location
   refusal, required-field labels and existing empty-show line failed first, then passed);
   `npx tsc --noEmit`, `npm run verify:gates` and `npm run build` green; browser look at 390 × 844
   and 1280 × 900 in `docs/agent/state/shows-empty-and-location-fix-2026-12-20`
   (`390-shows-empty-show-refusal.webp`, `390-shows-blank-location-refusal.webp`,
   `1280-shows-empty-show-refusal.webp`, `1280-shows-blank-location-refusal.webp`). No delete path,
   results table, certificate page, dependency, gate, ceiling, prompt or deploy file changed.
9. **Open, low — award names are codes only, and certificate counts mean two things.** `BOB`,
   `BOS`, `BIS`, `GCH`, `BOV`, `BOSV`, `RIS` are never expanded; the intro lists only four of them;
   after uploading a certificate photo the header says `1 certificate in the vault` while the
   animal row still says `Certificates: none yet`. **Register row:
   `decision-shows-gc-eligibility-and-copy`** (award copy decision).
10. **Open, low — `Log a leg`’s `Judge, club or certificate number (optional)` is not a judge or
    certificate field.** Its text becomes the care-log title/notes (`E-48219+1 Leg`), while E-Legs
    says `Judges: none yet` and `Certificates: none yet`; no certificate number is attached to a
    certificate photo uploaded later.
11. **Open, low — registration number sits under “More details (optional)”.** The ARBA
    registration number is editable only after opening the collapsed `More details (optional) —
    genetics, registry numbers and notes` disclosure and is labelled `Registration #`; it is
    visible on the profile and in exports and survives hidden modules, so this is a copy/placement
    decision, not data loss. **Register row: `decision-shows-identity-field-placement`.**
12. **Fixed 2026-12-15 — spaces-only Show Name saved in silence.** A spaces-only name passed the
    required check and `Save Show` did nothing (no alert, no save, dialog stayed open). Now it
    shows `Add a show name to save.` in the editor. Commit `dbed6107c`, landed merge
    `3f7ac753c`; test added in `src/components/__tests__/showsScreen.render.test.tsx` (the new
    case failed first on `findByRole('alert')`).
13. **Fixed 2026-12-15 — the hub's `Shows & Events` card was gated by the hidden `judge`
    module.** `HUB_BLOCK_MODULE_IDS` mapped `shows: 'judge'`, so turning Shows on left the hub
    without its Shows card; the block filter now maps `shows: 'shows'`. Commit `bd795594b`, landed
    merge `4424c7ee5`; new test
    `src/components/__tests__/speciesDashboardShowsBlockModule.render.test.tsx` (shows on, judge
    off) failed first on the missing heading, then passed; the dev browser re-walk showed the card
    and `Open Shows & Events` button.
14. **Low copy observation — empty `Breed`/`Variety` renders `Doe · · DOB Unset`** in the animal
    profile header (double dot). Not fixed; listed so the copy pass sees it.

Findings 8–11 and 14 are not touched by this change; finding 11 and findings 9–10 were skipped as briefed.

### Decisions left for Kim (register rows)

These are structural or copy-level choices, so they are findings and owner register rows, not
silent code changes:

- `decision-shows-delete-confirm` — confirm show deletion, state what goes with it (awards, judge
  notes, show legs, certificates), or make delete undoable.
- `decision-shows-legs-count-rule` — decide whether a leg logged in Show Results and E-Legs is one
  leg or two, and make the store and the E-Legs header sentence agree; decide whether care-log
  judges count toward the 3-judge requirement.
- `decision-shows-gc-eligibility-and-copy` — settle the real GC rule (legs, distinct judges,
  ARBA GC number), whether `Show Legs Won`/`Grand Champion #` may create champion status without a
  show, and the award/certificate wording.
- `decision-shows-elegs-door-and-certificate-entry` — decide whether the herd's `E-Legs` button
  belongs to `e-legs` or stays behind the separate `leg-entry` stub, and whether `Add certificate`
  may pick an unentered show (and silently enter the animal) or must only offer entered shows.
- `decision-shows-module-routes-address` — decide whether Shows and E-Legs routes should be
  addressable/deep-linkable (or accept that a reload returns to the parent screen).
- `decision-shows-identity-field-placement` — decide where the ARBA registration number and Grand
  Champion number belong in the animal editor (top-level identity vs. collapsed optional details)
  and their exact labels.

### Screenshots

Under `docs/agent/state/`:

- Walk setup and 390 × 844 flows:
  [empty Shows](../../agent/state/shows-walk-01-shows-empty-390.webp),
  [Add Show](../../agent/state/shows-walk-02-add-show-modal-390.webp),
  [show saved](../../agent/state/shows-walk-03-show-saved-390.webp),
  [Results editor](../../agent/state/shows-walk-04-results-modal-390.webp),
  [show with BOB result](../../agent/state/shows-walk-05-show-with-result-390.webp),
  [E-Legs empty](../../agent/state/shows-walk-06-elegs-empty-390.webp),
  [leg with no date](../../agent/state/shows-walk-07-leg-no-date-390.webp),
  [leg form](../../agent/state/shows-walk-08-leg-form-390.webp),
  [leg saved](../../agent/state/shows-walk-09-leg-saved-390.webp),
  [animal profile with show and leg](../../agent/state/shows-walk-10-animal-profile-show-leg-390.webp),
  [animal registry edit](../../agent/state/shows-walk-11-animal-edit-registry-390.webp),
  [pedigree](../../agent/state/shows-walk-12-pedigree-390.webp),
  [pedigree export preview](../../agent/state/shows-walk-13-pedigree-export-390.webp),
  [whitespace error after fix at 390](../../agent/state/shows-walk-31-whitespace-error-after-fix-390.webp).
- 1280 × 900 flows and checks:
  [hub before the Shows card fix](../../agent/state/shows-walk-14-hub-1280.webp),
  [Shows list](../../agent/state/shows-walk-15-shows-list-1280.webp),
  [show with no animals](../../agent/state/shows-walk-16-show-no-animals-1280.webp),
  [whitespace show name before fix](../../agent/state/shows-walk-17-whitespace-show-name-1280.webp),
  [show leg badge](../../agent/state/shows-walk-18-show-leg-1-1280.webp),
  [profile after show leg](../../agent/state/shows-walk-19-profile-after-show-leg-1280.webp),
  [after deleting the show](../../agent/state/shows-walk-20-after-delete-show-1280.webp),
  [profile after deleting the show](../../agent/state/shows-walk-21-profile-after-delete-show-1280.webp),
  [E-Legs after deleting the show](../../agent/state/shows-walk-22-elegs-after-delete-show-1280.webp),
  [Add certificate on the empty show](../../agent/state/shows-walk-23-elegs-add-cert-1280.webp),
  [profile with modules off](../../agent/state/shows-walk-24-profile-modules-off-1280.webp),
  [pedigree with modules off](../../agent/state/shows-walk-25-pedigree-modules-off-1280.webp),
  [typed 3 legs → GC Eligible](../../agent/state/shows-walk-26-typed-3-legs-gc-eligible-1280.webp),
  [GC number with no shows](../../agent/state/shows-walk-27-gc-number-no-shows-1280.webp),
  [certificate saved on the unentered show](../../agent/state/shows-walk-28-cert-on-unentered-show-1280.webp),
  [hub shows card after fix](../../agent/state/shows-walk-29-hub-shows-card-after-fix-1280.webp),
  [whitespace error after fix at 1280](../../agent/state/shows-walk-30-whitespace-error-after-fix-1280.webp).

## PART 2 — FOR AI / DEVELOPERS

**Method.** Local dev server on port 3002 with
`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run dev -- --host 0.0.0.0 --port 3002 --strictPort`,
served through this chat's preview host; Playwright via the preview tool, `page.setViewportSize`
per script at 390 × 844 and 1280 × 900; fresh workspace created through the onboarding wizard
(empty option, Rabbit). Browser state: cleared localStorage/sessionStorage/IndexedDB/caches/SW,
then loaded `pedigree.dev.moduleStatusOverrides.v1` with `{"admin":"active"}` only to open the
Admin room; `shows`, `e-legs`, `leg-entry` were switched on by clicking the app's own
`Sandbox toggle <id> to active` buttons on `Hide Module Helper` → `The switch`
(`ModuleMaintenanceSection.tsx`). `MODULE_STATUS` was not edited; all overrides were removed for
the modules-off check and restored for later re-walk steps. Dev-only observation: on this Vite dev
server the served module kept `typeof __PEDIGREE_ADMIN_STATUS__` unreplaced (Vite `define` not
applied in dev to that expression), so `MODULE_STATUS.admin` evaluated to `hidden`; the sandbox
override was the way into the existing Admin page. No app or test was changed for it.

**Source anchors used in the findings.**

- Hub block gate: `src/components/SpeciesDashboardScreen.tsx` `HUB_BLOCK_MODULE_IDS` (was
  `shows: 'judge'`, fixed to `shows: 'shows'`); block itself refuses when `isAppRouteEnabled('shows')`
  is false (`src/components/SpeciesHubBlocks.tsx`), and `onOpenShows` is passed only when `shows`
  is enabled.
- Leg count: `computeAnimalShowSummary` in `src/domain/showResults.ts` uses
  `effectiveLegs = Math.max(legsCount, totalShowEventLegs, totalCareLogLegs)`; the store adds to
  `Animal.legsCount` in `useCareLogActions.ts` (care-log leg) and `useShowAndFeedActions.ts`
  (`applyShowLegDeltasAction`), so the max sees an additive field. GC: `isEligible =
  !isGrandChampion && effectiveLegs >= GC_LEG_TARGET` (judges collected but not required);
  `isGrandChampion = Boolean(gcNumber) || awardCounts.GCH > 0`.
- Show editor state and validation: `src/components/ShowsScreen.tsx` (`validateShowDraft`, now
  checked before withdrawal conflict evaluation and inside `executeSaveShow`); show results
  editor `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx`; show list and unlabeled
  delete `src/components/speciesDashboard/SpeciesShowsList.tsx` (`aria-label="Remove …"`).
- E-Legs: `src/components/ELegsScreen.tsx` (`buildLegRows`, `submitLeg` writes CareLog type
  `'Show / Leg'` with `showLegEarned: true`, title/notes = `legNote`; `saveCertificates` attaches
  to `uploadShowId`; `openUpload` defaults to `enteredShow?.id ?? sortedShows[0]?.id ?? ''`);
  Herd door `src/components/herd/LegEntryButton.tsx` and `src/components/HerdScreen.tsx` gated by
  `leg-entry`.
- Identity: `src/components/herd/AnimalProfileView.tsx` `Registration / GC`; editor
  `Registration #` / `Grand Champion #` in `<details>`; pedigree `PedigreeControlsPanel.tsx`
  `Show Honors` ungated; export iframe includes `Reg #:` and `Show Legs`.
- Routes: `src/components/routes/shows.tsx` / `e-legs.tsx` are route entries but the URL stayed
  `/dashboard/` and `/herd/`; reload returned to the parent screen.

**Proof of the two fixes (each landed separately):**

| Fix | Commit | Landed merge on `main` | Test (failed first) | Proof |
| --- | --- | --- | --- | --- |
| Hub Shows block keyed on `shows`, not `judge` | `bd795594b` | `4424c7ee5` | `src/components/__tests__/speciesDashboardShowsBlockModule.render.test.tsx` (new; `Shows & Events` heading with shows on, judge off — red before the one-line change) | targeted suite + `speciesDashboardScreenFlows` 6 tests pass; `npx tsc --noEmit` 0; `npm run build` 0; `verify:chunks` PASS; `verify:gates` PASS |
| Spaces-only Show Name message | `dbed6107c` | `3f7ac753c` (branch merge `5b6c51b2b`) | `src/components/__tests__/showsScreen.render.test.tsx` new case (red on `findByRole('alert')` before `validateShowDraft`/alert) | same targeted suite 10 tests pass; `tsc` 0; `build` 0; `verify:chunks` PASS; `verify:gates` PASS |

No budget raise, no new dependency, no allowlist change. Keeper build base `/` measurements on the
fixed tree (direction: down from the earlier keeper measurement in this walk except boot KiB):
108 chunks (down from 109), 618 static edges (down from 628), largest code chunk 371 KiB (down
from 372), precache 128 entries / 4396 KiB (down from 129 / 4404), boot 25 chunks / 1197 KiB (chunks
down from 26, KiB unchanged). The only warnings printed were the existing boot-closure warning and
the existing boot-allowlist hidden-module warning; both budgets held.

**What this walk does not prove.** Real device touch/keyboard behaviour, a screen reader, the
production keeper build (Shows and E-Legs are hidden there; the walk used sandbox-active modules
on the dev build), certificate photo optimization/compression quality beyond storing a test PNG,
and the `Entry Form`/`Remark Cards` document output contents (only their buttons and the show
card previews were opened, except the pedigree export iframe which was read for registration and
honors text). The future-dated results, no-animal show and certificate-on-unentered-show findings
were observed on the dev build; they need a product decision before any wording or rule changes.
