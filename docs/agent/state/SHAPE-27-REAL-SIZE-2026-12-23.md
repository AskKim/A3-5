SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 27 real-size walk — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 27: "Real size, many records and many photos. Done when the first screen, the main list and one search are timed, with build stamp." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, cap, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Build stamp:** keeper build `npm run build` on `AskKim/A3-5` branch `freebuff/f569c04eca10332333d56a9a` at `330bdf5d4` (base `/`). Entry `assets/index-9cvmJQmb.js`, **378,656 B**, sha256 `75f48f73803f9a32cca67d03911b5b4522beff5b6a6e540c837c11bf1381e3eb`; `appVersion 0.1.0-alpha.4`; `dist/build.json` `builtAt 2026-12-23T12:21:33.399Z`, `commit 330bdf5d`, `dev false`; PWA precache 126 entries / 4,653.62 KiB.

**Timing:** the timing walk ran **before the merge**, on `330bdf5d4`, before this page and its docs rows were committed and landed.

**Browser and server:** chat cloud preview browser, Chromium (Chrome 158.0.0.0 user agent, Windows), viewport **1280 × 900**, through the chat preview host; `python3 -m http.server 3000 --bind 0.0.0.0 --directory dist` served `dist/`. One profile, not a phone or installed PWA.

## PART 1 — FOR HUMANS

**Done-when verdict (shape 27): MET.** The first screen, the Herd list and one 1,000-row search were each timed three times on a keeper build at 25,000 animals and 6,563 photos, with the build stamp above. **The first-screen number is bad: 4.49 s, 2.11 s and 4.26 s.** The 25,000-animal profile is also a hard wall for Add Rabbit: one attempt at the 25,001st animal failed with a generic storage alert and the app's row cap error.

### Final profile counts

| Item | Count |
| --- | ---: |
| Animals | **25,000** (25,000 Active, 0 Archived; 12,500 male, 12,500 female) |
| Animals with both parents | **24,960** (1,000 in cohort 1, 6,000 in cohort 2, 17,960 in cohort 3; 40 founders have no parents) |
| Photos | **6,563** (6,250 animals with a photo; 313 have 2); app shows `Stored Photos 6563 photos · 36.88 MB` |
| Species / breedings / tasks | 1 Rabbit species / 0 breedings / 1 task |
| OPFS SQLite | `pedigree_master.sqlite` **79,781,888 B** |
| Clean reload banner | no fallback banner; `This workspace holds 31,563 rows. Opening it took 2 seconds on this device.` |

**How the profile was filled.** Five app-format backup JSON files were made in `$HOME` outside the repo with the app's own `exportWorkspaceBackupJson` (no repo fixture or app code added): each batch held 5,000 animals (8 founders + 200 + 1,200 + 3,592, each later animal with one sire and one dam in an earlier cohort) and 1,313 photos except the last with 1,311; file sizes 20,750,058–20,802,868 B. Photos were 6,563 unique 128 × 96 PNG records (sample 6,706 B) each with a 64 × 48 thumbnail (sample 3,724 B), one per photo record. Batch 1 was restored through the app's backup restore path; batches 2–5 came in through **Import / Export → 2A `Merge (.JSON / .ZIP)`**, each preview showing 5,000 incoming animals / 1,313 photos, and were confirmed with `Confirm & Merge Into App Data` (`All Records` went 5,000 → 10,000 → 15,000 → 20,000 → 25,000 animals).

**Photos through the add path:** 0. All 6,563 photos came from the imported backup records, not from the `Add photos` picker. One `Add Rabbit` attempt at 25,000 animals (`Large Barn New Doe`, `LB-25001`, with one 215 B 128 × 96 PNG) failed before saving; see the stall below. The profile was then rebuilt clean at 25,000 animals / 6,563 photos for the timings, with the photos intact in the 79,781,888 B database.

### Timing method

Each run cleared the HTTP cache (`Network.clearBrowserCache`), CacheStorage (`cache_storage`) and service worker registrations, kept OPFS, IndexedDB and localStorage (the profile), then opened `/` at 1280 × 900. The stopwatch is wall-clock `Date.now()` in Playwright.

- **First screen:** from the start of `goto('/')` to `Species Hub` and `Rabbit Herd` visible on `/dashboard/` (not `Opening local offline database...`).
- **Herd list fully drawn:** from clicking the `Herd` nav link to `Active (25000)`, `Select All Shown (25000)` and 18 row buttons present.
- **Search:** from setting the Herd search box to `Large Barn Rabbit 01` to `Active (1000)`, `Select All Shown (1000)` and 18 row buttons present.

| Run | First screen (ms) | Herd list (ms) | Search `Large Barn Rabbit 01` (ms) |
| ---: | ---: | ---: | ---: |
| 1 | **4,492** | **640** | **365** |
| 2 | **2,110** | **537** | **381** |
| 3 | **4,261** | **1,482** | **354** |
| Median | 4,261 | 640 | 365 |

Search result: `Active (1000)` in the Herd status row and 18 row buttons in the DOM; the search hit 1,000 of 25,000 animals.

