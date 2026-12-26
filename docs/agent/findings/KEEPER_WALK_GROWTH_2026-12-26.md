SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, Growth & Survival Lab — 2026-12-26

**Last-Edited Timestamp:** 2026-12-26

## PART 1 — FOR HUMANS

I walked the Growth & Survival Lab as a keeper at phone width (390 × 844) and desktop width
(1280 × 900), starting from fresh `origin/main` with `packages/engine` initialized. The browser walk ran on
`441d32e5c`; the landed branch starts from fresh `origin/main` `7dd878249` (later main changes were
unrelated to Growth).
The Growth module ships hidden, so I turned it on through Settings → Admin → Hide Module Helper
(`Sandbox toggle growth to active`). On this dev preview build Admin itself is hidden, so the
browser-local override `pedigree.dev.moduleStatusOverrides.v1` held `{"admin":"active"}` first, then
`{"admin":"active","growth":"active"}` after the sandbox switch. This is a browser-local dev note,
not an app change.

I used two workspaces:

- **Empty workspace:** fresh Rabbit species, 0 animals, 0 breedings, default name `My Workspace`.
- **Small herd:** four rabbits, then eight after one litter outcome added four kits.
  - `Willow` W-101, Doe, born Jun 1 2025, 8 lb 8 oz.
  - `Juniper` J-201, Buck, born Jun 15 2026, 8 lb 0 oz.
  - `Maple` M-301, Doe, born Oct 1 2026, 5 lb 2 oz; weight checks 5 lb 8 oz on Nov 15 2026
    (45d) and 6 lb 4 oz on Dec 20 2026 (80d).
  - `Clover` C-302, Doe, born Oct 1 2026, 4 lb 10 oz, dam Willow; one weight only.
  - Maple and Clover share dam Willow and birth date Oct 1 2026.
  - One breeding `Willow × Juniper`, bred Nov 1 2026, kindled Dec 2 2026, 4 live / 0 stillborn /
    4 weaned, weaned Dec 23 2026; `Add these kits to the herd` was ticked, adding 4 kit records.
  - One saved Rabbit Target / Goal Curve point: 21 days, 5 lb 0 oz.

### Doors checked

Every door that reaches the Growth screen opened it at 390 and 1280 where the door exists:

| Door | Widths | Result |
| --- | --- | --- |
| Top bar `Growth` link | 1280 | Opens `/growth/`; absent at 390 because the top bar is hidden on phones (see row 12). |
| Breeding Record → `Growth & Survival Lab` button | 390, 1280 | Opens `/growth/`; button is 44 px tall. |
| Herd → animal profile → `Growth Chart` | 1280 | Opens `/growth/` with that animal preselected (`1/8`). |
| Herd → select animals → bulk `Compare Rate of Gain (2)` | 390, 1280 | Opens `/growth/` with the two selected animals (`2/8`). |
| Direct `/growth/` link | 390, 1280 | Opens the screen with the page title `Growth & Survival Lab`. |
| Breeding Record → `Record births / counts` → `Litter Weight-Gain Milestones` panel | 1280 | Panel and `+21d`, `+42d`, `+56d`, `Custom` controls render in the outcome dialog. |

### Findings, most important first

1. **Fixed `420134b87` — Growth controls were under the 44 × 44 px tap target at both widths.**
   Screen: Growth tab and Survival tab, 390 and 1280. Measured on the empty and small-herd
   workspaces: tabs 38 px tall, presets 32 px, picker search and sex select 36 px, `Edit Goal Curve`
   15 px, `Close Editor` 15 px, chart mode chips 34 px, goal age/label/remove controls 34 px,
   `Add Age Point` and `Save Goal Curve` 32 px, `Remove checkpoint` 34 px, `Clear chart point
   inspection` 24 × 24, survival role chips 34 px, season select 36 px, season reset 34 px,
   `Clear season readout` 24 × 24, ADG filter and sort 38 px, survival parent name button 38 × 16,
   and `Log / Edit Litter Weights` 32 px. Three checkbox labels (`Include Archived / Sold / Past
   Stock`, Cohort Benchmark, Target / Goal Curve) were 24 px high because a global
   `label:has(> input[type="checkbox"])` rule overrode their utility min-height. After the fix the
   browser measured **0 controls under 44 px** on the Growth screen at both widths, checkbox labels
   44 px, with only the shared shell `Admin` header button (38 × 38) outside the screen.
   Screenshots before: `1280-empty-growth.png`, `390-empty-growth.png`; after:
   `1280-small-herd-growth-after-fix.png`, `390-small-herd-growth-after-fix.png`.
   Test: `keeps Growth and Survival controls at a 44 px minimum target` (red first, then green).

   ![1280 before fix](../state/keeper-walk-growth-2026-12-26/1280-empty-growth.png)
   ![390 before fix](../state/keeper-walk-growth-2026-12-26/390-empty-growth.png)
   ![1280 after fix](../state/keeper-walk-growth-2026-12-26/1280-small-herd-growth-after-fix.png)
   ![390 after fix](../state/keeper-walk-growth-2026-12-26/390-small-herd-growth-after-fix.png)

