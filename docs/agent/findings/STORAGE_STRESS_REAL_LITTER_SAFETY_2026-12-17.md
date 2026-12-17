SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Storage Stress against a keeper's real litter — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

### The short answer

**A real defect was found and fixed.** Before the fix, Storage Stress decided that a row belonged to it only by the `stress-` id prefix. A keeper backup restored through Settings → Import/Export could contain a Rabbit animal with an id such as `stress-a-999999`; Storage Stress marked it, enabled Clear, and Clear deleted that keeper animal. The defect id is **`STRESS-KEEPER-1`**. The fix now requires full per-table ownership (stress species, generated id shape and the `storage-stress-generated` tag), and it blocks every run while a keeper row uses a reserved generated id shape.

After the fix, the restored `stress-a-999999` keeper animal was not marked, Clear stayed disabled, Small was disabled, and the page refused the run. A second restored backup with arbitrary keeper ids starting `stress-` (`stress-keeper-dam`, `stress-keeper-breeding`, `stress-keeper-photo`, `stress-keeper-profile`) ran Small, wrote 361 stress rows, and cleared those 361 rows while every keeper row survived. A clean keeper workspace was also taken through Small, Cancel, Small again, Clear, reload and the phone-width check without losing any keeper data.

### Build, browser and viewports

- **Base:** fresh `origin/main` `8dd103043c253b2f28880946d3ca10fbc96d7efc`.
- **Pre-fix build:** `npm run build:audit`; entry `assets/index-Cklkiy-x.js`; `builtAt` `2026-12-17T16:07:41.066Z`; `commit` `8dd10304`; `dev` false.
- **Fixed build:** `npm run build:audit`; entry `assets/index-Cnsjko5J.js`; `builtAt` `2026-12-17T16:29:36.285Z`; `commit` `8dd10304`; `appVersion` `0.1.0-alpha.3`; `dev` false; entry 390,515 B; entry sha256 `1dcf23b0816fa13fc17ee58160f60eb9eaabedf56b1d7454a471e9a472033b64`.
- **Build kind and hidden route:** audit build, served from `/tmp/stress-serve-fixed` on port 3001 through the chat preview host `https://pv-9da116a83982-agent37-dc2b25ae-b2e5-47d3-a5bc-4059a9e17298.freebuff.site/`. The hidden admin module was enabled in localStorage with `pedigree.dev.moduleStatusOverrides.v1 = {"admin":"active","reports":"active","economics":"active"}` so Settings → Admin → Storage Stress could be opened. No production keeper behaviour or module gate was changed.
- **Browser:** cloud preview Chromium, `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36`. Desktop viewport 1280 × 900. Phone-width pass 390 × 844. This is a desktop browser with an emulated phone viewport, not an iPhone or an installed PWA.
- **Workspace:** built through the normal UI in empty mode for Rabbit, named `Stress Safety Walk`.

### Keeper workspace built before any stress run

Counts: **14 animals** (2 active parents and 12 kits), **1 breeding**, **1 care log**, **1 photo**, **1 species profile**, **6 tasks** (`1 species · 6 chores` in the UI), and workspace settings.

**Settings:** workspace name `Stress Safety Walk`; breeder name `Walk Keeper`; breeder email `keeper@example.com`; breeder address `12 Stress Lane`; breeder location `Test County, KS`; default species `Rabbit`; default generations `5`; preferred unit `lbs_oz`; theme `dark`; initial workspace mode `empty`; setup completed `2026-12-17T16:10:44.120Z`.

**Animals:**

| Name | Id | Sex | Status |
| --- | --- | --- | --- |
| Walk Dam | `e2ff8772-f9a4-4e38-a009-da107d97282f` | Female | Active |
| Walk Sire | `80961c94-272f-46bd-87d1-c6a983013760` | Male | Active |
| Walk Dam Kit #1 | `5e454405-c093-45a9-8df7-20b436f244cc` | Female | Kit |
| Walk Dam Kit #2 | `33ca476c-daad-4500-9e93-fc1ae0805df1` | Male | Kit |
| Walk Dam Kit #3 | `351cd891-3d7b-4ba0-90e6-bdf9b4d65272` | Female | Kit |
| Walk Dam Kit #4 | `0c76c268-de7c-4b96-b59f-c66fcdbe6c28` | Male | Kit |
| Walk Dam Kit #5 | `766ee96a-7d86-4e60-bfe1-bc91b239df79` | Female | Kit |
| Walk Dam Kit #6 | `962ee3ee-fef4-4b02-b62f-d42cfb45903e` | Male | Kit |
| Walk Dam Kit #7 | `36e5c500-2ee3-4703-99a3-88eadefa7d1d` | Female | Kit |
| Walk Dam Kit #8 | `f4f71b0d-4069-4226-a8d7-53fd8ba9673d` | Male | Kit |
| Walk Dam Kit #9 | `9ae3e843-f692-4641-9046-d457fe0d9a2a` | Female | Kit |
| Walk Dam Kit #10 | `5a7bd746-e8bc-4c08-8425-63a837e805a5` | Male | Kit |
| Walk Dam Kit #11 | `238342d1-ca84-423c-97c9-bd18dfa21c7b` | Female | Kit |
| Walk Dam Kit #12 | `3e5dcc36-ec2b-4711-bf21-de2fb6c38661` | Male | Kit |

