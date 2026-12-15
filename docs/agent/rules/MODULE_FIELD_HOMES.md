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
  task list. It stays hidden for now. Hiding it must not remove the legs field from the animal. Done:
  `shows` is hidden and the species hub card leaves with it, counts included.
- **Legs** stays a field on the animal — how many legs were earned, and which show each leg came from.
  It is not a module of its own.
- **The button that goes nowhere** becomes a stub module that owns that button. No button may sit in a
  screen with no owning module. Done: the herd screen's E-Legs control is owned by the hidden module
  `e-legs`, the same switch that owns the E-Legs screen, so one switch brings back both and the
  button is gone while the module is off.

Kim's own example is money: the acquisition cost collects and saves, and no reachable screen shows it,
because the Economics module is off. The answer is not to guess: because economics is hidden on purpose,
that field must not collect yet. It is hidden now.

What is still open, in plain terms: the legs count is already stored, once per show per animal, so no
new field is needed — only a way to type and read it on the animal. That is a screen job, not a data
change; see PART 2.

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
| Show list, show results, task link | `ShowsScreen` and the hub's shows block | `shows` (**hidden now**) | **was floating**: the hub card still printed show counts with the module off | the card leaves with the module; the route screen is stubbed by the build |
| E-Legs button on the herd screen | `HerdScreen` | `e-legs` (hidden) | **was floating**: one switch was not enough because a separate `leg-entry` stub owned the button | owned by `e-legs`, `ModuleOwned` + a build stub; gone while hidden, back with the screen when it returns |
| Leg entry, leg certificates | `ELegsScreen`, route `e-legs` | `e-legs` (hidden) | unchanged | owned by `e-legs` |

### Open, with the reason

- **Legs as a field on the animal (case 3), checked 2026-12-13.** The model is already right. A
  `ShowResult` carries `legsEarned: number` (0–20, `finiteNonNegInt` in `src/domain/showResults.ts`)
  and it belongs to one show, with a judge name and an optional certificate number. So an existing
  result already says "two legs, from this show", and the total and the distinct judges are derived
  from those results. No new column, no migration, no backup row. The gap is only entering and reading
  it on the animal, which is a screen job and not done here.
- **Still to decide:** whether the E-Legs screen (`e-legs`, still active) is itself the module that
  should go once legs live on the animal. Kim's ruling keeps legs as a field, so that screen has no
  home in the target shape; leave it alone until she says.

### Tests that hold this rule

- `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` — the acquisition cost input is
  absent while `economics` is hidden and present when it is active; `shows` is hidden with its hub
  card; the herd leg button is absent while `e-legs` is hidden and opens E-Legs when only `e-legs`
  is on; `tasks` keeps an active module with a page. The two money cases failed before the fix.
- `src/components/__tests__/moduleGating.render.test.tsx` — route-less modules are declared with no
  screen of their own, so a new route-less module cannot slip in unnamed.
