SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Real-size timings — 2,000 rabbits and 500 photos (shape 27 fresh eyes)

**Last-Edited Timestamp:** 2026-12-19

**Build timed:** `npm run build:audit` on fresh `origin/main`
`cd876c1aab337f20ed28c4ab1366600c19a8a3e3`. `dist/build.json` reads entry
`assets/index-D9bGO2_E.js`, `appVersion` `0.1.0-alpha.3`, `builtAt`
`2026-12-19T13:19:31.663Z`, `commit` `cd876c1a`, `dev: false`.
`dist/hidden-omitted.json` is `{"omitted":[],"auditBuild":true,"devPreview":false,"stubs":[]}`.
The entry asset is 391,582 B (sha256 prefix `4b4836980214`); `dist/` holds 137 JS files totalling
5,542,781 B (5,412.9 KiB), 15,079,361 B in all; the precache manifest has 157 entries /
6,396.99 KiB.

**Machine:** the same Linux VM that built the app: Chromium 159.0.8154.6 through Playwright
(headless, `channel: 'chromium'`, `--enable-precise-memory-info`), Linux 7.0.0-38-generic x86_64,
AMD Ryzen 7 3800X 8-Core Processor, 4 CPU threads visible, 8,126,620 kB total RAM (~7.6 GB
available); Node v24.22.1, npm 11.19.1. The app's Device Setup card reported Chrome 159 · Linux ·
Chromium, about 8 GB browser memory and 4,064 MB memory limit. The frozen build was served from
`/tmp/shape27-audit` on `http://127.0.0.1:3100`.

**Workspace:** a synthetic Rabbit-only workspace (one species profile) with **2,000 active animals**
and **500 photos**, restored through the app's own UI door, not seeded by repository code. The
temporary generator outside the repo used the app's `exportWorkspaceBackupJson` to write
`/tmp/shape27/shape27-2000-500.json` (77,164,441 B). The file held 2,000 `Scale Rabbit 0001..2000`
animals, IDs `SR27-0001..2000`, 8 breeds cycling, 500 photos across 123 animals (animal 1 has 12,
animals 2–123 have 4 each) made from 12 1024 × 1024 WebP variants. A fresh profile completed
Getting Started with `Import my records`, then used Import/Export → `Restore / Replace (.JSON /
.ZIP)` → pre-restore inspector (`Animals 2000 (2000 active / 0 arch)`, `Photos 500 · 47.36 MB`) →
`Confirm & Replace App Data` (`Restored 2000 animals (2000 active, 0 archived) & 500 photos from
JSON backup.` after about 6.8 s). The Herd then showed `Active (2000)`, and the hub showed
`All Records 2000 animals`, `Stored Photos 500 photos · 47.36 MB`. No fixture or seed code was
added to the repository.

## PART 1 — FOR HUMANS

All timings below are from the audit build `cd876c1a` (`assets/index-D9bGO2_E.js`, built
`2026-12-19T13:19:31.663Z`) on the machine named above. Each row is three runs on a fresh copy of
the restored profile; the median is bold.

### Timings

| What was timed | 390 × 844 (3 runs, ms) | Median 390 | 1280 × 900 (3 runs, ms) | Median 1280 |
| --- | --- | ---: | --- | ---: |
| First screen to interactive after reload (run 1 cold, runs 2–3 normal) | 634, 537, 653 | **634 ms** | 534, 474, 499 | **499 ms** |
| Herd list: tab press to last visible row drawn | 397, 48, 50 | **50 ms** | 381, 59, 70 | **70 ms** |
| Search: first key to filtered result (`SR27-1999`) | 125, 122, 165 | **125 ms** | 202, 154, 162 | **162 ms** |
| Search: last key to filtered result (extra breakdown) | 47, 40, 47 | **47 ms** | 44, 43, 53 | **44 ms** |
| Animal record open: row press to last panel drawn (12 photos) | 48, 60, 46 | **48 ms** | 58, 50, 47 | **50 ms** |
| Record photo panel: open to last image drawn | 59, 63, 129 | **63 ms** | 64, 65, 64 | **64 ms** |