All 14 are breed `New Zealand`. Every kit has Walk Dam as dam and Walk Sire as sire.

**Breeding:** id `16f5fd8b-5a89-4147-b3ff-f6cd02e27e5b`; Rabbit; sire Walk Sire; dam Walk Dam; status `Born`; bred `2026-12-17`; expected due `2027-01-17`; actual birth `2026-12-17`; live count 12; stillborn 0; weaned 0; offspring created true; notes `Keeper walkthrough pairing`.

**Care log:** id `2fa27865-6f29-4273-a466-cbec7ce5172d`; Rabbit; animal Walk Dam; type `Weight Check`; date `2026-12-17`; title `Baseline weight walk`; weight 3,856 g (8 lb 8 oz); notes `Keeper care log`.

**Photo:** id `f9d5dacf-90b3-4cc4-b4f5-5a635bd4b4b3`; animal Walk Dam; stored as `image/webp`; caption empty; hub showed `1 photo · 1.2 KB`. A 320 × 240 PNG of 1.2 KB was uploaded and the app stored the optimized WebP.

**Species profile:** id `species-rabbit`; name `Rabbit`; gestation days 31; all other species settings kept.

**Tasks (6):** `23fc5e4d-9e11-4cb6-9a62-3336f4e02f46` Palpation Check; `77153b7d-838c-43ff-825e-0e9add994cc5` Remove & Clean Nestbox; `5e1bb11e-9a0a-47a3-8a25-47e112208984` Place Nestbox; `399ca7b4-ad35-48b6-a78d-54cf878950dd` Rebreed Readiness Check; `d8b207df-abab-4881-98e9-d132ac8be88e` Expected Kindling Check & Kit Count; `1966c685-a84a-4042-9b0e-b3e62b6e6243` Wean Kits.

**The 12-kit case:** the current build did recreate 12 kit animal records by entering `Live Born 12` and `Stillborn 0`, then saving the litter outcome with kits added to the herd. The Rabbit preset has `recordStillbornOffspring: false`; entering 10 live plus 2 stillborn on this build creates only 10 kit animal records. That is why the walk used 12 live, 0 stillborn. Kim's existing test litter is not changed by this report.

### Baseline Storage Stress state before any run

With all keeper rows present, Settings → Admin → Storage Stress showed:

- `Keeper rows found there: 0. Rows Clear will remove now: 0.`
- `Rows now marked: 0.`
- Clear button disabled.

### Before the fix: normal run, Cancel, run again, Clear

1. **Small run 1.** Exact result lines: `361 of 361 rows this run · 0 already on disk · 291 ms`; `Finished: Small`; `361 rows in 0.3 seconds`; `1,241 rows per second.` The page showed 361 rows marked and `Rows Clear will remove now: 361`. The after-Small export held 314 animals (14 Rabbit keeper animals plus 300 stress animals), 31 breedings (1 keeper plus 30 stress), 31 photos (1 keeper plus 30 stress), 1 care log, 2 species profiles (keeper `species-rabbit` plus `stress-species`) and 6 tasks. Stress ids used `stress-a-*`, `stress-b-*`, `stress-p-*` and profile `stress-species`. No baseline keeper id was missing or marked.
2. **Clear confirmation and Cancel.** The page showed `Remove 361 marked rows?` and `This deletes the stress rows, the photos they hold, this app's duplicate copy and its scratch files. It cannot be undone; your own records are not touched.` The buttons were `Yes, remove 361 rows` and `No, keep them`. Pressing `No, keep them` closed the confirmation, left 361 rows marked, and kept the 314 animals, 31 breedings, 2 species and 31 photos.
3. **Small run 2.** Exact result lines: `361 of 361 rows this run · 361 already on disk · 477 ms`; `361 rows in 0.5 seconds`; `757 rows per second.` The page showed 361 rows marked.
4. **Clear.** The result read `Cleared`, then `Removed 361 rows in 303 ms. Whole-site browser storage estimate: 93 KiB down in the browser estimate... Only rows with the stress- prefix were touched.` Marked rows became 0; Clear became disabled; the hub showed `14 animals · 1 breeding` and `1 species · 6 chores`. The export after Clear matched the baseline for every keeper animal (both parents and all 12 kits), breeding, care log, photo, species profile, 6 tasks and settings except the expected `settings.updatedAt` change. No stress row remained. After reload the hub still showed 14 animals, 1 breeding, 1 photo and 1 species, and Storage Stress showed 0 marked and Clear disabled.

