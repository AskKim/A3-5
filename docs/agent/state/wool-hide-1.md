# WOOL-HIDE-1 — the Wool & Fiber panel ships behind a hidden module

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim found the Wool & Fiber harvest panel on every animal profile. Its header comment said it mounted
only when a wool module was on, but no wool module existed in the app. She asked for wool behind a
module that ships off: "wool has a ton of problems and is a very specialty situation that I'm not
qualified to assess if it is even correct."

Wool now has its own hideable module id, `wool`, and it ships `hidden`. It is on the keep-off list
beside reports, feed, the judge's notebook and the rest.

While `wool` is off, a keeper sees:

- no Wool & Fiber panel, save controls, delete controls or IAGARB scorecard on the animal profile;
- no wool, fiber or IAGARB words on the animal profile or herd screens;
- no wool section, line or column in formal pedigree HTML/PDF, shareable pedigree cards, breeder
  showcase, or show entry/remark documents;
- no IAGARB layout preset in the pedigree print style panel, and IAGARB styles fall back to the
  classic style.

Hiding is not deleting. Stored wool harvests stay in the database, stay in backups and restores, and
opening an app that already holds wool harvests produces no refusal or warning. The wool data model,
the IAGARB scoring maths and the panel's contents were not changed.

The failing-first check is `src/components/__tests__/woolHiddenModule.render.test.tsx`, beside the
existing module-hidability render checks. On the old tree it failed while `wool` was hidden because
the `Wool / Fiber Harvests & IAGARB Scoring` heading still rendered on the animal profile. It passes
now while hidden, and it also checks that the panel and documents return when the module is turned
on. It is not inside a gate that moves a threshold.

## PART 2 — FOR AI / DEVELOPERS

### Module wiring

- `src/app/moduleHiderIds.ts`: added `'wool'` to `CONTENT_MODULE_IDS`, set
  `MODULE_STATUS.wool = 'hidden'` with Kim's WOOL-HIDE-1 reason, and declared
  `MODULE_MOUNTED_PANELS.wool` stubbing `src/components/WoolHarvestPanel` export
  `WoolHarvestPanel`.
- `src/app/moduleCrosstalk.ts`: added `MODULE_TALKS_TO.wool = ['herd', 'pedigree', 'shows']`.
- `src/app/moduleChangelog.ts`: added wool label and terms for the changelog copy.
- `src/app/adminModuleReference.ts`: added the wool module reference row.
- `docs/agent/state/MODULE_KEEP_OFF.md`: added the `wool` keep-off row with Kim's reason and bumped
  the Last-Edited Timestamp to 2026-12-15.
