SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Health Reference species walk — 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Job:** one keeper walk of the Health Reference panel (`src/components/HealthReferencePanel.tsx`, with `src/domain/healthReference.ts` behind it) on the built app. Docs and screenshots only. No source, test, rule, gate, prompt, scorecard, deploy file or budget changed.
**Base:** branch `ac46a1d01`; built with `npm run build:audit` (`dist/build.json`: `entry assets/index-BjthYr8J.js`, `commit ac46a1d0`, `builtAt 2026-12-20T08:28:28.777Z`, `dev false`). Fresh `origin/main` was `3cf9fbd9f` when I fetched before landing.
**Build note:** `healthReference` is `HIDDEN` in the keeper build. The audit build emits its code but still compiles the hidden status at run time. I turned it on in the browser only through the existing sandbox override `localStorage["pedigree.dev.moduleStatusOverrides.v1"] = {"healthReference":"active"}` (Admin is hidden in this build, so there was no Admin screen path to press). No file was edited.

## PART 1 — FOR HUMANS

I loaded the sample herd for all 11 species the Getting Started screen offers (`3,440 demo animals · 3,810 demo records across 11 species`), then opened **Health Wikis & Vet PDFs** on the species hub for each species at 390 × 844 with touch emulation and at 1280 × 900. The picker offered: Rabbit, Goat, Sheep, Swine / Pig, Cattle, Guinea Pig, Chinchilla, Ferret, Alpaca, Dog, Cat. **Horse is not offered.** The picker has no Horse choice, so I could not walk it.

### Same words?

The question: does the panel show a manual or reference for the species I picked, not for a different species?

| Species picked | Panel heading | First species-matched manual or reference | Same species? | Mark |
| --- | --- | --- | --- | --- |
| Rabbit | `Rabbit Health Library` | `Merck Veterinary Manual: Diseases of Rabbits` (tag `Rabbit`) | Yes | PASS |
| Goat | `Goat Health Library` | `Merck Veterinary Manual: Goat Health & Herd Management` (tag `Goat`); also `FAMACHA & Integrated Parasite Control Wiki` (tags `Goat, Sheep, Alpaca`) | Yes | PASS |
| Sheep | `Sheep Health Library` | `Merck Veterinary Manual: Sheep Reproduction & Health` (tag `Sheep`); also `FAMACHA & Integrated Parasite Control Wiki` (tags `Goat, Sheep, Alpaca`) | Yes | PASS |
| Swine / Pig | `Swine / Pig Health Library` | `Merck Veterinary Manual: Swine Management & Biosecurity` (tag `Swine / Pig`) | Yes | PASS |
| Cattle | `Cattle Health Library` | `Merck Veterinary Manual: Cattle Health & Herd Care` (tag `Cattle`) **and** `Veterinary Partner: Feline Health Library` (tag `Cat`) | No — a Cat manual is in `Cattle & General (4)` | **WRONG** |
| Horse | Not offered in the species picker | — | Not selectable | N/A — not offered |
| Guinea Pig | `Guinea Pig Health Library` | `Merck Veterinary Manual: Swine Management & Biosecurity` (tag `Swine / Pig`) **and** `Merck Veterinary Manual: Guinea Pig Care & Vitamin C` (tag `Guinea Pig`) | No — a Swine / Pig manual comes first | **WRONG** |
| Chinchilla | `Chinchilla Health Library` | `Merck Veterinary Manual: Chinchilla Health & Fur Care` (tag `Chinchilla`) | Yes | PASS |
| Ferret | `Ferret Health Library` | `Merck Veterinary Manual: Ferret Medicine & Screening` (tag `Ferret`) | Yes | PASS |
| Alpaca | `Alpaca Health Library` | `Merck Veterinary Manual: Llama & Alpaca Health` (tag `Alpaca`); also `FAMACHA & Integrated Parasite Control Wiki` (tags `Goat, Sheep, Alpaca`) | Yes | PASS |
| Dog | `Dog Health Library` | `Veterinary Partner: Canine Health Library` (tag `Dog`) | Yes | PASS |
| Cat | `Cat Health Library` | `Merck Veterinary Manual: Cattle Health & Herd Care` (tag `Cattle`) comes first; `Veterinary Partner: Feline Health Library` (tag `Cat`) comes second | No — a Cattle manual is in `Cat & General (4)` | **WRONG** |