### Stalls, pieces, spinners and the rows they come from

1. **First screen: 4.49 s / 2.11 s / 4.26 s. Bad number.** The app itself records the same class of wait: `This workspace holds 31,563 rows. Opening it took 2 seconds on this device.` The loading screen says `Opening local offline database...` (`src/App.tsx:578`); the slow-load notice is written at `src/hooks/workspaceStore/useStartupHydration.ts:673`. I did not profile further, so I do not claim which part of the 25,000-row load takes the time.
2. **Add Rabbit at 25,000 → 25,001: blocked, not a spinner.** With `Large Barn New Doe` / `LB-25001` and one photo typed in `Add Rabbit`, `Save Rabbit` showed `Could not save Large Barn New Doe. Nothing was saved; try again.` and the form alert `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` (`src/components/AnimalEditorModal.tsx:1080`, short banner `src/hooks/useWorkspaceStore.ts:393`); Herd stayed `Active (25000)`, typed entries stayed. The diagnostic log recorded `save Large Barn New Doe failed` with `Error: File "database.sqlite" is too large: over 25,000 rows. Check it.`; the row cap is in `src/storage/sqliteSnapshotReaders.ts:92-95` (`if (rows.length >= 25_000) throw ...`). After that attempt, reload showed `The main database could not be read, so the app used a saved copy. Review edits and download a backup.` (`src/storage/webSqliteAdapter.ts:717`), auto-recovered 25,000 animals from the IndexedDB fallback mirror and rebuilt a smaller 18,780,160 B DB. This was seen only after the failed 25,001st animal save; the clean 25,000 profile reloads with no fallback banner.
3. **Lists draw in windowed pieces.** At 1280 × 900 the Herd list has **18 row buttons in the DOM**, not 25,000; it is virtualised by `useVirtualWindow` (`packages/engine/src/utils/useVirtualWindow.ts:148`, configured at `src/components/HerdScreen.tsx:1007-1016`, rendered at `src/components/herd/HerdListCard.tsx:172-215`). MutationObserver saw 17 rows appear, then 18 rows **7–21 ms later** on each Herd open and search. This is windowing, not a growing list of all 25,000 rows; `Select All Shown (25000)` still acts on the full filtered set.
4. **No spinner that never ends** was seen. The first-screen loading text gave way to the dashboard in every run; no spinner stayed after search or Herd.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `dist/build.json` `{entry: "assets/index-9cvmJQmb.js", appVersion: "0.1.0-alpha.4", builtAt: "2026-12-23T12:21:33.399Z", commit: "330bdf5d", dev: false}`; entry 378,656 B, sha256 `75f48f73803f9a32cca67d03911b5b4522beff5b6a6e540c837c11bf1381e3eb`; PWA precache 126 entries / 4,653.62 KiB; commit `330bdf5d4`.
- **Why 25,000:** the app's own tier sample manifest (`docs/fixtures/tier-sample-sets/manifest.json`) tops out at `tier-4-25000.zip` with 25,000 animals and 6,563 photos, described as `25,000+ records (newer phone or tablet)`; desktop Tier 5 says `Large record collections, full photo backups, and bulk .ZIP imports` and `maxRecommendedRecords: null` (`packages/engine/src/engine/primitives/deviceCapabilityTiers.ts:300-330`). The security-audit cap says 25,000 rows per table is the ceiling (`src/storage/sqliteSnapshotReaders.ts:79-96`), so exactly 25,000 fits and the next animal is over it.
- **Generator source (outside repo, not landed):** `$HOME/gen27b.ts` and `$HOME/gen27.ts`, five sealed batches in `$HOME/shape27-fixtures`; imported with app UI only. Parent IDs are within each 5,000-animal batch; 8 founders per batch (40 total) have no parents; all other 24,960 have both `sireId` and `damId`.
- **Clean-profile verification:** after final import and rebuild, `/import-export/` showed `All Records 25000 animals · 0 breedings`, `1 species · 1 task`, `Stored Photos 6563 photos · 36.88 MB`; OPFS `/db/pedigree_master.sqlite` 79,781,888 B; reload to `/dashboard/` showed no `The main database could not be read` banner and `Species Hub` / `Rabbit Herd` / `25000 (25000 active)`.
- **Search and list state:** 1280 × 900 viewport; `Active (25000)` / `Select All Shown (25000)` for full list; search `Large Barn Rabbit 01` → `Active (1000)` / `Select All Shown (1000)`; all three runs returned 18 virtualised row buttons. Timings were measured after clean cache/SW reset on each run, with the same profile.
- **Limits:** one desktop cloud browser (Chromium Chrome 158 user agent), 1280 × 900 only; no phone width (390), Firefox, Safari, installed PWA or Android WebView. All photos are synthetic 128 × 96 PNGs from unique deterministic seeds, not camera JPEGs; the 6,563 photo records came in by backup JSON import, not the `Add photos` picker (0 picked). No screenshot was taken. No test, app code, copy, gate, cap, ceiling or deploy file changed.