- `CHANGELOG.md`: regenerated with `npm run changelog:modules` (32 hidden modules reconciled; `wool`
  noted as not in this build).
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write`.

### Visibility gates

- `src/components/herd/AnimalProfileView.tsx`: removed the duplicate lazy loader and wrapped the
  panel in `<ModuleOwned moduleId="wool" label="Wool & Fiber harvests">` with `Suspense` inside.
  `HerdScreen.tsx` passes the lazy component and now passes `woolModuleVisible` in pedigree options
  and hides the active-animal wool harvest list when the module is off.
- `src/components/herd/HerdOverlays.tsx` and `src/components/pedigree/PedigreeLinkParentDialog.tsx`:
  pass gated `woolHarvests` and `woolModuleVisible` into preview/print options.
- `src/components/print-preview/PedigreeStylePanel.tsx`: filters `iagarb_angora` out of layout and
  quick presets while hidden; effective layout falls back to `classic_standard`.
- `src/components/ShowsScreen.tsx`: hides the `Enter Fur / Wool` checkbox and passes
  `woolModuleVisible` into show document options.
- `src/domain/syncExportBuilders.ts`, `src/domain/pdf/pedigreePdf.ts`,
  `src/domain/shareablePedigreeCard.ts`, `src/domain/breederShowcase.ts` and
  `src/domain/showDocuments.ts`: document builders default `woolModuleVisible` to false, normalize
  `iagarb_angora` to classic while hidden, and omit wool/IAGARB sections, styles, columns, lines and
  totals when hidden. UI callers pass `isModulePanelOn('wool')`.
- `src/domain/dataHealthCheck.ts`: unchanged. Stored wool harvests are valid data and produce no
  warning; startup auto-repair does not touch non-auto-repairable orphan warnings. The new test
  checks a snapshot holding a stored wool harvest produces no health issue and is left untouched.

### Failing-first check

`src/components/__tests__/woolHiddenModule.render.test.tsx` (8 tests, jsdom) renders the real
`HerdScreen` with a stored wool harvest and the community/document builders while the registry marks
`wool` hidden, then turns `wool` on with sandbox overrides:

- hidden profile omits the panel, heading, controls and IAGARB words; active profile shows them;
- formal pedigree HTML, PDF bytes, shareable card and breeder showcase omit wool while hidden and
  include it when active;
- show entry form, plain-text summary and remark cards omit Fur/Wool while hidden and include it
  when active;
- stored wool harvest stays untouched and triggers no data-health warning/refusal;
- `PedigreeStylePanel` hides the IAGARB preset while hidden and offers it when active.

Red first: on the ungated tree the hidden-profile test failed with the
`Wool / Fiber Harvests & IAGARB Scoring` heading still rendered. Green after the gates.

Existing tests updated for the new hidden module and default-false document flag:
`moduleGating.render.test.tsx` (`NON_ROUTE_MODULE_IDS` includes `wool`),
`herdOverlays.render.test.tsx`, `syncAndExports.test.ts`, `breederShowcase.test.ts`,
`showDocuments.test.ts`, and `hiddenOmissionPlan.test.ts` (wool stub in the expected hidden-stub
list).

### Checks run

- Focused vitest run on the new suite plus affected module/overlay/document suites: 11 files, 192
  tests passed (new suite 8/8).
- `npm run lint` (`tsc --noEmit`): exit 0.
- `npm run build`: exit 0; hidden payload removal ran (OCR payload removed); the shipped
  `WoolHarvestPanel` chunk is a 58-byte `() => null` stub and panel-specific strings
  (`Log Wool Harvest`, `Delete wool harvest`, `Wool / Fiber Harvests &`, `IAGARB 7-Position`,
  `IAGARB Scoring`) are absent from `dist`.
- `npm run verify:chunks`: PASS — 108 chunks, 618 static edges, 0 cycles, largest code chunk
  372 KiB, boot 25 chunks / 1196 KiB, precache 128 entries / 4392 KiB. Non-failing warnings remain
  because the boot allowlist and hidden-set notices change with 28 hidden modules; no budget or
  allowlist was touched.
- `npm run verify:hidden-omission`: PASS — 15 hidden screens absent; the route-less `wool` notice
  names it as a hidden content module, while the actual panel code is replaced by the 58-byte stub.
- `npm run verify:gates`: PASS — all 54 gates green (after `npm run knowledge:write` refreshed the
  generated inventory and `npm run rules:load` wrote the sandbox receipt).
- `npm run verify:reflow-browser`: PASS — 37 rendered measurements across routes and viewports
  after installing Chromium and running `scripts/setup-browser-libs.sh` on the rootless host.
- Browser look: dev server on 3009 at 390 × 844 and 1280 × 900, sample Rabbit herd and animal
  profile; body text had zero `wool`, `fiber` or `iagarb` matches, console logs were empty, and the
  profile rendered without a dead heading or overflow. The sample herd carries no wool harvest, so
  the stored-harvest/no-warning path is covered by the new render test with a stored harvest.

### Files touched

- `src/app/moduleHiderIds.ts`, `src/app/moduleChangelog.ts`, `src/app/moduleCrosstalk.ts`,
  `src/app/adminModuleReference.ts`
- `src/components/HerdScreen.tsx`, `src/components/ShowsScreen.tsx`,
  `src/components/herd/AnimalProfileView.tsx`, `src/components/herd/HerdOverlays.tsx`,
  `src/components/pedigree/PedigreeLinkParentDialog.tsx`,
  `src/components/print-preview/PedigreeStylePanel.tsx`
- `src/domain/syncExportBuilders.ts`, `src/domain/pdf/pedigreePdf.ts`,
  `src/domain/shareablePedigreeCard.ts`, `src/domain/breederShowcase.ts`,
  `src/domain/showDocuments.ts`
- Tests: `src/components/__tests__/woolHiddenModule.render.test.tsx` (new),
  `src/components/__tests__/moduleGating.render.test.tsx`,
  `src/components/__tests__/herdOverlays.render.test.tsx`,
  `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/domain/__tests__/syncAndExports.test.ts`,
  `src/domain/__tests__/breederShowcase.test.ts`, `src/domain/__tests__/showDocuments.test.ts`
- Docs/generated: `docs/agent/state/MODULE_KEEP_OFF.md`, `docs/agent/state/wool-hide-1.md`,
  `docs/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`,
  `CHANGELOG.md`, `KNOWLEDGE_BASE.md`

### Left alone

`src/components/WoolHarvestPanel.tsx` (contents and stale header comment), `src/domain/woolFiber.ts`,
the wool data model, IAGARB scoring maths, other modules, gates and budgets.

### Next exact step

Commit this tree and land it through `npm run land`; confirm the merge commit on `origin/main`, then
remove the scratch logs and screenshots from `/tmp`.
