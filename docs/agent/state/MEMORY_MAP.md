SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Memory map — what the app holds while it is used

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Boot size is the easy half: the bytes a keeper downloads. This page is the other half — what the app
keeps in memory while it is open, which is what hurts on an old phone after an hour in the barn.

I built the keeper app (base `/`), served it, and opened it in a browser at phone width (390) and
desktop width (1280). With 427 animals in the workspace, I read the heap after first paint and after
each of eight steps, one at a time, forcing garbage collection between each. Both widths gave the
same numbers within a tenth of a megabyte.

The 427 animals are in the workspace before the first step: the seed is written into the app's own
storage and the keeper build opens it on boot, with no click and no code change. The readings below
are the keeper build, not the dev preview build.

| Step | Heap at 390 | Heap at 1280 |
| --- | --- | --- |
| 1. First paint, home | 8.7 MB | 8.7 MB |
| 2. Herd list, 427 animals | 9.6 MB | 9.6 MB |
| 3. One animal profile open | 9.8 MB | 9.8 MB |
| 4. One photo added and shown | 11.6 MB | 11.6 MB |
| 5. Pedigree, 6 generations deep | 11.3 MB | 11.3 MB |
| 6. Import of 100 more animals run | 12.5 MB | 12.5 MB |
| 7. Restore from the app's own `.JSON` backup | 13.4 MB | 13.4 MB |
| 8. Import / Export Hub, after everything | 10.4 MB | 10.3 MB |

The whole range is under 14 MB, and the step that adds the most over first paint is the restore,
4.7 MB. That is smaller than I expected, and it is real: the app loads a screen at a time, the herd
list draws only what it shows, and the database is read in pieces. The number that grows is not the
herd — it is the screen in front of the keeper.

**Where the memory goes, three things:**

1. **The restore path, 13.4 MB at its peak.** Reading a backup back in is the heaviest moment in the
   app. The parsed file is unreachable once `setPendingRestoreInspection(null)` runs after the write
   and the reload; leaving the hub drops the reading.
2. **The pedigree screen, about 3,900 extra page nodes for one tree.** A six-generation pedigree
   costs about 2.6 MB over first paint, and almost all of it is page structure, not data. It is the
   widest step in the table after restore.
3. **The photo path, 1.8 MB for one photo.** A 1.77 MB phone photo is compressed on the way in, and
   the compressed image then sits in memory as text next to the record.

**The most important limit on these numbers:** this is a **browser heap reading**, not a device
reading. It is taken in a desktop browser on a fast machine, with one tab, no phone keyboard, no
camera, no Android shell and no hour of use. A phone holds the same JavaScript heap plus its renderer
processes, its GPU memory, the WebView or Chrome overhead, and whatever the OS refuses to free. Heap
in a desktop browser is not the same animal as a phone holding a herd for an hour. Read this page as
"what the app's own JavaScript holds", not as "what a keeper's phone will use".

## PART 2 — FOR AI / DEVELOPERS

### What was measured, and how

- **Commit:** `95592fcea` (the seed rework that re-read the map on 2026-12-14; both
  `measure-*.json` files were rewritten in that commit), keeper build via `npm run build`, base `/`,
  served as static files on port 3001. The dev preview build (base `/A3-5/`) was not used.
- **Widths:** 390 × 844 and 1280 × 900, device scale 1, one tab, headless Chromium 159.
- **Reading:** `performance.memory.usedJSHeapSize` after `HeapProfiler.collectGarbage` plus an 800 ms
  settle, cross-checked against CDP `Performance.getMetrics` `JSHeapUsedSize` and
  `Memory.getDOMCounters`; the cross-check tracks the first value within 2.2–3.6 MB lower, which is
  the cost of objects the DOM and the engine keep outside the JS heap. The table below is the
  `performance.memory` reading; the JSON files hold both.