- **First screen to interactive:** run 1 cleared the HTTP cache and Cache Storage once (IndexedDB,
  OPFS and the service worker stayed); runs 2 and 3 were normal reloads. Interactive means the
  Home `#page-title` read `Shape 27 Real Size — All Species`, a visible navigation action existed,
  a `main` button or link existed, and two animation frames had passed. Time is `performance.now()`
  from navigation start. Cold run 1 alone was 634 ms at 390 and 534 ms at 1280; the normal reloads
  were 537 and 653 ms at 390 and 474 and 499 ms at 1280.
- **Herd list:** from `pointerdown` on the Herd tab on Home to the list region
  `Rabbit herd list` with the footer `Viewing 1–N of 2000` and every row intersecting the list
  viewport drawn with its images complete, plus two animation frames. At 390 × 844 the footer
  settled at `Viewing 1–13 of 2000`, 4 visible rows, last visible row `Open Scale Rabbit 0004`.
  At 1280 × 900 it settled at `Viewing 1–18 of 2000`, 8 visible rows, last visible row
  `Open Scale Rabbit 0008`. The first Herd open after the reload paid 397 ms at 390 and 381 ms at
  1280; the next two opens paid 48–50 ms and 59–70 ms.
- **Search:** typed `SR27-1999` into the textbox `Search Rabbit by name, ID, breed, variety` until
  the footer read `Viewing 1–1 of 1` and the single row `Open Scale Rabbit 1999` was visible.
  The keys were sent back-to-back, so the first-key total includes dispatching all nine keys.
  From the last key to the filtered result is the separate 44–47 ms line.
- **Animal record open:** pressed `Open Scale Rabbit 0001` (12 photos) and waited for the record
  name, all three panels (`Animal Photos (12)`, `Direct Lineage`, `Weights & Care Journal (0
  entries)`) and the Memo Pad note to be drawn, plus two animation frames.
- **Photo-heavy screen:** the same record open, timed to the gallery's drawn images: the hero
  image at 1024 × 1024 plus the 3 preview thumbnails, all complete and decoded, plus two animation
  frames. Only **4 images** were drawn; **9 of the 12 photo slots** showed the camera placeholder
  `Photo metadata synced — restore ZIP backup for image`, not an image.

### Where the app starts to feel slow

The knee on this machine is **300 ms**: below it a tap feels answered; from about 300 ms a keeper
notices a wait; near 1 s the screen feels frozen. Only two measured paths cross the knee.

1. **First Herd open after a reload — 381 ms at 1280 × 900 and 397 ms at 390 × 844.** The keeper
   presses Herd, the Home screen stays for about 130 ms, then the Herd heading and filter controls
   appear with an **empty list area** until the rows land around 400–480 ms. There is **no spinner
   and no loading line** in that gap. The tab is not disabled and the footer is not drawn yet.
   The second and third opens in the same session are 48–70 ms, so the cost is in the first Herd
   open, not in the list itself.
2. **Reload to interactive — median 499 ms at 1280 × 900 and 634 ms at 390 × 844.** While the app
   boots, the keeper sees the static preflight intro (`The Free Pedigree Project — …` with the
   status line `Loading… please wait.`), then the Home screen replaces it. There is **no spinner**;
   the wait is painted text on the intro shell. The app is usable at the end of that wait.

Everything else stays under the 300 ms line on this machine: search answers 44–47 ms after the
last key (125–162 ms from the first key because nine keys are included), a record opens in
48–50 ms, and the record photo panel draws its four images in 63–64 ms.

### Memory and storage growth per 500 animals

Measured in a fresh profile with animal-only synthetic workspaces restored through the same UI
door (0, 500, 1,000, 1,500 and 2,000 animals, no photos). JS heap is CDP
`Performance.getMetrics` `JSHeapUsedSize` after two forced garbage collections; storage is
`navigator.storage.estimate().usage`. Both were read on Home after a settled load.

