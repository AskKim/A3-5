# Memory map data set

## PART 1 — FOR HUMANS

The files behind [`../state/MEMORY_MAP.md`](../state/MEMORY_MAP.md): the generator, the measuring script, the two
CSVs and the photo it imports, and the two result files. Nothing here is imported by the app,
bundled or shipped — the folder sits outside `src/`, `public/` and `dist/`, so it adds no boot weight
and leaves no file in the build. Delete the folder to shelve it.

## PART 2 — FOR AI / DEVELOPERS

| File | What it is |
| --- | --- |
| [`generate.mjs`](./generate.mjs) | Writes the three CSVs below, byte for byte: `node docs/agent/memory-map/generate.mjs`. |
| [`seed.mjs`](./seed.mjs) | Builds the seed browser profile with no click — `node docs/agent/memory-map/seed.mjs` (`--force` rebuilds). It runs `seed-backup.ts`, then writes that JSON into the app's own IndexedDB record `pedigree_local_db` → `sqlite_files` → `pedigree_fallback_json` on the app origin with the app's scripts blocked, so the keeper build's boot recovery builds `db/pedigree_master.sqlite` itself. `measure.mjs` calls it when the seed is missing, so a clean checkout needs no hand-made profile. |
| [`seed-backup.ts`](./seed-backup.ts) | Writes the same herd as one backup `.JSON` in the shape the app's Restore reads, with no browser and no click: `npx tsx docs/agent/memory-map/seed-backup.ts /tmp/mm-seed/seed-backup.json`. It runs `UniversalPedigreeImporter.parse` over `herd-large-427.csv` and serialises with `exportWorkspaceBackupJson`, so restore reads what an export writes. It refuses to write when the count is not `Active (300)`. |
| [`measure.mjs`](./measure.mjs) | Opens the served keeper build in headless Chromium, runs the eight steps, forces a collection between each, and writes `measure-<width>.json`: `node docs/agent/memory-map/measure.mjs 390` (or `1280`). It starts the keeper build on 127.0.0.1:3001, builds the seed with `seed.mjs` when it is missing, then copies the seed per width. |
| [`backup-write-cost.ts`](./backup-write-cost.ts) | Times the app's own backup writer phase by phase on the 427-animal herd, with no browser and no click: `npx tsx docs/agent/memory-map/backup-write-cost.ts [runs]`. It reports the files phase with and without binders, one binder per species, the per-animal kinship walk with lookups built per call and once, the whole archive in memory and streamed, and a clock-normalised SHA-256 of the backup JSON, the binder and the CSV so a change can be proved not to move the output. |
| [`herd-large-427.csv`](./herd-large-427.csv) | 300 herd records plus one 127-node, six-generation tree above `Deep Root 001`. |
| [`herd-deep-127.csv`](./herd-deep-127.csv) | The deep tree alone. |
| [`import-100.csv`](./import-100.csv) | The second batch the import step merges. |
| [`measure-pedigree-cap.mjs`](./measure-pedigree-cap.mjs) | Reads the DOM node count and heap for 8 Gen and 7 Gen with every Gen 4+ branch expanded, from `/tmp/mm-ped-390-before` (the 427-animal profile plus `herd-deep8-511.csv` merged once). `node docs/agent/memory-map/measure-pedigree-cap.mjs 390 before`. |
| [`herd-deep8-511.csv`](./herd-deep8-511.csv) | Eight generations above `Deep Root 8G`: 511 animals, for the draw cap. |
| [`photo.jpg`](./photo.jpg) | The 1.77 MB photo the photo step uploads, so the app's compression path runs. |
| [`RESTORE_RETAINERS.md`](./RESTORE_RETAINERS.md) | The heap-snapshot memo: two snapshots across one restore at 390, the biggest retainers that arrived, and one plain sentence per row on whether it is a bug, a design choice, or safe to free. |
| [`measure-390.json`](./measure-390.json) | The readings at 390 × 844: one row per step, both heap sources and the node count. |
| [`measure-1280.json`](./measure-1280.json) | The same at 1280 × 900. |

## State on 2026-12-14 — the seed needs no click and no app change

`seed.mjs` no longer imports through the hub. It runs `seed-backup.ts` for the backup `.JSON`, then
writes the JSON into the app's own fallback record on the app origin and reloads, and the keeper
build's boot recovery turns that record into its SQLite image. Bea's ruling of 2026-12-14 02:40 is the
shape of this: the second half of the seed is the harness, not the app — no app seam, no URL flag, no
global, no module that swaps a keeper workspace.

The stored shape was proved against one real `Restore / Replace` on the keeper build before the
harness wrote anything: OPFS `db/pedigree_master.sqlite` becomes 561,152 B of `SQLite format 3`, and
IndexedDB `pedigree_local_db` → `sqlite_files` holds `pedigree_fallback_json` (a structured-clone
object, 427 animals, 512,931 B of JSON text) beside `pedigree_write_epoch`. The write and the numbers
are on [`../state/MEMORY_MAP.md`](../state/MEMORY_MAP.md#the-seed-and-where-a-restore-puts-it-2026-12-14).

The whole thing runs from a clean state with:

```
rm -rf /tmp/mm-seed /tmp/mm-run-390 && node docs/agent/memory-map/measure.mjs 390
```
