SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Admin Quick Add — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### What was built

Kim asked for an **Admin Quick Add** button on the Add Rabbit Record screen so she can add a chosen
number of varied test rabbits quickly, with optional photos, without typing them by hand between
builds.

- **Button:** sits at the top right of the Add form header, same height and style family as the
  other header buttons. It is owned by the `admin` module the same way `AdminHeaderButton` is: it
  renders nothing when `isAppRouteEnabled('admin')` is false, and the keeper build stubs it to
  `() => null` and prunes its `quick-add` payload. No boot ceiling was raised.
- **Panel:** opens in place with count presets **10 / 50 / 250** and a custom number from 1 to 500.
  Each **Add** press uses a fresh random seed, so two batches never repeat ids or names. A plain
  result sits beside the controls: how many rabbits were added, how long it took, photo and care
  log counts, a **Clear** button, and a plain sentence when no photo pack was available.
- **Varied records:** realistic names (duplicates and unusual characters), breeds, varieties,
  sexes, birth dates, weights, tattoos, registrations, statuses, notes including long and empty
  text, owner/breeder and sale fields, care logs, empty or incomplete fields, and valid parent
  links to older opposite-sex animals already in the batch or herd. Every record is a normal save
  draft sent through the editor's existing `onSave` path; care logs go through the store's
  `addCareLog`.
- **Ownership:** every generated animal has a `qadd-a-<seed36>-<nnnn>` id and the tag
  `admin-quick-add` in its notes. Generated photos carry the tag in their caption and generated
  care logs carry it in their notes. **Clear** removes only rows matching those ownership predicates
  and leaves keeper, built-in sample and `stress-` rows untouched.
- **Backup and export choice:** generated rabbits are treated as **normal records** in backup and
  export, not hidden or excluded. They save through the same store path as any rabbit, so treating
  them differently would make a backup restore disagree with what the keeper sees. The panel says
  this plainly, and Clear is the way to remove them.
- **Photos:** a small JSON **photo pack** with 8 varied JPEGs derived from the repo's own
  `docs/agent/memory-map/photo.jpg` (resize, compress, rotate, crop, brightness, contrast, blur,
  noise, grayscale). It is hosted same-origin at `public/quick-add/quick-add-photo-pack.json`,
  which the CSP `connect-src 'self'` rule allows. The Admin → Installer builds page has a direct
  download link; the Quick Add panel can also load that downloaded file. The app caches the pack in
  `localStorage` so later batches work offline. Without the pack, generation still works with text
  only and says so plainly.

### Size numbers

- Pack: `public/quick-add/quick-add-photo-pack.json` is **263,429 bytes (257.25 KiB, about
  257 KB)**. It holds 8 JPEG photos:
  - `rabbit-bright.jpg` 480×480 — 74,208 B
  - `rabbit-dark.jpg` 360×360 — 24,328 B
  - `rabbit-blurry.jpg` 300×300 — 12,345 B
  - `rabbit-rotated.jpg` 320×240 — 19,568 B
  - `rabbit-crop-gray.jpg` 280×280 — 13,805 B
  - `rabbit-noisy.jpg` 240×240 — 16,543 B
  - `rabbit-tiny.jpg` 160×160 — 5,812 B
  - `rabbit-wide.jpg` 480×360 — 29,779 B
- The PWA precache glob does not include `.json` files, so the pack is **not precached** (it does
  not raise the keeper precache). The keeper build's hidden-payload removal reports 2 hidden
  payloads removed, 7,058 KiB: OCR plus this 257 KiB pack.
- Keeper build boot closure after the change: **25 chunks / 1,213 KiB**, under the unchanged
  1,213 KiB budget (`npm run build && npm run verify:chunks`, keeper build, base `/`). The entry
  chunk is 371 KiB. During the first pass the boot closure went 84 bytes over budget because the
  new mounted-panel stub row in `moduleHiderIds.ts` is bundled into the boot data chunk; a small
  shared `componentPanel` helper for same-name component stubs brought it back under the existing
  ceiling without changing any budget.

