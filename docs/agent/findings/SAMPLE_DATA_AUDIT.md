# Sample Data Audit — 2026-12-12

## PART 1 — FOR HUMANS

A short report on the built-in sample herd the app loads when someone chooses "Reload Sample Data": what
it fills in for each of the 11 species, what was wrong and is now fixed, and what an adversarial recheck
of 2026-12-12 changed.

## PART 2 — FOR AI / DEVELOPERS

The measurements behind that report, taken from `buildFullPredefinedSampleSnapshot()` and the app's own
`analyzeWorkspaceDataHealth()`, so a later run can re-check them instead of trusting the prose. The
sizes in the boot and precache table do not name the build they came from, so they are history:
re-measure with `verify:chunks` and name the direction and base before quoting one. The open
work is `docs/plans/workorder-sample-data-gaps.yaml`.

Audit of the built-in sample herd (`src/domain/sampleData.ts`) after the team widened it. Short on
purpose: what it covers, what was wrong, what was fixed, what waits on the owner.

## What it seeds

One bundle per predefined species, built when someone chooses **Reload Sample Data** (never on first
boot). Eleven species, every one with the same shape:

| Item | Count in the whole set | Notes |
| --- | --- | --- |
| Species | 11 | Every preset: Rabbit, Goat, Sheep, Swine, Cattle, Guinea Pig, Chinchilla, Ferret, Alpaca, Dog, Cat |
| Animals | 3,440 | 128 active (11–12 per species), 3,312 archived foundation ancestors |
| Breeds | 4 labels per species | The primary breed, a second breed, an `A × B` first cross and a `B × (A × B)` back-cross |
| Pedigree | 6 generations | 9 active animals per species have a full 126-slot 6-generation tree |
| Breedings | 33 | 3 per species: `Bred` (due in 2 days), `Born` (12 days ago), `Weaned` (95 days ago) |
| Litters | 22 | The `Born` litter has 5 live, 1 stillborn and 1 fostered kit, and no animal rows, so "add offspring" can be tried |
| Pens | 150 | Pen or cage record per animal, plus the pen sections |
| Tasks | 65 | Breeding cascade plus one overdue health check per species |
| Weigh-ins / care logs | 88 | Three dated weights on one junior per species, two on the other junior, one on the crossbred, and one adult weight each on the dam and the sire |
| Photos | 11 | One cover photo per species, on the retained junior female |
| Wool harvests | 1 | One 90-day clip on the Alpaca herd dam, prime and grade weighed apart |
| Shows | 22 | Two per species: one judged 21 days back (3 entered, 2 results with legs) and one entered 18 days out with no results yet |
| Feed | 0, or 22 when `feed` is on | Follows the module switch (soft decision `2026-12-12-sample-feed-follows-the-module-switch`) |
| Records the UI counts | 3,810, or 3,832 with `feed` on | Animals, photos, pens, breedings, tasks, logs, shows and wool, plus feed when it is seeded |

Covered features: breeding and its task cascade, born and weaned litters, fostering, kindling and birth
dates, growth and daily gain (three dated weights on one junior, two on the other), 6-generation
pedigrees, linebreeding and COI, crossbred and back-cross rows, animal photos and their cover flag,
wool harvests, show entry and results, legs and Grand Champion numbering, pens, chores and calendar
dates.

Not covered while their modules are off: journal, ledgers, CRM, mileage and judge records. That is
correct: those modules are hidden, so the set keeps no records there. Feed is the one module the set
follows: it seeds a batch and an allocation per species when `feed` is on and nothing when it is off,
and the purge clears both. Photos and wool are on animal records inside Herd, never inside a hidden
screen, so a hidden module is never the only home for one.

Two doors load the set. **Start with a sample herd** on Getting Started seeds the species you picked;
**Reload Sample Data** on the storage-recovery gate seeds all eleven. The two doors agree: Getting
Started stores **327 records for Rabbit**, and the all-species door stores the same 327 for Rabbit and
**3,810 in total**. The single-species door used to write no photo and no fleece at all while its own
preview counted them; that is fixed, and both doors now write the same bundle.

| Species | Animals | Records | Species | Animals | Records |
| --- | --- | --- | --- | --- | --- |
| Rabbit | 293 | 327 | Chinchilla | 293 | 325 |
| Goat | 293 | 326 | Ferret | 324 | 357 |
| Sheep | 324 | 358 | Alpaca | 324 | 358 |
| Swine / Pig | 324 | 358 | Dog | 324 | 359 |
| Cattle | 293 | 326 | Cat | 324 | 359 |
| Guinea Pig | 324 | 357 | | | |

