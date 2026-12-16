SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Audit sweep — every open row, judged on `origin/main` 2026-12-14

**Last-Edited Timestamp:** 2026-12-15

**Tip read:** `1762f1b55` — `git log --oneline -1 origin/main`, on branch
`audit-sweep-2026-12-14`, in the development copy `AskKim/A3-5`. The live repo
`AskKim/Pedigree` was not touched.

**This job changed no app code.** It judged rows and wrote them down.

**What could not be done here:** this sandbox has no browser it may run. Playwright's
Chromium needs `libglib-2.0.so.0`, which is not installed, and `playwright install-deps`
needs root, which the sandbox refuses. The cloud browser cannot open the local server
(`ERR_BLOCKED_BY_ADMINISTRATOR` on `127.0.0.1`, and `Sign-in required` on the preview
host). So **no screenshot was taken at this tip**. A row that only a screen can settle is
marked *not looked at*, with the code that decides it named. Everything else is read from
the tip's own source.

## PART 1 — FOR HUMANS

### The one-line answer

Fifteen rows still show **OPEN** in the tables below — F10-6, C4, C5, C11, four owner-register
decisions and seven `findings/` lines. C2 and the five audit-tail rows (C3, C9, C14, C20, C21)
are not open any more; their rows say why.

### What is still open, in plain words

**Worse than a wrong word:**

- **F10-6, the pedigree and certificate dialogs.** Four buttons sit on one dialog and two
  make the same file, two make the same page. A keeper holding the pedigree cannot tell
  which one to send a buyer and which to print. Cost: one guess at the one moment they
  want to show an animal off. *This is the only F10 row still open.*
- **C2, the herd chips at phone width.** The chip row wraps at a narrow width, so
  `Kits (3)` sits under `Does (3)` and reads like a   fourth pile, and no word says the chips
  are filters. Fixed on `main` by one `Filter:` label (branch `fix/kit-double-count`);
  counts untouched. Cost: a keeper could take them for a stock split. *Corrected 2026-12-15: this
  row used to say the sex counters include the kits and `Kits` counts them again, so the
  herd double counts. That was wrong — see the C2 row in PART 2 for the lines that prove
  it.*
- **C5, `Register First Rabbit` on the dashboard.** It goes to the herd screen and stops.
  The keeper must find and press a second button. Cost: the very first action of a new
  workspace takes two presses and one guess.
- **C11, the pedigree tree at phone width.** The screen opens with the tree fitted to the
  width, so at 390 it is too small to read, and the tree still sits below the banner, the
  picker, the inbreeding line, six chips and two buttons. Cost: the keeper must zoom
  before they can read one box, on the screen that exists to show ancestry.
- **C17, the first screen after setup — FIXED 2026-12-15.** `Your Livestock` now comes
  before the marketing line, pre-alpha warning, stats strip and agenda at both 390 × 844
  and 1280 × 900; on desktop it moves from y 1172 to y 843, while phone stays at y 449.
  See the C17 row below.
- **The two-tab save.** The same herd open in two tabs loses one of two edits on the same
  animal with no warning and no sentence. Cost: a real record, silently, so the keeper
  learns it from a wrong pedigree later.

**Confusing, not dangerous:**

- **C1, the first herd row starts about 770 px down** at phone width. Cost: the herd they
  just built is not on the screen at 844 px tall.
- **C8, the animal's own facts start about 430 px down.** Cost: weight and inbreeding are
  cut by the bottom bar.
- **C9, the wool panel asks for fleece weights and IAGARB scores on a New Zealand Red —
  HIDDEN MODULE, not reachable in the keeper build.** Wool is `hidden` (`moduleHiderIds.ts:212`)
  and the panel is behind `ModuleOwned moduleId="wool"` (`AnimalProfileView.tsx:1376`); a New
  Zealand Red profile at 390 and 1280 has no wool node, no `IAGARB` and no `wool` word, so no
  code was changed. See the C9 row below.
- **C10, `Earned Official Show Leg (+1 leg)`.** FIXED 2026-12-15: the control is a button again
  (`14598d3bf`) and now says `Saves the leg now as its own entry. Save Entry saves the form;
  leaving this alone adds no leg.` See the C10 row below.
- **C3, `Juniors (0)` drops to a line of its own — FIXED 2026-12-15, measured.** Already fixed
  on main by `adc939376`: compact selects replace the chip row, with `Adults (7)`, `Juniors (4)`
  and `Kits (0)` inside `herd-age-select`; at 390 the age select shares its row with
  `Sample rabbits`, and at 1280 all controls sit on one row at y280. See the C3 row below.
- **C4, `Add Rabbit` and `Register First Rabbit` on an empty herd.** Two buttons, one form.
  Cost: one wasted press.