| Animals | JS heap (MB) | Step per 500 animals | Browser storage (MB) | Step per 500 animals |
| ---: | ---: | --- | ---: | --- |
| 0 | 7.07 | — | 9.31 | — |
| 500 | 7.46 | +0.40 MB | 9.84 | +0.52 MB |
| 1,000 | 7.94 | +0.48 MB | 10.45 | +0.62 MB |
| 1,500 | 7.91 | −0.03 MB | 11.03 | +0.58 MB |
| 2,000 | 8.13 | +0.21 MB | 11.45 | +0.42 MB |

The growth is small: roughly **0.3 MB of JS heap and 0.5 MB of browser storage per 500 animals**
(average of the four steps; the heap step is noisy because garbage collection moves it by a few
tenths). Most of the 9.31 MB baseline is the service-worker precache, not records; the SQLite file
system plus IndexedDB grew by about 0.48 MB per 500 animals.

The full **2,000 animals + 500 photos** workspace used **8.32 MB JS heap** after garbage collection
and **153.22 MB browser storage**: 122.69 MB file system (SQLite/OPFS and local snapshots),
18.05 MB browser caches, 12.45 MB IndexedDB, 0.04 MB service-worker registration. The app reported
500 stored photos at 47.36 MB, so the photos are a large part of storage but not the whole total;
the restore also keeps local safety and rolling snapshots. Heap stayed near 8.3 MB because the
snapshot holds previews, not all photo payloads.

### What should happen instead

- **First Herd open (381–397 ms, empty list area):** warm the Herd route chunk and its first list
  read after Home is interactive, or on hover/focus at the Herd tab, so the first real press is
  near the later 48–70 ms opens. Until then, do not show an empty list area with no status: keep
  the Home screen and show the tab busy, or paint the Herd heading with a named loading line or
  row skeletons until the first visible rows are ready. The target for the first open is under
  100 ms, with a visible loading state whenever it cannot meet that target.
- **Reload to interactive (499–634 ms):** move boot work that is not needed for the first paint
  out of the way so Home becomes interactive nearer 300 ms. Keep the existing `Loading… please
  wait.` status line painted until Home is interactive instead of replacing it with an empty
  shell; do not leave a frame with neither the intro nor Home usable.
- **Record photo panel (9 of 12 slots are placeholders):** load thumbnails for the visible strip
  from the local photo store in a bounded batch, and put a neutral `Loading photo…` state on
  slots that are not ready. A keeper opening a 12-photo record should see real thumbnails for
  the visible strip, not nine camera icons with `Photo metadata synced — restore ZIP backup for
  image` when the workspace already holds those photos. The photo timing should then cover every
  visible thumbnail, not just the 4 images the snapshot preview budget left in the DOM.
- **Paths already under the knee:** keep search's last-key answer under 100 ms (measured 44–47 ms)
  and keep record opens at roughly 50 ms. They need no new spinner; the list staying on screen
  while it filters is the right behavior.
- **Memory and storage:** the per-500-animal growth is modest and does not need a cap change.
  Keep the decoded-gallery cap (`MAX_DECODED_GALLERY_PHOTOS = 3`), because heap stayed at 8.32 MB
  with 500 photos restored.

### Limits of this walk

These are headless Chromium timings on the build VM's 4 visible CPU threads, served from
localhost, with no CPU or network throttling and no physical phone. The synthetic workspace was
made through the app's restore door, not by typing 2,000 records by hand. First runs on a fresh
profile include the browser's cold work; the medians are only three runs each. They are useful
for comparing paths on this machine and for spotting the two places above 300 ms, not as a
promise for a real phone.

## PART 2 — FOR AI / DEVELOPERS

- **Build and bundle evidence:** `dist/build.json` and `dist/hidden-omitted.json` read as above;
  `scripts/check-bundle-hash.mjs dist` gave entry `assets/index-D9bGO2_E.js` sha256 prefix
  `4b4836980214`; total `dist` bytes 15,079,361; 137 JS files 5,542,781 B; entry 391,582 B.
  `dist/index.html` serves the static intro with `<div id="root">…` and the status line
  `Loading&hellip; please wait.` before the app mounts.