## Validity: what passed

Checked with a throwaway script over the built snapshot, then with the app's own
`analyzeWorkspaceDataHealth`:

- the health check reports **healthy, 0 issues** on the seeded set;
- every sire and dam exists, is in the same species, was born before the child and has the right sex;
- no parent cycles, no duplicate animal id, no duplicate tattoo inside a species;
- every breeding has both parents, is bred before its due date, and no birth or weigh-in is in the
  future or before the birth it belongs to;
- every photo names an animal of its own species, is the single cover photo, and carries a raster data
  URL that the archive export can write;
- the one wool harvest is on an Alpaca born before the clip, with prime above grade;
- every litter milestone's `ageDays` matches its date, and milestones are in order;
- every show result names an animal that was entered, and every entry deadline is before its show;
- every feed allocation names a batch and a pen that exist;
- the Home screen's record count (3,810) matches `countAllSpeciesRecords`, and the Getting Started
  preview shows the same number for the species you pick (327 for Rabbit).

## What was wrong, and what was fixed

1. **Sixty-six animals sat in a pen that did not exist.** Six per species — the second-breed sire and
   dam, the crossbred pair and the linebred pair — carried a pen label (`Hutch R-09` … `-14`) with no
   pen record, because the pen list was built before those six were added and the lookup map they
   were read from was stale. Fixed in `src/domain/sampleData.ts` by reading the herd list. Pens went
   from 84 to 150.
2. **The all-species door seeded feed records into a hidden module.** Every species added a
   `FeedBatch` and a `FeedAllocation`, but `feed` is hidden, so 22 counted records had no screen in
   the open app — and the Getting Started door already dropped them. Fixed in
   `src/domain/sampleData.ts`: the aggregate no longer copies feed records out of the per-species
   bundle. The two doors now agree.
3. **The care-log form accepted a date before the animal was born.** Fixed in
   `src/components/herd/HerdCareJournal.tsx` with `min` set to the animal's birth date, so a weigh-in
   the growth chart could never place cannot be saved.
4. **No test guarded the pen link.** Added one to `src/domain/__tests__/sampleData.test.ts`: every
   animal with a pen label must have a pen record for its species.
5. **The back-cross male was labelled like a first cross.** His sire is pure second breed and his dam
   is the `A × B` cross, so he is ¾ B, yet his breed read `A × B`. Fixed in `src/domain/sampleData.ts`:
   his breed is now `B × (A × B)`, which is the usual way a back-cross is written.

## What this run closed (2026-12-12)

1. **Breed names.** The herd row reads `breed` then `variety`, so Chinchilla `Standard Chinchilla` +
   `Standard Gray` read "Standard Chinchilla Standard Gray" and Ferret `Domestic Ferret` + `Sable` read
   "Domestic Ferret Sable" against preset lists that held only `Standard Gray` and `Sable`. The owner
   was away; the soft choice of 2026-12-12 keeps both seeded names and adds them to the preset
   `exampleBreeds` lists, first, where a keeper will see them. `docs/decisions/decisions.json` carries
   the row, `2026-12-12-sample-breed-names-extend-the-presets`.
2. **The back-cross wore a first-cross label.** The crossbred male's sire is pure second breed and his
   dam is the `A × B` doe, so he is three-quarters B; he now reads `B × (A × B)` while his sister keeps
   `A × B`. The breed filter and the crossbred view therefore hold four labels, not three, and the
   test pins both strings instead of splitting any `×` label into two parts.
3. **Coverage.** One photo per species on the retained junior female (a 96×128 PNG data URL built into
   the source, so no binary ships and an archive export still finds a raster), one 90-day clip on the
   Alpaca dam, one fostered kit on the born litter, and two more dated weigh-ins on the junior male so
   two animals per species chart growth. The all-species door and the Getting Started door both carry
   them now; the count rose from 3,743 to 3,777 and Rabbit from 321 to 324 at that point, and a later
   run took it to 3,810 and Rabbit to 327 (see the recheck below).
4. **Health-check blind spots.** Three codes joined the report: `BREEDING_MISSING_PARENT`,
   `BREEDING_PARENT_ARCHIVED` (open pairings only, so a finished litter keeps its history) and
   `CARE_LOG_BEFORE_BIRTH`. All three warn without repairing and never delete a row; each has a fixture
   and a near miss that stays silent in `src/domain/__tests__/dataHealthCheck.test.ts`.

## Adversarial: what the app does with bad data

