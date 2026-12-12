# Sample Data Audit — 2026-12-12

## PART 1 — FOR HUMANS

A short report on the built-in sample herd the app loads when someone chooses "Reload Sample Data": what
it fills in for each of the 11 species, the five things that were wrong and are now fixed, and the four
gaps still waiting on a decision.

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
| Breeds | 3 groups per species | The primary breed, a second breed, and one `A × B` cross |
| Pedigree | 6 generations | 9 active animals per species have a full 126-slot 6-generation tree |
| Breedings | 33 | 3 per species: `Bred` (due in 2 days), `Born` (12 days ago), `Weaned` (95 days ago) |
| Litters | 22 | The `Born` litter has 5 live and 1 stillborn kit and no animal rows, so "add offspring" can be tried |
| Pens | 150 | Pen or cage record per animal, plus the pen sections |
| Tasks | 65 | Breeding cascade plus one overdue health check per species |
| Weigh-ins / care logs | 44 | Three dated weights on one junior per species, one on the crossbred |
| Shows | 11 | One per species, 18 days out, 3 entered, 2 results with legs |
| Feed | 0 | Deliberately not seeded: `feed` is a hidden module (see fix 2) |
| Records the UI counts | 3,743 | Animals, pens, breedings, tasks, logs and shows together |

Covered features: breeding and its task cascade, born and weaned litters, kindling and birth dates,
growth and daily gain (three dated weights), 6-generation pedigrees, linebreeding and COI, crossbred
rows, show entry and results, legs and Grand Champion numbering, pens, chores and calendar dates.

Not covered: animal photos (zero), wool harvests (zero, even with Alpaca seeded), fostering
(`fosteredCount` is always 0), feed (see below), journal, ledgers, CRM, mileage and judge records. The
last group is correct: those modules are hidden, so the set keeps no records there.

Two doors load the set. **Start with a sample herd** on Getting Started seeds the species you picked;
**Reload Sample Data** on the storage-recovery gate seeds all eleven. After fix 2 they agree: the
single-species door always reported 321 records for Rabbit, and the all-species door now reports the
same 321 for Rabbit and 3,743 in total.

## Validity: what passed

Checked with a throwaway script over the built snapshot, then with the app's own
`analyzeWorkspaceDataHealth`:

- the health check reports **healthy, 0 issues** on the seeded set;
- every sire and dam exists, is in the same species, was born before the child and has the right sex;
- no parent cycles, no duplicate animal id, no duplicate tattoo inside a species;
- every breeding has both parents, is bred before its due date, and no birth or weigh-in is in the
  future or before the birth it belongs to;
- every litter milestone's `ageDays` matches its date, and milestones are in order;
- every show result names an animal that was entered, and every entry deadline is before its show;
- every feed allocation names a batch and a pen that exist;
- the Home screen's record count (3,743) matches `countAllSpeciesRecords`, and the Getting Started
  preview shows the same number for the species you pick (321 for Rabbit).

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
   bundle. The two doors now agree and the count fell from 3,765 to 3,743.
3. **The care-log form accepted a date before the animal was born.** Fixed in
   `src/components/herd/HerdCareJournal.tsx` with `min` set to the animal's birth date, so a weigh-in
   the growth chart could never place cannot be saved.
4. **No test guarded the pen link.** Added one to `src/domain/__tests__/sampleData.test.ts`: every
   animal with a pen label must have a pen record for its species.
5. **The back-cross male was labelled like a first cross.** His sire is pure second breed and his dam
   is the `A × B` cross, so he is ¾ B, yet his breed read `A × B`. Fixed in `src/domain/sampleData.ts`:
   his breed is now `B × (A × B)`, which is the usual way a back-cross is written.

## Adversarial: what the app does with bad data

| Break | What happens |
| --- | --- |
| Delete a parent | The Diagnostics health check reports `DANGLING_PARENT_LINK` (3 hits); the pedigree shows an empty slot and COI reads 0. No crash. |
| Duplicate an ear tag | `DUPLICATE_SPECIES_TATTOO` fires; the animal editor says "is already used by …" before saving. |
| Litter with no sire | The Breeding form keeps **Log breeding** disabled until both parents are chosen. The health check says nothing about a stray breeding row. |
| Weigh-in before birth | Was saved; now blocked by the date minimum. A row that arrives by import is still not flagged. |
| Culled animal in the breeding pool | The sire and dam pickers exclude archived and Retired animals. A cull *flag* alone stays in the pool by design (a breeder may still use an animal flagged for sale). |
| Female recorded as sire | The picker lists males only, so the form cannot do it. The health check has no breeding-level check for it. |

## What is left

Written up in `docs/plans/workorder-sample-data-gaps.yaml` (4 rows), because each needs a decision:

1. Feed records are gone until someone decides how sample data should follow a module switch. The
   builder still produces them, so turning `feed` on can restore them in one line.
2. Two stored breed names are not in the app's preset lists: Chinchilla `Standard Chinchilla` (preset
   breed: `Standard Gray`) and Ferret `Domestic Ferret` (preset breed: `Sable`). The owner's deputy
   chose on 2026-12-12, with the owner away, to keep both names and widen the presets instead; the
   decision is `2026-12-12-sample-breed-names-extend-the-presets`, marked soft so the owner can flip
   it in one edit. The herd row shows `breed` then `variety`, so the pair also read "Standard
   Chinchilla Standard Gray" and "Domestic Ferret Sable". Rabbit `New Zealand` is fine: with the `Red`
   variety it reads "New Zealand Red", the preset's own breed name.
3. No photos, no wool harvest, no fostering, and only one animal per species has enough weigh-ins to
   chart growth.
4. The health check cannot see a breeding with no sire, an imported care log dated before birth, or a
   breeding whose parent was archived.