**What I actually saw for the cat:** the panel heading said `Cat Health Library` and the scope button said `Cat & General (4)`, but the first card was `Merck Veterinary Manual: Cattle Health & Herd Care`, tagged `Cattle`, with the summary `Calf scours, respiratory disease triage, mastitis prevention, and calving protocols.` The correct `Veterinary Partner: Feline Health Library` was the second card. The same two cards appeared in the reverse order on Cattle: `Veterinary Partner: Feline Health Library`, tagged `Cat`, sat second in `Cattle & General (4)`.

### Each species

| Species picker value | Heading shown | First species card | Cards shown in the species & General scope | 390 screenshot | 1280 screenshot |
| --- | --- | --- | --- | --- | --- |
| `Rabbit` | `Rabbit Health Library` | `Merck Veterinary Manual: Diseases of Rabbits` | 4: Rabbit encyclopedia, RHDV2 biosecurity, general Merck index, general USDA biosecurity | [390-rabbit.png](../state/health-reference-walk-2026-12-20/390-rabbit.png) | [1280-rabbit.png](../state/health-reference-walk-2026-12-20/1280-rabbit.png) |
| `Goat` | `Goat Health Library` | `Merck Veterinary Manual: Goat Health & Herd Management` | 5: Goat Merck, Penn State goat, FAMACHA, general Merck index, general USDA biosecurity | [390-goat.png](../state/health-reference-walk-2026-12-20/390-goat.png) | [1280-goat.png](../state/health-reference-walk-2026-12-20/1280-goat.png) |
| `Sheep` | `Sheep Health Library` | `Merck Veterinary Manual: Sheep Reproduction & Health` | 4: Sheep Merck, FAMACHA, general Merck index, general USDA biosecurity | [390-sheep.png](../state/health-reference-walk-2026-12-20/390-sheep.png) | [1280-sheep.png](../state/health-reference-walk-2026-12-20/1280-sheep.png) |
| `Swine / Pig` | `Swine / Pig Health Library` | `Merck Veterinary Manual: Swine Management & Biosecurity` | 3: Swine Merck, general Merck index, general USDA biosecurity | [390-swine-pig.png](../state/health-reference-walk-2026-12-20/390-swine-pig.png) | [1280-swine-pig.png](../state/health-reference-walk-2026-12-20/1280-swine-pig.png) |
| `Cattle` | `Cattle Health Library` | `Merck Veterinary Manual: Cattle Health & Herd Care`, then `Veterinary Partner: Feline Health Library` | 4: Cattle Merck, **Cat VIN**, general Merck index, general USDA biosecurity | [390-cattle.png](../state/health-reference-walk-2026-12-20/390-cattle.png) | [1280-cattle.png](../state/health-reference-walk-2026-12-20/1280-cattle.png) |
| `Horse` | Not selectable — absent from the species picker | — | — | — | — |
| `Guinea Pig` | `Guinea Pig Health Library` | `Merck Veterinary Manual: Swine Management & Biosecurity`, then `Merck Veterinary Manual: Guinea Pig Care & Vitamin C` | 4: **Swine / Pig Merck**, Guinea Pig Merck, general Merck index, general USDA biosecurity | [390-guinea-pig.png](../state/health-reference-walk-2026-12-20/390-guinea-pig.png) | [1280-guinea-pig.png](../state/health-reference-walk-2026-12-20/1280-guinea-pig.png) |
| `Chinchilla` | `Chinchilla Health Library` | `Merck Veterinary Manual: Chinchilla Health & Fur Care` | 3: Chinchilla Merck, general Merck index, general USDA biosecurity | [390-chinchilla.png](../state/health-reference-walk-2026-12-20/390-chinchilla.png) | [1280-chinchilla.png](../state/health-reference-walk-2026-12-20/1280-chinchilla.png) |
| `Ferret` | `Ferret Health Library` | `Merck Veterinary Manual: Ferret Medicine & Screening` | 3: Ferret Merck, general Merck index, general USDA biosecurity | [390-ferret.png](../state/health-reference-walk-2026-12-20/390-ferret.png) | [1280-ferret.png](../state/health-reference-walk-2026-12-20/1280-ferret.png) |
| `Alpaca` | `Alpaca Health Library` | `Merck Veterinary Manual: Llama & Alpaca Health` | 4: Llama & Alpaca Merck, FAMACHA, general Merck index, general USDA biosecurity | [390-alpaca.png](../state/health-reference-walk-2026-12-20/390-alpaca.png) | [1280-alpaca.png](../state/health-reference-walk-2026-12-20/1280-alpaca.png) |
| `Dog` | `Dog Health Library` | `Veterinary Partner: Canine Health Library` | 3: Dog VIN, general Merck index, general USDA biosecurity | [390-dog.png](../state/health-reference-walk-2026-12-20/390-dog.png) | [1280-dog.png](../state/health-reference-walk-2026-12-20/1280-dog.png) |
| `Cat` | `Cat Health Library` | `Merck Veterinary Manual: Cattle Health & Herd Care`, then `Veterinary Partner: Feline Health Library` | 4: **Cattle Merck**, Cat VIN, general Merck index, general USDA biosecurity | [390-cat.png](../state/health-reference-walk-2026-12-20/390-cat.png) | [1280-cat.png](../state/health-reference-walk-2026-12-20/1280-cat.png) |

