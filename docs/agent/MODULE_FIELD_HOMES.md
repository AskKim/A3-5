# A field or a button belongs to the module that displays it

## PART 1 — FOR HUMANS

The rule, in Kim's words this morning: **a field or a button belongs to the module that displays it.** If
a module is hidden, its fields and buttons must not be left floating in a screen that still shows. Each
one gets one of three homes:

1. the module that owns it comes back;
2. a stub module owns it until the real one exists;
3. the field or the button is hidden too.

The four cases Kim ruled on today:

- **Tasks** stays visible and is a real module. It has a route and a page, so nothing was built.
- **Shows** gets its own module — past shows, upcoming shows, and the link that puts show work into the
  task list. It stays hidden for now. Hiding it must not remove the legs field from the animal.
- **Legs** stays a field on the animal — how many legs were earned, and which show each leg came from.
  It is not a module of its own.
- **The button that goes nowhere** becomes a stub module that owns that button. No button may sit in a
  screen with no owning module.

Kim's own example is money: the acquisition cost collects and saves, and no reachable screen shows it,
because the Economics module is off. The answer is not to guess: because economics is hidden on purpose,
that field must not collect yet. It is hidden now.

What is still open, in plain terms: legs are not yet a field on the animal, and the button that goes
nowhere has not been named. Both need a decision before work starts; see PART 2.

## PART 2 — FOR AI / DEVELOPERS

### The mechanism

`ModuleOwned` (`src/components/ModuleOwned.tsx`) is the one gate for a panel that belongs to another
module. It renders `null` when the owning module is hidden, and when it is active it tags the DOM with
`data-module-owner={moduleId}` so `summarizeDomOwnership` and the screen inventory can count it. Use it,
or `isModulePanelOn(moduleId)` where a DOM parent contract forbids a wrapper. `isAppRouteEnabled(id)`
gates a door to a route.

A route screen is owned by its module already: `withModuleBadge` in `src/components/routes/index.tsx`
tags the whole route DOM, and hiding the module removes the route.

### Audit on 2026-12-13 (this tree)

| Item | Where it is displayed | Owning module | State | Home taken |
| --- | --- | --- | --- | --- |
| Acquisition cost (`purchaseCostCents`) | `AnimalEditorOwnershipFields`, "More details" fold | `economics` (hidden) | **was floating**: collected and saved with no reachable screen showing it | hidden — wrapped in `ModuleOwned moduleId="economics"` |
| Genetics and carrier records | `AnimalEditorModal` section | `genetics` (hidden) | homed | already `ModuleOwned moduleId="genetics"` |
| Pedigree card print | `AnimalEditorModal` | `pedigree-cards` (hidden) | homed | already `isAppRouteEnabled('pedigree-cards')` |
| Show list, show results, task link | `ShowsScreen` and the hub's shows block | `shows` (active) | homed while active | route screen; the hub block drops its door with the module |
| Leg entry, leg certificates | `ELegsScreen`, route `e-legs` | `e-legs` (active) | **wrong shape by today's ruling** | not changed — see below |

### Open, with the reason

- **Shows hidden (case 2).** One line in `MODULE_STATUS`, and the code already supports it: the hub's
  shows block keeps its counts and drops its door when `isAppRouteEnabled('shows')` is false. It is not
  flipped yet because the block still renders show COUNT in an active screen; under the rule that block
  is shows content and must go or become a stub at the same time. Do both in one change.
- **Legs as a field on the animal (case 3).** Today a leg is not stored on the animal: it is a
  `CareLog` of type `Show / Leg` with `showLegEarned`, plus `ShowResult.legsEarned`. A keeper-typed
  count and a show link on the animal means new fields on `Animal`, plus storage columns, backup
  import/export rows, the conflict resolver and a schema migration. That is a data-model change, not a
  module toggle, so it is not done here.
- **The button that goes nowhere (case 4).** Not identified on this tree: no control was found that
  renders with no destination. Name the screen and the button, and the stub module gets built around it.

### Tests that hold this rule

- `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` — fails before the money fix and
  passes after: the acquisition cost input is absent while `economics` is hidden, present when it is
  active, and `tasks` keeps an active module with a page.
