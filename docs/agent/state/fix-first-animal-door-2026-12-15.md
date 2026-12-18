SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The first-animal door: one click from setup to typing the animal

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The keeper walk of 2026-12-14 (finding 2,
`KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md` — retired 2026-12-18; see docs/agent/state/fix-wizard-2026-12-14.md, docs/agent/state/fix-first-animal-door-2026-12-15.md and docs/agent/state/fix-finding-5-first-screens-2026-12-15.md)
found that choosing **Add your first animal** during setup ended on an empty herd screen with a second
button, so the keeper pressed Register twice before they could type anything.

That is now one press. The button on the first screen, `Register your first animal`, opens the herd with
the **Add Goat Record** form already open, with the species chosen. The keeper types the name and presses
Save. The empty herd screen keeps the same sentence and the same `Register First …` button for any later
visit.

Seen on 2026-12-15 at 390 px:

![The register form, already open at 390 after one press](fix-first-animal-door-2026-12-15-form-open-390.png)

![The later empty-herd visit keeps its own door](fix-first-animal-door-2026-12-15-herd-door-390.png)

## PART 2 — FOR AI / DEVELOPERS

**Commit:** `31b974315` (`fix(herd): open the register form when the first-animal door asks`).

**What changed, in four lines of behaviour.** The Home first-animal card writes a one-shot ask
(`app.firstAnimalDoor.v1` → the species name) into `sessionStorage` and then opens the herd as before.
`HerdScreen` reads that ask once on arrival, removes it, and runs `beginAddAnimal()` when the species
matches, so the register form opens through the same guard the `Add Goat` button uses (a herd that still
holds sample rows keeps its "remove or keep both" question). Nothing else on the herd screen moved: the
empty-herd sentence and its `Register First {species}` button are unchanged, and a plain visit reads no ask.

**Why `sessionStorage` and not the store.** The entry chunk measures 380,923 B against a 372 KiB
(380,928 B) ceiling — 5 B of room — and `useWorkspaceStore` is in that chunk, so a new store key would
have failed `verify:chunks`. The same reason rules out `src/app/` and the route modules in
`src/components/routes/`. `sessionStorage` is already how this app carries a one-shot intent across a
navigation (`src/utils/googleCalendarClient.ts`), and it costs the boot path nothing.

| File | Change |
| --- | --- |
| `src/components/HomeSpeciesScreen.tsx` | `FIRST_ANIMAL_DOOR_KEY` and the card's `onClick`: write the species name, then `onOpenSpecies(name, 'herd')`. Blocked storage falls through to the old behaviour. |
| `src/components/HerdScreen.tsx` | `FIRST_ANIMAL_DOOR_KEY` (its twin), a `useRef` arrival guard and one mount effect that reads and removes the ask, then calls `beginAddAnimal()` on a species match. |

The key literal is written in both files on purpose: a shared constant would need a module, and the task
that raised this fix allowed no new module. The two tests below keep the two copies in step; a drift makes
the herd test fail because the Home test writes the same string.

**Bytes, measured on this tree (`/tmp` builds of the two trees, `ls -l dist/assets`):**

| Chunk | Before | After | Cost |
| --- | --- | --- | --- |
| `index-*.js` (entry / boot) | 380,923 B | 380,923 B | 0 B |
| `HerdScreen-*.js` | 131,240 B | 131,487 B | +247 B |
| `HomeSpeciesScreen-*.js` | 29,529 B | 29,617 B | +88 B |

`npm run verify:chunks`: PASS — 110 chunks, 630 static edges, 0 cycles, largest code chunk 372 KiB
(`index`), boot 26 chunks / 1189 KiB, precache 130 entries / 4382 KiB. No budget, ceiling or keep-off
list was touched.

**Tests written first, red on the old code, green after.**

- `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` ›
  `HomeSpeciesScreen — first-animal door › asks the herd for the add form before it opens the herd`
  (red: the ask was `null`).
- `src/components/__tests__/herdRegistry.render.test.tsx` ›
  `HerdScreen first-animal door › opens the register form on arrival when the Home door asked for it,
  then clears the ask` (red: no dialog) and
  `… › keeps the empty herd and its one Register button on a plain visit` (the control, green before and
  after).

Suites run together: `homeSpeciesScreenFlows`, `herdRegistry`, `herdScreenBulkAndFilters` (27 tests, the
empty-state suite), `gettingStarted` and `componentsScreenResiduals` — 136 tests, all green, so the setup
and herd empty-state suites stayed green.

**Checks.** `npx tsc --noEmit` exit 0 · `npm run build` exit 0 · `npm run verify:chunks` PASS ·
`npm run verify:gates` PASS. `verify:coverage` is CI-owned.

**The browser walk, 2026-12-15, 390 px, dev build of `31b974315`.**

| Click | What happened |
| --- | --- |
| 1 · `Finish setup` | `/` with `Workspace ready. Register your first animal when you are.`; the card's button at y 225, `window.innerWidth` 390 |
| 2 · `Register your first animal` | `/herd/`, `role="dialog"` named `Register Goat`, heading `Add Goat Record`, `Species: Goat`, `Animal Name *` at the top of the form; `sessionStorage` ask read back as `null` |
| 3 · `Save Goat` | Dialog closed, `Re-walk Goat (No ID) saved.`, row `Re-walk Goat · Doe · · Active`, `Viewing 1–1 of 1` |

Later landing, same width, herd opened from the bottom `Herd` nav instead of the card:
`No rabbit in your herd yet. Add the first one to start.` and `Register First Rabbit`, no dialog, ask
`null`. Read in the browser, not only in jsdom.

![Form open at 390](fix-first-animal-door-2026-12-15-form-open-390.png)

![Empty herd door at 390](fix-first-animal-door-2026-12-15-herd-door-390.png)

**What this does not prove.** No real phone, no touch tap, no screen reader; the walk is a desktop
Chromium at a 390 px viewport. The 844 px first-screen check is a document-y measurement. Findings 4 and 5
of the same walk (the install hint's wording and the sample/import first screens) are untouched and open.

**What waits on Kim.** Nothing is blocked by this fix. The next walk should re-check finding 2 on a
keeper build rather than a dev build, and findings 4 and 5 still need their own fixes.
