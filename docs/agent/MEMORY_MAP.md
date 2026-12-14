# Memory map — what the app holds while it is used

## PART 1 — FOR HUMANS

Boot size is the easy half: the bytes a keeper downloads. This page is the other half — what the app
keeps in memory while it is open, which is what hurts on an old phone after an hour in the barn.

I built the keeper app (base `/`), served it, and opened it in a browser at phone width (390) and
desktop width (1280). With 427 animals in the workspace, I read the heap after first paint and after
each of eight steps, one at a time, forcing garbage collection between each. Both widths gave the
same numbers within a tenth of a megabyte.

| Step | Heap at 390 | Heap at 1280 |
| --- | --- | --- |
| 1. First paint, home | 7.3 MB | 7.3 MB |
| 2. Herd list, 427 animals | 8.6 MB | 8.5 MB |
| 3. One animal profile open | 9.4 MB | 9.4 MB |
| 4. One photo added and shown | 11.0 MB | 11.1 MB |
| 5. Pedigree, 6 generations deep | 10.8 MB | 10.8 MB |
| 6. Import of 100 more animals run | 12.0 MB | 11.9 MB |
| 7. Restore from the app's own `.JSON` backup | 13.1 MB | 13.1 MB |
| 8. Import / Export Hub, after everything | 9.6 MB | 9.7 MB |

The whole range is under 14 MB, and the largest single step adds 1.6 MB. That is smaller than I
expected, and it is real: the app loads a screen at a time, the herd list draws only what it shows,
and the database is read in pieces. The number that grows is not the herd — it is the screen in
front of the keeper.

**Where the memory goes, three things:**

1. **The restore path, 13.1 MB at its peak.** Reading a backup back in is the heaviest moment in the
   app: it holds the parsed backup and the rebuilt workspace at the same time, and it is the only
   step that never drops back on its own.
2. **The pedigree screen, 4,578 extra page nodes for one tree.** A six-generation pedigree costs about
   3.5 MB over first paint, and almost all of it is page structure, not data. It is the widest step
   in the table after restore.
3. **The photo path, 1.6 MB for one photo.** A 1.77 MB phone photo is compressed on the way in, and
   the compressed image then sits in memory as text next to the record.

**The most important limit on these numbers:** this is a **browser heap reading**, not a device
reading. It is taken in a desktop browser on a fast machine, with one tab, no phone keyboard, no
camera, no Android shell and no hour of use. A phone holds the same JavaScript heap plus its renderer
processes, its GPU memory, the WebView or Chrome overhead, and whatever the OS refuses to free. Heap
in a desktop browser is not the same animal as a phone holding a herd for an hour. Read this page as
"what the app's own JavaScript holds", not as "what a keeper's phone will use".

## PART 2 — FOR AI / DEVELOPERS

### What was measured, and how

- **Commit:** `27562c0ad` (the commit the build was made from), keeper build via `npm run build`,
  base `/`, served as static files on port 3001. The dev preview build (base `/A3-5/`) was not used.
- **Widths:** 390 × 844 and 1280 × 900, device scale 1, one tab, headless Chromium 159.
- **Reading:** `performance.memory.usedJSHeapSize` after `HeapProfiler.collectGarbage` plus a 700 ms
  settle, cross-checked against CDP `Performance.getMetrics` `JSHeapUsedSize` and
  `Memory.getDOMCounters`; the cross-check tracks the first value within 1.6–3.5 MB lower, which is
  the cost of objects the DOM and the engine keep outside the JS heap. The table below is the
  `performance.memory` reading; the JSON files hold both.
- **Script:** `docs/agent/memory-map/measure.mjs`, run as `node docs/agent/memory-map/measure.mjs 390`
  and `... 1280`. It starts the keeper build on port 3001, builds the seed profile from the committed
  CSVs with `seed.mjs` when it is missing, then copies it per width, so both widths start from the same
  workspace and a clean checkout needs nothing prepared by hand. The figures below are the reading at
  `27562c0ad`; re-reading them on a later tree means updating this page on purpose, not overwriting
  `measure-*.json` quietly. Every step carries a text marker that the script checks (the herd counts, the
  `Registration / GC` row, the photo count, the pedigree subject), and every step printed `seen`.
