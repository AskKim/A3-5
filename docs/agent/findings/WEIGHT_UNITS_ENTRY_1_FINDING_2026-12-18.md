SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WEIGHT-UNITS-ENTRY-1 — Kim's weigh-in weight unit report

**Date:** 2026-12-18
**Work order:** `WEIGHT-UNITS-ENTRY-1` from Kim
**Branch:** `freebuff/1f11ce254120a2b3ac1668e5` in `AskKim/A3-5`

## PART 1 — FOR HUMANS

Kim reported that the Add Rabbit Record weight box offered Pounds # Oz but would not accept `#` on a
phone. Main Settings now shows all five weight units in Imperial and Metric groups, a species can
override the main unit or say `Use main setting`, every weight box accepts `#` and unit words on a
text keyboard, and pounds-ounce fields read `10.5` as 10 lb 5 oz. Hints show real accepted examples
such as `10.5` or `10#5` meaning 10 lb 5 oz, with no slash notation. Ounces 16 or more shows a plain
message instead of being rewritten. Stored grams and existing records did not change.

## PART 2 — FOR AI / DEVELOPERS

## What Kim reported

On the Add Rabbit Record weigh-in weight field, the unit picker offers pounds#ounces, but the box
does not accept the `#` symbol. Kim asked for:

1. A main Settings weight unit control with imperial and metric units, overridable per species.
2. One weight box that reads `10.5` as 10 lb 5 oz in pound-ounce units (the ARBA pounds.ounces dot
   form) and `10#8` as 10 lb 8 oz. Named unit words (`450 g`, `1.2 kg`, `7 oz`, `7 lb`) always win.
3. Clear grams entry: a species picks grams or kg, and a bare number is read in that unit.

## What was found in the code before the fix

- `WeightUnit` and `WEIGHT_UNIT_OPTIONS` already existed in `src/domain/models/primitives.ts`.
- `resolveSpeciesWeightUnit` already preferred a per-species `preferredUnit`, then settings.
- `SpeciesStandardsSection.tsx` already had a four-button weight unit control in Settings, but it
  omitted `lbs_oz_hash` (Pounds # Oz) and had no note that a species can override it.
- `SpeciesEditorModal.tsx` had the override dropdown, but its blank option said `Use App Default`.
- `AnimalEditorModal.tsx` used `type="number"`, which blocks `#` and named words on phones. Bench
  and Quick Add used text for pound units but `decimal` for grams/kg.
- `parseWeightInputToGrams` accepted `#`, but in `lbs_oz` / `lbs_oz_hash` it fell through to
  decimal pounds for dot input, and named units only covered lb/oz, not g/kg.
- `formatWeightInputValue` filled the `lbs_oz` box with decimal pounds, which would not round-trip
  once the dot means pounds.ounces.

## Judgement calls made (reported, not hidden)

- **`#` in any unit:** `10#8` is unambiguous pounds and ounces, so it is accepted in any unit, not
  only the three pound units. The pound units are covered by name in the tests.
- **Ounces 16 or more:** both the dot form (`10.20`, `10.16`) and the `#` form (`10#16`) are refused
  with a plain inline message and parse as unweighed (0), instead of being silently rewritten to the
  next pound. The message names the next whole pound, for example `Use 11.0 for 11 lb.` or
  `Use 11#0 for 11 lb.`
- **Dot form digits:** in `lbs_oz` and `lbs_oz_hash`, one or two digits after the dot are ounces
  (`10.5` and `10.05` both mean 10 lb 5 oz, `10.15` means 10 lb 15 oz). Three or more fractional
  digits are unreadable and become 0.
- **Input keyboard:** every weight box uses `type="text"` with `inputMode="text"`, so `#` and unit
  words are reachable on a phone keyboard. Decimal entry still works.
- **Hint copy:** no hint or unit label shows a slash such as `lbs/oz` as something to type. The
  pound-ounce hints show real accepted examples: `10.5` or `10#5` means 10 lb 5 oz. Unit labels use
  plain words (`pounds and ounces`, `decimal pounds`, `kilograms`, `grams`).
- **Named unit words:** `g`, `gm`, `gms`, `gram`, `grams`, `kg`, `kgs`, `kilogram`, `kilograms`,
  `lb`, `lbs`, `pound`, `pounds`, `oz`, `ounce`, `ounces` are honored as written, case-insensitively.
- **Box fill shape:** `formatWeightInputValue` now fills a `lbs_oz` box in the ARBA dot shape
  (`10.05`), the `lbs_oz_hash` box as `10#5`, `grams` as whole grams, `kg` as two-decimal kg, and
  `lbs` as two-decimal decimal pounds. This keeps edit/reopen round trips correct without changing
  stored grams.
- **Weigh-in refusal:** the Herd care journal no longer prints a pounds-only hint under a grams box;
  its refusal names the active unit and example, and its understanding line uses `formatWeight` in
  the active unit.

## Files touched

- `src/domain/models/weightInput.ts` (new lazy module holding the four weight input helpers so
  the keeper boot closure does not grow; grouped into the existing lazy `comboboxNav` chunk in
  `vite.config.ts` so it adds no chunk and no new importer edge; `src/domain/README.md`, `MODULES.md`,
  `EXTRACTION_INVENTORY.md`)
- `vite.config.ts` (weight input helpers grouped with the existing lazy combobox chunk;
  `utils/useVirtualWindow.ts` rides there too to pay back the one new edge, and `favicon.ico` is
  left out of the precache because the offline app never reads the browser tab icon, keeping the
  unchanged precache ceiling)
- `src/domain/models/helpers.ts` (weight input helpers moved out; species weight-unit resolution stays)
- `src/domain/models/primitives.ts` (plain weight unit short labels, no slash notation)
- `src/components/settings-sync/settingsSyncTypes.tsx` (plain weight unit summary labels)
- `src/components/settings-sync/SpeciesStandardsSection.tsx`
- `src/components/SpeciesEditorModal.tsx`
- `src/components/AnimalEditorModal.tsx`
- `src/components/BenchScreen.tsx`
- `src/components/bench/BenchQuickAddModal.tsx`
- `src/components/herd/HerdCareJournal.tsx`
- `src/components/economics/EconomicsModals.tsx`
- `src/components/EconomicsLedgerScreen.tsx`
- `src/components/breeding/LitterOutcomeModal.tsx`
- `src/components/GrowthAndSurvivalLab.tsx`
- Tests: `src/domain/__tests__/modelsHelpers.test.ts`, `modelsNormalizers.test.ts`,
  `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`,
  `speciesEditorModal.deep.render.test.tsx`, `animalEditorModal.render.test.tsx`,
  `benchScreenFlows.render.test.tsx`, `herdRegistry.render.test.tsx`,
  `herdScreenResiduals.render.test.tsx`, `breedingScreenResiduals.render.test.tsx`,
  `breedingScreen.deep.render.test.tsx`
- Generated docs refreshed for the new module: `MODULES.md`, `EXTRACTION_INVENTORY.md`,
  `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/state/REMAINING_WORK.md`
  and wire `INDEX.md`.
- `docs/agent/PHONE_TEST_LIST.md`, `docs/agent/README.md`, `docs/README.md`, this page and the state page.

## Not changed

Stored grams, existing records, gates, ceilings, budget, `prompts/master_system_prompt.md`, and
the live repo `AskKim/Pedigree`. The app still keeps weights as whole grams; only input parsing,
box fill and display follow the chosen unit.