### Defect `STRESS-KEEPER-1`: pre-fix proof

Through the normal restore UI (Settings → Import/Export → `Restore / Replace (.JSON / .ZIP)` → Pre-Restore Inspector → `Confirm & Replace App Data`), I restored a copy of the keeper backup with one change: Walk Sire's id was replaced by `stress-a-999999`, with every reference updated. The app reported `Restored 14 animals (14 active, 0 archived) & 1 photo from JSON backup.`

Storage Stress then showed:

- `Keeper rows found there: 0. Rows Clear will remove now: 1.`
- `Rows now marked: 1.`
- Clear button enabled.

The Clear confirmation said `Remove 1 marked rows?` (existing wording). After confirming, the page said `Cleared`, `Removed 1 rows in 65 ms... Only rows with the stress- prefix were touched.` The hub dropped to `13 animals · 1 breeding`. Walk Sire had been deleted. This is a normal app path: a restored backup preserved the keeper animal's `stress-a-999999` id, Storage Stress marked it by prefix alone, and Clear removed it.

**Is a matching keeper row reachable through a normal app path?** Yes, through backup restore. Animals added through the normal UI get UUID ids such as `e2ff8772-f9a4-4e38-a009-da107d97282f`, so normal adding does not create a `stress-` id. Backup restore accepts the ids stored in the backup and does not rewrite `stress-a-999999`, so the bad state is reachable without developer tools. The separate import path was not driven in this walk. The UI has no normal custom-id field that produced a `stress-` id.

### The fix

`STRESS-KEEPER-1` was fixed in `src/domain/storageStress.ts` and `src/components/StorageStressPage.tsx`:

- A row is owned by Storage Stress only when **all** of these match its table:
  - animal: species `Storage Stress`, id shape `stress-a-<digits>`, notes exactly `storage-stress-generated`;
  - breeding: species `Storage Stress`, id shape `stress-b-<digits>`, notes exactly `storage-stress-generated`;
  - photo: species `Storage Stress`, id shape `stress-p-<digits>`, caption starts with `storage-stress-generated`;
  - species profile: id `stress-species`, name `Storage Stress`, memo text exactly `storage-stress-generated`.
- Marking, Clear, export and the Clearable-row count all use those strict predicates.
- A new blocker count, `countKeeperRowsBlockingStorageStress`, counts:
  - any row not owned by the tool that sits in the `Storage Stress` species (including a keeper species profile named `Storage Stress`);
  - any keeper animal, breeding or photo in another species whose id uses a reserved generated shape (`stress-a-<digits>`, `stress-b-<digits>`, `stress-p-<digits>`);
  - any keeper species profile with id `stress-species` or name `Storage Stress`.
- While that blocker count is above 0, Small and the other presets and Find edges are disabled, and run or edge attempts are refused. Exact refusal text: `Refused: 1 keeper row block this tool: inside Storage Stress or using an id shape it reserves. This tool never overwrites or removes a keeper row. Move those rows or change their ids, then run again.`
- The page now says rows carry `a generated id shape for its table and the tag storage-stress-generated`, and the Clear report says `Only rows this tool made were touched.`

The blocker rule also protects a keeper row that could otherwise be overwritten by a later generated write before Clear is pressed. Arbitrary `stress-` ids that do **not** use a reserved generated shape (for example `stress-keeper-dam`) do not block a run; they are simply never marked or cleared.

### After the fix: browser proof