- **Script:** `docs/agent/memory-map/measure.mjs`, from a clean state:
  `rm -rf /tmp/mm-seed /tmp/mm-run-390 && npm run build && node docs/agent/memory-map/measure.mjs 390` (and `... 1280`).
  It serves the keeper build on port 3001, builds the seed with no click (see "The seed, and where a
  restore puts it" below), then copies that profile per width, so both widths start from the same
  workspace. On a clean host, install the browser once: `npx playwright install chromium`, then
  `sh scripts/setup-browser-libs.sh` (see `docs/agent/rules/BROWSER_EVIDENCE.md`). After `npm run
  build` and those two setup commands, a clean checkout needs nothing else prepared by hand.
  Re-reading the numbers on a later tree means updating this page on purpose, not overwriting
  `measure-*.json` quietly. Every step
  carries a text marker that the script checks (the herd counts, the `Registration / GC` row, the
  photo count, the pedigree subject), and every step printed `seen`. Each step is its own page load,
  so the script marks each boot stable the way the app's own guard does; without that mark the app's
  crash-loop card hides the page after three quick loads.
- **Raw output:** `docs/agent/memory-map/measure-390.json` and `measure-1280.json`.
- **Rule and row:** `docs/agent/rules/MEASURING.md` owns the measuring rule, and its heap row's note
  names this page; `scripts/measure.ts` holds the same heap row and says to update
  `MEMORY_MAP.md` in the same change.
- **How screens open between steps.** Steps 1, 2, 5 and 8 load with `go(...)`; step 3 clicks a
  herd row, step 4 adds a photo on the same profile, and step 7 restores inside the same hub load
  as step 6 (step 6 also loads with `go(...)`). The numbers are "what this screen holds once it
  is open", not "what accumulates in one long session"; an hour in one tab is not measured here.
- A step measured the screen, not the write: the import and restore rows include the modal that ran
  them, before it was dismissed.

### The table

| Step | Path | 390 heap | 390 CDP | 390 nodes | 1280 heap | 1280 nodes |
| --- | --- | --- | --- | --- | --- | --- |
| 1. First paint, home | `/` | 8.7 MB | 6.5 MB | 1,278 | 8.7 MB | 1,281 |
| 2. Herd list, 427 animals | `/herd/` | 9.6 MB | 7.0 MB | 1,142 | 9.6 MB | 1,235 |
| 3. One animal profile open | `/herd/` | 9.8 MB | 7.2 MB | 728 | 9.8 MB | 728 |
| 4. One photo added and shown | `/herd/` | 11.6 MB | 8.3 MB | 761 | 11.6 MB | 761 |
| 5. Pedigree, 6 generations deep | `/pedigree/` | 11.3 MB | 8.5 MB | 5,224 | 11.3 MB | 5,224 |
| 6. Import of 100 run | `/import-export/` | 12.5 MB | 8.9 MB | 5,767 | 12.5 MB | 5,767 |
| 7. Restore from the `.JSON` backup | `/import-export/` | 13.4 MB | 9.9 MB | 5,825 | 13.4 MB | 5,825 |
| 8. Hub, after everything (fresh load) | `/import-export/` | 10.4 MB | 7.5 MB | 5,800 | 10.3 MB | 5,800 |

### The data set

Generated, not typed: `docs/agent/memory-map/generate.mjs` writes four CSVs.

- `herd-large-427.csv` — 300 active herd records plus 127 animals that form one six-generation
  tree rooted at `Deep Root 001`: 1 subject, 2 parents, 4 grandparents, 8, 16, 32 and
  64 oldest-generation nodes, linked by name so the app builds the whole tree.
- `herd-deep-127.csv` — that tree alone.
- `import-100.csv` — the second batch the import step merges.
- `herd-deep8-511.csv` — an eight-generation tree above `Deep Root 8G`, for the draw cap: 1 subject,
  then 2, 4, 8, 16, 32, 64, 128 and 256 ancestors.

The folder sits outside `src/`, `public/` and `dist/`: nothing imports it, nothing bundles it, and it
adds no boot weight and no stray file to the shipped build. Delete the CSVs to shelve the data;
`node docs/agent/memory-map/generate.mjs` writes them back byte for byte. The photo the
photo step uploads is `docs/agent/memory-map/photo.jpg` (1.77 MB, so the app's own compression path
runs); any photo of that size gives the same reading. The folder also holds
`docs/agent/memory-map/backup-write-cost.ts`, which times the app's own backup writer on the same
427-animal herd (`npx tsx docs/agent/memory-map/backup-write-cost.ts`); no figure on this page comes
from it.

### Top three consumers

1. **Restore** — 13.4 MB at the end of the step, 4.7 MB over first paint and the highest reading in
   the map. The parsed file is unreachable once `setPendingRestoreInspection(null)` runs; what stays
   is the hub's own rendered state. Measured in 2026-12-13, on the same hub the reading was 9.3 MB
   before the restore and 11.6 MB after it at 390 (9.2 and 11.6 at 1280), and leaving for the herd
   list dropped it to 8.7 MB (8.8 at 1280) with no page reload. See "After the first pass" below.
2. **Pedigree** — 11.3 MB, about 3,900 of the page's nodes and about 2.6 MB over first paint, for one
   six-generation tree. The tree is drawn in full; nothing is virtualized.
3. **Photo** — 11.6 MB with one photo, 1.8 MB over the same profile without one. The compressed
   image stays in memory as a data URL beside the record.

The herd list is not on the list: 427 animals cost 0.9 MB and add no page nodes at all, because only
the visible rows are drawn. That is the part of the app that already holds its weight well.

### What could be reduced safely

- **`reverted` — the pedigree screen draws to eight generations again, Kim's target.** The
  seven-generation cap was a memory experiment, and Kim ruled that seven is not a landmark and eight is
  the current target. An 8-Gen request is drawn in full (9,340 nodes and 13.2 MB at 390 with every
  Gen 4+ branch expanded); a request below three draws three, because three is the floor.
  Numbers: "After the first pass".
- **`needs a decision` — the hub keeps about 2.3 MB after a restore until the keeper leaves it.** This
  was first written as "release the parsed payload", and that turned out to be wrong: the parsed
  backup and the inspector are already dropped on the success path. What stays is the hub's rendered
  state after the write. Clearing it means changing what a keeper sees right after a restore (the
  conflict list and the completion message), so it needs a decision. What actually holds it, by heap
  snapshot: [`memory-map/RESTORE_RETAINERS.md`](https://github.com/AskKim/buffy/blob/main/agent/memory-map/RESTORE_RETAINERS.md).
- **`done` — the profile gallery decodes at most three photos at once.** Kim ruled one full-size
  photo on screen, at most three decoded, everything else a thumbnail, released when the profile is
  left. One constant owns it: `MAX_DECODED_GALLERY_PHOTOS = 3` in `src/components/AnimalPhotoGallery.tsx`.
  A photo that drops out of the window is revoked as it leaves, not at the end of the visit. Numbers
  and the reason the heap does not move: "After the first pass".
- **`needs a decision` — close or unmount the import panel after a merge.** The hub still holds the
  import UI (and its staged rows) at 5,653 nodes after the merge. Dropping the staged copy would be
  safe in isolation, but it changes what a keeper sees after an import, including the conflict list,
  so it needs a decision first.
- **`do not touch` — the first-paint 8.7 MB.** That is the engine, SQLite WASM and the shell. Any
  work there is a change to boot for every keeper, and the lighter build is the place for it, not
  this map.
- **`do not touch` — the herd list's drawing.** 427 animals add no page nodes over first paint, so
  the list already draws only what is shown. Do not add eager preloading to make a scroll feel
  faster; it would buy milliseconds with the one number this map shows is already small.

### After the first pass: what changed

Two reductions were taken from this map. One is now reverted; the other turned out not to exist.

**Pedigree draw cap (reverted).** The screen drew at most seven generations for a while, and the
on-demand note named the cut. Kim then ruled that seven is not a landmark: eight is the current
target, three is the floor, and nine is a stretch goal that is not built. The constant is eight
again and a request below three draws three.
Measured on the keeper build, the 8-generation tree from `herd-deep8-511.csv`, with every Gen 4+
branch expanded, forced collection before each reading:

| Screen | 390 DOM nodes | 1280 DOM nodes | 390 heap | 1280 heap |
| --- | --- | --- | --- | --- |
| 8 Gen, drawn in full (the rule today) | 9,340 | 9,340 | 13.2 MB | 13.2 MB |
| 8 Gen during the seven-generation experiment (draws 7, note shown) | 7,791 | 7,791 | 12.2 MB | 12.2 MB |
| 7 Gen (unchanged by either) | 7,790 → 7,787 | 7,790 → 7,787 | 12.6 → 12.5 MB | 12.6 → 12.5 MB |

The seven-generation cut removed 1,549 page nodes and 1.0 MB at both widths, and the rule pays that
back to draw the target eight. The subject card and the ARBA flags read as before, and the `.HTM` /
PDF export and the blank template keep their own depth. A keeper who asks below three gets three
drawn, and a keeper who asks above eight gets eight drawn with a sentence that says so.

**How to re-run the pedigree table.** The script is
`docs/agent/memory-map/measure-pedigree-cap.mjs`. It reads the seed profile
`/tmp/mm-ped-390-before` — the 427-animal herd from `seed.mjs` with `herd-deep8-511.csv` merged once
through the Import / Export Hub. No script builds that profile; make it by hand, so the table is not
a clean-checkout run. With `npm run build` and the keeper build on `127.0.0.1:3001` (`npx vite
preview --port 3001 --strictPort --host 127.0.0.1`), run `node
docs/agent/memory-map/measure-pedigree-cap.mjs 390 before` (or `... 1280 before`). It prints the 8 Gen
and 7 Gen rows and writes `/tmp/ped2-before-390.json` (or `/tmp/ped2-before-1280.json`). Those `/tmp`
files are the only raw output; none is committed, and a re-run does not update this page. The script
sets Chromium's `LD_LIBRARY_PATH` to `/tmp/root/usr/lib/x86_64-linux-gnu`; change that line if your
host keeps the libraries elsewhere. The row during the seven-generation experiment is a reading from
the earlier capped tree, not from today's build.

**Restore payload (not shipped).** The reading said the restore holds what it parsed. It does not:
`setPendingRestoreInspection(null)` already runs after the write and the reload, and the parsed file
is unreachable after it. A change there would have been a no-op, so none was made. The 2.3 MB that
does stay is the hub's rendered state, and it is now a decision item above.

**Decoded photos (shipped, and the heap does not show it).** The profile gallery now holds three
full-size photos, not seven, and releases each one as it leaves the window. Measured on the keeper
build (base `/`) with `rm -rf /tmp/mm-seed /tmp/mm-run-390 && npm run build && node
docs/agent/memory-map/measure.mjs 390`: step 4, photo added and shown, read **11.7 MB before and 11.7 MB after** — one photo is inside a
cap of three, so nothing there can move. A second run of the same reading method with ten photos on
one profile at 390 read **13.5 MB before and 13.6 MB after** stepping through all ten, and 10.6 MB
before / 10.8 MB after back on the herd list: run-to-run noise, not a saving. No script exists for
the ten-photo run: it was a one-off manual variant of the same method, and no seed profile or raw
output was saved, so those ten-photo numbers are not re-runnable. The reason is that a
decoded image is not JavaScript payload — the base64 string is one reference shared with the app's
bounded photo cache, and the decoded pixels live outside the JavaScript heap, which is all this page
reads. What the cap changes is the count of full-size payloads a gallery holds: the regression test
steps through five photos and proves two are released, and that the remaining three are released when
the profile is left.

### Where the number stops being a device reading

Every figure above is a **JavaScript heap in a desktop browser**. It excludes the renderer's GPU and
compositor memory, the browser's own process overhead, the WebView and Android shell, the keyboard,
the camera, and everything a phone keeps alive for an hour. Treat the table as the floor a phone
starts from, not as the phone's cost: a 13.4 MB heap can still sit inside a 250 MB tab. A device
reading needs the Android build on a real handset with the same herd, measured over time, and that
measurement has not been made here.

## The seed, and where a restore puts it (2026-12-14)

Both halves live outside the app. Nothing in `src/`, `public/` or `dist/` changed for this.

**The seed file.** `seed-backup.ts` builds the 427-animal herd as one backup `.JSON` in Node, with no
browser: it reads `herd-large-427.csv` through the app's own importer (`UniversalPedigreeImporter.parse`)
and writes it with the app's own exporter (`exportWorkspaceBackupJson`). It printed
`[memory-map] seed backup written to /tmp/mm-seed/seed-backup.json (Active (300), 427 animals)` —
534,143 B — and the guard checks that animals are not zero and that the active count is 300; it checks nothing about the total count. Run with no argument,
`npx tsx docs/agent/memory-map/seed-backup.ts` writes `docs/agent/memory-map/seed-backup.json`
inside the repo, and that file is not tracked and does not exist in the tree: pass a target path such
as `/tmp/mm-seed/seed-backup.json` (as `seed.mjs` does) to keep it out of the tree.

**Where a real restore puts it.** Proved by one `Restore / Replace (.JSON / .ZIP)` of this same file
through the hub on the keeper build, then reading the browser's storage through the page. Before the
restore, OPFS held `db/pedigree_master.sqlite` at 323,584 B (the empty shell). After it:

- OPFS `db/pedigree_master.sqlite` — 561,152 B, head `SQLite format 3`.
- IndexedDB `pedigree_local_db` → store `sqlite_files` → `pedigree_fallback_json` — a structured-clone
  object of 427 animals (512,931 B as JSON text), beside the `pedigree_write_epoch` object.
- IndexedDB `pedigree_rolling_backups` → store `snapshots` — one `rolling-<ms>` snapshot, 513,083 B.
- OPFS `backups/` — the vault index and one monthly `.vault.zip`, 16,458 B.

**What the harness writes.** A restore writes the SQLite image and the JSON mirror record. The harness
writes only the mirror: `seed.mjs` opens the app origin with its scripts blocked, so the app cannot
boot and seed an empty workspace first, writes the backup's JSON into `pedigree_local_db` →
`sqlite_files` → `pedigree_fallback_json`, then loads the app normally. On that load the keeper
build's own boot recovery (`findRecoveredBackupSnapshot`) reads the record and writes
`db/pedigree_master.sqlite` itself — 561,152 B, `Active (300)`. No click, no app seam, no code change:
the harness writes the app's own record, and the keeper boot does the rest.

**The command, from a clean state:** on a clean host, run the one-time browser setup first:
`npx playwright install chromium`, then `sh scripts/setup-browser-libs.sh`.

```
rm -rf /tmp/mm-seed /tmp/mm-run-390 && npm run build && node docs/agent/memory-map/measure.mjs 390
```

It prints the seed line, then one line per step with the heap, the CDP cross-check, the page nodes and
whether the step's text marker was seen. `... 1280` prints the same eight steps at desktop width. The
numbers on this page are those two runs: 8.7, 9.6, 9.8, 11.6, 11.3, 12.5, 13.4 and 10.4 MB at 390
(10.3 MB at the last step at 1280). Earlier runs of the same command on the same tree read 7.9 MB at
the first step when the machine was busy, with the later steps within 0.3 MB, so read a step's number
as repeatable within about a megabyte, not to its last digit.

**Both widths are the keeper build**, `npm run build` at base `/`, which is what a keeper downloads.
The dev preview build (`npx vite build --base /<repo>/` with `DEV_PAGES_REPO` set) also carries the Admin
screens and is not what this page measures.