The same cards, order and counts appeared at 390 and at 1280 for every species. The panel text, the scope counts and the `Open Guide` buttons were the same at both widths.

### What a keeper would expect

A species panel should show that species' manual. `Cat & General (4)` should not put a cattle manual first. `Cattle & General (4)` should not put a cat manual in the list. `Guinea Pig & General (4)` should not put a pig manual in the list. A keeper who opens the Cat health library and presses the first `Open Guide` reads `Calf scours, respiratory disease triage, mastitis prevention, and calving protocols.` for a cat.

### What passes

- The panel opens and closes at both widths and uses the species name in its heading, paragraph, modal title and scope button for every species that was offered.
- Rabbit, Goat, Sheep, Swine / Pig, Chinchilla, Ferret, Alpaca and Dog each show at least one correct species manual and no manual for a different species.
- The two general references (`Merck Veterinary Manual: Full Livestock & Pet Index` and `USDA Livestock Disease Prevention & Biosecurity`) appear on every species, as designed.
- `All Species (16)` is offered on every panel. The 16 count matches the 16 curated entries.
- `Goat`, `Sheep` and `Alpaca` all show the shared `FAMACHA & Integrated Parasite Control Wiki`; its tag list `Goat, Sheep, Alpaca` names all three.

### What this walk could not check

- **Horse.** It is not in the species picker and not in the 11 Getting Started choices, so it cannot be walked in this build.
- **A real phone or a screen reader.** 390 × 844 was Chromium with touch emulation; the browser ran headless.
- **Module visibility in the keeper build.** `healthReference` is hidden in the keeper build; the panel was reached on the audit build with the browser-local sandbox override named above. I did not change any module switch, file or build setting.
- **External links.** I read the card titles, sources, tags and summaries; I did not open external websites.

## PART 2 — FOR AI / DEVELOPERS

### The one defect I proved

`doesReferenceMatchSpecies` in `src/domain/healthReference.ts` (lines 896–908 on current `main`) matched species names by substring, not by whole word at the time of the walk. The old over-broad code was:

