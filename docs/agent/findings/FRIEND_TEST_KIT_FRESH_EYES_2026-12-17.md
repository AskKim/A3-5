SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Friend test kit fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/FRIEND_TEST_KIT.md`](../rules/FRIEND_TEST_KIT.md)
on fresh `origin/main` `63cd7d176`. All 192 lines (144 non-blank) were read word for word. Every
named path, label, command, count and date was checked against the tree, the keeper build's hidden
modules, and the setup, herd, care-journal, breeding, pedigree, import/export and animal-editor
source files. At the read, the source page was not edited; only this findings page and the two README
rows were added. No code or copy changed. The later fix round is recorded under Fix status.

**Result: 15 breaks.**

| Line | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 19 | "A green strip may say `Tier 5 · Desktop / Laptop` on your phone. Ignore it; tap its ✕ to close it." | The Home device card's collapsed phone strip prints `plainDeviceLine`, which is `Phone · up to about <n> records` (or a near-boundary memory line); a desktop shows `Desktop or laptop · plenty of room for large herds`. The tier label itself reads `Tier 5 · Desktop or laptop` (`deviceCapability.ts:224,226`), with no slash form. The strip has `Details` and an X close button named `Close device capability notice` (`DeviceCapabilityCard.tsx:224-232,255-285`); the card was made plain in `e98036318` (2026-12-15). | "A green strip on your phone may show a device note such as `Phone · up to about 3,000 records`. Ignore it; tap its ✕ to close it." |
| 28 | "`Name your workspace`: type a name, or leave it blank to keep `My Workspace`. Tap `Continue`." | Step 1 no longer has a `Name your workspace` heading. It opens on the page title `Welcome to The Free Pedigree Project` (`GettingStartedScreen.tsx:363`); the field label is `Name` (448-451), the helper reads `Leave this blank to keep My Workspace.` (463), the top-right default button is `Use My Workspace` (257), and the next button is `Continue`. Changed in `219c5fec4` (2026-12-15, heading) and `57622b115`. | "On the `Welcome to The Free Pedigree Project` screen, type a name in `Name`, or leave it blank to keep `My Workspace`. Tap `Continue`." |
| 38-39 | "Tap `Herd` in the bottom bar. Tap `Add Rabbit`. (An empty herd also shows `Register First Rabbit`; either button opens the same form.)" | The setup step makes an empty workspace, and an empty herd renders no toolbar `Add Rabbit`: the toolbar button is suppressed while `animals.length === 0` (`HerdScreen.tsx:1590-1603`). The empty list card shows only `Register First Rabbit` (`HerdListCard.tsx:115-125`, button at 124). `Add Rabbit` appears after the first animal is saved. Changed by `020c15f5e` (2026-12-15). Part 2 row 164 records the old "both buttons" state. | "Tap `Herd` in the bottom bar. Tap `Register First Rabbit`. (After your first animal, the toolbar button reads `Add Rabbit`.)" |
| 58 | "scroll down to the heading `Weights, Show Legs & Care Journal` and tap `Log Weight / Care`." | On the keeper build Shows is hidden (`moduleHiderIds.ts:191`), so the heading renders `Weights & Care Journal (0 entries)`: the panel picks `showsEnabled ? 'Weights, Show Legs & Care Journal' : 'Weights & Care Journal'` (`HerdCareJournal.tsx:180-182`). The `Show Legs` words appear only when Shows is on. Part 2 row 166 repeats the old heading. | "scroll down to the heading `Weights & Care Journal` and tap `Log Weight / Care`." (The `Show Legs` words appear only when Shows is on.) |
| 63 | "the journal shows `0 lb 7 oz · Dec 13, 2026 · Weight Check`." | The entry date is offered as today's date and the journal row prints `formatReadableDate(log.dateIso) · type` (`HerdCareJournal.tsx:262-275, 575-585`), so the date is the day the friend runs the step, not the fixed walk date 2026-12-13. | "the journal shows `0 lb 7 oz` with the date you took and `Weight Check`." |
| 72-73 | "a list of jobs with dates appears under `Auto-cascade Master Task List chores` (a palpation check, a nestbox, an expected kindling)." | Auto-cascade starts on (`useBreedingBindings.tsx:266`), and once both parents are chosen the checkbox heading reads `Auto-cascade 6 Master Task List chores (Expected Kindling: <date>)` (`PairingLoggerSection.tsx:510-521`). The un-numbered `Auto-cascade Master Task List chores` text renders only when there is no preview. The 2026-12-17 keeper walk saw `Auto-cascade 6 Master Task List chores (Expected Kindling: Jan 17, 2027)`. | "a list of jobs with dates appears under `Auto-cascade 6 Master Task List chores (Expected Kindling: <date>)` (a palpation check, a nestbox, an expected kindling)." |
| 82-84 | "tap `Edit`, then open the second box, `More details (optional) — pedigree, registry numbers and notes`. In `Sire (Buck)` choose your buck." | Parents now sit in their own open `Parents` section, not inside the collapsed second box (`AnimalEditorModal.tsx:1453-1473`; `Sire (Buck)` picker at `AnimalEditorSections.tsx:1010-1027`). The collapsed box is named `More details (optional) — genetics, registry numbers and notes` and holds no parent picker (`AnimalEditorModal.tsx:1485`). The pedigree page prints the current path: `Edit → Parents → Sire (Buck)` (`PedigreeControlsPanel.tsx:405`). Changed by `c822702f4` (2026-12-13). Part 2 row 167 still names the old box. | "tap `Edit`, then in the `Parents` section choose your buck in `Sire (Buck)`. Tap `Save Rabbit`." |
| 86 | "if the page is about another animal, use `Select Rabbit Subject` to choose your doe." | `Select Rabbit Subject` is only a screen-reader label: `<label className="sr-only">Select {speciesProfile.name} Subject</label>` (`PedigreeControlsPanel.tsx:131-136`). The visible control is an unlabelled select whose selected option shows the animal's name, tattoo and sex (`PedigreeControlsPanel.tsx:118, 138-154`); the words `Select Rabbit Subject` do not appear on screen. | "if the page is about another animal, pick your doe in the list at the top of the page (it shows the animal the tree is about)." |
| 88 | "The other boxes still read `Unknown Doe` / `Unknown Buck`: those are her grandparents, which nobody has typed, so they stay empty until you do." | The pedigree screen opens at four generations: `PEDIGREE_PREVIEW_DEFAULT_GENERATIONS = 4` (`pedigreeDepthRules.ts:26`), applied on load (`useStartupHydration.ts:544`, `useSnapshotReload.ts:207`) and as the initial state (`useWorkspaceStore.ts:255`); the 4-generation layout is non-compact (`usePedigreeScreenBindings.tsx:961-972`). That draws 14 ancestor slots, and empty boxes read `Unknown <sex label>` (`PedigreeCanvas.tsx:564-566`). With one sire set, the other 13 boxes are her dam, four grandparents and eight great-grandparents, not only grandparents. | "The other boxes still read `Unknown Doe` / `Unknown Buck`: those are her dam and the further ancestors nobody has typed, so they stay empty until you do." |
| 93-96 | "One red heading is expected here. `ARBA Registration Blockers Detected (…)` means these animals cannot be entered in an ARBA show pedigree yet, because a show pedigree needs three generations of named ancestors. It does not block the herd, weights, breedings or backups, and it will stay until ancestry is typed." | The card is now a neutral `role="status"` note, not red and not headed `ARBA Registration Blockers Detected`: its heading reads `Not eligible for ARBA show registration yet — 1/14 Gen 1–3 ancestors named`, and its sub-line reads `Type Sire (Buck), Dam (Doe) and their parents back 3 generations. It blocks nothing else: herd records, weights, breedings and backups still work.` (`PedigreeControlsPanel.tsx:414-472`). The wording landed in `c493b5015` (2026-12-15). Part 2 row 168 still calls it a red heading. | "One note is expected here. `Not eligible for ARBA show registration yet — 1/14 Gen 1–3 ancestors named` is information, not a fault: an ARBA show pedigree needs three generations of named ancestors. It does not block the herd, weights, breedings or backups, and it will stay until ancestry is typed. If it looks like an error to you, say so in question 3." |
| 105-106 | "the page says `Last export: … (.ZIP)`." | The backup status line now reads `Last backup: {backupStatus.lastExportLabel}` (`HubBackupPanel.tsx:207`), for example `Last backup: Dec 17, 2026, 3:26 AM (.ZIP)` in the 2026-12-17 keeper walk. Changed in `64237bed2` (2026-12-15). | "and the page says `Last backup: … (.ZIP)`." |
| 113-114 | "scroll down to `2A · Native System Restore & Archive Merge` and tap `Restore / Replace (.JSON / .ZIP)`." | Under `02 · Imports` (`ImportExportHubScreen.tsx:586`), the heading is now `2A · Native Restore, Merge & Herd Roster CSV` (`HubImportsPanel.tsx:243`), changed in `523620bc8` (2026-12-15). The button `Restore / Replace (.JSON / .ZIP)` still matches (`HubImportsPanel.tsx:353`). Part 2 row 170 names the section correctly as `02 · Imports`. | "scroll down to section `02 · Imports`, heading `2A · Native Restore, Merge & Herd Roster CSV`, and tap `Restore / Replace (.JSON / .ZIP)`." |
| 115 | "A panel appears above the button, headed `Pre-Restore Inspector`; scroll down inside that area to the button `Confirm & Replace Workspace Data` and tap it." | The panel heading reads `Pre-Restore Inspector: <file name>` (`HubImportsPanel.tsx:516`). The replace confirmation button now reads `Confirm & Replace App Data` (`HubImportsPanel.tsx:691-695`; renamed in `bd2797a39`, 2026-12-15). The panel also scrolls its confirm row into view when it opens (`HubImportsPanel.tsx:157-166`; `90333f2e4`, 2026-12-15), so the friend does not need to scroll to it. Part 2 row 170 still quotes the old button name and the old position. | "A panel appears headed `Pre-Restore Inspector: <file name>`; tap `Confirm & Replace App Data` (the app brings the button into view)." |
| 117-118 | "a message says `Restored 2 animals & 0 photos from ZIP backup.`" | The restore message now prints the active/archived split: `Restored ${formatAnimalCountsByHerd(animals)} & ${photos} photo(s) from ${format} backup.`, where `formatAnimalCountsByHerd` returns `2 animals (2 active, 0 archived)` (`helpers.ts:343-350`; `collectionBackupImportActions.ts:188`). So for this step it reads `Restored 2 animals (2 active, 0 archived) & 0 photos from ZIP backup.` Changed in `c0243aa70` (2026-12-16). Part 2 line 174 quotes the old message from the 2026-12-13 walk. | "a message says `Restored 2 animals (2 active, 0 archived) & 0 photos from ZIP backup.`" |
| 168 | "the wording is a plan row, because on screen it reads as an error the keeper caused (`docs/plans/workorder-pedigree-parent-path-and-arba-wording.yaml`)." | That plan file no longer exists: the finished plan was released and removed in `5dbff3f63` (2026-12-15), after `c493b5015` set the wording. The path is not present on `origin/main`. | "the wording was set in `c493b5015`, because earlier it read as an error the keeper caused." |

### Fix status — 2026-12-17

All 15 breaks were re-checked against fresh `origin/main` `f6421636d` before editing. Each cited
code path still matched this read, so no break was moot. All 15 are fixed in the source page in
commit `d0dfef135` (original line numbers from this read).

| Break | Original line | Fix status |
| --- | --- | --- |
| 1 | 19 | fixed in `d0dfef135` |
| 2 | 28 | fixed in `d0dfef135` |
| 3 | 38-39 | fixed in `d0dfef135` |
| 4 | 58 | fixed in `d0dfef135` |
| 5 | 63 | fixed in `d0dfef135` |
| 6 | 72-73 | fixed in `d0dfef135` |
| 7 | 82-84 | fixed in `d0dfef135` |
| 8 | 86 | fixed in `d0dfef135` |
| 9 | 88 | fixed in `d0dfef135` |
| 10 | 93-96 | fixed in `d0dfef135` |
| 11 | 105-106 | fixed in `d0dfef135` |
| 12 | 113-114 | fixed in `d0dfef135` |
| 13 | 115 | fixed in `d0dfef135` |
| 14 | 117-118 | fixed in `d0dfef135` |
| 15 | 168 | fixed in `d0dfef135` |

### What matched

- The page is 192 lines (144 non-blank), matching the brief's count, and has no Markdown links,
  URLs or anchors to resolve.
- The three `Getting Started` steps exist: eyebrow `Getting Started · Step 1 of 3`, headings
  `Choose your species` and `Choose how to start`, step 3 cards `Explore with a sample herd`,
  `Add your first animal` and `Import my records`, and buttons `Continue` and `Finish setup`
  (`GettingStartedScreen.tsx:348-378, 480-640`). Rabbit is the default species, and the empty card
  is selected by tapping `Add your first animal`.
- After setup the page title is `My Workspace — All Species` (`App.tsx:926`) and the message is
  `Workspace ready. Register your first animal when you are.` (`useSpeciesDataActions.ts:754`).
- The bottom bar labels are `All Species`, `Dashboard`, `Herd`, `Breeding`, `Pedigree`
  (`MobileBottomNav.tsx:18-22`; `navBars.render.test.tsx:72`).
- Step 1 and 2 form labels match: `Animal Name *` (`AnimalEditorSections.tsx:110`), `Doe` / `Buck`
  sex choices, `Breed`, `Save Rabbit` (`AnimalEditorModal.tsx:1892`), the toast
  `<name> (No ID) saved.`, and the herd counts `Active (n)`, `Bucks (n)`, `Does (n)`.
- Step 3 labels and results match apart from breaks 4 and 5: `Log Weight / Care`, `Save Entry`,
  the live line `7 oz = 0.44 lbs` (`HerdCareJournal.tsx:295`), the toast `Weight Check logged.`
  (`useCareLogActions.ts:142`), and the page header reading `0 lb 7 oz`.
- Step 4 pickers `Sire (Buck)` and `Dam (Doe)` (`PairingLoggerSection.tsx:266,299,335,368`),
  `Log Rabbit Breeding`, and the 6-chore toast `Logged <buck> × <doe> and cascaded 6 chores.`
  (`logBreedingActionLazy.ts:256-257`; 6 Rabbit chores confirmed by the 2026-12-17 keeper walk)
  match.
- Step 5 labels match apart from breaks 7-10: `Edit` on the animal profile
  (`AnimalProfileView.tsx:768`; `Edit Details` also appears on some cards), `Sire (Buck)`,
  `Save Rabbit`, `Direct Lineage` with `Sire (Buck)` (`AnimalProfileView.tsx:864-888`),
  `Pedigree` in the bottom bar, and the `Known 3-Gen: 1/14 (7%)` line
  (`PedigreeControlsPanel.tsx:169-170`). The top-left parent box shows the buck's name and
  `No ID · breed` (`PedigreeCanvas.tsx:474-480`), and the ARBA note shows while show-breeder terms
  are on.
- Step 6 labels match apart from break 11: `Open Import / Export Hub (Backups, Restore & Sync)` on
  `All Species` (`HomeSpeciesScreen.tsx:1152`), section `01 · System Backup`
  (`ImportExportHubScreen.tsx:585`), `Complete Archive (.ZIP)` (`HubBackupPanel.tsx:334`), the
  `Passphrase-encrypt` checkbox (`HubBackupPanel.tsx:250`), and the file name shape
  `pedigree-archive-YYYY-MM-DD-HHMMSS.zip` (`formatTimestampedBackupSlug` in
  `syncAndExports.ts:898-902`; `useHubBackupActions.ts:326`).
- Step 7 labels match apart from breaks 12-14: `Restore / Replace (.JSON / .ZIP)`
  (`HubImportsPanel.tsx:353`), `Pre-Restore Inspector` (`HubImportsPanel.tsx:505,516`), the safety
  copy sentence (`HubImportsPanel.tsx:428` and the Replace Impact Summary line), and the returned
  `Active (2)` herd count.
- Five questions and seven steps are the counts the page states, and the page has no screen ids,
  test ids or console steps.
- Part 2 paths and sources exist: `src/domain/models/herdRecords.ts` carries `Animal.sireId` /
  `damId` (lines 83-84) and `BreedingRecord.sireId` / `damId` (lines 226-227); `useBreeding.ts`
  calls `planLitterKitRecords` with the sire and dam (`src/hooks/workspaceStore/useBreeding.ts:206-240`)
  and that helper copies `sireId: breeding.sireId, damId: breeding.damId` onto the kits
  (`src/domain/animalConflicts.ts:408-409, 532-533`), never onto the adult.
  `docs/specs/BACKUP_RECOVERY_SPEC.md` and `docs/agent/reports/WALK_FINDINGS.md` exist.
  `AskKim/buffy` `archive/agent/TEAMMATE_DAY_REPORT.md` exists (15,317 B, titled for 2026-12-12)
  and its `What was not verified` section says `window.print()` is a no-op in the headless browser.
  Commit `0eb059da1` is a commit and an ancestor of `origin/main`.
- The live dev copy `https://askkim.github.io/A3-5/` serves
  `<meta name="robots" content="noindex, nofollow" />`, and its `robots.txt` has `Disallow: /`.

