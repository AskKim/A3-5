SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — species age bounds warning, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** `SPECIES-AGE-BOUNDS-1`, from Bea 2026-12-19 01:31 CST (Kim's 20:05 note): add a non-blocking per-species maximum plausible age warning.
**Chat / branch:** Freebuff chat, branch `freebuff/61d61a3395ed8dab67342250`.
**Base:** fresh `origin/main` at `47b1bf3a1` when fetched on 2026-12-19; `origin/main` advanced to `7d317bd02` while working, so that tip was merged into this branch and all final checks ran on the merged tree. Work only in `AskKim/A3-5`; land through the Merge Train.

## PART 1 — FOR HUMANS

Kim could make an active rabbit born in 2001. The app now has one generous per-species maximum plausible age table in the domain layer, and a plain warning in the Add/Edit animal editor footer beside Save and on the animal record under Birth Date. The warning never blocks a save: imports, data repair and typos still save. A 31-year-old pony and a 10-to-12-year-old rabbit get no warning.

### Behaviour

- **Warning sentence, age over the species bound:**
  `This animal would be older than the species maximum age (19 years). Check the birth date or the species. It is Active.`
  The last sentence appears only for an animal that is marked Active and not archived.
- **Warning sentence, future birth date (negative age):**
  `This birth date implies a negative age. Check the birth date or the species.` (plus ` It is Active.` for an active animal).
- **Not a hard block:** the old editor refusal for a future birth date was removed so the warning is the only response and Save still goes through. The pure `futureBirthDateMessage` helper remains exported for its existing unit test only.
- **Where it shows:** `AnimalEditorModal.tsx` footer (`data-dialog-footer`, above Cancel/Save, `role="status"`, terracotta text) on Add and Edit for every species; `AnimalProfileView.tsx` identity block directly under the birth-date line on the animal record.
- **Shared paths checked:** Add and Edit both use `AnimalEditorModal`; Herd, Herd overlays and Pedigree link-parent use the same component. Bench Quick Add is a separate form with its own Birth Date field and is not the animal editor; it was not changed.

### Species table and sources

`src/domain/models/speciesAgeBounds.ts` holds the one table (`SPECIES_AGE_BOUNDS`, keys are lowercase letters only: `Guinea Pig` -> `guineapig`, `Swine / Pig` -> `swinepig`, `Water Buffalo` -> `waterbuffalo`; `Poultry` maps to 25 and `Pony` to 65). Each bound sits above the oldest documented or maximum recorded age, leaving room for unrecorded long-lived animals. An unlisted custom species gets no age-bound warning; a future date still warns because a negative age is impossible for every species.

| Species (table key) | Bound years | Source for the number |
| --- | ---: | --- |
| Rabbit (`rabbit`) | 19 | Guinness World Records, oldest living rabbit Herbie at 16 years; oldest ever about 18y 10m — https://www.guinnessworldrecords.com/world-records/oldest-living-rabbit |
| Goat (`goat`) | 25 | Guinness World Records, McGinty 22y 5m — https://www.guinnessworldrecords.com/world-records/oldest-goat-ever |
| Sheep (`sheep`) | 30 | Guinness World Records, oldest sheep 28y 51w — https://www.guinnessworldrecords.com/world-records/70761-oldest-sheep-ever |
| Cattle (`cattle`) | 50 | Guinness World Records, Big Bertha 48y 9m — https://www.guinnessworldrecords.com/world-records/70843-oldest-cow-ever |
| Swine / Pig (`swinepig`, `pig`) | 25 | Guinness World Records, Baby Jane 23y 221d — https://www.guinnessworldrecords.com/world-records/oldest-pig-ever |
| Guinea Pig (`guineapig`) | 16 | Guinness World Records, Snowball 14y 10.5m — https://www.guinnessworldrecords.com/world-records/70891-oldest-guinea-pig-ever |
| Chinchilla (`chinchilla`) | 25 | AnAge captive maximum 17.2 years; unconfirmed anecdotes up to 22 — https://genomics.senescence.info/species/entry.php?species=Chinchilla_lanigera |
| Ferret (`ferret`) | 15 | Oxbow Animal Health, oldest ferret on record 14 years — https://oxbowanimalhealth.com/blog/ferret-life-stages |
| Alpaca (`alpaca`) | 30 | Guinness World Records, oldest alpaca in captivity 27y 267d — https://www.guinnessworldrecords.com/world-records/779938-oldest-alpaca-in-captivity-ever |
| Llama (`llama`) | 35 | AnAge, Lama glama maximum 28.9 years — https://www.genomics.senescence.info/species/entry.php?species=Lama_glama |
| Dog (`dog`) | 35 | Guinness World Records, Bluey 29y 5m; Bobi's 31-year title withdrawn after the 2024 review — https://www.guinnessworldrecords.com/world-records/oldest-dog-ever and https://www.guinnessworldrecords.com/news/2024/2/guinness-world-records-concludes-oldest-dog-ever-review-launched-after-bobis-dea-765022 |
| Horse / Pony (`horse`, `pony`) | 65 | Guinness World Records, Old Billy 62 — https://www.guinnessworldrecords.com/world-records/70449-oldest-horse-ever |
| Donkey (`donkey`) | 55 | AnAge, Equus asinus maximum 47 years — https://genomics.senescence.info/species/entry.php?species=Equus_asinus |
| Chicken / Poultry (`chicken`, `poultry`) | 25 | Guinness World Records, Muffy 23y 152d — https://www.guinnessworldrecords.com/world-records/739669-oldest-chicken-ever |
| Duck (`duck`) | 50 | Guinness World Records, oldest domestic ducks 49th birthday — https://www.guinnessworldrecords.com/world-records/106456-oldest-domestic-ducks |
| Goose (`goose`) | 55 | Guinness World Records, gander George 49y 8m — https://www.guinnessworldrecords.com/world-records/358883-oldest-goose |
| Turkey (`turkey`) | 20 | National Wild Turkey Federation, oldest documented wild bird at least 15 years; AnAge 13 — https://www.nwtf.org/content-hub/how-long-do-wild-turkeys-live |
| Quail (`quail`) | 20 | AnAge, Coturnix coturnix maximum 14.6 years — https://genomics.senescence.info/species/entry.php?species=Coturnix_coturnix |
| Yak (`yak`) | 32 | AnAge, Bos grunniens maximum 26.3 years — https://genomics.senescence.info/species/entry.php?species=Bos_grunniens |
| Bison (`bison`) | 40 | AnAge, Bison bison maximum 33.5 years — https://genomics.senescence.info/species/entry.php?species=Bison_bison |
| Water Buffalo (`waterbuffalo`) | 45 | Guinness World Records, oldest water buffalo about 37 years — https://www.guinnessworldrecords.com/world-records/77005-oldest-water-buffalo |
| Deer (`deer`) | 30 | AnAge, Odocoileus virginianus maximum 23 years — https://genomics.senescence.info/species/entry.php?species=Odocoileus_virginianus |
| Elk (`elk`) | 40 | Matson's Laboratory, tooth-aged wild elk 32 years (AnAge red deer 31.5) — https://matsonslab.com/age-your-game/oldest-animals |
| Camel (`camel`) | 45 | AnAge, Camelus bactrianus maximum 35.4 years — https://genomics.senescence.info/species/entry.php?species=Camelus_bactrianus |
| Cat (`cat`) | 40 | Guinness World Records, Creme Puff 38y 3d — https://www.guinnessworldrecords.com/world-records/oldest-cat-ever |
| Hedgehog (`hedgehog`) | 20 | University of Oxford, oldest scientifically confirmed European hedgehog 16 years — https://www.biology.ox.ac.uk/article/worlds-oldest-european-hedgehog-found-in-citizen-science-project |
| Emu (`emu`) | 25 | AnAge, Dromaius novaehollandiae maximum 16.6 years — https://genomics.senescence.info/species/entry.php?species=Dromaius_novaehollandiae |

### Red-first tests

New `src/domain/__tests__/speciesAgeBounds.test.ts` failed on old `47b1bf3a1` because the module did not exist (file-level failure in the node-shared suite). New `src/components/__tests__/speciesAgeBounds.render.test.tsx` failed on old code with:
- `warns beside Save for Add Rabbit born in 2001, and saving still goes through`
- `warns for Edit Rabbit born in 2001 and clears when the date is fixed`

The 31-year-old pony test (`does not warn for a 31-year-old pony`) passed on old code because no warning existed yet, and stays as the regression guard. Updated `animalEditorModalRefusals.render.test.tsx` failed on old code with:
- `edits the birth date parts, chooses a date and warns on a future birth date without blocking save`

The domain suite covers the bound edge (19-year-old rabbit passes, 19 years + 1 day warns), negative age, clearing, Active-only mention, all presets and common non-mammal species.

### Browser look (dev server, 390 × 844 and 1280 × 900)

- Add Rabbit, birth date `01/01/2001`: warning visible in the footer directly above Cancel and Save Rabbit (at 390 × 844 warning `top 334 / bottom 366`, save `top 743 / bottom 785`), `footerContainsSave` true, page horizontal overflow 0.
- Edited sample rabbit `Cinnamon Hollow Ember` (NZR-104) to `01/01/2001` and pressed Save Rabbit: the save went through (toast `Cinnamon Hollow Ember (NZR-104) saved.`), the animal record showed `Birth Date Jan 1, 2001` followed by the warning (Rabbit bound 19 years, check the birth date or the species, `It is Active.`); warning at 390 × 844 `top 334 / bottom 382`, horizontal overflow 0; screenshot `species-age-bounds-1-2026-12-19/390-profile-age-warning.png` (the same warning shows in Add/Edit editor at `species-age-bounds-1-2026-12-19/390-editor-age-warning.png`).
- Edit Rabbit at 1280 × 900: warning in the footer left of Cancel/Save (`top 355 / bottom 371`), page overflow 0; screenshot `species-age-bounds-1-2026-12-19/1280-editor-age-warning.png`.
- Console: no app page errors observed during the walk (only dev-preview proxy HMR WebSocket handshake errors).

### Checks

- Focused new/changed tests: 4 files / 87 passed (new domain and render files plus `animalEditorModalRefusals.render.test.tsx` and `animalProfileView.render.test.tsx`).
- Broader editor/profile batch: 9 files, 7 passed / 2 failed with 12 pre-existing failures on base `47b1bf3a1` in `animalEditorModal.render.test.tsx` and `animalEditor.deep.render.test.tsx` (blank-breed-guide baseline; all 12 failures were in those two files). Those two files now pass 52 tests after the red-main fix `97a05b94d` (merged `1860d96b5`).
- `npx tsc --noEmit`: PASS (exit 0).
- `npm run knowledge:write`: PASS, regenerated `KNOWLEDGE_BASE.md`.
- `npm run build`: PASS (on merged tip; keeper precache 127 entries / 4586.23 KiB); `npm run verify:chunks`: PASS (107 chunks, 628 static edges, 0 cycles).
- `npm run verify:bundle-budget`: PASS in both directions on merged tip. Dev preview 114 chunks, 674 static edges (at the 674 edge budget), largest code chunk 372 KiB, precache 134 entries / 4955 KiB (measured 5,073,881 B, 39 B under the unchanged ceiling), boot 25 chunks / 1216 KiB; keeper 107 chunks, 628 static edges, largest code chunk 371 KiB, precache 127 entries / 4589 KiB, boot 25 chunks / 1213 KiB. No budget, ceiling or gate file changed.
- Docs: `npm run audit:docs -- --check` PASS (4,964 files scanned, 72 READMEs, 0 findings); `npm run verify:readmes` PASS; `npm run verify:wire` PASS (7 author files, 643 entries); `npm run verify:wire-index` PASS.
- `npm run verify:gates`: PASS — every gate in this half is green (the coverage floor is not run by that command; the Merge Train / `npm run verify` runs it next).

### Files changed

- New domain table/helper: `src/domain/models/speciesAgeBounds.ts`; re-exported from `src/domain/models.ts`.
- UI: `src/components/AnimalEditorModal.tsx` (warning in footer, old future-date hard block removed), `src/components/herd/AnimalProfileView.tsx` (warning under Birth Date).
- Tests: new `src/domain/__tests__/speciesAgeBounds.test.ts`, new `src/components/__tests__/speciesAgeBounds.render.test.tsx`, updated `src/components/__tests__/animalEditorModalRefusals.render.test.tsx` and `src/components/__tests__/animalProfileView.render.test.tsx`.
- Docs: this page, its screenshot folder `docs/agent/state/species-age-bounds-1-2026-12-19/`, rows in `docs/README.md`, `docs/agent/README.md` and `src/domain/README.md`, wire entry in `docs/agent/team/wire/chats.md` (index rebuilt), `KNOWLEDGE_BASE.md` regenerated, and generated `EXTRACTION_INVENTORY.md`, `MODULES.md` and `docs/agent/rules/AGENT_READING_MAP.md` updated by `b68a1014b`.

### Housekeeping

- Removed temporary base worktree `/tmp/fb61-base` and its symlink; removed scratch logs and preview PID files under `/tmp`; stopped the dev server. Kept this chat branch, committed code/tests/docs/state page/wire entry and three screenshots as evidence. No kept file, live repo, other chat worktree/branch, budget, ceiling, gate, `release.yml` or master prompt was touched.

## PART 2 — FOR AI / DEVELOPERS

- **Domain API (`src/domain/models/speciesAgeBounds.ts`):** `SPECIES_AGE_BOUNDS: Readonly<Record<string, number>>`, `speciesMaxAgeYears(speciesName): number | null` (lowercase, strip non-letters, lookup or null), `speciesAgeWarning(birthDateIso, speciesName, status?, todayIso: string = new Date().toISOString().slice(0, 10)): string | null`. The default is the compact UTC-day slice; both views pass the local day via `todayDateIso()`. The regex `/^\d{4}-\d{2}-\d{2}$/` checks `birthDateIso` only; both dates are parsed as UTC midnight. Future date returns the negative-age warning before the table lookup; otherwise the cutoff is today minus `max` years via `setUTCFullYear`, and the warning appears only when `born < cutoff` (so exactly the bound passes). `status === 'Active'` adds ` It is Active.`
- **Editor:** `const ageWarning = speciesAgeWarning(birthDateIso, speciesProfile.name, archived ? undefined : status, todayDateIso())` is computed each render in `AnimalEditorModal.tsx` and rendered only in the footer as `<p role="status" className="mb-3 text-xs text-[var(--workspace-terracotta)]">`. The old `futureBirthDateMessage` call, birth-field error state/markup and early return were removed from the editor, so Save proceeds for both over-bound and future dates. `futureBirthDateMessage` stays in `animalEditorGuards.ts` for its unit test.
- **Record:** `AnimalProfileView.tsx` computes `ageWarning` once with `isAnimalArchived(activeAnimal) ? undefined : activeAnimal.status` and renders the same sentence under the birth-date line.
- **Budget:** the dev-preview precache had 953 B slack and 673 of 674 static edges used on base `47b1bf3a1`; removing the old future-date error state/markup offset most of the size, and not importing `helpers.ts` from `speciesAgeBounds.ts` avoids a second module edge (the barrel export adds one edge, landing on the 674 budget). After merging `origin/main` `7d317bd02` the tree was 128 B over the 4,955 KiB precache ceiling, so the warning copy was kept short (no species name in the sentence; `It is Active.`; compact UTC-day fallback `new Date().toISOString().slice(0, 10)` plus `todayDateIso()` passed from both views). Final measured precache is 5,073,881 B (39 B under the unchanged ceiling); no budget, ceiling or gate file changed.
- **Red-first evidence:** old `47b1bf3a1` run on the new/edited tests produced the three failing test names above; fixed run on the merged tree 4 files / 87 tests passed and `npx tsc --noEmit` exited 0.
- **Landing:** through the Merge Train; the merge commit and main tip are reported in the chat reply.
