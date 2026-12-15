# HIDE-GROWTH-1 — Growth & Survival Lab ships hidden

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim, 2026-12-15 10:27 CST (HIDE-GROWTH-1): "I believe growth and survival lab is already in a module
and it needs hidden." `growth` is a content module id and already followed `breeding` in
`MODULE_OWNERS`, but its status was `active`. It now ships `hidden`, the same way economics, reports,
crm and feed already do, and it has a row on the module keep-off list.

While `growth` is hidden, a keeper sees:

- no `Growth` link in the desktop top bar, and no Growth button on the phone bar;
- no `Growth & Survival Lab` button on the Breeding screen;
- no `Growth Chart` button on an animal profile;
- no `Compare Rate of Gain (n)` button on the herd bulk-action bar;
- no `Litter Weight-Gain Milestones` card in the litter outcome dialog (its `+21d`, `+42d`, `+56d`
  and `Custom` presets and the sentence "Track litter totals at 21d, 42d, or 56d weaning to chart
  maternal milking & sire growth curves across seasons." leave with it, so the dialog stops collecting
  Growth data);
- no Growth & Survival Lab screen at `/growth/`: a direct load lands on the workspace with no Growth
  room and no Growth door.

Hiding is not deleting. Stored weights, target growth curves and stored litter weight milestones stay
in the database and ride through backups, exports and imports untouched. Saving another litter outcome
field while the card is hidden keeps the stored milestones: the hidden dialog does not collect or
delete them. No schema, migration, export/import code or analytics code changed. No other module was
touched, and no wording changed outside Growth's own doors.

The failing-first check is `src/components/__tests__/growthHiddenModule.render.test.tsx` (2 tests,
jsdom). On the tree before the switch flip, `MODULE_STATUS.growth` was `active` and the desktop
PrimaryNav still rendered the `Growth` link, so both tests failed. After the flip they pass.

## PART 2 — FOR AI / DEVELOPERS

### Module wiring

- `src/app/moduleHiderIds.ts`: `MODULE_STATUS.growth = 'hidden'` with Kim's HIDE-GROWTH-1 comment.
  `CONTENT_MODULE_IDS` and `MODULE_OWNERS.growth = 'breeding'` are unchanged.
- `src/app/moduleChangelog.ts`: added the `growth` label (`Growth & Survival Lab`) and terms
  (`Growth & Survival Lab`, `growth lab`, `growth chart`, `rate of gain`, `growth curves`).
- `src/app/adminModuleReference.ts`: updated the growth `hideNote` to name the removed doors, the
  hidden outcome milestones card and the stored data that stays readable.
- `docs/agent/state/MODULE_KEEP_OFF.md`: added the `growth` row with Kim's ruling and timestamp.
- `docs/agent/rules/MODULES_AND_OVERLAPS.md`: removed `growth` from the Active list and noted the
  2026-12-15 wool and growth rulings.
- `docs/agent/state/FRIEND_READY_FLOOR.md`: walk rows C19 and C21 now mark Growth hidden (C19 moot
  while hidden) instead of walking it.
