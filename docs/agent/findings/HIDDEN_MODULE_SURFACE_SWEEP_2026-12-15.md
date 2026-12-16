SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Hidden-module surface sweep, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

**Update, 2026-12-15:** after this sweep, Bea ruled the hidden Evans `.HTM` reader removed; the
`evans-importer` module id and its row were deleted, leaving 46 non-`tasks` ids.

## PART 1 — FOR HUMANS

A module that is switched off must cost nothing on screen: no record, door, count, button,
shortcut, field or label from that module should remain on a shared surface. This is the
class sweep of every hideable module except `tasks` (another chat is fixing `tasks`), not one
screen's walk.

### What I did

- Took every id from `MODULE_STATUS`, `FRAMEWORK_MODULE_IDS` and `CONTENT_MODULE_IDS` in
  `src/app/moduleHiderIds.ts` (47 non-`tasks` ids), and checked its ownership and hide note in
  `src/app/adminModuleReference.ts`.
- Took the hidden states with the Hide Module Helper's own browser override key
  (`pedigree.dev.moduleStatusOverrides.v1`, the key `Test Hide` writes), reloaded, and read the
  shared surfaces at **390 × 844** and **1280 × 900**: Settings (quick launcher grid, jump headings
  and header copy), Home (summary strip, sample-data door, species-card alerts, agenda untouched),
  the Rabbit hub (Cages & Pens, board, list, new-location form), Herd and the animal record
  (header doors, care journal, editor). `tasks` was skipped, and the Home agenda, Rabbit hub
  cage-card task lines and `CalendarSection.tsx` task rows were not edited.
- Walked all 14 active non-`tasks` modules with `Test Hide` at both widths. Modules that ship
  `hidden` were read in their shipped hidden state at both widths and their sources checked for
  doors and fields; where a hidden module was switched on to prove its own control still works,
  the test documents that switch.
- Fixed the cheap leaks red-first. Every fixed surface uses the module's own
  `isAppRouteEnabled('<id>')` predicate; no data, architecture, count or ceiling was moved.
- Browser build: local dev server, base `/`, workspace `Sweep Workspace` (Rabbit sample herd, 327
  records, 293 animals). Screenshots are in
  [`hidden-module-surface-sweep-2026-12-15/`](./hidden-module-surface-sweep-2026-12-15/). The
  saved PNGs were viewed after the pass; all show the app, not the Startup Recovery Guard that
  appeared during rapid reloads (its session markers were cleared before the retakes).

### Fixed leaks — commit `78630d092`

Commit **`78630d092`** ("Gate shared surfaces on the module that owns their doors and fields")
contains the source, tests and regenerated `KNOWLEDGE_BASE.md`. Before means the hidden state
seen in the sweep and caught by the red test; after means the same state in the browser and the
green test.

| Module off | Surface | Before | After |
| --- | --- | --- | --- |
| `development` | Settings quick launchers, About window | `Developer` button in Settings; `Development` door in About | Both gone; route still says switched off |
| `ics-calendar` | Settings header | Subtitle `appearance, calendar alerts, storage, and quick links` | Subtitle `appearance, storage, and quick links` |
| `herd` | Home sample-data strip and species alert doors | `Open Rabbit herd` button; `View Herd` and `Review` alert buttons | All three doors gone; alert wording and counts stay |
| `breeding` | Home summary strip and species-card alert | `Gestations` metric; `… Due Soon` alert and `View Breeding` button | Metric, alert and button gone |
| `bench` | Herd toolbar | `Bench` button | Gone |
| `growth` | Animal record and Herd bulk bar | `Growth Chart` button; `Compare Rate of Gain (n)` button | Both gone; weight and growth data stay |
| `pedigree` | Animal record header | `Pedigree Tree` button | Gone; read-only registration and show data stay |
| `shows` or `e-legs` | Care journal and animal editor | Heading `Weights, Show Legs & Care Journal`; `Earned Official Show Leg (+1 leg)` checkbox; `Show Legs Won` input | Heading `Weights & Care Journal`; checkbox and editor input gone when both are hidden |
| `feed` | Rabbit hub Cages & Pens, board, pen card, pen editor, new-location form | Header `feedlot links`; `Low Feed` chip; `Linked Feedlot Inventories` rollup with `Open Feed Ledger`; feed stock strip and `−1`/`+1` buttons; feed fields in pen editor and Add Location | All gone; `Low Feed` count and feedlot rollup stay hidden; maintenance fields and controls stay |
| `qr-codes` | Rabbit hub Cages & Pens header | Copy `QR cage cards` | Copy drops the suffix; QR card buttons and options were already gated |