### Limits

- Proven by unit and jsdom render tests plus the production build checks; the Add form was not
  reopened in a real browser at phone width in this run, and no physical phone pass was run.
- The pack photos are all variants of one repo rabbit photo, so variety is in photo quality and
  crop, not different rabbits.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `7a35e65e9` on branch `freebuff/3d56f59e483bf1b57191b504`.
- **Code changes:**
  - `src/domain/adminQuickAdd.ts`: pure generator (`buildQuickAddBatch`) with mulberry32 seed,
    count normalisation `resolveQuickAddCount`, ownership predicates (`isQuickAddAnimal`,
    `isQuickAddPhoto`, `isQuickAddCareLog`) and `selectQuickAddRows`.
  - `src/app/ports/adminQuickAdd.ts`: same-origin fetch using `import.meta.env.BASE_URL`, schema
    validation, `localStorage` cache with `QUICK_ADD_PHOTO_PACK_LOCAL_KEY`, file load.
  - `src/components/AdminQuickAddButton.tsx`: admin-gated button and inline panel; sequential
    `onSave` and `onSaveLog` calls; Clear through `getStorageStressAdapter()` (`deleteAnimalPhotosBatch`
    or `deleteAnimalPhoto`, `deleteCareLog`, `deleteAnimalsBatch`) and `onAfterClear`.
  - `src/components/AnimalEditorModal.tsx`: mounts the admin-owned button on the Add form only,
    passing `speciesProfile`, `speciesAnimals`, snapshot and save/clear callbacks.
  - `src/components/herd/HerdOverlays.tsx`: supplies `store.addCareLog` and refreshes the snapshot
    after Clear with the existing `store.saveSpeciesProfile` path.
  - `src/app/ports/storageStress.ts`: optional `deleteCareLog(id)` on `StorageStressAdapterPort`.
  - `src/app/moduleHiderIds.ts`: `AdminQuickAddButton` in `MODULE_MOUNTED_PANELS.admin`,
    `admin: ['quick-add']` in `MODULE_BUILD_PAYLOADS`, and the `componentPanel` helper.
  - `src/components/AdminInstallerBuildsPage.tsx`: same-origin pack download link and plain text.
  - Generated: `public/quick-add/quick-add-photo-pack.json`, `scripts/hidden-payload-manifest.json`,
    `THIRD_PARTY_NOTICES.md` provenance row, `MODULES.md`, `EXTRACTION_INVENTORY.md`, README rows.
- **Tests (61 focused tests, 5 files):**
  - `src/domain/__tests__/adminQuickAdd.test.ts` (10): presets/custom validation, deterministic
    seed, fresh-seed difference, qadd/tag, not keeper/sample/stress, valid older opposite-sex
    parent links, variety and empty/long fields, pack vs no-pack, Clear selector with a real keeper
    animal, decoy `qadd-` id without tag, keeper photos/logs with copied tags.
  - `src/components/__tests__/adminQuickAddButton.render.test.tsx` (7): admin off hides, admin on
    shows panel, presets/custom counts, every press fresh seed, no-pack fallback text-only, cached
    pack offline with captioned photos, Clear deletes only generated ids/photos/logs and calls the
    refresh callback, care logs saved through the supplied path.
  - `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` (8): 7 existing plus the
    same-origin photo-pack download link.
  - `src/app/__tests__/hiddenOmissionPlan.test.ts` (35): updated hidden stub/payload expectations.
  - `src/components/__tests__/adminClusterIcons.test.ts` (1): new admin-cluster file added.
- **Checks:** `npx tsc --noEmit` passed; focused 5 files / 61 tests passed; `npm run build` passed;
  `npm run verify:chunks` passed at 1,213 KiB boot; `npm run verify:hidden-omission` passed;
  `verify:modules`, `verify:module-hidability`, `verify:active-adapter`, `verify:layers`,
  `verify:readmes`, `verify:structure`, `verify:inventory`, `verify:licence` passed.
- **Housekeeping:** see the state page for removed/kept scratch, claim and branch details.
