SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Admin Quick Add — `ADMIN-QUICK-ADD-1` (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

Kim asked for a button at the top center or right of **Add Rabbit Record** that says **Admin Quick
Add**. It belongs to the `admin` module: keeper builds hide it and stub its panel to `() => null`.
One press adds a chosen number of made-up rabbits, mixed randomly on every click. Text fields are
varied (names, breeds, dates, weights, tattoos, notes and edge cases). Photos come from a small
downloadable pool on the **Admin → Installer builds** page, cached on the device so it works offline
after one download; with no cached pack, quick add still works with text only.

Every generated rabbit gets a `qadd-` id and the `admin-quick-add` tag. Built-in `seed-` rows and
Storage Stress `stress-` rows are separate. The panel's own Clear action deletes only the generated
`qadd-` rows.

### What changed

- **Add Rabbit Record header:** `AnimalEditorModal` mounts `AdminQuickAddPanel` in its header row,
  wrapped in `ModuleOwned moduleId="admin"`, with the **Admin Quick Add** button top center/right
  before the close button.
- **Panel:** count presets `5`, `10`, `25`, `50` and a custom whole number from `1` to `200`; Add
  generates a fresh random batch every click; Clear shows the count of `qadd-` animals and photos
  currently selected from the snapshot and removes only those rows.
- **Generator:** `src/domain/adminQuickAdd.ts` creates `qadd-a-…` animals, `qadd-p-…` photos, and
  the `admin-quick-add` note/caption tag. Strict predicates and `selectAdminQuickAddIds` never match
  keeper, sample (`seed-`) or stress (`stress-`) rows.
- **Photo pack:** `public/admin-quick-add-pack.json` holds four varied rabbit photos (different
  dimensions, lighting and backgrounds) as JPEG data URLs with thumbnails. The Admin Installer
  builds page downloads the file, validates it, caches it in Cache Storage under a fixed virtual
  key, and offers the file itself as a download. The panel reads only the device cache; no pack
  still gives text-only rabbits.
- **Keeper build:** `AdminQuickAddPanel` is declared in `MODULE_MOUNTED_PANELS.admin` so the build
  plugin stubs it out of `AnimalEditorModal`; the Admin installer page leaves with `AdminScreen`.
  No boot ceiling, keeper chunk count, gate or master prompt was raised or edited.

### Limits

- **Browser walk follow-up:** [`ADMIN_QUICK_ADD_1_WALK_2026-12-18.md`](./ADMIN_QUICK_ADD_1_WALK_2026-12-18.md) records the real 390 × 844 and 1280 × 900 walk with screenshots: the original walk found `QADD-HEADER-1` and `QADD-CUSTOM-1` (3 of 5 checks passed), both are fixed in commit `00048feeb`, and the re-walk passes all 5 checks with 20 new screenshots; the photo pack works offline after one download.
- The changed screens were proved by focused tests, typecheck and production builds; they were not
  opened in a browser or on a physical phone in this run.
- The photo pack is a JSON download, not a ZIP, so it stays out of the PWA precache and is fetched
  only when the Admin page button is pressed. Its four photos are generated sample images.
- Random mixing is deterministic only when a test passes its own `random` function; in the app each
  click uses `Math.random` and the current clock.

## PART 2 — FOR AI / DEVELOPERS

- **Work order / base:** `ADMIN-QUICK-ADD-1`, relayed by Bea for Kim on 2026-12-17 19:34; branch
  `feat/admin-quick-add-1` from `origin/main` `7a35e65e9`, merged with later `origin/main` before
  landing. No claim file was created.
- **Domain:** `src/domain/adminQuickAdd.ts` exports `ADMIN_QUICK_ADD_TAG`, count presets, custom
  bounds, `buildAdminQuickAddBatch`, `clampAdminQuickAddCount`, strict per-table predicates and
  `selectAdminQuickAddIds`. Animal rows require `qadd-a-` ids and a note starting with the tag;
  photo rows require `qadd-p-` ids, a `qadd-a-` animal id and a caption starting with the tag.
- **Ports:** `src/app/ports/adminQuickAddRun.ts` holds `writeAdminQuickAddBatch` (animals first,
  then photos) and `clearAdminQuickAddIds` (photos first, then animals), taking the existing
  `getStorageStressAdapter` shape so no second active-adapter importer is added.
- **Pack:** `src/app/adminQuickAddPack.ts` parses the version-1 pack, reads/writes Cache API name
  `pedigree-admin-quick-add-pack-v1` at fixed key
  `https://pedigree.local/admin-quick-add-pack.v1.json`, and fetches using the current base URL.
  `AdminInstallerBuildsPage` uses it for the download/cache card; `AdminQuickAddPanel` uses
  `loadCachedAdminQuickAddPack` for device-cache-only reads.
- **UI:** `src/components/AdminQuickAddPanel.tsx` renders the top-header button and inline panel;
  `AnimalEditorModal.tsx` accepts optional `quickAddSnapshot`/`onQuickAddRefresh`; `HerdOverlays.tsx`
  passes the live snapshot and `store.resetDatabaseConnection()`; `herdScreenStoreProps.ts` exposes
  that existing store key in the herd facade.
- **Build/stub:** `src/app/moduleHiderIds.ts` lists the mounted panel under `admin`; keeper output
  omits `AdminScreen` and stubs `AdminQuickAddPanel`. To keep keeper boot under the unchanged
  1213 KiB ceiling, the repeated `MODULE_STATUS` status words were hoisted to two local constants
  (same values, no behavior change). To keep the dev preview at the unchanged 674-edge ceiling,
  `vite.config.ts` groups `DialogShell`, `ports/storageStress`, `domain/storageStress` and
  `adminQuickAddPack` into the existing lazy `DialogShell` chunk; both `AdminScreen` and
  `AnimalEditorModal` already load that chunk, so the dev build adds no chunk, no precache entry and
  one net static edge, and the keeper build's graph does not include those admin-only modules.
  `scripts/chunk-budget.json` was not edited.
- **Tests (red-first):** Before the implementation existed, these suites failed: `adminQuickAdd.test.ts`,
  `adminQuickAddPack.test.ts`, `adminQuickAddHiding.test.ts` and `adminQuickAdd.render.test.tsx`
  (4 failed suites; the hiding suite's keeper-absence assertions and the Clear-only-qadd assertions
  in the render suite failed). After implementation:
  - `src/domain/__tests__/adminQuickAdd.test.ts`: generator counts/fields/tags, random mixing,
    custom clamp, strict qadd-only selection and snapshot filtering.
  - `src/app/__tests__/adminQuickAddPack.test.ts`: pack parse/validation, cache round trip,
    download/cache fetch, and the real public pack (4 photos, varied dimensions).
  - `src/app/__tests__/adminQuickAddHiding.test.ts`: module hiding, mounted-panel stub declaration,
    omission plan and importer edges.
  - `src/components/__tests__/adminQuickAdd.render.test.tsx`: button visible with admin on, absent
    with admin hidden, Add creates tagged `qadd-` rows, Clear deletes only those rows and their
    photos.
  - `src/components/__tests__/adminInstallerBuildsQuickAddPack.test.tsx`: Admin page download,
    validation, cache write, download file and status text.
  - Updated `src/app/__tests__/storageStressHiding.test.ts` (port importers),
    `src/components/__tests__/adminClusterIcons.test.ts` (new panel in the icon guard) and
    `src/components/__tests__/support/herdStoreStub.ts` (`resetDatabaseConnection`).
- **Checks:** `npx tsc --noEmit` passed; 11 focused files / 81 tests passed; keeper `npm run
  build` and `npm run verify:chunks` passed (108 chunks, 630 static edges, boot 25 chunks / 1213 KiB,
  precache 129 entries / 4574 KiB); deploy-like dev preview
  (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/` then
  `verify-chunk-graph.ts`) passed (115 chunks, 674 static edges, precache 136 entries / 4939 KiB,
  boot 25 chunks / 1216 KiB); `verify:hidden-omission`, `verify:hidden-boot`,
  `verify:module-hidability`, `verify:active-adapter`, `verify:gates`, `audit:docs -- --check` and
  `verify:landing-tree` results are recorded in the state page.