- **C13, the backup banner.** Closed on `981c54ea1` + `c64429509`: elsewhere the sentence names the real screen and button (`Import / Export Hub → Complete Archive (.ZIP)`, already fixed by `25880e461`); on the hub itself it no longer sends a keeper anywhere and says `Press Complete Archive (.ZIP) below…`. Cost closed: no wrong-place search and no circular direction beside the button.
- **C14, `Developer` under Quick Launchers — WORKING AS INTENDED, measured 2026-12-15.**
  The button is wired and one press switches to the Development console at 390 and 1280; the URL
  stays `/settings/` while the content changes. It is a dev-only screen and was left unchanged.
  See the C14 row below.
- **C15, `Select Livestock Herd` over the setup card — FIXED 2026-12-15, measured.**
  Fresh `origin/main` already has commit `293b5d681`; pressing `Herd` or `r` on the
  unfinished setup card leaves 0 dialogs and 0 `Select Livestock Herd` text at both widths.
  See the C15 row below.
- **C18, the memo.** Closed on fresh `origin/main` `0ed1689d3` + `451587a24`: the old six-line paragraph was already gone, and the short aside `Notes are saved on this device. Keep your own backup copy: Open Backup Hub.` now sits below the memo editor with its door intact. Cost closed: the memo comes first.
- **C19, the Growth & Survival Lab chips.** FIXED 2026-12-15: all four filters are explained,
  including `All Sexes`. See the C19 row below.
- **C20, Bench body condition — FIXED 2026-12-15, measured.** Already fixed on main by
  `a625acb27` and `09ee0df91`: one 1–9 scale, presets `1`–`9`, `Custom (1–9):` and
  `1–9 scale: 1 = thin, 5 = ideal, 9 = obese`, with old untagged scores shown on their own
  `/5` scale. See the C20 row below.
- **C21, the top bar — FIXED 2026-12-15, measured.** Already fixed on main by `c29e01f9a` and
  `552e2bc1d`: `Bench` and `Memo` are in the 1280 top bar, `Growth` is hidden, and
  `Import / Export` remains in Settings and All Species on purpose. No navigation entry was
  added or moved here. See the C21 row below.

**Waiting on your word, not on code:**

- **Money.** The acquisition cost saves and appears on no screen, because economics is off
  in this build. You have to say where money shows.
- **The restore prompt's count.** With site data cleared and an old log left, the card
  offers `(20000 prior records)` over an empty database. The wording is yours.
- **Four saved animal fields** (owner name, cull kind, for-sale state, cost) are read back
  by no screen a keeper can reach. Each needs a yes or a no.
- **A blank six-generation sheet** prints at 49% portrait and 37% landscape. You have to
  say whether six generations stays a choice.
- **`New Zealand` and `New Zealand Red`** are still two breeds. The alias table is a
  product call, written out as Option A, B and C.
- **The restore refusal** still names no reason when it refuses a file.
- **The memory reductions** named in `MEMORY_MAP.md` are recommendations, not orders.

### Two rows the sweep found stale

- **`decision-three-open-screens-without-a-page`** still sits in the owner register, but
  the work landed: M4 gave Tasks its own page, switched Shows off and switched E-Legs off.
  The row should be deleted, not worked.
- **C7** (the kindling date quick buttons) is no longer in the files. It closed without a
  row saying so.

## PART 2 — FOR AI / DEVELOPERS

**How each row was judged:** read the file at the tip and quote the line, or name the
screen and say it was not looked at. Nothing here is judged from a branch, a state page or
a walk of an older build.

### F10 rows — the ids the 2026-12-14 fixes came from

Source list: `docs/agent/FIRST_TEN_MINUTES_2026-12-14.md`, PART 2, *Named findings*.