- `CHANGELOG.md`: `npm run changelog:modules -- --write` added "Growth & Survival Lab is not in this
  build (`growth` is switched off for now)." (32 hidden modules reconciled).
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write` (`growth` row is now `hidden`).
- `scripts/verify-hidden-builds.ts`: re-pointed the old `owner-cascade` scenario (which used
  `growth`, now hidden at rest) to live screens `breeding`, `bench` and `memo` as `live-screens`;
  `scripts/README.md` row updated to match.

### Doors and sentences removed or gated

- `src/components/PrimaryNav.tsx`: the Growth link was already filtered by
  `isAppRouteEnabled('growth')`; no code change. It leaves the top bar while hidden (covered by the
  new failing-first test and updated `navBars.render.test.tsx` expectations).
- `src/components/BreedingScreen.tsx`: the `Growth & Survival Lab` button was already wrapped in
  `<ModuleOwned moduleId="growth">`; no code change. It leaves the screen while hidden.
- `src/components/herd/HerdCareJournal.tsx`: the `Growth Chart` button was already gated by
  `isAppRouteEnabled('growth') && onCompareGrowthForAnimals`; no code change. It leaves the animal
  profile while hidden.
- `src/components/herd/HerdBulkActionBar.tsx`: the `Compare Rate of Gain (n)` button was already
  gated by `isAppRouteEnabled('growth') && store.openGrowthCompareForAnimals`; no code change. It
  leaves the bulk bar while hidden.
- `src/components/breeding/LitterOutcomeModal.tsx`: wrapped the **Litter Weight-Gain Milestones**
  card in `<ModuleOwned moduleId="growth" label="Litter Weight-Gain Milestones">` (imported
  `ModuleOwned`). This removes the heading `Litter Weight-Gain Milestones (unit)`, the preset
  buttons `+21d`, `+42d`, `+56d`, `Custom`, the explanatory sentence about charting maternal milking
  and sire growth curves across seasons, and all milestone inputs/remove controls while hidden.
  Existing stored `litterWeightMilestones` still initialize in `useBreedingBindings` and pass through
  an outcome save (`normalizeLitterWeightMilestones` keeps them; checked by the updated hidden test).
- `src/components/routes/growth.tsx`: the build route stub already drops the Growth screen chunk when
  hidden; no code change. `dist/growth/` is absent after the build and `/growth/` falls back to the
  workspace home with no Growth room.

### Existing tests updated for the shipped-hidden module

- `src/components/__tests__/growthHiddenModule.render.test.tsx` (new failing-first suite; 2 tests).
- `src/components/__tests__/breedingScreen.deep.render.test.tsx`: hidden/active Growth button test,
  sandbox `growth` active override for the existing button and milestone-save tests.
- `src/components/__tests__/breedingScreenResiduals.render.test.tsx`: hidden test now also proves a
  stored milestone survives an outcome save; existing milestone tests set `growth` active.
- `src/components/__tests__/herdBulkActionBar.test.tsx`: growth compare test turns `growth` on.
- `src/components/__tests__/herdRegistry.render.test.tsx`: added `growth` to `FORCED_MODULES` for the
  active-direction tests; the hidden-module test still hides it.
- `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`: growth compare test turns
  `growth` on; overrides cleared after each test.
- `src/components/__tests__/moduleGating.render.test.tsx`: neighbour test forces `growth` on while
  checking healthReference hidden leaves Growth Chart in place.
- `src/components/__tests__/navBars.render.test.tsx`: top-bar expectations now list Bench and Memo,
  assert no Growth link, and keep the Growth route active-parent test.
- `src/domain/__tests__/routeDoors.test.ts`: growth door row carries `gatedBy: 'growth'`.
- `src/domain/__tests__/prerenderCanonical.test.ts`: named prerendered routes are now four; asserts
  `growth/index.html` is not emitted while hidden.

### Stored data and untouched code

No schema change, no migration, no export/import change, and no deletion of
`src/domain/growthAnalytics.ts` or its report callers. The `litterWeightMilestones` field stays on
`BreedingRecord`, is preserved by `useBreeding.ts` when a patch omits it, and the hidden outcome
save sends the existing normalized milestones back unchanged.

### Checks run

- Failing-first red (before the switch flip): `npx vitest run src/components/__tests__/growthHiddenModule.render.test.tsx` — 2 failed (status `active`; Growth link still rendered).
- Touched and directly related suites after merging `origin/main` `44b92ea45`: 10 files, 169 tests
  passed (`growthHiddenModule`, `moduleGating`, `navBars`, `herdBulkActionBar`, `herdRegistry`,
  `herdScreenBulkAndFilters`, `breedingScreen.deep`, `breedingScreenResiduals`, `routeDoors`,
  `prerenderCanonical`).
- Related hidden/route suites: 8 files — 105 tests passed after updating `prerenderCanonical.test.ts`
  (3/3; it had failed because hidden `growth` no longer emits `growth/index.html`).
- `npx tsc --noEmit`: exit 0.
- `npm run verify:keep-off`: PASS — 11 modules on the keep-off list stay hidden in the keeper build
  (`evans-importer, feed, crm, judge, genetics, calendar, shows, e-legs, journal, wool, growth`).
- `npm run verify:module-hidability`: PASS — 47 registered modules, every module has a way out of the
  build.
- `npm run verify:changelog-modules`: PASS — 32 hidden modules against 47 registered modules.
- `npm run build`: exit 0; hidden payload removal removed the OCR payload (6,800 KiB); `dist/growth/`
  is absent; entry chunk `index-BJvC0dnq.js` 376.53 kB; precache 127 entries (4362.71 KiB).
- `npm run verify:chunks`: PASS — 107 chunks, 617 static edges, 0 cycles; largest code chunk 368 KiB;
  precache 127 entries / 4365 KiB; boot 25 chunks / 1202 KiB. Non-failing warnings note the boot
  allowlist and hidden-set notices; no budget or allowlist was changed.
- `npm run verify:hidden-boot`: PASS — boot 25 chunks / 1202 KiB, 32 hidden modules, no hidden module
  costs first paint.
- `npm run verify:hidden-omission`: PASS — 16 hidden screens absent from `dist` and the precache
  (4365 KiB precached, budget 4488); 127/132 precache entries, 107/112 chunks.
- `npm run verify:gates`: PASS — every gate in this half is green (exit 0) on the merged tree.
- Merge with `origin/main` `44b92ea45`: resolved conflicts in `LitterOutcomeModal.tsx` (kept main's
  `DialogScrollBody` import plus `ModuleOwned`), `docs/agent/team/wire/chats.md` (kept both entries)
  and regenerated `INDEX.md`; reran `tsc --noEmit`, focused tests, build, post-build gates, browser
  look and `verify:gates` — all green.

### Browser look on the built app

Headless Chromium over `serveDist` on `dist/` (service workers blocked), fresh profiles, at
390 × 844 and 1280 × 900:

- Home / All Species, Dashboard, Herd, animal profile (Cinnamon Hollow Ember from the sample Rabbit
  herd), Breeding, the litter outcome dialog (`Log Kindling / Counts`) and direct `/growth/` load were
  checked at both sizes.
- Top bar at 1280 showed All Species, Dashboard, Herd, Bench, Breeding, Pedigree, Memo and Settings —
  no Growth link; phone bar at 390 showed All Species, Dashboard, Herd, Breeding, Pedigree — no Growth.
- Body text had zero matches for `Growth & Survival Lab`, `Growth Chart`, `Compare Rate of Gain` or
  `Growth`; no `a[href*="growth"]` links were present; the animal profile had no Growth Chart button;
  the litter outcome dialog had no `Litter Weight-Gain Milestones` card, `+21d` preset or growth
  sentence; `/growth/` in a fresh context landed on the workspace home with no Growth room.
- Console and page errors were empty on every screen at both sizes. The profile, breeding ledger and
  outcome dialog rendered normally with no dead heading or overflow.

### Files touched

- `src/app/moduleHiderIds.ts`, `src/app/moduleChangelog.ts`, `src/app/adminModuleReference.ts`
- `src/components/breeding/LitterOutcomeModal.tsx`
- Tests: `src/components/__tests__/growthHiddenModule.render.test.tsx` (new),
  `src/components/__tests__/breedingScreen.deep.render.test.tsx`,
  `src/components/__tests__/breedingScreenResiduals.render.test.tsx`,
  `src/components/__tests__/herdBulkActionBar.test.tsx`,
  `src/components/__tests__/herdRegistry.render.test.tsx`,
  `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`,
  `src/components/__tests__/moduleGating.render.test.tsx`,
  `src/components/__tests__/navBars.render.test.tsx`,
  `src/domain/__tests__/routeDoors.test.ts`, `src/domain/__tests__/prerenderCanonical.test.ts`
- Docs/generated: `docs/agent/state/MODULE_KEEP_OFF.md`, `docs/agent/state/hide-growth-1.md`,
  `docs/agent/rules/MODULES_AND_OVERLAPS.md`, `docs/agent/state/FRIEND_READY_FLOOR.md`,
  `docs/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`,
  `CHANGELOG.md`, `KNOWLEDGE_BASE.md`, `scripts/README.md`,
  `scripts/verify-hidden-builds.ts`

### Left alone

Growth analytics (`src/domain/growthAnalytics.ts`), reports callers, the Growth data model and
stored fields, backups/exports/imports, other modules, gates and budgets.

### Next exact step

Commit this tree and land it through `npm run land`; confirm the merge commit on `origin/main`, then
remove the scratch logs, screenshots and helper scripts from `/tmp` and the local preview server.
