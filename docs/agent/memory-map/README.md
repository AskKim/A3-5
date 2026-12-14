# Memory map data set

## PART 1 — FOR HUMANS

The files behind [`../MEMORY_MAP.md`](../MEMORY_MAP.md): the generator, the measuring script, the two
CSVs and the photo it imports, and the two result files. Nothing here is imported by the app,
bundled or shipped — the folder sits outside `src/`, `public/` and `dist/`, so it adds no boot weight
and leaves no file in the build. Delete the folder to shelve it.

## PART 2 — FOR AI / DEVELOPERS

| File | What it is |
| --- | --- |
| [`generate.mjs`](./generate.mjs) | Writes the three CSVs below, byte for byte: `node docs/agent/memory-map/generate.mjs`. |
| [`seed.mjs`](./seed.mjs) | Builds the seed browser profile from the CSVs below — `node docs/agent/memory-map/seed.mjs` (`--force` rebuilds). `measure.mjs` calls it when the seed is missing, so a clean checkout needs no hand-made profile. |
| [`seed-backup.ts`](./seed-backup.ts) | Writes the same herd as one backup `.JSON` in the shape the app's Restore reads, with no browser and no click: `npx tsx docs/agent/memory-map/seed-backup.ts /tmp/mm-seed/seed-backup.json`. It runs `UniversalPedigreeImporter.parse` over `herd-large-427.csv` and serialises with `exportWorkspaceBackupJson`, so restore reads what an export writes. It refuses to write when the count is not `Active (300)`. The restore half is not wired: see the state note below. |
| [`measure.mjs`](./measure.mjs) | Opens the served keeper build in headless Chromium, runs the eight steps, forces a collection between each, and writes `measure-<width>.json`: `node docs/agent/memory-map/measure.mjs 390` (or `1280`). It starts the keeper build on 127.0.0.1:3001, builds the seed with `seed.mjs` when it is missing, then copies the seed per width. |
| [`herd-large-427.csv`](./herd-large-427.csv) | 300 herd records plus one 127-node, six-generation tree above `Deep Root 001`. |
| [`herd-deep-127.csv`](./herd-deep-127.csv) | The deep tree alone. |
| [`import-100.csv`](./import-100.csv) | The second batch the import step merges. |
| [`measure-pedigree-cap.mjs`](./measure-pedigree-cap.mjs) | Reads the DOM node count and heap for 8 Gen and 7 Gen with every Gen 4+ branch expanded, from `/tmp/mm-ped-390-before` (the 427-animal profile plus `herd-deep8-511.csv` merged once). `node docs/agent/memory-map/measure-pedigree-cap.mjs 390 before`. |
| [`herd-deep8-511.csv`](./herd-deep8-511.csv) | Eight generations above `Deep Root 8G`: 511 animals, for the draw cap. |
| [`photo.jpg`](./photo.jpg) | The 1.77 MB photo the photo step uploads, so the app's compression path runs. |
| [`measure-390.json`](./measure-390.json) | The readings at 390 × 844: one row per step, both heap sources and the node count. |
| [`measure-1280.json`](./measure-1280.json) | The same at 1280 × 900. |

## State on 2026-12-14 — the seed's second half

`seed.mjs` still builds the profile by importing the CSVs through the Import / Export hub, and the
keeper build hides the external importer (`csv-importer`, `src/app/moduleHiderIds.ts`), so that
control is not on the page any more and the seed stops at `the Import / Export hub showed no Select CSV
control`. `seed-backup.ts` now produces the data the other way — one backup `.JSON`, no browser — but
nothing yet loads that file into the app without a click on the build the map measures, which is the
production keeper build: `import.meta.env.DEV` is false there, so no dev-only hook exists in it.

Every way to load it without a click is an app change, not a script change: a global, a URL flag or a
module that replaces a keeper's whole workspace with no confirmation. Each one needs the owner's ruling,
so this stops here and the heap numbers wait for that decision.