| Break | What happens |
| --- | --- |
| Delete a parent | The Diagnostics health check reports `DANGLING_PARENT_LINK` (3 hits); the pedigree shows an empty slot and COI reads 0. No crash. |
| Duplicate an ear tag | `DUPLICATE_SPECIES_TATTOO` fires; the animal editor says "is already used by …" before saving. |
| Litter with no sire | The Breeding form keeps **Log breeding** disabled until both parents are chosen; an imported row without a parent is reported as `BREEDING_MISSING_PARENT` and kept. |
| Weigh-in before birth | Was saved; now blocked by the date minimum. An imported row is reported as `CARE_LOG_BEFORE_BIRTH` and kept. |
| Culled animal in the breeding pool | The sire and dam pickers exclude archived and Retired animals. A cull *flag* alone stays in the pool by design (a breeder may still use an animal flagged for sale); an open pairing that still names an archived parent is reported as `BREEDING_PARENT_ARCHIVED`. |
| Female recorded as sire | The picker lists males only, so the form cannot do it. `PARENT_SEX_MISMATCH` reports a row that arrives by import. |

## The chunk split that made it land (2026-12-12)

The first attempt was 2 KiB over the boot ceiling, because `vite.config.ts` pinned `sampleData`,
`sampleDataPurge` and `dataHealthCheck` into the booted `domain-foundations` chunk. They now build as
their own `sample-tools` chunk and load only behind the `await import()` doors that already reach them
(Getting Started, Reload Sample Data, Diagnostics, the pre-restore inspector). The two static importers
of the analyzer became dynamic (`useStartupHydration`, `useDiagnosticsMaintenance`), and two screens
that imported the counters from `sampleData` now import them from `domain/models`. Measured before and
after on the tree the deploy builds:

| Measure | Before | After | Ceiling |
| --- | --- | --- | --- |
| Boot closure | 1272 KiB | **1227 KiB** | 1272 KiB |
| Precache | 144 entries / 4453 KiB | 145 entries / 4456 KiB | 154 / 4768 KiB |
| Chunks | 126 | 127 | 127 |

The extra precache entry is the new `sample-tools` chunk itself (+3 KiB), which is what the split
explains; no ceiling moved. Decision: `2026-12-12-sample-tools-chunk-not-a-budget-raise`.

## Adversarial recheck (2026-12-12)

A second pass read the set as a stranger would, against five tests: does anything say something false,
can every MVP screen show itself with the herd, do the two doors agree, does purge and does switching a
module off leave anything behind, and does an exported backup restore. Six defects fell out. Each was
seen in the browser before it was changed.

1. **Impossible breeding windows.** Every species shared one age ladder (dam 510 days, sire 540), which
   is fine for a rabbit and false for an alpaca: the 345-day-gestation dam was 70 days old when the
   weaned litter was conceived, and she calved at 3 months. The ladder is now built from each species'
   own first-breeding age and gestation (`firstBreedingDays` in the seed spec), so an Alpaca dam is
   3 years old at her due date, a Dexter heifer is bred at 14 months, and the 6-generation alpaca
   pedigree reaches back decades while the rabbit one spans a few years. Ancestors are spaced by the
   same viable generation, so no parent is younger than its child plus a pregnancy.
2. **One show was both entered and judged.** The only show per species was 18 days in the future and
   carried placements, awards and legs from a judge who had not seen the animals yet. It is now two
   shows: one judged 21 days back (results and legs, sire and crossbred doe) and one entered 18 days
   out with entries and no results. The judge is named after the sanctioning body, not ARBA for a
   dog show.
3. **The Getting Started door wrote no photo and no fleece.** `completeGettingStartedAction` passed
   `animalPhotos: []` and `woolHarvests: []` into the merge, while its own step-3 preview counted
   them: the recommended door promised 327 records and stored 326, and the retained junior's gallery
   read `Animal Photos (0)`. It now passes both (and gates feed on the module like the other doors),
   and `docs/agent/findings/SAMPLE_DATA_AUDIT.md` numbers match what is stored.
4. **A weight check was dated a week after its title.** "6-Week Weaning Weight" sat at 50 days old and
   "10-Week Growth Check" at 75. Both dates moved to 42 and 70 days so the title and the date agree.