2. **Fixed `df8b18577` — `Save Goal Curve` with every weight blank closed the editor, saved no
   point, and said nothing.** Screen: Growth → Reference Curve Overlays → `Edit Goal Curve`, at
   390 and 1280. The editor opens with three checkpoint rows (`3-Week Target` at 21 days, `Weaning
   Target` at 42 days, `8-Week Target` at 56 days) and blank weights. Pressing `Save Goal Curve`
   closed the editor, called the save handler with an empty curve, and left `Rabbit Target / Goal
   Curve (0 pts, off)` unchanged with no status or error. Now the editor keeps the draft open and
   shows `Add at least one goal point with a weight above zero before saving.`; the saved curve is
   not called. Screenshots: `1280-goal-editor-blank.png` (before), and
   `1280-goal-editor-empty-error-after-fix.png` (message after fix). Test:
   `refuses to save a goal curve with no weighted checkpoint and keeps the editor open`
   (red first, then green).

   ![Blank goal editor before](../state/keeper-walk-growth-2026-12-26/1280-goal-editor-blank.png)
   ![Empty goal save error after](../state/keeper-walk-growth-2026-12-26/1280-goal-editor-empty-error-after-fix.png)

3. **Fixed `cf34dcefe` — A preset with no matches silently cleared or ignored the selection.**
   Screen: Growth → picker presets, at 390 and 1280. On the small herd `Multi-Weighed` selected
   Maple (`1/8`) and `Largest Litter Cohort` selected Maple and Clover (`2/8`). Pressing `Active
   Juniors` when no rabbit had Junior status changed `Select Rabbits to Compare (2/8)` to `(0/8)`
   and silently removed both curves from the chart. `Largest Litter Cohort` with no shared dam and
   birth date did nothing, also silently. Now a preset with no matches keeps the current selection
   and shows a status line (`No active junior rabbits match this preset.`, `No rabbit group shares
   a dam and birth date yet.`, `No rabbit has two or more weight logs yet.`). Screenshot:
   `1280-small-herd-growth-after-fix.png` shows the notice and the kept `2/8` selection. Test:
   `keeps the current selection and explains a preset with no matches` (red first, then green).

   ![Preset notice after fix](../state/keeper-walk-growth-2026-12-26/1280-small-herd-growth-after-fix.png)

4. **OPEN — `Log / Edit Litter Weights` cannot be reached from `/growth/`.** Screen: Growth →
   Litter Survival & Parent Curves → litter breakdown, at 390 and 1280. The small herd has one
   settled litter (Willow, 4 live / 4 weaned), so the breakdown and litter row render. The route
   renders no `Log / Edit Litter Weights` button: `GrowthAndSurvivalScreen.tsx` accepts no
   `onOpenBreedingOutcome` prop and never passes one to `GrowthAndSurvivalLab.tsx`, and
   `routes/growth.tsx` supplies no handler. `GrowthSurvivalPanels.tsx:468` only renders the button
   when `onOpenBreedingOutcome` is passed, so the control is dead code on the only route where the
   lab is mounted (the existing lab test passes the prop directly). Wiring it means bringing the
   breeding outcome modal state and update handler (`useBreedingOutcomeModal`, `LitterOutcomeModal`,
   `onUpdateOutcome`, tattoo-conflict and task-shift state) onto the Growth route or extracting a
   shared route handler. That is more than a copy or class fix, so it is left open as a structural
   wiring call. Screenshot: `1280-small-herd-survival.png` (breakdown row with no button) and
   `390-small-herd-survival.png`.

   ![Survival drilldown with no outcome button](../state/keeper-walk-growth-2026-12-26/1280-small-herd-survival.png)
   ![Survival drilldown at 390](../state/keeper-walk-growth-2026-12-26/390-small-herd-survival.png)