### Notes (not counted as breaks)

- The 2026-12-13 walk table (rows 164-170) and its proof paragraph are a dated record of build
  `0eb059da1`. Several old labels quoted there are no longer on screen (rows 164, 166, 167, 168,
  170 and the old restore message at 174). They are kept as history; the numbered breaks cover the
  Part 1 instructions and the present-tense pointers that repeat them.
- `ARBA Registration Blockers Detected` no longer exists anywhere in source; the replacement note
  is shown only while `settings.showShowBreederTerms !== false` and the ARBA flag overlay is
  active (`PedigreeControlsPanel.tsx:414-430`).
- Line 185 says sync across devices is "not in this build's tested surface". Sync code and tests
  exist in the tree, so this is a scope statement about the test, not a path or label claim.
- The page has no Last-Edited line of its own; `npm run audit:docs -- --check` passes without one.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `63cd7d176`, fetched at the start of the read.
`docs/agent/rules/FRIEND_TEST_KIT.md` is 192 lines (144 non-blank), last changed in `a2fe26cb8`
(2026-12-17). At the read, source page not edited; only this findings page and the two README rows
were added. The later fix round is recorded under Fix status.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin main`, `git log -1 origin/main` | `63cd7d176` Merge remote-tracking branch `origin/queue-1797510699783-1968c0856` |
| `git show origin/main:docs/agent/rules/FRIEND_TEST_KIT.md \| wc -l` / `grep -c .` | 192 lines; 144 non-blank |
| `git log -1 -- docs/agent/rules/FRIEND_TEST_KIT.md` | `a2fe26cb8` (2026-12-17) |
| `git cat-file -t 0eb059da1` and `git merge-base --is-ancestor 0eb059da1 origin/main` | commit; ancestor of `origin/main` |
| Read `GettingStartedScreen.tsx`, `HomeSpeciesScreen.tsx`, `MobileBottomNav.tsx`, `DeviceCapabilityCard.tsx`, `deviceCapability.ts`, `moduleHiderIds.ts` | Setup labels, strip words, landing title, nav labels and hidden Shows confirmed |
| Read `HerdScreen.tsx`, `HerdListCard.tsx`, `HerdCareJournal.tsx`, `AnimalEditorModal.tsx`, `AnimalEditorSections.tsx`, `AnimalProfileView.tsx` | Empty-herd door, heading, weight line, Parents section and `Name` field confirmed |
| Read `PairingLoggerSection.tsx`, `useBreedingBindings.tsx`, `logBreedingActionLazy.ts` | Chore heading with count and date; 6 chores and toast confirmed |
| Read `PedigreeControlsPanel.tsx`, `PedigreeCanvas.tsx`, `usePedigreeScreenBindings.tsx`, `useWorkspaceStore.ts`, `useStartupHydration.ts`, `useSnapshotReload.ts`, `pedigreeDepthRules.ts` | Known 3-Gen line, sr-only subject label, 4-generation opening depth, placeholders and ARBA note confirmed |
| Read `HubBackupPanel.tsx`, `HubImportsPanel.tsx`, `ImportExportHubScreen.tsx`, `useHubBackupActions.ts`, `collectionBackupImportActions.ts`, `helpers.ts`, `syncAndExports.ts` | Last backup line, 2A heading, confirm button, restore message and filename shape confirmed |
| Read `herdRecords.ts`, `useBreeding.ts`, `animalConflicts.ts`, git history for the cited commits | Sire/dam ownership and kit copy confirmed; cited commits dated 2026-12-13 to 2026-12-16 |
| `curl -s https://askkim.github.io/A3-5/` and `robots.txt` | `noindex, nofollow` meta and `Disallow: /` confirmed |
| `curl -s https://raw.githubusercontent.com/AskKim/buffy/main/archive/agent/TEAMMATE_DAY_REPORT.md` | 200; 15,317 B; 2026-12-12 title; `What was not verified` contains the `window.print()` no-op line |
| `git log --diff-filter=D -- docs/plans/workorder-pedigree-parent-path-and-arba-wording.yaml` | deleted in `5dbff3f63` (2026-12-15) |
| `npm run audit:docs -- --check` | PASS: 4,637 files scanned, 70 READMEs, 0 findings (on this branch with this page and README rows) |
| `npm run verify:agent-doc-links` | PASS: 3,262 Markdown links across 505 files and 140 fragments (on this branch with this page and README rows) |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX header, title, Part 1 intro | match |
| 11-21 | Before-you-start bullets: link, no account, made-up names, bottom bar, device strip, failure notes | break at 19 (strip words); nav labels match |
| 23-34 | Three setup screens, labels, empty card, `Finish setup`, toast and landing title | break at 28 (`Name your workspace` heading gone); rest matches |
| 36-45 | Step 1: `Herd`, add door, form fields, `Save Rabbit`, toast, counts | break at 38-39 (only `Register First Rabbit` on an empty herd); rest matches |
| 47-53 | Step 2: `Buck`, toast counts | match |
| 55-65 | Step 3: heading, `Log Weight / Care`, weight input, `Save Entry`, header, toast, journal row | breaks at 58 (heading on keeper build) and 63 (journal date is today's); rest matches |
| 67-75 | Step 4: `Breeding`, sire/dam pickers, date, chore list heading, `Log Rabbit Breeding`, toast | break at 72-73 (heading includes `6` and expected kindling date); rest matches |
| 77-96 | Step 5: parent path, `Direct Lineage`, subject list, parent box, `Known 3-Gen`, unknown boxes, ARBA note | breaks at 82-84, 86, 88 and 93-96; rest matches |
| 98-106 | Step 6: hub button, section `01 · System Backup`, `Complete Archive (.ZIP)`, encryption switch, file name, `Last export` line | break at 105-106 (`Last backup:` now); rest matches |
| 108-123 | Step 7: `2A` heading, restore button, inspector, confirm button, restore message, safety copy, herd count | breaks at 113-114, 115 and 117-118; rest matches |
| 125-136 | What the test cannot tell us; five questions | match |
| 138-159 | Part 2 intro: seven steps and what they touch | match |
| 161-175 | 2026-12-13 walk table and proof | break at 168 (deleted plan path) and the repeated old labels in breaks 7, 10, 13, 14; dated history noted |
| 177-192 | Deliberately left out, sources, dev copy no-index, page-free-of-ids rule | paths and buffy report exist; no-index verified live; page has no ids or console steps |

**Could not verify.** The seven steps were not walked in a browser here; labels come from current
`origin/main` source and the 2026-12-17 keeper walk (`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`),
not from a new device run. The `AskKim/buffy` report was read from GitHub raw on `main`, not from a
local checkout.

**Checks for this findings page.** At the read, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` ran on this branch with the findings page
and both README rows; results are in the table above and the landing report. No source-page edit,
code or copy change at the read; the fix round reran the standing checks on its own branch.