1. **Restored `stress-a-999999` backup.** Restored the same patched backup through the restore UI: `Restored 14 animals (14 active, 0 archived) & 1 photo from JSON backup.` Storage Stress showed marked 0, `Rows Clear will remove now: 0`, `Keeper rows found there: 0`, the refusal sentence above, Clear disabled, and Small disabled. The keeper sire stayed at 14 animals.
2. **Restored backup with arbitrary `stress-` keeper ids.** Patched the baseline so Walk Dam was `stress-keeper-dam`, the breeding was `stress-keeper-breeding`, the photo was `stress-keeper-photo` and the Rabbit profile was `stress-keeper-profile`, with all references updated. Restored: 14 animals, 1 breeding, 1 photo, 1 species profile. Initially marked 0, Clear disabled, Small enabled. Small produced `361 of 361 rows this run · 0 already on disk · 324 ms`, `Finished: Small`, `361 rows in 0.3 seconds`, `1,114 rows per second.`, and marked 361. The export after Small held 314 animals (300 stress plus keeper `stress-keeper-dam`), 31 breedings, 31 photos, 1 care log and 2 species profiles (`stress-keeper-profile` Rabbit plus `stress-species` with the tag), with all keeper rows intact. Confirming Clear showed `Cleared`, `Removed 361 rows in 298 ms... Only rows this tool made were touched.` Marked became 0, Clear disabled. After reload and export, every keeper row, table and setting matched the patched baseline (content diffs 0; only `settings.updatedAt` changed), the keeper ids were still `stress-keeper-*`, and no generated stress row remained.
3. **Reload before Clear.** Restored the clean baseline. Small produced `361 of 361 rows this run · 0 already on disk · 298 ms`, marked 361. Full page reload. Storage Stress showed `Last run ended normally`, 361 marked and Clear enabled. Clear produced `Removed 361 rows in 250 ms`. The export after Clear and reload matched the baseline across all 6 data tables (animals, breeding, care log, photo, species profile, tasks), settings diff keys none, every keeper row intact, and 0 stress rows left.
4. **Phone width 390 × 844.** No horizontal overflow: `scrollWidth 380 <= innerWidth 390`. Small produced `361 of 361 rows this run · 0 already on disk · 330 ms`, marked 361; the Clear confirmation was visible with `Yes, remove 361 rows`; Clear produced `Removed 361 rows in 229 ms` with overflow still 380/390. Viewport was reset to 1280 × 900 afterwards.

### Console and page errors

- Page-error collector `window.__stressSafetyErrors` returned `[]` after the walks. No app exception or error banner appeared.
- Preview console noise from the preview host and CSP only: `Failed to load resource: 403`; `Manifest fetch .../manifest.webmanifest failed, code 403` (earlier loads, later 200); `Loading script 'https://static.cloudflareinsights.com/beacon.min.js/...' violates CSP script-src... was blocked.` These were not app page errors.
- The app produced no permanent browser console errors during the safety runs.

### Limits

- The browser is cloud Chromium 158 in a Linux sandbox, not a physical iPhone, Safari, or installed PWA. Kim's iPhone workspace was not opened or touched.
- The walk used `npm run build:audit` with the hidden admin module switched on in localStorage, not a production keeper build.
- Exact UI words, counts and exports were recorded; no screenshots were taken.
- The backup file was supplied through the page file input, not a native iOS file picker.
- The reload-before-Clear edge and the refused restored-id case were tested. A killed/interrupted run followed by Clear was not separately forced; no disk-full or quota failure was injected.
- The separate import path was not walked; backup restore was the normal path that proved `STRESS-KEEPER-1`. The exact 10 live + 2 stillborn record count was checked from the code path, not walked as a second litter.

## PART 2 — FOR AI / DEVELOPERS

### Method

- Base tree: fresh `origin/main` `8dd103043c253b2f28880946d3ca10fbc96d7efc`, working branch `freebuff/9da116a83982aebc61faa880`.
- Built twice with `npm run build:audit`: pre-fix entry `assets/index-Cklkiy-x.js` (`builtAt` `2026-12-17T16:07:41.066Z`) and fixed entry `assets/index-Cnsjko5J.js` (`builtAt` `2026-12-17T16:29:36.285Z`, commit `8dd10304`, appVersion `0.1.0-alpha.3`, dev false, 390,515 B, sha256 `1dcf23b0816fa13fc17ee58160f60eb9eaabedf56b1d7454a471e9a472033b64`).
- Served the fixed build from `/tmp/stress-serve-fixed` on port 3001 through the cloud preview browser; loaded the fixed entry and cleared service-worker caches/unregistered the old worker before the post-fix probes. Desktop viewport 1280 × 900; phone-width spot pass 390 × 844.
- All keeper data was created through the normal UI in empty Rabbit mode (`Stress Safety Walk`): Walk Dam, Walk Sire, breeding `16f5fd8b-5a89-4147-b3ff-f6cd02e27e5b`, 12 kits `Walk Dam Kit #1`–`#12` from `Live Born 12` / `Stillborn 0`, care log `2fa27865-6f29-4273-a466-cbec7ce5172d`, photo `f9d5dacf-90b3-4cc4-b4f5-5a635bd4b4b3`, species profile `species-rabbit`, 6 cascaded tasks and the settings listed above.
- The patched restore files were built from the baseline export: `patched-stress-rabbit.json` changed Walk Sire to `stress-a-999999` and updated references; `patched-stress-keeper-prefix.json` changed Walk Dam to `stress-keeper-dam`, the breeding to `stress-keeper-breeding`, the photo to `stress-keeper-photo` and the Rabbit profile to `stress-keeper-profile`. Both were restored through Settings → Import/Export → `Restore / Replace (.JSON / .ZIP)` → Pre-Restore Inspector → `Confirm & Replace App Data`.
- Exports before and after each step were compared by table. After Clear, the keeper tables matched the baseline; settings differed only in `updatedAt`. After the arbitrary-prefix probe, keeper content matched the patched baseline; after the reload-before-Clear pass, all six data tables matched and `settings` had no differing keys.