5. **OPEN — The Survival ranking table clips four of nine columns at 390 with no visible scroll
   hint.** Screen: Growth → Litter Survival & Parent Curves, at 390. The table is 525 px wide
   inside a 336 px `overflow-x-auto` card (`scrollWidth` 525, `clientWidth` 336), so `3w Avg`,
   `6w Avg`, `8w Avg` and `Litter ADG` sit under the card edge until the keeper swipes sideways.
   The table is reachable by horizontal scroll, so this is not an unreachable control; the ADG
   table already has phone cards plus a `Swipe the table sideways to see every column.` hint, and
   the Survival table has neither. Converting this table to phone cards or adding a scroll hint is
   a layout/design choice left for Kim. Screenshot: `390-small-herd-survival.png`.

   ![Survival ranking table clipped at 390](../state/keeper-walk-growth-2026-12-26/390-small-herd-survival.png)

6. **OPEN — Both chart axes render about 5 px tall on a phone.** Screen: Growth → both chart modes
   and Survival → seasonal chart, at 390. The SVGs use fixed viewBox widths of 760 px with
   `fontSize` 10 and 10.5; at 1280 the growth axis text measures about 11 px bounding height and
   the survival axis 18 px, but at 390 both scale down to about 5 px bounding height (for example
   `8#15`, `0d`, `100%`, `Winter 2026`). Axis labels are present but very hard to read at phone
   width. Making charts reflow or keep a minimum text size changes chart geometry and is left
   open as a design/behaviour call. Screenshot: `390-small-herd-adg.png` and
   `390-small-herd-survival.png`.

   ![Small chart axis labels at 390](../state/keeper-walk-growth-2026-12-26/390-small-herd-adg.png)
   ![Survival chart axis labels at 390](../state/keeper-walk-growth-2026-12-26/390-small-herd-survival.png)

7. **Fixed `d810e3705` — Empty Survival copy pointed to a `Breeding Ledger below` that does not
   exist on the Growth screen.** Screen: Growth → Litter Survival & Parent Curves, empty workspace
   and small herd with no settled litters, at 390 and 1280. The empty seasonal chart said
   `Log litter birth/weaning outcomes in the Breeding Ledger below to chart seasonal survival
   trends.` and the empty ranking said `A breeding settles once its status is past Planned in the
   Breeding Ledger — record an outcome there to see this ranking.` There is no ledger below either
   panel on this route; outcomes are recorded on the Breeding Record screen. Both sentences now
   name the `Breeding Record`. Screenshots before: `390-empty-survival.png`,
   `1280-empty-survival.png`. Test: `switches to the sire ranking and explains an empty pairing
   history` (extended, red first then green).

   ![Empty Survival before at 390](../state/keeper-walk-growth-2026-12-26/390-empty-survival.png)
   ![Empty Survival before at 1280](../state/keeper-walk-growth-2026-12-26/1280-empty-survival.png)

8. **Fixed `4ba86c3fc` — Empty Growth chart said `define a Target Goal Curve on the left` at
   390.** Screen: Growth → Comparative Rate of Gain with no plotted weights, at 390 and 1280. On a
   phone the Reference Curve Overlays and `Edit Goal Curve` sit above the chart, not on the left.
   The sentence now reads `Select rabbits with a Birth Date and logged Weight Checks in Herd (or
   define a Target Goal Curve with Edit Goal Curve) to chart growth rate trajectories.`, which is
   true at both widths. Screenshot: `390-empty-growth.png`. Test: `names the goal-curve control in
   the empty chart without a left/right direction` (red first, then green).

   ![Empty chart copy at 390](../state/keeper-walk-growth-2026-12-26/390-empty-growth.png)

9. **Fixed `f0d0c2df8` — The picker's filtered-empty state did not say what to do next.** Screen:
   Growth → Select Rabbits to Compare → search `zzzz` (or a sex filter with no matches), at 390
   and 1280. The picker showed only `No rabbit records match this filter.` It now adds `Clear the
   search or choose All Sexes to see every rabbit.` Screenshots: `390-picker-filter-empty-after-fix.png`
   (after) and `390-empty-growth.png` (picker layout before). Test: `tells the keeper how to clear
   an empty picker filter` (red first, then green).

   ![Filtered-empty picker copy after fix](../state/keeper-walk-growth-2026-12-26/390-picker-filter-empty-after-fix.png)

