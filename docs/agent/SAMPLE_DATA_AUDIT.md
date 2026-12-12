# Sample Data Audit — 2026-12-12

## PART 1 — FOR HUMANS

A short report on the built-in sample herd the app loads when someone chooses "Reload Sample Data": what
it fills in for each of the 11 species, the five things that were wrong and are now fixed, and the one
gap still waiting on the owner.

## PART 2 — FOR AI / DEVELOPERS

The measurements behind that report, taken from `buildFullPredefinedSampleSnapshot()` and the app's own
`analyzeWorkspaceDataHealth()`, so a later run can re-check them instead of trusting the prose. The open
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
| Weigh-ins / care logs | 66 | Three dated weights on one junior per species, two on the other junior, one on the crossbred |
| Photos | 11 | One cover photo per species, on the retained junior female |
| Wool harvests | 1 | One 90-day clip on the Alpaca herd dam, prime and grade weighed apart |
| Shows | 11 | One per species, 18 days out, 3 entered, 2 results with legs |
| Feed | 0, or 22 when `feed` is on | Follows the module switch (soft decision `2026-12-12-sample-feed-follows-the-module-switch`) |
| Records the UI counts | 3,777, or 3,799 with `feed` on | Animals, photos, pens, breedings, tasks, logs, shows and wool, plus feed when it is seeded |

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
**Reload Sample Data** on the storage-recovery gate seeds all eleven. The two doors agree: the
single-species door reports 324 records for Rabbit, and the all-species door reports the same 324 for
Rabbit and 3,777 in total.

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
- the Home screen's record count (3,777) matches `countAllSpeciesRecords`, and the Getting Started
  preview shows the same number for the species you pick (324 for Rabbit).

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
   them now; the count rose from 3,743 to 3,777 and Rabbit from 321 to 324.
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

## What is left

Nothing on the sample set itself. Two soft choices can be reversed in one edit each:
`2026-12-12-sample-feed-follows-the-module-switch` (feed rows follow the module) and
`2026-12-12-sample-breed-names-extend-the-presets` (both breed names stay and the presets widen).