### Code changes and line references

- `src/domain/storageStress.ts`
  - Patterns and tag constants: `STRESS_ANIMAL_ID_PATTERN` (`stress-a-\d+`), `STRESS_BREEDING_ID_PATTERN` (`stress-b-\d+`), `STRESS_PHOTO_ID_PATTERN` (`stress-p-\d+`), `STRESS_SPECIES_PROFILE_ID = 'stress-species'`.
  - Strict membership predicates: `isStorageStressAnimal` (line 174), `isStorageStressBreeding` (line 183), `isStorageStressPhoto` (line 194), `isStorageStressSpeciesProfile` (line 206). `isStorageStressRowId` remains a prefix-only helper with a warning that it is not proof of ownership.
  - `selectStorageStressIds` (line 572), `countKeeperRowsInStressWorkspace` (line 599), `countKeeperRowsBlockingStorageStress` (line 621), `clearStorageStressRows` (line 647) and `selectStorageStressWorkspace` (line 660) all use the strict predicates where membership is decided.
- `src/components/StorageStressPage.tsx`
  - `rowsFromDataset` (line 430) and `rowsFromSnapshot` (line 440) filter with the strict predicates; `gatherStressProfileIds` (line 465) only accepts the stress profile predicate; export profile lookup uses `isStorageStressSpeciesProfile` (line 1088).
  - `blockingKeeperRows` is computed with `countKeeperRowsBlockingStorageStress` (line 581); presets/Find edges are disabled when it is above 0; run and edge handlers refuse with `countKeeperRowsBlockingStorageStress` (lines 691 and 841).
  - Copy and report changes at lines 1182 and 1560. Refusal text renders the count and explains moving the rows or changing their ids.
- `KNOWLEDGE_BASE.md` was regenerated with `npm run knowledge:write` because the source and test line counts moved.
- No new dependency, no gate, budget, ceiling, prompt or live-repo change.

### Tests and red-first proof

- `src/domain/__tests__/storageStress.test.ts`:
  - `keeps a restored Rabbit animal whose id starts with stress- out of Clear` (line 190);
  - `keeps keeper breeding, photo and species profile rows whose ids start with stress-` (line 209);
  - `keeps a row inside Storage Stress that does not carry the generated tag` (line 236).
- `src/components/__tests__/storageStressPage.safety.test.tsx`:
  - `does not mark a restored Rabbit animal with a stress- id and refuses a run` (line 182);
  - `clears generated rows only and leaves stress-prefixed keeper rows untouched` (line 200), with the adapter recording deleted ids and asserting only the generated ids are cleared.
- Fixtures in the safety, confirm and refusals page tests now carry the generated tags; the growth fixture in the domain test does too.
- **Red-first:** before the guard, the 5 new assertions failed (3 domain and 2 page) while 32 existing assertions passed. After the guard, the same 9 focused test files passed: `Test Files 9 passed (9)`, `Tests 69 passed (69)`.
- **Checks run on the fixed source:** `npx vitest run` over the 9 focused files passed 69 of 69; `npm run lint` (`tsc --noEmit`) exited 0; `npm run build:audit` exited 0.
- **Docs, wire and landing checks:** `npm run audit:docs -- --check`, `npm run check:doc-claims`, `npm run verify:agent-doc-links`, `npm run check:doc-index -- --dry-run`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`, `npm run preflight:lint`, `node prompts/preflight/uni/scripts/gen-preflight.mjs`, `npm run verify:bundle-budget` and `npm run verify:landing-tree` all passed before landing.
- The browser probes confirmed the same outcomes in the built page: strict marking and Clear leave restored `stress-` keeper rows untouched; reserved `stress-a-999999` ids are refused before any write; normal reload keeps marked rows clearable; phone width has no horizontal overflow.
