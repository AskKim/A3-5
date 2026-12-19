# State: C10 show leg and C19 growth filters explained

**Last-Edited Timestamp:** 2026-12-15

**Branch:** `fix/unexplained-controls-2026-12-15`, cut from fresh `origin/main` at
`15ddf3ece` and merged with fresh `origin/main` `0ed1689d3` in merge commit `f523211cd`.

**Chat label:** `8dc5542` (signed in this file only; no wire entry was written and no
`casey` signature was used).

## PART 1 — FOR HUMANS

### What the brief asked for, and what fresh `main` actually had

Two things had moved on fresh `origin/main` before this job:

1. **C10 is a button again, not a checkbox.** Commit `14598d3bf` (already in `15ddf3ece`)
   replaced the care-form checkbox with a 44 px button that saves the show leg at once as
   its own `Show / Leg` entry. `Save Entry` still saves the rest of the form. The brief's
   "checkbox saved with the entry / left clear" wording describes the older control; this
   job did not change what the button does. The new line says what the current button
   actually does: pressing it saves the leg now as its own entry, `Save Entry` saves the
   form, and leaving it alone adds no leg.
2. **Both screens are behind hidden modules on fresh `main`.** `MODULE_STATUS.shows` is
   `hidden`, so the show-leg button does not render in a keeper build until Shows is on.
   `MODULE_STATUS.growth` is `hidden` by HIDE-GROWTH-1 (`246bd3f0f`), so the Growth &
   Survival Lab and its route chunk are omitted from the keeper build. No module status was
   changed by this job. The browser walk used `npm run build:audit` (all modules shipped)
   with the existing browser-local module override
   `pedigree.dev.moduleStatusOverrides.v1 = {"shows":"active","growth":"active","breeding":"active"}`
   so both controls could be walked and measured on the real screens.

### Before the change — what was on screen

Walked as a keeper on the built app (fresh profile, sample Rabbit herd), with the module
overrides above; fresh profile at each width. Care journal animal:
`Copper Creek Firestorm` (`/herd/`, active sample rabbit with a breed).

**C10 — care journal**

- Heading: `Weights, Show Legs & Care Journal (1 entry)` inside the animal record.
- Control: button `Earned Official Show Leg (+1 leg)`, 232 × 44 px at both widths
  (390: x 62, y 419; 1280: x 653, y 766), with `3 legs now` beside it.
- Nearest words: only `3 legs now`. No `aria-describedby`, no `title`, no line saying
  whether the leg saves with the entry or separately.
- What pressing it does: adds one `Show / Leg` entry straight away; the journal heading
  changes `(1 entry)` → `(2 entries)`, the notice reads `Show leg recorded. Copper Creek
  Firestorm now has 3 legs.`, the form stays open, and `Short summary` stays blank. It does
  not save the form; `Save Entry` is the separate control for that.

**C19 — Growth & Survival Lab**

- Heading: `Growth & Survival Lab`; subheading `Rabbit Rate of Gain & Litter Survival
  Analytics`; picker heading `Select Rabbits to Compare (4/8)`.
- Controls and nearest sentence: the three preset buttons `Multi-Weighed` (101 × 32),
  `Active Juniors` (94 × 32), `Largest Litter Cohort` (131 × 32) sat above one paragraph
  that explained only those three. The `All Sexes` select (aria-label `Filter comparison
  candidates by sex`, 105 × 36 at 390, 88 × 36 at 1280, options `All Sexes`, `Buck`,
  `Doe`) had no sentence, no `title` and no `aria-describedby`.
- What each control does when pressed: `Multi-Weighed` selects Ruby Rose and Blaze
  (2/8); `Active Juniors` selects Ruby Rose, Blaze, Cinder Cross and Onyx (4/8);
  `Largest Litter Cohort` selects Ruby Rose and Blaze (2/8). The sex select filters the
  candidate list: `All Sexes` 296 matching checkboxes across the screen, `Buck` 149,
  `Doe` 150; its options are unchanged.
- No horizontal overflow before: `innerWidth` = `documentElement.scrollWidth` =
  `body.scrollWidth` at 390 and 1280 (390 and 1280).

### After the change — what each control says now

**C10 — care journal**