5. **The feed note named the wrong pen.** The batch allocation pointed at the first pen in the list (a
   retired foundation animal's) and said "breeding stock hopper". It now targets the breeding dam's
   pen and names it.
6. **A litter claimed more animals than the herd held.** Six live, five weaned, two rows: true if the
   rest were sold, false as written. The note now says one was lost before weaning and three went to
   pet homes, so the count and the rows tell the same story.

Two gaps were closed as coverage, not as fixes: the breeding dam and sire carry an adult weigh-in each,
so their animal pages show a weight history instead of an empty journal, and every species profile
carries a short sample Memo Pad note, because the Memo Pad is an active screen that opened blank.

Guards added in `src/domain/__tests__/sampleData.test.ts` ("breeder-truth checks"): no mating before the
species' first-breeding age on any of the 33 breedings; judged results only on shows in the past and
entries only on shows to come; care-log week titles within three days of the date; feed allocations
inside the batch and aimed at a pen holding an active animal; a litter whose rows do not match its
count must say where the rest went. `src/hooks/__tests__/speciesDataActions.test.ts` now pins the
Getting Started door to the same bundle (photo, shows and record count) the other doors write.

Browser evidence on the tree this landed from, at 390 px and 1280 px with the console open: Shows
lists the judged show with two results and the entered show with three entries and no results; the
Alpaca dam's page reads `DOB Dec 3, 2023` next to a cria due in two days; the dam's page shows the new
adult weight log; the Memo Pad reads 225 characters; the Getting Started door stores 327 records for
Rabbit with `Animal Photos (1)`; the all-species door stores 3,810 across 11 species; no console error
and no horizontal overflow on the screens measured.

## What is settled, and what is left

Both open items were answered on 2026-12-12 as declared guesses the owner can reverse in one edit. They
are recorded in `docs/decisions/decisions.json`; the three-option work order they came from is closed and
deleted.

- **Legs without a show record stand: deliberate, not missing.** Archived foundation animals carry
  `legsCount` 1–4 and only the animals in the judged show have a result row. Those legs read as earned
  before the herd was recorded, which is exactly what they are, and the set does not invent past shows to
  justify them, because fabricated results in a pedigree app are worse than a gap. Decision
  `2026-12-12-sample-legs-predate-the-show-record`.
- **Hidden modules stay empty, and now say so.** A module the MVP cut parked has no sample rows when a
  keeper switches it on, by decision `2026-12-12-hidden-modules-stay-empty-with-a-note`; every empty state
  in those screens carries one plain line (`SampleDataModuleNote`) saying the module has no sample data and
  that the herd fills Herd, Breeding, Tasks and Shows only, so a blank screen never reads as a broken app.
  Seeding them instead would rebuild the screens the cut parked.

Still open, outside the set: nothing.

## Closed after the adversarial pass (2026-12-12)

- **The Tasks door now opens, and two causes were behind it.** First, the gate served `dist/` at `/`
  while this development copy builds for `/A3-5/`: every script and style URL was answered with
  `index.html`, the browser refused the module for its MIME type, and the page's prerendered buttons
  were there to find with nothing listening. The gate now serves the build under the base its own
  canonical link names (`resolveBuiltBase`). Second, and only visible once the app mounted with the
  five parked modules switched on, the pulse strip row squeezed the four metric tiles to 24 px wide
  (`Open Chores` measured `[39, 324, 24, 60]`), so the middle of the tile sat on the `Cages / Shows`
  tile and a pointer press there never reached Tasks — a real layout defect, not a gate artefact. The
  strip now keeps a 20 rem floor at `lg` and the row wraps instead of squeezing (352 px strip, tiles
  127 px wide), the door press lands on its own label, and the app opens Tasks. Nothing changed in the
  Tasks screen or in its sample rows; `tasks` is now measured on all three widths in both builds.
- **The backup a keeper downloads comes back.** Seen in the running app, not in a test: seeded the
  11-species herd (3,810 records · 3,440 animals), downloaded `Complete Archive (.ZIP)`
  (246,329 bytes, `pedigree-archive-2026-12-12-031122.zip`), cleared the workspace to an empty one,
  restored that file through `Restore / Replace (.JSON / .ZIP)`. The pre-restore inspector read
  3,440 animals, 11 photos, 33 breedings, 65 chores and 0 integrity findings. After the restore the
  Rabbit hub read 293 animals (11 active), 2 kindlings, 5 chores, 13 cages and 1 show, Shows listed both
  strings with the same dates (Nov 21, 2026 judged, Dec 30, 2026 entered) and results, Ruby Rose kept
  `DOB Sep 8, 2026` with her weight logs including `6-Week Weaning Weight · Oct 20, 2026` and
  `Animal Photos (1)`, and Settings → Remove sample data still listed the same per-species sample counts
  (Rabbit 327, Goat 326, Sheep 358), so the sample marker survives the round trip too.

Soft choices that can be reversed in one edit each:
`2026-12-12-sample-feed-follows-the-module-switch` (feed rows follow the module) and
`2026-12-12-sample-breed-names-extend-the-presets` (both breed names stay and the presets widen).