- **Timing markers:** each action was started by a document-capture `pointerdown` listener (or the
  first `keydown` for search) inside the page. Completion was checked in animation-frame loops,
  then held for two further animation frames. No Playwright polling was in the measured time.
  First-screen time is `performance.now()` at the marker after navigation start.
- **Cache clear:** run 1 of first screen used CDP `Network.clearBrowserCache` plus
  `Storage.clearDataForOrigin` with `storageTypes: 'cache_storage'` for `http://127.0.0.1:3100`;
  IndexedDB, OPFS and the service-worker registration were left in place. Runs 2 and 3 used plain
  `page.reload()`.
- **Restore door:** fresh browser profile, Getting Started steps 1–2 `Continue`, step 3 selected
  the `import` radio, `Finish and open Import`, Import/Export → `Restore / Replace (.JSON /
  .ZIP)`, file chooser set `/tmp/shape27/shape27-2000-500.json`, pre-restore inspector showed
  `2000 (2000 active / 0 arch)` and `500 · 47.36 MB`, `Confirm & Replace App Data` led to
  `Restored 2000 animals (2000 active, 0 archived) & 500 photos from JSON backup.` The
  pre-restore inspection appeared about 1.0 s after file selection and the restore finished about
  6.8 s after confirm. Scratch generator and measurements live outside the repo in `/tmp/shape27`.
- **Why 9 of 12 photo slots are placeholders:** the snapshot keeps a bounded total of preview
  thumbnails (`MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS = 48 * 1024` at
  `src/storage/photoHydration.ts:34`, `capSnapshotThumbnails` at `:144`,
  `stripPhotoDataUrlsFromSnapshot` at `:190`). Photos beyond the preview budget arrive with an
  empty `thumbnailDataUrl` and `dataUrl`. `src/components/AnimalPhotoGallery.tsx:784-798` draws
  the `<img>` only when one exists, otherwise the camera placeholder at `:793-798` with title
  `Photo metadata synced — restore ZIP backup for image`; the active-photo hydration copy is at
  `:578-583`. The active photo hydrates full-size through `onLoadFullPhoto` (the hero showed
  1024 × 1024), which is why 4 images draw and 9 slots stay metadata-only. `MAX_DECODED_GALLERY_PHOTOS
  = 3` is at `:82`.
- **Why first Herd open is slower than later opens:** the Herd route is lazy
  (`src/components/routes/herd.tsx:16-18`, `lazyNamedRoute(() => import('../HerdScreen'),
  'HerdScreen', 'Herd Registry')`). The first press after reload pays the lazy route and first
  list build. The Herd list is virtualized (`useVirtualWindow` around
  `src/components/HerdScreen.tsx:935-970`; `HERD_PAGE_SIZE = 50` at `:161`), and the footer
  `Viewing 1–N of 2000` is outside the list region in
  `src/components/herd/HerdListCard.tsx:414-418`. At 390 the settled footer was 1–13 (4 rows in
  view) and at 1280 it was 1–18 (8 rows in view).
- **Search and record source:** search textbox aria-label at `src/components/HerdScreen.tsx:1333`,
  clear button at `:1343`, row button `Open ${a.name}` in
  `src/components/herd/HerdListCard.tsx:220`. Record name and panels are rendered by
  `src/components/herd/AnimalProfileView.tsx`; the gallery heading is in
  `src/components/AnimalPhotoGallery.tsx`.
- **Storage series:** the five animal-only workspaces were restored through the same UI door
  in one profile (fresh profile onboarding, then Import/Export restore before each measurement),
  with `HeapProfiler.collectGarbage` called twice and `navigator.storage.estimate()` plus CDP
  `Performance.getMetrics` read on Home. Per-500 database growth (file system + IndexedDB) was
  +0.43, +0.55, +0.56 and +0.39 MB. The full 2,000 + 500 photo workspace was read the same way
  after `navigator.serviceWorker.ready` and a 4 s settle.
- **No app code, tests, workflows, ceilings or bundle budgets were changed.** No defect id was
  opened. This is a docs-only look page.