- The button name is unchanged: `Earned Official Show Leg (+1 leg)`.
- Added directly beside it (same wrapping row, full-width line, `aria-describedby`
  `show-leg-save-note`):
  `Saves the leg now as its own entry. Save Entry saves the form; leaving this alone adds no leg.`
- Behaviour, handlers and counts are unchanged. Pressing still adds the same entry and
  notice; leaving it alone still adds no leg.

**C19 — Growth & Survival Lab**

- The existing paragraph keeps its three preset explanations and now ends with:
  `All Sexes shows every animal; choose Buck or Doe to narrow the list.`
- The three preset buttons and the sex select each carry
  `aria-describedby="growth-filter-help"` pointing at that one paragraph; no second
  instruction panel was added.
- Labels, options and filter logic are unchanged.

### Screenshots

Before and after at 390 × 844 and 1280 × 900, all under this folder:

- Before care: [before-care-390.png](./unexplained-controls-2026-12-15/before-care-390.png),
  [before-care-1280.png](./unexplained-controls-2026-12-15/before-care-1280.png);
  pressed: [before-care-pressed-390.png](./unexplained-controls-2026-12-15/before-care-pressed-390.png),
  [before-care-pressed-1280.png](./unexplained-controls-2026-12-15/before-care-pressed-1280.png)
- After care: [after-care-390.png](./unexplained-controls-2026-12-15/after-care-390.png),
  [after-care-1280.png](./unexplained-controls-2026-12-15/after-care-1280.png);
  pressed: [after-care-pressed-390.png](./unexplained-controls-2026-12-15/after-care-pressed-390.png),
  [after-care-pressed-1280.png](./unexplained-controls-2026-12-15/after-care-pressed-1280.png)
- Before growth: [before-growth-390.png](./unexplained-controls-2026-12-15/before-growth-390.png),
  [before-growth-1280.png](./unexplained-controls-2026-12-15/before-growth-1280.png)
- After growth: [after-growth-390.png](./unexplained-controls-2026-12-15/after-growth-390.png),
  [after-growth-1280.png](./unexplained-controls-2026-12-15/after-growth-1280.png)

The after walk measured `overflowOk = true` at both widths. At 390 × 844 the explanation
paragraph is 316 px wide (`scrollWidth` 316 = `clientWidth` 316), height 89 px, right edge
353 of 390; the controls' right edges are 138, 238, 168 and 353 of 390; document and body
`scrollWidth` are 390. At 1280 × 900 the paragraph is 378 px wide (378 = 378), right edge
427 of 1280; document and body `scrollWidth` are 1280. Console errors and page errors were
0 in both walks.

## PART 2 — FOR AI / DEVELOPERS

### The change

- `src/components/herd/HerdCareJournal.tsx`: added `aria-describedby="show-leg-save-note"`
  to the existing show-leg button and a `<p id="show-leg-save-note">` inside the same
  `flex flex-wrap` row after the count. No handler, state or button label changed.
- `src/components/GrowthAndSurvivalLab.tsx`: extended the existing help `<p>` with the
  dynamic sex-label sentence (`speciesProfile.maleLabel` / `speciesProfile.femaleLabel`),
  added `id="growth-filter-help"`, and added `aria-describedby="growth-filter-help"` to
  the three preset buttons and the sex select. No preset or filter logic changed.
- Tests changed in `src/components/__tests__/herdRegistry.render.test.tsx` and
  `src/components/__tests__/growthAndSurvivalLabResiduals.render.test.tsx`.
- No ceiling, budget, gate, deploy file, module status or wire file was touched.

### Red-first tests

- Added `says beside the show-leg button that pressing saves the leg now and leaving it
  alone adds no leg (C10)`. Before the source edit it failed with
  `AssertionError: expected null to be 'show-leg-save-note'`.
- Extended `says what each quick selection preset and the sex filter pick (C19)` to
  require the `All Sexes` sentence. Before the source edit it failed with
  `AssertionError: expected 'Multi-Weighed: up to 6 animals with t…' to contain 'All Sexes shows every animal; choose …'`.
- After the edits:
  `npx vitest run src/components/__tests__/herdRegistry.render.test.tsx src/components/__tests__/growthAndSurvivalLabResiduals.render.test.tsx`
  passed 55 of 55 tests in 2 files, and passed again (55 of 55) on the merged tree.
  `npx tsc --noEmit` exited 0 on the merged tree as well.