- **Raw output:** `docs/agent/memory-map/measure-390.json` and `measure-1280.json`.
- **Navigation between steps is a reload.** Each step loads its own address, so the numbers are
  "what this screen holds once it is open", not "what accumulates in one long session". That is the
  honest reading of a set of screens; an hour in one tab is a different measurement and is not made
  here.
- A step measured the screen, not the write: the import and restore rows include the modal that ran
  them, before it was dismissed.

### The table

| Step | Path | 390 heap | 390 CDP | 390 nodes | 1280 heap | 1280 nodes |
| --- | --- | --- | --- | --- | --- | --- |
| 1. First paint, home | `/` | 7.3 MB | 5.2 MB | 665 | 7.3 MB | 668 |
| 2. Herd list, 427 animals | `/herd/` | 8.6 MB | 6.0 MB | 1,086 | 8.5 MB | 1,179 |
| 3. One animal profile open | `/herd/` | 9.4 MB | 6.8 MB | 672 | 9.4 MB | 672 |
| 4. One photo added and shown | `/herd/` | 11.0 MB | 7.7 MB | 705 | 11.1 MB | 705 |
| 5. Pedigree, 6 generations deep | `/pedigree/` | 10.8 MB | 8.0 MB | 5,250 | 10.8 MB | 5,250 |
| 6. Import of 100 run | `/import-export/` | 12.0 MB | 8.5 MB | 5,653 | 11.9 MB | 5,653 |
| 7. Restore from the `.JSON` backup | `/import-export/` | 13.1 MB | 9.6 MB | 5,711 | 13.1 MB | 5,711 |
| 8. Hub, after everything (fresh load) | `/import-export/` | 9.6 MB | 6.8 MB | 5,686 | 9.7 MB | 5,686 |

### The data set

Generated, not typed: `docs/agent/memory-map/generate.mjs` writes three CSVs.

- `herd-large-427.csv` — 300 active herd records plus 127 ancestors that form one six-generation
  tree above the animal named `Deep Root 001`: 1 subject, 2 parents, 4 grandparents, 8, 16, 32 and
  64 oldest-generation nodes, linked by name so the app builds the whole tree.
- `herd-deep-127.csv` — that tree alone.
- `import-100.csv` — the second batch the import step merges.
- `herd-deep8-511.csv` — an eight-generation tree above `Deep Root 8G`, for the draw cap: 1 subject,
  then 2, 4, 8, 16, 32, 64, 128 and 256 ancestors.

The folder sits outside `src/`, `public/` and `dist/`: nothing imports it, nothing bundles it, and it
adds no boot weight and no stray file to the shipped build. Delete the folder to shelve the data and
the scripts; `node docs/agent/memory-map/generate.mjs` writes it back byte for byte. The photo the
photo step uploads is `docs/agent/memory-map/photo.jpg` (1.77 MB, so the app's own compression path
runs); any photo of that size gives the same reading.

### Top three consumers

1. **Restore** — 13.1 MB at the end of the step, 5.8 MB over first paint and the highest reading in
   the map. It holds the parsed backup and the rebuilt workspace together. The residue belongs to the
   hub's own rendered state, not to the file: on the same hub the reading was 9.3 MB before the
   restore and 11.6 MB after it at 390 (9.2 and 11.6 at 1280), and leaving for the herd list drops
   it to 8.7 MB (8.8 at 1280) with no page reload. See "After the first pass" below.
2. **Pedigree** — 10.8 MB, 4,578 of the page's nodes and about 3.5 MB over first paint, for one
   six-generation tree. The tree is drawn in full; nothing is virtualized.
3. **Photo** — 11.0 MB with one photo, 1.6 MB over the same profile without one. The compressed
   image stays in memory as a data URL beside the record.

The herd list is not on the list: 427 animals cost 1.3 MB and 421 nodes, because only the visible
rows are drawn. That is the part of the app that already holds its weight well.

### What could be reduced safely

- **`reverted` — the pedigree screen draws to eight generations again, Kim's target.** The
  seven-generation cap was a memory experiment, and Kim ruled that seven is not a landmark and eight is
  the current target. An 8-Gen request is drawn in full (9,340 nodes and 13.2 MB at 390 with every
  Gen 4+ branch expanded); a request below five draws five and says so, because five is the floor.
  Numbers: "After the first pass".