10. **Fixed `bad063ae2` — The cohort overlay was called `Farm Cohort Avg` while the screen intro
    called it the `workspace cohort`.** Screen: Growth → chart legend with Cohort Benchmark on, at
    390 and 1280. The intro says `Compare individual growth curves against your workspace cohort or
    custom goal curve`, and the picker copy says `workspace cohort`; the legend said `Farm Cohort
    Avg`. The legend now reads `Workspace Cohort Avg`. Screenshot: `1280-small-herd-growth.png`
    (before, showing `Farm Cohort Avg`) and `1280-small-herd-growth-after-fix.png` (after). Test:
    `calls the cohort overlay the workspace cohort, matching the screen intro` plus the updated
    prefilled-overlay test (red first, then green).

    ![Cohort legend before](../state/keeper-walk-growth-2026-12-26/1280-small-herd-growth.png)
    ![Cohort legend after](../state/keeper-walk-growth-2026-12-26/1280-small-herd-growth-after-fix.png)

11. **OPEN — Rate of Gain is shown in `g/d` on the chart and `oz/d` in the table on the same
    screen.** Screen: Growth → Rate of Gain (ADG), small herd, at 1280 (and the phone cards inherit
    the table unit). The chart y-axis reads `0.0 g/d`, `2.9 g/d`, `5.8 g/d`, `8.6 g/d`, `11.5 g/d`,
    while the ADG summary table directly below reads `+0.34 oz/d` for Maple, and the Weight at Age
    table uses pounds and ounces. Both figures are mathematically right, but a keeper comparing
    them has to convert. The axis label and conversion live in `GrowthChartPlot.tsx` and
    `growthAnalytics.ts`; choosing one display unit for the chart or adding a toggle is a units
    design call, left open. Screenshot: `1280-small-herd-adg.png`.

    ![ADG chart g/d beside table oz/d](../state/keeper-walk-growth-2026-12-26/1280-small-herd-adg.png)

12. **OPEN — Growth has no phone nav slot and its top-bar link is hidden below 1280.** Screen: any
    route at 390, and the shell at 1024. `PrimaryNav.tsx` marks Growth `hidden xl:inline-block`, so
    the top-bar `Growth` link appears at 1280 but not at 390 (and the comment says it does not fit
    at 1024). `MobileBottomNav.tsx` lists All Species, Dashboard, Herd, Breeding and Pedigree only;
    there is no Growth item. The screen is still reachable on a phone through Breeding Record's
    `Growth & Survival Lab` button, the Herd bulk `Compare Rate of Gain (N)` button and an animal
    profile's `Growth Chart` button, and both widths open the deep link. Whether Growth deserves a
    phone nav slot or a shorter label is a navigation design call, left open. Screenshot:
    `390-empty-growth.png` (phone bottom nav without Growth) and `1280-empty-growth.png` (top bar
    with Growth).

    ![Phone nav without a Growth item](../state/keeper-walk-growth-2026-12-26/390-empty-growth.png)
    ![Desktop top bar with Growth](../state/keeper-walk-growth-2026-12-26/1280-empty-growth.png)

### What passed

- **Layout:** no page-level sideways scroll at either width on either tab, empty or populated:
  document `scrollWidth` equalled `clientWidth` (1270/1270 at 1280; 380/380 at 390). No control
  sat past the page edge; the Survival ranking table scrolls inside its own card (row 5).
- **Empty workspace:** the species switcher, Back to Breeding, tab switch, picker empty message
  (`No rabbits in your herd yet. Add one in the Herd Registry to compare growth.`), disabled goal
  curve and cohort checkboxes with reasons, and both Survival empty panels render without console
  errors.
- **Small herd:** selection by `Largest Litter Cohort` (Maple + Clover, 2/8), `Multi-Weighed`
  (Maple, 1/8), checkbox toggles, search, sex filter, archived toggle, cap notice test, chart mode
  switch, Weight at Age chart with cohort line and goal point, Rate of Gain chart with Maple's
  point, ADG summary table and phone cards, and the goal curve valid save (21d, 5 lb 0 oz → 1 pt,
  overlay turns on).
- **Survival with data:** one litter, 100.0% live birth and 100.0% weaning survival, Winter 2026
  season option, chart point readout and clear button, parent ranking row, parent drilldown with
  `4 live / 0 stillborn / 4 weaned (100% wean survival) · No weigh milestones`.
