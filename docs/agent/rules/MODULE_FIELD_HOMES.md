# A field or a button belongs to the module that displays it

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The rule, in Kim's words on 2026-12-13: **a field or a button belongs to the module that displays it.** If
a module is hidden, its fields and buttons must not be left floating in a screen that still shows. Each
one gets one of three homes:

1. the module that owns it comes back;
2. a stub module owns it until the real one exists;
3. the field or the button is hidden too.

The four cases Kim ruled on 2026-12-13:

- **Tasks** stays visible and is a real module. It has a route and a page, so nothing was built.
- **Shows** gets its own module. Its screen lists the shows, with the entry form, remark cards and
  results; the planned past/upcoming split and task-list link are not built. It stays hidden for now.
  Hiding it must not remove the legs field from the animal: the profile's read-only `Show Legs / GC`
  readout stays, but the editor's `Show Legs Won` field is still gated on `shows` today, so hiding
  `shows` removes that field. That gate is still open. Done: `shows` is hidden and the species hub card
  leaves with it, counts included.
- **Legs** data stays a field on the animal — how many legs were earned, and which show each leg came from.
  The legs data is not a module of its own. The E-Legs screen and its Herd E-Legs button belong to the
  separate hidden module `e-legs`; the `leg-entry` stub was retired in `56b6e153e` (2026-12-15).
- **The button that goes nowhere** is owned by a module; a stub module owns it only when no real module
  exists. No button may sit in a screen with no owning module. Done: the herd screen's E-Legs control is
  owned by the hidden module `e-legs`, which also owns the E-Legs screen and its `/e-legs/` route, so one
  switch brings back both and the button is gone while the module is off.

Kim's own example is money: the acquisition cost collects and saves, and no reachable screen shows it,
because the Economics module is off. The answer is not to guess: because economics is hidden on purpose,
that field must not collect yet. It is hidden now.

What is still open, in plain terms: the displayed legs count is stored in `Animal.legsCount`, sourced
from `ShowAnimalResult.legsEarned` and `CareLog.showLegEarned`; the summary uses the maximum of the
three. No new column is needed. The profile's read-only `Show Legs / GC` readout exists, but the
editor's `Show Legs Won` field is still gated on `shows`; ungating that field is the remaining screen
job. See PART 2.

## PART 2 — FOR AI / DEVELOPERS

### The mechanism

`ModuleOwned` (`src/components/ModuleOwned.tsx`) is the one gate for a panel that belongs to another
module. It renders `null` when the owning module is hidden, unless the badge inspector's Preview hidden
panels switch is on; when it renders, it tags the DOM with `data-module-owner={moduleId}` (and
`data-module-label`) so `summarizeDomOwnership` and the screen inventory can count it. Use it, or
`isModulePanelOn(moduleId)` where a DOM parent contract forbids a wrapper. `isAppRouteEnabled(id)` gates
any module's doors and panels, not only routes.

A route screen is owned by its module already: `withModuleBadge` in `src/components/routes/index.tsx`
tags the whole route DOM, and hiding the module removes the route.

### Audit on 2026-12-13 (this tree)

| Item | Where it is displayed | Owning module | State | Home taken |
| --- | --- | --- | --- | --- |
| Acquisition cost (`purchaseCostCents`) | `AnimalEditorOwnershipFields`, "More details" fold | `economics` (hidden) | **was floating**: collected and saved with no reachable screen showing it | hidden — wrapped in `ModuleOwned moduleId="economics"` |
| Genetics and carrier records | `AnimalEditorModal` section | `genetics` (hidden) | homed | already `ModuleOwned moduleId="genetics"` |
| For-Sale Showcase panel (`AnimalEditorShowcasePanel`) | `AnimalEditorModal` | `pedigree-cards` (hidden) | homed | already `isAppRouteEnabled('pedigree-cards')`; pedigree print uses `pedigree-print` (active) |
| Show list, entry form, remark cards, results | `ShowsScreen` and the hub's shows block | `shows` (**hidden now**) | **was floating**: the hub card still printed show counts with the module off | the card leaves with the module; the route screen is stubbed by the build |
| E-Legs button on the herd screen | `HerdScreen` | `e-legs` (hidden) | **was floating**: one switch was not enough because a separate `leg-entry` stub owned the button | owned by `e-legs`, `ModuleOwned` + a build stub; gone while hidden, back with the screen when it returns |
| Leg entry, leg certificates | `ELegsScreen`, route `e-legs` | `e-legs` (hidden) | unchanged | owned by `e-legs` |

### Open, with the reason

- **Legs as a field on the animal (case 3), checked 2026-12-13.** The model is already right. A
  `ShowAnimalResult` carries `legsEarned: number` (0–20, `finiteNonNegInt` in
  `src/domain/showResults.ts`) and it belongs to one show, with an optional judge name and an optional
  certificate number. The displayed count is stored in `Animal.legsCount`, sourced from
  `ShowAnimalResult.legsEarned` and `CareLog.showLegEarned`; `computeAnimalShowSummary` sets
  `effectiveLegs` to the maximum of `Animal.legsCount`, the show-result legs and the care-log legs, and
  the distinct judges come from show results with a judge name. No new column, no migration, no backup
  row. The profile's read-only `Show Legs / GC` readout exists; the remaining gap is the editor's
  `Show Legs Won` field, which is still gated on `shows` and needs ungating.
- **Still to decide:** whether the E-Legs screen (`e-legs`, hidden and with its own `/e-legs/` route) is
  itself the module that should go once legs live on the animal. Kim's ruling keeps legs as a field, so
  that screen has no home in the target shape; leave it alone until she says.

### Tests that hold this rule

- `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` — the acquisition cost input is
  absent while `economics` is hidden and present when it is active; `shows` is hidden and its route is
  off; the herd leg button is absent while `e-legs` is hidden and opens E-Legs when only `e-legs` is
  on; `tasks` keeps an active module with a page. The hub card is gated at
  `src/components/SpeciesHubBlocks.tsx:1184` (`if (!isAppRouteEnabled('shows')) return null;`); this test
  does not assert the card. The two money cases failed before the fix.
- `src/components/__tests__/moduleGating.render.test.tsx` — route-less modules are declared with no
  screen of their own, so a new route-less module cannot slip in unnamed.