- **`needs a decision` — the hub keeps about 2.3 MB after a restore until the keeper leaves it.** This
  was first written as "release the parsed payload", and that turned out to be wrong: the parsed
  backup and the inspector are already dropped on the success path. What stays is the hub's rendered
  state after the write. Clearing it means changing what a keeper sees right after a restore (the
  conflict list and the completion message), so it needs a decision.
- **`needs a decision` — keep at most a few decoded photos in memory.** One photo costs 1.6 MB; a
  gallery of eight keeps eight of them. A bound would need a product choice about how many photos
  the profile may show at once, so it is not a quiet fix.
- **`needs a decision` — close or unmount the import panel after a merge.** The hub still holds the
  import UI (and its staged rows) at 5,653 nodes after the merge. Dropping the staged copy would be
  safe in isolation, but it changes what a keeper sees after an import, including the conflict list,
  so it needs a decision first.
- **`do not touch` — the first-paint 7.3 MB.** That is the engine, SQLite WASM and the shell. Any
  work there is a change to boot for every keeper, and the lighter build is the place for it, not
  this map.
- **`do not touch` — the herd list's drawing.** 427 animals in 421 extra nodes means the list already
  draws only what is shown. Do not add eager preloading to make a scroll feel faster; it would buy
  milliseconds with the one number this map shows is already small.

### After the first pass: what changed

Two reductions were taken from this map. One is now reverted; the other turned out not to exist.

**Pedigree draw cap (reverted).** The screen drew at most seven generations for a while, and the
on-demand note named the cut. Kim then ruled that seven is not a landmark: eight is the current
target, five is the floor, and nine is a stretch goal that is not built. The constant is eight
again and a request below five draws five, with a sentence that says so.
Measured on the keeper build, the 8-generation tree from `herd-deep8-511.csv`, with every Gen 4+
branch expanded, forced collection before each reading:

| Screen | 390 DOM nodes | 1280 DOM nodes | 390 heap | 1280 heap |
| --- | --- | --- | --- | --- |
| 8 Gen, drawn in full (the rule today) | 9,340 | 9,340 | 13.2 MB | 13.2 MB |
| 8 Gen during the seven-generation experiment (draws 7, note shown) | 7,791 | 7,791 | 12.2 MB | 12.2 MB |
| 7 Gen (unchanged by either) | 7,790 → 7,787 | 7,790 → 7,787 | 12.6 → 12.5 MB | 12.6 → 12.5 MB |

The seven-generation cut removed 1,549 page nodes and 1.0 MB at both widths, and the rule pays that
back to draw the target eight. The subject card and the ARBA flags read as before, and the `.HTM` /
PDF export and the blank template keep their own depth. A keeper who asks below five gets five drawn
and a sentence that says so, never a silent cut.

**Restore payload (not shipped).** The reading said the restore holds what it parsed. It does not:
`setPendingRestoreInspection(null)` already runs after the write and the reload, and the parsed file
is unreachable after it. A change there would have been a no-op, so none was made. The 2.3 MB that
does stay is the hub's rendered state, and it is now a decision item above.

### Where the number stops being a device reading

Every figure above is a **JavaScript heap in a desktop browser**. It excludes the renderer's GPU and
compositor memory, the browser's own process overhead, the WebView and Android shell, the keyboard,
the camera, and everything a phone keeps alive for an hour. Treat the table as the floor a phone
starts from, not as the phone's cost: a 13.1 MB heap can still sit inside a 250 MB tab. A device
reading needs the Android build on a real handset with the same herd, measured over time, and that
measurement has not been made here.

## The seed, as it stands on 2026-12-14

`seed-backup.ts` builds the 427-animal herd as one backup `.JSON` from `herd-large-427.csv`, with no
browser: `npx tsx docs/agent/memory-map/seed-backup.ts /tmp/mm-seed/seed-backup.json` printed
`seed backup written to /tmp/mm-seed/seed-backup.json (Active (300), 427 animals)` (534 KB). It refuses
to write any other count.

Loading that file into the app without a click is not possible on the build this map measures: the
keeper build folds out every dev-only branch, and the hub's CSV control is gone with the importer
module. A no-click restore is therefore an app change — a global, a URL flag or a module that replaces
a keeper's whole workspace without a confirmation — and it waits on the owner's ruling. The eight
steps below are the readings of the build before the importer was hidden (2026-12-13, 16:15 UTC).