| Id | The row's own words | State | Proof at `1762f1b55` | Landed by |
| --- | --- | --- | --- | --- |
| F10-1 | `Printable Reports` lands on Home; `reports: 'hidden'` with no explanation | **FIXED** (closed earlier today) | `src/app/moduleHiderIds.ts:180` still `reports: 'hidden'`, and the door is its own component, `src/components/hub/PrintableReportsButton.tsx`, mounted out of a keeper build | its own landing, earlier on 2026-12-14 |
| F10-2 | `Share .HTM` leaves `Sharing...` forever and disables both downloads | **FIXED** | `src/components/PrintPreviewModal.tsx:100` `SHARE_ANSWER_TIMEOUT_MS = 20_000`, `:107` `guardShareAttempt`, `:593` the share wrapped in it | merge `1aa753f32` |
| F10-3 | `Settings → Backups & Import` does not exist; the section is `Backup, Sync, Install & Shortcuts` | **FIXED** | `src/domain/backupStatus.ts:392` now reads `(Settings → Backup, Sync, Install & Shortcuts)`; the four written README sentences follow at `backupArchive.ts:388,553,819,978`, `encryptedExport.ts:74`, `pedigreeAppWiring.ts:510` | merge `dfc0e6aed` |
| F10-4 | `Breed` defaults to `New Zealand` in a herd that imports `New Zealand Red`; two spellings, one herd | **FIXED** (the default only) | `src/components/animalEditor/useAnimalEditorForm.ts:120` `breed: initialAnimal?.breed || ''`; save folds the herd's spelling at `AnimalEditorModal.tsx:808` using `src/domain/breedSpelling.ts:28`. The alias question is still open — see `docs/agent/findings/BREED_SPELLING_F10-4.md` | merge `ae455c3b2` |
| F10-5 | `15 3-gen nodes not filled` and `14 missing Gen 1–3 ancestor slots` on one screen | **FIXED** | `src/components/pedigree/PedigreeControlsPanel.tsx:405-408` heading now `ARBA registration readiness — {N} thing(s) to fix in the 3-gen tree`, with the two parts named under it; the chart badge `ARBA Reg (15)` is unchanged on purpose | merge `ce6dfd4fc` |
| F10-6 | `Download .PDF` and `Print / Save PDF` are two doors to one document, `Share .HTM` and `Download .HTM` to another | **OPEN** | `src/components/print-preview/PreviewToolbar.tsx` still renders all four on one dialog: `Share .HTM` at `:168`, `Download .HTM` at `:191`, `Download .PDF` at `:211`, `Print / Save PDF` at `:289`. No row on the tip renames or merges a door | — |
| F10-7 | `0 logs` in the toast while the weights landed on the animals | **FIXED** | `src/hooks/workspaceStore/useBackupFileTransfers.ts:165-174` `describePlatformImportComplete` writes `… new animals (… parent links), … weights saved on the animals, … breedings, … care journal entries`; counts come from the before/after snapshots | merge `e09c6fa82` |

### Open keeper rows in the friend-ready register

Source list: `docs/agent/state/FRIEND_READY_FLOOR.md`. All ten musts are closed and were
not re-judged. The eighteen can-waits were judged.