Why the care-journal heading and show-leg controls were fixed: a field or button belongs to the
module that displays it. The read-only leg summary (`Show Legs / GC`, `Show Honors, GC Progress &
E-Leg Vault` and the E-Leg vault count) stays by the ruling in
[`KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md`](./KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md).

### Module-by-module sweep

`Test Hide` means the module is active in this tree and was switched off in the browser.
`shipped hidden` means its `MODULE_STATUS` word is already `hidden`, so its off state was read
directly. "390" and "1280" are what remained visible on the shared surfaces at each width.

| Module id | What I hid | Seen at 390 × 844 | Seen at 1280 × 900 | Fixed / commit | Left open — reason |
| --- | --- | --- | --- | --- | --- |
| `admin` | `Test Hide` | Nothing; Settings Admin, About prompts and admin-owned doors gated | Nothing | — | — |
| `development` | `Test Hide` | Settings `Developer` quick launcher; About `Development` door | Same | `78630d092` Settings and About gates | — |
| `documentation` | `shipped hidden` | Nothing; Settings and About guides doors gated | Nothing | — | — |
| `workflows` | follows `admin` | Nothing | Nothing | — | — |
| `prompts` | follows `admin` | Nothing; no About Prompts Directory door | Nothing | — | — |
| `suggestions` | follows `admin` | Nothing | Nothing | — | — |
| `hider-helper` | follows `admin` | Nothing on keeper surfaces | Nothing | — | — |
| `hide-module` | infrastructure | Nothing | Nothing | — | — |
| `importExport` | `Test Hide` | Nothing; `openHubDoor` is undefined, so hub buttons and cards leave | Nothing | — | — |
| `csv-importer` | `Test Hide` | Nothing; Import / Export hub remains its own module | Nothing | — | — |
| `csv-exporter` | `Test Hide` | Nothing | Nothing | — | — |
| `evans-importer` | `shipped hidden` | Nothing; source selector entry gated | Nothing | — | — |
| `herdboss` | `shipped hidden` | Nothing; hub card and transfer entries gated | Nothing | — | — |
| `pedigree-print` | `Test Hide` | Animal record `.HTM / PDF` button remains | Same | — | Open: `adminModuleReference.ts` hide note keeps the Formal Pedigree certificate and the pedigree screen's preview/print; owner decision whether the animal record `.HTM / PDF` button should follow. |
| `pedigree-cards` | `shipped hidden` | Nothing; editor showcase, herd catalog and profile showcase already gated | Nothing | — | — |
| `cage-cards` | `shipped hidden` | Nothing; cage-card buttons and batch layout title already gated | Nothing | — | — |
| `binder-export` | `shipped hidden` | Nothing; hub export card gated | Nothing | — | — |
| `report-dto` | `shipped hidden` | Nothing; hub export card gated | Nothing | — | — |
| `backup-vault` | `Test Hide` | Home backup wording and Settings backup/export card remain; E-Leg Vault is the `e-legs` read-only summary | Same | — | Open: hide note keeps native JSON/ZIP/SQLite backup and restore as disaster recovery; only the hub local-vault panel and telemetry tile leave. |
| `ics-calendar` | `Test Hide` | Settings header `appearance, calendar alerts, storage, and quick links` | Same | `78630d092` Settings copy gate | — |
| `ocr-parser` | `shipped hidden` | Nothing; scanner door gated | Nothing | — | — |
| `p2p-sync` | `shipped hidden` | Settings section 6 `Backup, Sync, Install & Shortcuts`, `Multi-device transfer status`, `BACKUP, SYNC & HEALTH LIBRARY` at sweep time | Same at sweep time | Fixed on `origin/main` by `715f70dfd` (merged before landing; not this branch's fix) | None after the merge: the section headings/subtitle now name only present modules and restore strings point at `Backup, Install & Shortcuts`. |
| `cloud-sync` | `shipped hidden` | Same Settings section 6 copy at sweep time; quota alert already gated | Same at sweep time | Fixed on `origin/main` by `715f70dfd` (merged before landing; not this branch's fix) | None after the merge. |
| `dashboard` | `Test Hide` | Home species card `Open Hub`; alert buttons `Inspect Cages` and `Do Tasks` still open the dashboard route | Same | — | Open: Home is shared content and needs a fallback route decision when `dashboard` is hidden (architecture). |
| `herd` | `Test Hide` | Home `Open Rabbit herd`; species alert doors `View Herd` and `Review` | Same | `78630d092` Home sample-door and alert-door gates | — |
| `bench` | `Test Hide` | Herd toolbar `Bench` | Same | `78630d092` HerdScreen gate | — |
| `breeding` | `Test Hide` | Home summary `Gestations`; species-card `Due Soon` alert and `View Breeding` | Same | `78630d092` Home gates | Home agenda births untouched by instruction (separate `tasks` chat). |
| `growth` | `Test Hide` | Animal record `Growth Chart`; Herd bulk bar `Compare Rate of Gain` (Breeding Growth Lab button already gated) | Same | `78630d092` HerdCareJournal and HerdBulkActionBar gates | — |
| `pedigree` | `Test Hide` | Animal record `Pedigree Tree` | Same | `78630d092` AnimalProfileView gate | — |
| `feed` | `shipped hidden` | Rabbit hub Cages header `feedlot links`; `Low Feed` chip; `Linked Feedlot Inventories` rollup and `Open Feed Ledger`; pen-card feed strip and stock buttons; pen-editor and Add Location feed fields | Same | `78630d092` Cages header, board, pen card, pen editor and new-location gates | — |
| `economics` | `shipped hidden` | Nothing; acquisition cost, pair logging and analytics panels already gated | Nothing | — | — |
| `crm` | `shipped hidden` | Nothing; hub launchers and cards gated | Nothing | — | — |
| `reports` | `shipped hidden` | Nothing; hub launchers and cards gated | Nothing | — | — |
| `memo` | `Test Hide` | Nothing; Home memo pad and reminder already gated | Nothing | — | — |
| `journal` | `shipped hidden` | Nothing | Nothing | — | — |
| `judge` | `shipped hidden` | Nothing; hub launchers and cards gated | Nothing | — | — |
| `genetics` | `shipped hidden` | Nothing; profile panel, carrier filter and pedigree panels already gated | Nothing | — | — |
| `shows` | `shipped hidden` | Care journal heading and `Earned Official Show Leg` checkbox; editor `Show Legs Won`; read-only leg summary stays | Same | `78630d092` HerdCareJournal and AnimalEditorModal gates | Read-only `Show Legs / GC`, `Show Honors, GC Progress & E-Leg Vault` and stored care-log types stay by ruling / stored-data compatibility. |
| `e-legs` | `shipped hidden` | Same care-journal heading and checkbox; E-Leg writer/viewer already gated | Same | `78630d092` same `shows or e-legs` gate | Same read-only summary and vault-count ruling. |
| `leg-entry` | `shipped hidden` | Nothing; inline leg-entry button already `ModuleOwned` | Nothing | — | — |
| `calendar` | `shipped hidden` | Nothing; route, Settings subunit and pulse cards gated | Nothing | — | — |
| `healthReference` | `shipped hidden` | Settings section 6 heading copy named Health Library at sweep time; Health Wikis buttons already gated | Same at sweep time | Fixed on `origin/main` by `715f70dfd` (merged before landing; not this branch's fix) | None after the merge. |
| `binder` | `shipped hidden` | Nothing; hub binder door gated | Nothing | — | — |
| `qr-codes` | `shipped hidden` | Rabbit hub Cages header copy `QR cage cards` | Same | `78630d092` SpeciesCagesHeader copy gate | — |
| `youth-4h-books` | `shipped hidden` | Nothing; hub books card gated | Nothing | — | — |
| `youth-ffa-books` | `shipped hidden` | Nothing; hub books card gated | Nothing | — | — |
| `wool` | `shipped hidden` | Nothing; profile panel already `ModuleOwned`, pedigree/show panels gated | Nothing | — | — |

### Durable check

No static gate was added: deciding from source text that a shared surface "names a module's ids"
needs a guessed per-string ownership list, and a word scan would cry wolf on shared words such as
`Herd`, `Bench`, `Feed`, `Show` and `Pedigree` in comments, imports and other modules' tests; the
durable proof for this class is instead the red-first render tests added to the existing suites,
one per fixed shared surface.

### Proof

- Red first (before the fix): `npx vitest run` on the 10 touched suites — **10 files failed,
  17 tests failed, 203 passed**. The failures named the visible leaks: Home `Gestations`,
  `View Breeding`, `Open Rabbit herd`, `View Herd`, `Review`; Settings `Developer` and
  `calendar alerts`; Herd `Bench`, `Compare Rate of Gain`, `Growth Chart`; the care-journal
  show-leg checkbox and heading; the animal editor `Show Legs Won`; the feed filter, rollup,
  ledger, pen-card stock and Add Location fields. The About window's own red run was **1 failed,
  3 passed** for the `Development` door.
- Green after: the same 10 suites plus `componentsScreenPanelsResiduals.test.tsx` —
  **11 files passed, 286 tests passed**; `aboutModal.render.test.tsx` — **4 tests passed**;
  `routeDoors.test.ts` — **5 tests passed**; `hiddenModuleDoors.render.test.tsx`,
  `hiddenModuleFieldHomes.render.test.tsx` and `speciesDashboardScreenFlows.render.test.tsx` —
  **3 files passed, 12 tests passed**.
- Browser after checks at 390 and 1280 on the dev server, base `/`:
  - Home with `breeding` and `herd` hidden: `Gestations`, `Due Soon`, `View Breeding`,
    `Open Rabbit herd`, `View Herd`, `Review` all absent; screenshots
    [`home-hidden-breeding-herd-390.png`](./hidden-module-surface-sweep-2026-12-15/home-hidden-breeding-herd-390.png) and
    [`home-hidden-breeding-herd-1280.png`](./hidden-module-surface-sweep-2026-12-15/home-hidden-breeding-herd-1280.png).
  - Settings with `development` and `ics-calendar` hidden: no `Developer` button and no
    `calendar alerts`; screenshots
    [`settings-hidden-development-ics-390.png`](./hidden-module-surface-sweep-2026-12-15/settings-hidden-development-ics-390.png) and
    [`settings-hidden-development-ics-1280.png`](./hidden-module-surface-sweep-2026-12-15/settings-hidden-development-ics-1280.png).
  - Herd and animal record with `bench`, `growth`, `pedigree`, `shows` and `e-legs` hidden: no
    `Bench`, no `Compare Rate of Gain`, no `Growth Chart`, no `Pedigree Tree`, heading
    `Weights & Care Journal`, no `Earned Official Show Leg` checkbox; screenshots
    [`herd-bulk-growth-hidden-390.png`](./hidden-module-surface-sweep-2026-12-15/herd-bulk-growth-hidden-390.png),
    [`herd-bulk-growth-hidden-1280.png`](./hidden-module-surface-sweep-2026-12-15/herd-bulk-growth-hidden-1280.png),
    [`animal-hidden-growth-pedigree-shows-390.png`](./hidden-module-surface-sweep-2026-12-15/animal-hidden-growth-pedigree-shows-390.png),
    [`animal-hidden-growth-pedigree-shows-1280.png`](./hidden-module-surface-sweep-2026-12-15/animal-hidden-growth-pedigree-shows-1280.png),
    [`animal-care-journal-hidden-shows-390.png`](./hidden-module-surface-sweep-2026-12-15/animal-care-journal-hidden-shows-390.png) and
    [`animal-care-journal-hidden-shows-1280.png`](./hidden-module-surface-sweep-2026-12-15/animal-care-journal-hidden-shows-1280.png).
  - Rabbit hub with `feed` and `qr-codes` hidden: subtitle is only `Visual hutch-row board`, no
    `Low Feed`, no `Linked Feedlot Inventories`, no `Open Feed Ledger`; Add Location offers
    `+ Recurring Maintenance (Optional)` with maintenance and no feed fields; screenshots
    [`rabbit-hub-cages-feed-hidden-390.png`](./hidden-module-surface-sweep-2026-12-15/rabbit-hub-cages-feed-hidden-390.png),
    [`rabbit-hub-cages-feed-hidden-1280.png`](./hidden-module-surface-sweep-2026-12-15/rabbit-hub-cages-feed-hidden-1280.png),
    [`rabbit-hub-new-location-feed-hidden-390.png`](./hidden-module-surface-sweep-2026-12-15/rabbit-hub-new-location-feed-hidden-390.png) and
    [`rabbit-hub-new-location-feed-hidden-1280.png`](./hidden-module-surface-sweep-2026-12-15/rabbit-hub-new-location-feed-hidden-1280.png).
- `npx tsc --noEmit` — exit 0.
- `npm run build` — PASS, keeper build base `/`.
- On the merged tree with `origin/main`: `npx vitest run` on 15 focused files — **15 files
  passed, 308 tests passed**.
- `npm run verify:chunks` — PASS, keeper build base `/`: 108 chunks, 621 static edges, 0 cycles;
  largest code chunk 372 KiB; precache 128 entries / 4421 KiB; boot 25 chunks / 1205 KiB; no
  budget moved.
- `npm run verify:hidden-omission` — PASS: 15 hidden screens absent from `dist` and precache;
  4421 KiB precached (budget 4488); 128/132 precache entries, 108/112 chunks.
- `npm run verify:gates` — PASS on the merged tree (56 gates; see the landed tip in the final
  report).

## PART 2 — FOR AI / DEVELOPERS

- **Id source and predicate.** The 47 non-`tasks` ids come from `FRAMEWORK_MODULE_IDS`,
  `CONTENT_MODULE_IDS` and `MODULE_STATUS` in `src/app/moduleHiderIds.ts`. Every fix reads
  `isAppRouteEnabled('<id>')` from `src/app/ModuleHider.ts`; `shows` and `e-legs` use the OR of the
  two predicates; `growth` is still owned by `breeding` through `MODULE_OWNERS`.
- **Fixed files in `78630d092`.** `SettingsOverviewPanel.tsx`, `AboutModal.tsx`,
  `HomeSpeciesScreen.tsx`, `HerdScreen.tsx`, `AnimalProfileView.tsx`, `HerdCareJournal.tsx`,
  `HerdBulkActionBar.tsx`, `AnimalEditorModal.tsx`, `FacilityPenBoard.tsx`,
  `FacilityPenCard.tsx`, `FacilityPenEditDraft.tsx`, `SpeciesCagesHeader.tsx`,
  `CagesNewCageForm.tsx`; tests in the eleven matching `src/components/__tests__/` suites plus
  `aboutModal.render.test.tsx`. `KNOWLEDGE_BASE.md` was regenerated with
  `npm run knowledge:write`.
- **Test shape.** Existing suites gained HIDDEN/FORCED module switches or sandbox overrides and
  assert the hidden direction and, where the existing suite already exercised the control, the
  active direction. Red-first runs failed on the old tree (10 files / 17 tests; About 1 test) and
  passed after the gates (11 files / 286 tests; About 4 tests). No suite was skipped and no
  assertion was loosened.
- **No new gate.** `scripts/gates.json`, `package.json` gate counts and every ceiling/budget are
  unchanged. The one-sentence reason is in Part 1 under "Durable check".
- **Open code paths.** `HomeSpeciesScreen.tsx` still calls `onOpenSpecies(sp.name, 'dashboard')`
  from the species-card hub/alerts (needs a fallback route decision); `AnimalProfileView.tsx` keeps
  `.HTM / PDF` by `pedigree-print`'s hide note; `feed`/`shows`/`e-legs` read-only summaries stay per
  the 2026-12-15 legs ruling. The Settings section 6 copy seen during the sweep was fixed upstream
  by `715f70dfd` and is no longer open on the landed tree; the `tasks` pointers (skipped here) landed
  in that same upstream work.