- **Litter Outcome modal:** `Litter Weight-Gain Milestones` panel appears with `+21d`, `+42d`,
  `+56d`, `Custom`; saving a valid kindling outcome added 4 kit records. The missing-kit validation
  also worked as written (`1 kit is not accounted for` until counts balanced).
- **Doors:** all six doors above open the intended screen or panel at the tested widths.

### What this walk did not check

- A real phone or touch screen, virtual keyboard, screen reader, another browser, or another
  species (Rabbit only).
- The production keeper build (Growth is hidden there and was walked on the dev preview with the
  browser-local override); no keeper build was built with Growth active.
- Saving an empty goal curve from a fresh workspace through the UI after the fix was checked by the
  render test and in the browser only by removing the saved point from the prefilled editor.
- Whether a keeper wants phone cards for the Survival ranking table, larger chart axis text,
  one ADG unit, or a phone nav slot for Growth; all four are open rows above.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** walk base `AskKim/A3-5` `origin/main` `441d32e5c`; branch
  `walk/growth-2026-12-26` starts from fresh `origin/main` `7dd878249`; `packages/engine` at
  `c169fd134e9545969fc58eef957d659212bfaf93`.
- **Dev preview:** `npm run dev -- --host 0.0.0.0 --port 3000 --strictPort` with
  `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5`; page stamp `repo 441d32e5c · page
  441d32e5` before fixes, `repo bad063ae2` after HMR. Browser-local localStorage
  `pedigree.dev.moduleStatusOverrides.v1` set to `{"admin":"active","growth":"active"}` because
  the dev build does not compile Admin active; no source or deploy setting changed.
- **Fix commits (one per row):**
  - `420134b87` row 1 — `GrowthAndSurvivalLab.tsx`, `GrowthAnimalPicker.tsx`,
    `GrowthTargetCurveEditor.tsx`, `GrowthChartPlot.tsx`, `GrowthSurvivalTab.tsx`,
    `GrowthSurvivalPanels.tsx`; min-height utilities raised to 44 px, checkbox labels use
    `min-h-[44px]!`.
  - `df8b18577` row 2 — `GrowthAndSurvivalLab.tsx` `handleSaveTargetCurve` rejects zero valid
    points with a status message.
  - `cf34dcefe` row 3 — `GrowthAndSurvivalLab.tsx` `applyPresetSelection` keeps the selection on an
    empty preset and sets the status notice.
  - `d810e3705` row 7 — `GrowthSurvivalTab.tsx` empty copy names `Breeding Record`.
  - `4ba86c3fc` row 8 — `GrowthChartPlot.tsx` empty chart copy names `Edit Goal Curve`.
  - `f0d0c2df8` row 9 — `GrowthAnimalPicker.tsx` filtered-empty copy adds the next step.
  - `bad063ae2` row 10 — `GrowthAndSurvivalLab.tsx` legend renamed `Workspace Cohort Avg`.
- **Red-first proof:** the seven new tests were added to
  `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx` first and run against the
  base source: `7 failed | 23 passed (30)`. After the fixes, the focused file ran `30 passed (30)`.
- **Screenshots:** all under
  `docs/agent/state/keeper-walk-growth-2026-12-26/` (19 PNGs): `1280-empty-growth.png`,
  `1280-empty-survival.png`, `1280-small-herd-growth.png`, `1280-small-herd-adg.png`,
  `1280-small-herd-survival.png`, `1280-goal-editor-blank.png`,
  `1280-litter-milestones-modal.png`, `1280-herd-bulk-door.png`,
  `390-empty-growth.png`, `390-empty-survival.png`, `390-small-herd-growth.png`,
  `390-small-herd-adg.png`, `390-small-herd-survival.png`, `390-breeding-growth-door.png`,
  `390-herd-bulk-door.png`, `1280-small-herd-growth-after-fix.png`,
  `390-small-herd-growth-after-fix.png`, `390-picker-filter-empty-after-fix.png`,
  `1280-goal-editor-empty-error-after-fix.png`.
- **Checks:** on `walk/growth-2026-12-26` from fresh main `7dd878249`: `npx tsc --noEmit` exit
  0; focused `growthAndSurvivalLab.deep.render.test.tsx` 30 passed (30); `npm run build` exit 0
  (precache 121 entries / 4659.49 KiB); `npm run verify:gates` PASS, every gate in this half green.
  No dependency, deploy file, budget, keep-off row, scorecard or `prompts/master_system_prompt.md`
  was touched.