### Phone-width overflow check

The browser walk asserted no horizontal overflow and every control inside the viewport at
390 × 844 and 1280 × 900 (figures above; `overflowOk = true`). An extra run of
`REFLOW_AUDIT=1 npm run verify:reflow-browser` against the audit build produced 27
route-selection problems (`the app served "All Species — The Free Pedigree Project" instead
of the "<screen>" screen` for the visible routes at 400%, 360px and 200%) and no overflow
line from that run; that gate did not select routes in the audit build on this host, so it
is not claimed as a pass here and this job did not edit the gate.

### Entry-chunk room and where the words live

Keeper release build (`npm run build`, base `/`):

| Tree | Entry chunk | Bytes | Room under 372 KiB (380,928 B) |
| --- | --- | ---: | ---: |
| Fresh `origin/main` `15ddf3ece` before edit | `index-Dk9y2BGu.js` | 379,477 B | 1,451 B |
| This branch after edit (pre-merge) | `index-D-zw2pt2.js` | 379,477 B | 1,451 B |
| Merged tree, fresh main `0ed1689d3` + this change | `index-4joJVw80.js` | 379,477 B | 1,451 B |

Cost to the entry chunk: **0 B** on both the branch and the merged tree. The new show-leg
line lives in the lazy `HerdScreen` chunk (`HerdScreen-DnxBALal.js` in the release build
and `HerdScreen-DrVbxxFz.js` in the audit build); the growth sentence lives in the lazy
`GrowthAndSurvivalScreen-DbsExP3j.js` chunk in the audit build (49,833 B; omitted from the
keeper build by HIDE-GROWTH-1). Neither new string appears in the keeper entry chunk
(grep returned no match for `index-4joJVw80.js` as well as `index-D-zw2pt2.js`).
`npm run verify:bundle-budget` passed for both keeper and dev-preview directions;
`npm run verify:chunks` passed (107 chunks, 0 cycles, keeper budget 371 KiB entry). The
ceiling in `scripts/chunk-budget.json` was not edited.

### Checks and limits

- `npx tsc --noEmit`: exit 0.
- `npm run build` (release): exit 0; entry `dist/assets/index-D-zw2pt2.js` 379,477 B
  on the branch, and 379,477 B in `dist/assets/index-4joJVw80.js` on the merged tree with
  fresh main `0ed1689d3`.
- `npm run build:audit`: exit 0 (used for the browser walk while `shows` and `growth` are
  hidden on main).
- `npm run verify:bundle-budget`: PASS both directions; `npm run verify:chunks`: PASS
  (107 chunks, 626 edges, 0 cycles, keeper entry 371 KiB of 372 KiB).
- `npm run audit:docs -- --check`: 0 findings (3821 files, 69 READMEs).
- `npm run preflight:lint`: `PREFLIGHT_LINT_OK`.
- `npm run verify:gates`: PASS — every gate in this half is green on both the branch tree
  and the merged tree (it includes `audit:docs -- --check`, `verify:wire`,
  `verify:audit-budget -- --build` and the rest of `scripts/gates.json`).
- `npm run knowledge:write`: wrote `KNOWLEDGE_BASE.md`; `npm run verify:knowledge-base`
  passes.
- `git diff` touches only the two source files, two test files, `docs/README.md`,
  `docs/agent/README.md`, `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md`, this state page, its
  screenshots and `KNOWLEDGE_BASE.md`; nothing under `docs/agent/team/wire/` changed.
- `REFLOW_AUDIT=1 npm run verify:reflow-browser` was run as an extra check and failed on
  route selection for every visible route in the audit build (27 problems, all
  `served "All Species — The Free Pedigree Project" instead of the "<screen>" screen`);
  it reported no horizontal-overflow line. This is recorded as a failed extra check, not a
  pass, and is unrelated to the two copy changes.

- No real phone, touch tap or screen reader was used; the look and measurements are
  desktop Chromium at 390 × 844 and 1280 × 900.
- Because Shows and Growth are hidden on fresh `main`, the keeper build does not expose
  either screen without a module override; this job changed no module status and did not
  write a wire entry.