```ts
    return parts.some(
      (part) =>
        part === cleanSpecies ||
        cleanSpecies.includes(part) ||
        (cleanSpecies.length >= 3 && part.includes(cleanSpecies))
    );
```

Consequences seen in the running app before the fix:

- `Cat` (line 413 tag `['Cat']`) matches `Cattle` (line 353 tag `['Cattle']`) through `part.includes(cleanSpecies)`: `"cattle".includes("cat")` is true. Result: `Cat & General (4)` lists `Merck Veterinary Manual: Cattle Health & Herd Care`.
- `Cattle` matches `Cat` through `cleanSpecies.includes(part)`: `"cattle".includes("cat")` is true. Result: `Cattle & General (4)` lists `Veterinary Partner: Feline Health Library`.
- `Guinea Pig` (line 363 tag `['Guinea Pig']`) matches `Swine / Pig` (line 343 tag `['Swine / Pig']`, split to parts `swine` and `pig`) through `cleanSpecies.includes(part)`: `"guinea pig".includes("pig")` is true. Result: `Guinea Pig & General (4)` lists `Merck Veterinary Manual: Swine Management & Biosecurity` before its own manual.

The correct tag still matches (Rabbit, Goat, Sheep, Swine / Pig, Guinea Pig, Chinchilla, Ferret, Alpaca, Dog, Cat and Cattle all have an exact-name card), so the defect is extra wrong cards and wrong ordering, not a missing default. There is no fall-through to a default manual in `getHealthWikiLinksForSpecies` (lines 916–970): unmatched entries go to `otherSpeciesReferences` and stay out of the `species` scope.

### Fix that landed — 2026-12-20

The defect is fixed on `main` by commit `160af4516` (`fix(health): match wiki species tags by whole name or alias`). The tests are in `src/domain/__tests__/healthReference.test.ts`: `matches species tags only on whole species names or aliases, never on word fragments` pins Cat, Cattle, Pig, Cavy, Guinea Pig, Swine, Cow and Feline, and `keeps the species alias table equal to the genetics spec aliases for every preset` pins the alias table.

The recommended shape still describes what landed: keep the exact normalized tag-part comparison, remove the two substring comparisons, and use an explicit alias map (for example, `pig` → `swine / pig`) rather than a substring test, with focused tests for `Cat`, `Cattle` and `Guinea Pig`.

### Screenshot index

All screenshots are in `docs/agent/state/health-reference-walk-2026-12-20/`. Phone shots are 390 × 844 with touch emulation; desktop shots are 1280 × 900. Every species has both widths; the three wrong species are `390-cat.png`, `1280-cat.png`, `390-cattle.png`, `1280-cattle.png`, `390-guinea-pig.png` and `1280-guinea-pig.png`.

### After-fix check — 2026-12-20

Proof on the built audit app (`npm run build:audit`, commit `160af4516` on `main` plus the walk docs) at 390 × 844 with the sample herd, using the same route as the walk (`localStorage["pedigree.dev.moduleStatusOverrides.v1"] = {"healthReference":"active"}`). Screenshots are in `docs/agent/state/health-reference-walk-2026-12-20/after-fix/`.

- Cat (`Cat & General (3)`): shows `Veterinary Partner: Feline Health Library` first; no Cattle manual. ([390-cat.png](../state/health-reference-walk-2026-12-20/after-fix/390-cat.png))
- Cattle (`Cattle & General (3)`): shows `Merck Veterinary Manual: Cattle Health & Herd Care` first; no Feline manual. ([390-cattle.png](../state/health-reference-walk-2026-12-20/after-fix/390-cattle.png))
- Pig (picker `Swine / Pig`, `Swine / Pig & General (3)`): shows `Merck Veterinary Manual: Swine Management & Biosecurity` first; no Guinea Pig manual. ([390-swine-pig.png](../state/health-reference-walk-2026-12-20/after-fix/390-swine-pig.png))