| Id | The row's own words | State | Proof at `1762f1b55` |
| --- | --- | --- | --- |
| C1 | The first herd row starts ~770 px down; at 844 px tall no animal is on screen | **FIXED — measured 2026-12-15, then tightened** | Live preview build (`8de7475e`, `assets/index-Bfev9FVs.js`) at 390 × 844 with the backup banner showing and one real rabbit `Willow`: banner 76–232, species card 252–300 (48 px), search 320–362, status/chips 366–440, sort/actions 444–578, list header 583–634 (51 px), **first row 634–743**, bottom bar 788–844 — already 45 px clear. Branch `fix/first-screen-crowding-2026-12-15` tightens phone-only spacing and shortens the phone list hint (`Tap a row to open`) while keeping all controls; on the final merged tree with fresh `origin/main` `19fa886ad` (merge `97a1155a9`, which keeps main's list-before-sort phone order): banner 76–232, species card 234–278 (44 px), search 280–322, status/sex/age bar 324–370, list card top 372, list header 373–398 (25 px), **first row 398–507**, sort/view/actions row below the list 547–681, bottom bar 788–844 — **281 px** clear. Red-first test failed on base; then 84/84 focused tests and tsc pass on the merged tree; status select, sex/age selects, search, sort, breed view, Add Rabbit, Edit and Back pressed in browser, `For Sale` chip and filters pressed in tests; full record at `docs/agent/state/first-screen-crowding-2026-12-15.md` |
| C2 | The chip row wraps at phone width, so `Kits (3)` sits under `Does (3)` and reads like a fourth pile; no word says the chips are filters | **CORRECTED 2026-12-15 — not a count defect; the reading was the defect, and it is fixed on `main` (branch `fix/kit-double-count`)** | `Bucks` and `Does` are the app's SEX words (`maleLabel` / `femaleLabel`, `src/domain/models/speciesPresets.ts:27-28`), used wherever a keeper picks a sire or a sex. The chips are filters that overlap on purpose: `Bucks` shows every male row including kits, `Kits` shows every kit, `Juniors` shows every junior. Each chip's count uses the same predicate its list uses (`src/components/herd/herdSelectors.ts:121-129`), so no chip lies, and no screen adds bucks + does + kits anywhere. The fix is one `Filter:` label on the chip row (`src/components/HerdScreen.tsx:1197-1201`); counts untouched. **The earlier claim is withdrawn:** two counters do increment on one animal, but the counters are filters, not parts of a whole, so there is no double count to fix |
| C3 | `Juniors (0)` drops to a second line by itself | **FIXED — already fixed on main (`adc939376`), measured 2026-12-15** | Keeper build from fresh `origin/main` `dab4ad789` at 390 × 844 and 1280 × 900, sample Rabbit herd (`Audit Tail Walk`): no chip row and no `Juniors (0)` chip button exists. Age is `<select id="herd-age-select">` with `Adults (7)`, `Juniors (4)`, `Kits (0)` (`HerdScreen.tsx:1368`); status `:1340`, sex `:1355`. At 390: status select x13 y195 w146 h44, sex x163 y195 w109 h44, age x13 y241 w115 h44, with `Sample rabbits` x132 y247 w95 h32 beside it (not alone). At 1280: status x29 y280 w112 h44, sex x145 y280 w87 h44, age x236 y280 w91 h44, `Sample rabbits` x331 y280 w95, all controls on one row at y280. Module `herd` is active and visible; the Herd screen ships visible. No code change; screenshots `audit-tail-2026-12-15/c3-herd-filters-{390,1280}.png`, record at `docs/agent/state/audit-tail-2026-12-15.md` |
| C4 | `Add Rabbit` and `Register First Rabbit` sit one above the other and open the same form | **OPEN** | `src/components/herd/HerdListCard.tsx:113` renders `Register First {species}` when `animals.length === 0`, and the herd's own `Add Rabbit` control is rendered in the same screen |
| C5 | `Register First Rabbit` on the dashboard goes to `/herd/` and stops | **OPEN** | `src/components/SpeciesDashboardScreen.tsx:761-766`: `onClick={() => onNavigate('herd')}` — it navigates and opens no form |
| C7 | `+21d`, `+42d`, `+56d`, `Custom` sit under the date field with nothing saying they set the kindling date | **FIXED — closed without a row** | `src/components/breeding/LitterOutcomeModal.tsx:224-263` is the whole `Actual … Date` field and its messages; there is no offset row under it. The only `+21d` on the tree is a milestone-days button in the kit section (`src/components/__tests__/breedingScreen.deep.render.test.tsx:588`) |
| C8 | The record's own facts start ~430 px down; weight and inbreeding are cut by the bottom bar | **FIXED — measured 2026-12-15** | Live preview build (`8de7475e`) at 390 × 844 with the backup banner and real rabbit: banner 76–232, species card 252–300 (48 px), Back/Move row 320–416 (96 px), card top 432, header 457–688, facts grid **712–959**; inbreeding explanation 781–869 was cut by the bottom bar at 788–844 (81 px hidden), Registration / GC and Show Legs / GC at 885 were wholly below it; Weight was readable. Branch `fix/first-screen-crowding-2026-12-15` puts facts before the print/edit actions on phones and moves inbreeding to a full-width line; on the final merged tree with fresh `origin/main` `19fa886ad` (merge `97a1155a9`, keeping main's shared 44 px top row): banner 76–232, species card 234–278, Back/Move row 280–324 (44 px), card top 332, identity 345–437, **facts 445–625**, Weight/COI 445, Registration/Show Legs 520, inbreeding 581–625, actions 633–737, **facts end 163 px above the bar**; all controls/facts kept, Edit and Back pressed, 84/84 tests and tsc pass; desktop 1280 × 900 captured; full record at `docs/agent/state/first-screen-crowding-2026-12-15.md` |
| C9 | The wool panel asks for IAGARB scores on a New Zealand Red | **NOT REACHABLE — hidden module (`wool: 'hidden'`), measured 2026-12-15; no code change** | Keeper build from fresh `origin/main` `dab4ad789` at 390 × 844 and 1280 × 900, animal `Copper Creek Firestorm` (Buck · New Zealand Red · NZR-201): headings `Herd` and `Copper Creek Firestorm` (name y187 at 390, y261 at 1280); 0 `[data-module-owner="wool"]` nodes, no `Wool / Fiber Harvests & IAGARB Scoring`, no `IAGARB`, no word `wool`. Code: `AnimalProfileView.tsx:1376` wraps `WoolHarvestPanel` in `<ModuleOwned moduleId="wool" label="Wool & Fiber harvests">` (not `:1291`); `ModuleOwned.tsx` returns null when hidden; `moduleHiderIds.ts:212` `wool: 'hidden'` and `:475-479` stubs `WoolHarvestPanel` from the keeper build. Latent lack of breed gate remains inside the hidden module only; not reachable by a keeper, so no code changed. Screenshots `audit-tail-2026-12-15/c9-animal-profile-{390,1280}.png`, record at `docs/agent/state/audit-tail-2026-12-15.md` |
| ↳ C9 | | | **Newer proof (2026-12-15):** [`TAG_READINESS_2026-12-14.md`](./TAG_READINESS_2026-12-14.md) § C9 and [`state/audit-tail-2026-12-15.md`](./state/audit-tail-2026-12-15.md) state the newer proof: `wool` is hidden, the panel inside `ModuleOwned` is not reachable on the keeper build, and the active decision `2026-12-12-wool-panel-stays-global-until-its-own-module` has a stale premise. |
| C10 | `Earned Official Show Leg (+1 leg)` sits beside `Save Entry` with no sign whether it also saves | **FIXED 2026-12-15** | On fresh `origin/main` `15ddf3ece` the control is a 44 px button again (commit `14598d3bf`), not a checkbox: pressing it saves a `Show / Leg` entry at once and `Save Entry` saves the form. `src/components/herd/HerdCareJournal.tsx` now adds `aria-describedby="show-leg-save-note"` and the visible line `Saves the leg now as its own entry. Save Entry saves the form; leaving this alone adds no leg.` beside the button. Red-first test `says beside the show-leg button that pressing saves the leg now and leaving it alone adds no leg (C10)` failed first on `aria-describedby` null and passes; 390 × 844 and 1280 × 900 walked (button 232 × 44, line visible both widths) on the audit build with Shows turned on because Shows is hidden on main; entry chunk unchanged at 379,477 B. Proof: `docs/agent/state/unexplained-controls-2026-12-15.md` |
| C11 | The tree is below the fold; the chart starts at `Fit 31%` | **OPEN** | `src/components/pedigree/usePedigreeScreenBindings.tsx:943-958` auto-fits on subject change: `fit = clampTreeZoom(Math.min(1, availableWidth / canvasDimsRef.current.width))`, so the tree still opens fitted to a 390 px width and reads small; `PedigreeCanvas.tsx:196-230` holds the `Fit` button and the zoom hint. The order above the chart is unchanged |
| C13 | The banner sends a friend to `Settings → Backups & Import` for the `.ZIP`, which lives in the hub — and prints that line on the hub itself | **FIXED** (measured on fresh `origin/main` `981c54ea1`, fixed by `c64429509`) | The Settings half was already closed on fresh main by `25880e461`: `src/domain/backupStatus.ts:405` reads `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.`, naming the screen title and the button a keeper actually sees on arrival; it is rendered by the global banner (`App.tsx:1203`) and Settings card (`SettingsOverviewPanel.tsx:380`) and pressed `Open Backups` / `Open Backup Hub` lands at `/import-export/` on `01 · System Backup`. The hub half was still live on `981c54ea1`: `HubBackupPanel.tsx:205` rendered the same sentence beside `Complete Archive (.ZIP)`. `c64429509` adds a hub variant from the one source (`src/domain/backupStatus.ts:399-406`, `detailOnHub` at `:102`, returned at `:541`; hub reads it at `HubBackupPanel.tsx:205`): `Press Complete Archive (.ZIP) below to download a complete .ZIP backup and safeguard your records, database, and images.` (local-snapshot restore keeps its `No external backup has been exported yet.` prefix). It carries no `Import / Export Hub`, `Settings` or `→`. Red-first tests failed 2 domain + 1 render, then 36/36 focused and 131/131 across five related files; browser walk at 390 × 844 and 1280 × 900; keeper entry unchanged on the branch at 379,337 B (1,591 B room, 0 B delta), merged tree with fresh main `15ddf3ece` at 379,477 B (1,451 B room; other chats' landed commits account for the −140 B and this branch adds 0 B); state page `docs/agent/state/backup-banner-direction-2026-12-15.md` with screenshots under `docs/agent/state/backup-banner-direction-2026-12-15/`. No behaviour, button, placement, ceiling, budget, gate or deploy file changed |
| C14 | `Developer` under Quick Launchers does nothing | **WORKING AS INTENDED — measured in a browser 2026-12-15; dev-only console; no code change** | Keeper build from fresh `origin/main` `dab4ad789`, Settings Quick Launchers: `Developer` button visible at x235 y412 w110 h40 (390) and x251 y327 w110 h40 (1280), title `Open Development Developer & Diagnostic Console`. One press opens the Development screen with heading `Development`, body `Developer & Troubleshooting Console`, `Back to Settings` and `Open All Sections`; headings include `Development`, `Device Tier & Memory Hierarchy Guidelines (Tiers 1–5)`, `Storage Protection & Quota Pre-Flight`, `OPFS Namespace & Canary Inspector`, `Database Collection Footprint & Rolling Mirrors`. URL stays `/settings/` while the SPA route state changes (development is not a deep-link path), which is why an older URL-only check could read it as dead. Code is bound at `SettingsOverviewPanel.tsx:225-235` (`onClick={onOpenDevelopment}` at `:228`), wired at `settingsScreenStoreProps.ts:121` and `SettingsRouteView.tsx:40` (`context.navigate('development')`); `moduleHiderIds.ts:172` `development: 'active'`. The Development console is a dev-only screen, left unchanged. Screenshots `audit-tail-2026-12-15/c14-settings-launchers-{390,1280}.png` and `c14-development-after-click-{390,1280}.png`, record at `docs/agent/state/audit-tail-2026-12-15.md` |
| C15 | `Select Livestock Herd` opens over the setup card, so two headings stack | **FIXED 2026-12-15 — measured, already fixed on fresh main** | Fresh `origin/main` `8337803af` already contains commit `293b5d681` (`fix(onboarding): keep species picker off Getting Started (C15)`): `src/components/ShellModals.tsx:109-112` computes `gettingStartedOpen = evaluateSetupState(snapshot).needsGettingStarted`, closes `showHerdSpeciesPicker` while that is true, and `:246` skips rendering the picker. Existing red-first test `keeps the species picker off the Getting Started screen (C15)` in `src/components/__tests__/shellModals.render.test.tsx` passes (1/1). Browser walk on fresh install step 1 of 3 at 390 × 844 and 1280 × 900: pressing the shell `Herd` control (phone bottom button / desktop top link) left URL `/` and `Welcome to The Free Pedigree Project` as the only page heading, with 0 dialogs and 0 visible `Select Livestock Herd` text; pressing `r` also produced 0 dialogs and 0 picker text; no console/page errors. The picker still opens after setup. Proof: `docs/agent/state/row-fix-f-2026-12-14.md` and `docs/agent/state/home-first-screen-2026-12-15.md` |
| ↳ C15 | | | **Newer proof (2026-12-15):** [`TAG_READINESS_2026-12-14.md`](./TAG_READINESS_2026-12-14.md) § C15 records commit `293b5d681` landed in merge `a7a5843b1`, and its newest proof is [`state/home-first-screen-2026-12-15.md`](./state/home-first-screen-2026-12-15.md) (0 dialogs at 390 and 1280). |
| C17 | The marketing paragraph, the pre-alpha warning and the stats strip all come before `Your Livestock` | **FIXED 2026-12-15** | On fresh `origin/main` `8337803af`, Home ordered the hero first on desktop (CSS order 6), agenda (7), `Your Livestock` last (8); phone already had `Your Livestock` 6, hero 7, agenda 8. `src/components/HomeSpeciesScreen.tsx` now gives `Your Livestock` order 6, the hero (marketing paragraph, workspace name, `Pre-alpha:` note, stats strip) order 7 and the agenda order 8 at every width; the phone-only `usePhoneLayout` hook was removed; no words changed. Red-first test `C17 puts Your Livestock before the marketing paragraph and pre-alpha note at 1280 width` failed at 1280 with `expected 8 to be less than 6` while the 390 test passed; all 34 `homeSpeciesScreenFlows.render.test.tsx` tests and `tsc --noEmit` pass. Browser walk at 390 × 844 and 1280 × 900 with a fresh profile and sample Rabbit herd: 390 `Your Livestock` 449–996 before hero 1020–1343 (`Pre-alpha:` 1106–1156, stats strip 1236–1343); 1280 `Your Livestock` moved from 1172–1615 (below the 900 px screen) to 843–1287, hero now 1311–1533 (`Pre-alpha:` 1401–1435, stats strip 1495–1533), agenda 1557–1615; marketing line, pre-alpha note and stats strip still present, document height unchanged at 1681 and reachable by scroll, no horizontal overflow (`scrollWidth` = 390 / 1280), console/page errors 0. Entry chunk unchanged at 379,477 B on the branch (1,451 B under 380,928 B) and 379,473 B on merged main `8b8230183` (1,455 B room; this branch adds 0 B). Proof: `docs/agent/state/home-first-screen-2026-12-15.md` |
| C18 | A six-line `Backups & Portability` paragraph sits above a one-line memo | **FIXED** (measured on fresh `origin/main` `0ed1689d3`, fixed by `451587a24`) | The old paragraph was already gone on fresh main: `b7f2de2c8` and `f81d5d8aa` had replaced it with the short aside `Notes are saved on this device. Keep your own backup copy: Open Backup Hub.` On `0ed1689d3` the aside still sat above the memo (`SpeciesMemoScreen.tsx:304-327`; editor section at `:329`). `451587a24` moves the aside below the editor section (now `:549-572`; editor section starts at `:305`), leaving the copy and the `Open Backup Hub` door unchanged. Red-first ordering test failed, then 30/30 focused tests pass. Browser at 390 × 844 and 1280 × 900: editor section moved from y 518 to y 441 and from y 405 to y 348; aside now y 1160 and y 890, both below the editor; pressing `Open Backup Hub` lands at `/import-export/` on `01 · System Backup`, h1 `Import / Export Hub`. State page `docs/agent/state/device-words-and-memo-2026-12-15.md` with screenshots under `docs/agent/state/device-words-and-memo-2026-12-15/`. No ceiling, budget, gate or deploy file changed. Merged fresh `origin/main` `8337803af` at merge `74005367a`; merged keeper entry `index-MK869ZyH.js` at 379,473 B (1,455 B room under unchanged 380,928 B, 4 B smaller than fresh main `0ed1689d3`) |
| C19 | `Multi-Weighed`, `Active Juniors`, `Largest Litter Cohort`, `All Sexes` carry no explanation | **FIXED 2026-12-15** | `src/components/GrowthAndSurvivalLab.tsx` keeps the existing preset sentence and extends it with `All Sexes shows every animal; choose Buck or Doe to narrow the list.`; the three preset buttons and the sex select each carry `aria-describedby="growth-filter-help"` pointing at that one paragraph. Red-first test `says what each quick selection preset and the sex filter pick (C19)` failed first on the missing `All Sexes` sentence and passes. Walked at 390 × 844 and 1280 × 900 on the audit build with Growth turned on because HIDE-GROWTH-1 hides it on main: document and body `scrollWidth` = `innerWidth` (390 / 1280), paragraph `scrollWidth = clientWidth` (316 / 378), all four controls inside the viewport right edge (max right 353 of 390; 427 of 1280). Entry chunk unchanged at 379,477 B. Proof: `docs/agent/state/unexplained-controls-2026-12-15.md` |
| C20 | Body condition offers `1`–`5` and `Custom (e.g. 1–9)` under them: two scales in one control | **FIXED — already fixed on main (`a625acb27`, `09ee0df91`), measured 2026-12-15** | Keeper build from fresh `origin/main` `dab4ad789`, Bench at 390 × 844 and 1280 × 900: `BENCH_BCS_PRESETS` is `[1,2,3,4,5,6,7,8,9]` (`src/domain/bench.ts:45`); label reads `1–9 scale: 1 = thin, 5 = ideal, 9 = obese` (`BenchScreen.tsx:1039`); preset group `aria-label="BCS quick presets"` (`:1042`) has nine buttons `1`..`9`; custom label reads `Custom (1–9):` (`:1071`) — no `Custom (e.g. 1–9)`. At 1280: scale line x660 y735 w543, group x660 y762 w543 h48, all nine buttons on one row y762 x660..1148, custom label x660 y831, input x738 y822 w112 h36. At 390: scale line x47 y1180, group x47 y1207 w286 h102 (two rows: `1`–`5` y1207, `6`–`9` y1261), custom label x47 y1330, input x125 y1321. Pressing preset `7` sets `aria-pressed="true"` on `7` only and the 1–9 scale line stays. Old untagged scores show their own `/5` scale by `09ee0df91`. Module `bench` is active and visible; Bench ships visible. No code change; screenshots `audit-tail-2026-12-15/c20-bench-bcs-{390,1280}.png`, record at `docs/agent/state/audit-tail-2026-12-15.md` |
| C21 | Bench, Growth, Memo and Import / Export are not in the top bar | **FIXED — already fixed on main (`c29e01f9a`, `552e2bc1d`), measured 2026-12-15; Import / Export left with its existing doors** | Keeper build from fresh `origin/main` `dab4ad789`. At 1280: PrimaryNav visible y13 h30 from x388 with `All Species` x388, `Dashboard` x481, `Herd` x575, `Bench` x628, `Breeding` x692, `Pedigree` x773, `Memo` x855; `Growth` is not rendered because `moduleHiderIds.ts:182` `growth: 'hidden'`; `Reports` hidden (`:187`); `Import / Export` is not in the nav. Pressing `Memo` opens `/memo/` with heading `Rabbit Memo Pad`. At 390: PrimaryNav `display:none`; MobileBottomNav visible y788 h56 with `All Species` x0, `Dashboard` x76, `Herd` x152, `Breeding` x228, `Pedigree` x304 (phone bar unchanged). Import / Export has its existing Settings door: Settings Quick Launcher `Import / Export & Backup` at x33 y412 w194 h40 (390) and x49 y327 w194 h40 (1280), pressing opens `/import-export/` with heading `Import / Export Hub`; All Species also carries its existing named door. Code: `PrimaryNav.tsx:21,23,25` lists Bench, Growth and Memo, with `hidden xl:inline-block` at `:48-49`. No navigation entry added or moved by this job; module shell owns the bars (`bench`, `memo`, `importExport` active; `growth`, `reports` hidden). Screenshots `audit-tail-2026-12-15/c21-top-bar-{390,1280}.png`, record at `docs/agent/state/audit-tail-2026-12-15.md` |
| ↳ C21 | | | **Newer proof (2026-12-15):** [`TAG_READINESS_2026-12-14.md`](./TAG_READINESS_2026-12-14.md) § C21 and [`state/audit-tail-2026-12-15.md`](./state/audit-tail-2026-12-15.md) record the tightened proof (`552e2bc1d`): `Growth` is hidden and `Import / Export` keeps its existing Settings and All Species doors. |

### Open owner register rows that name a keeper-visible defect

Source list: `src/domain/humanAttentionRegister.ts`. The register's release,
account, settings and device sections are owner chores and proofs, not app rows, and were
not judged.

| Id | The row's own words | State | Proof at `1762f1b55` |
| --- | --- | --- | --- |
| `decision-keeper-money-visibility` | The only cost field a keeper can reach is the acquisition cost … the figure saves, and then appears on no screen | **OPEN** | `src/app/moduleHiderIds.ts:178` `economics: 'hidden'`; the row's own evidence anchor, `moduleHiderIds.ts/contains "economics: 'hidden'"`, still holds |
| `defect-restore-prompt-stale-count` | The restore prompt counts records that are not there | **OPEN** | `src/components/WipedStorageRecoveryModal.tsx` still contains `prior records`, the row's own anchor; `docs/agent/findings/STALE_RECORD_COUNT_PROMPT.md:22` says the row that settles the wording is still open |
| `defect-animal-fields-with-no-screen` | The animal editor saves the owner name, the cull kind, the for-sale state and the acquisition cost … no screen a keeper can reach reads any of them back | **OPEN** | The row's anchors still hold: `scripts/verify-field-owners.ts` contains `ownerName`, `src/components/herd/AnimalProfileView.tsx` contains `cullReason` |
| `decision-blank-print-six-generations` | A blank write-in pedigree prints … at six it prints at 49% portrait and 37% landscape | **OPEN** | The row's anchors hold: `src/domain/pedigreeDepthRules.ts` contains `PEDIGREE_BLANK_WRITE_IN_GENERATIONS` and `BlankTemplatePrintPreview.tsx` contains `generations` |
| `decision-three-open-screens-without-a-page` | Three modules are switched on and none has a page of its own | **FIXED — the row is stale** | The fix landed as M4: `docs/agent/state/FRIEND_READY_FLOOR.md` M4 marks it **CLOSED** by `05e4a3b15` and `cc1c9ad12`. The register row was never deleted, so the register shows work that is done |

### Open lines held by the `findings/` pages

Each page is a proof of an area; these are the lines on them that are still open. A page
whose defects all closed is named as closed.

| Page | The open line | State |
| --- | --- | --- |
| `findings/CSV_IMPORT_EDGE_CASES.md` | Nothing. IMP-619, IMP-620, IMP-622, IMP-623, IMP-624 and IMP-625 are all written as **Fixed** with the check that proves each | **CLOSED** |
| `findings/RESTORE_ONTO_A_WORKSPACE.md:105` | "What the refusal still does not do is name the reason" | **OPEN** |
| `findings/STALE_RECORD_COUNT_PROMPT.md` | The prompt counts records that are not there; the wording waits on the owner row | **OPEN** — the same row as `defect-restore-prompt-stale-count` |
| `findings/TWO_TABS.md` | The same workspace in two tabs: a whole-record silent win when the same animal is edited in both | **OPEN** — `docs/agent/V3_TAG.md` records it as open with no fix ordered |
| `findings/BREED_SPELLING_F10-4.md` | `New Zealand` and `New Zealand Red` are still two breed keys; Option A, B or C is the owner's | **OPEN** — the default itself is fixed (F10-4) |
| `findings/MEMORY_MAP.md` | The reductions that are safe or need a decision | **OPEN — recommendations, not orders** |
| `findings/DURABILITY_KILL_POINTS.md` | DUR-1 and DUR-2 are fixed; one thing is "left open on purpose" (the app stops and says so when the image cannot be read) | **OPEN as a stated limit, not a defect** |
| `findings/SAMPLE_DATA_AUDIT.md` | "Both open items were answered on 2026-12-12 … Still open, outside the set: nothing" | **CLOSED** |
| `findings/ONE_OWNER_STORE.md` | The 20,000-row reading is desktop-only | **OPEN as a stated limit** |
| `findings/V4_ENGINE_SHAPE_SURVEY.md` | "Seven barrel gaps, all still open" | **Too big for this sitting** — it is V4 architecture work, not a keeper row |
| `findings/DEVICE_CLOCK_AND_ZONE.md`, `findings/SITE_FIELD_GUIDE.md`, `findings/EVANS_XPEDX_FORMAT.md`, `findings/SAVE_FAILURE_VISIBILITY.md` | No open defect row of their own; each states rules, a dated snapshot or a recommendation | **No row to judge** |

### What this sweep did not do

- It did not look at a single screen at this tip. No browser can run here. Every row that
  needs a rendered screen says so.
- It did not judge the ten musts of `FRIEND_READY_FLOOR.md`; all ten read **CLOSED** with
  a commit or a browser run, and this job does not re-open a closed row.
- It did not judge the register's release, account, settings or device sections. Those wait
  on accounts, secrets and hardware, not on the app.
- It did not fix anything, add a screen, field, setting or module, and it changed no
  budget, ceiling, gate or deploy file.
