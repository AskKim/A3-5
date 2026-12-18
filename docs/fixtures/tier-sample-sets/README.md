# Tier sample sets for storage estimates

**Written 2026-12-18.** Invented sample herds for test-driving the storage estimates on a device in
each tier bracket. Every animal, name, tattoo, pedigree link and image is invented. No real keeper
data is used.

## PART 1 — FOR HUMANS

The four sets sit at the top boundary of each device tier in
[`src/domain/deviceCapability.ts`](../../../src/domain/deviceCapability.ts):

| Set | Tier wording | Animals | Animals with images | Photos | ZIP size |
| --- | --- | ---: | ---: | ---: | ---: |
| `tier-1-1000.zip` | Tier 1: Up to about 1,000 records (very small phone) | 1,000 | 250 (25%) | 263 | 2,690,202 B (2.57 MiB) |
| `tier-2-3000.zip` | Tier 2: Up to about 3,000 records (everyday phone) | 3,000 | 750 (25%) | 788 | 2,775,080 B (2.65 MiB) |
| `tier-3-10000.zip` | Tier 3: Up to about 10,000 records (main phone or tablet) | 10,000 | 2,500 (25%) | 2,625 | 3,042,552 B (2.90 MiB) |
| `tier-4-25000.zip` | Tier 4: 25,000+ records (newer phone or tablet) | 25,000 | 6,250 (25%) | 6,563 | 3,598,035 B (3.43 MiB) |

The generated `.zip` files live in `AskKim/staging` under `staging/sample-data-tier-tests/`, with a
README naming each file, its size and the regeneration command. They are not stored in this repo.
The machine-readable numbers are in [`manifest.json`](./manifest.json).

### Image bands

Each archive stores a small shared pool of deterministic PNG images. Each photo record in
`photos/manifest.json` points to one pool image. On restore, the app expands each photo record to its
own data URL, so the restored workspace carries the full per-photo bytes.

| Band | Full image | Thumbnail | Unique PNGs | Bytes per unique PNG | Share of photos |
| --- | --- | --- | ---: | --- | ---: |
| Compact | 960×720 px | 64×48 px | 8 | 51,212–69,417 B (50.0–67.8 KiB) | about 24.6–24.7% |
| Middle of the road | 1280×960 px | 80×60 px | 12 | 89,034–151,355 B (86.9–147.8 KiB) | about 73.9–74.1% |
| Quite large | 2048×1536 px | 96×72 px | 4 | 156,725–201,705 B (153.1–197.0 KiB) | about 1.1–1.5% |

### Pedigree depth mix

Depth is the number of ancestor generations the app can follow from the animal. Depth 8 is the
deepest chart the app draws; depth 4 is the four-generation group.

| Set | Depth 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `tier-1-1000.zip` | 897 | 12 | 12 | 12 | 54 | 4 | 4 | 4 | 1 |
| `tier-2-3000.zip` | 2,793 | 12 | 12 | 12 | 154 | 4 | 4 | 4 | 5 |
| `tier-3-10000.zip` | 9,428 | 12 | 12 | 12 | 504 | 4 | 4 | 4 | 20 |
| `tier-4-25000.zip` | 23,638 | 12 | 12 | 12 | 1,254 | 4 | 4 | 4 | 60 |

### Estimated sizes

| Set | Estimated full JSON backup | Estimated storage (rolling snapshot estimate) | Estimated collection footprint |
| --- | ---: | ---: | ---: |
| `tier-1-1000.zip` | 38,653,872 B (36.9 MiB) | 37,908,580 B (36.2 MiB) | 28,576,841 B (27.3 MiB) |
| `tier-2-3000.zip` | 115,917,566 B (110.5 MiB) | 113,696,924 B (108.4 MiB) | 85,709,395 B (81.7 MiB) |
| `tier-3-10000.zip` | 386,571,515 B (368.7 MiB) | 379,170,844 B (361.6 MiB) | 285,834,633 B (272.6 MiB) |
| `tier-4-25000.zip` | 966,552,516 B (921.8 MiB) | 948,061,432 B (904.1 MiB) | 714,687,556 B (681.6 MiB) |

The full JSON backup estimate matches `exportWorkspaceBackupJson` pretty-print formatting with
embedded image data URLs. The storage estimate mirrors `estimateSnapshotByteSize` in
`src/storage/storageProtection.ts`. The collection footprint mirrors
`computeSnapshotCollectionFootprint` in `src/domain/developmentGuardrails.ts`. The 10,000 and 25,000
sets have full JSON backups above the app's 150 MB JSON import limit; use the `.zip` files.

### How to load a set

1. Open the app and go to **Import / Export**.
2. Choose **Restore / Replace (.JSON / .ZIP)**.
3. Pick one `.zip` file from `AskKim/staging` `staging/sample-data-tier-tests/`.
4. Read the Pre-Restore Inspector and check the workspace name and counts.
5. Press **Confirm & Replace Workspace Data**.

Use replace, not merge. Each file is a complete workspace, so merging it with another workspace would
mix two different sets of ids.

### How to regenerate

From the `AskKim/A3-5` repo root, with `AskKim/staging` cloned beside it as `../staging`:

```bash
TZ=UTC npx tsx scripts/generate-tier-sample-sets.ts --out ../staging/staging/sample-data-tier-tests
```

Check without writing:

```bash
TZ=UTC npx tsx scripts/generate-tier-sample-sets.ts --out ../staging/staging/sample-data-tier-tests --check
```

The generator uses fixed seeds and fixed timestamps, so the same images and the same `.zip` bytes
come back every run. It is [`scripts/generate-tier-sample-sets.ts`](../../../scripts/generate-tier-sample-sets.ts).

## PART 2 — FOR AI / DEVELOPERS

- Generator: `scripts/generate-tier-sample-sets.ts`. Fixed reference date `2026-12-18`, fixed
  timestamps `2026-12-18T00:00:00.000Z`, fixed ZIP mtime, fixed seeds per tier and per image band.
  `process.env.TZ = 'UTC'` keeps the ZIP DOS timestamps stable across machines.
- Manifest: `docs/fixtures/tier-sample-sets/manifest.json` (`format:
  "pedigree-tier-sample-sets-v1"`). Each set records animal count, photo-animal count, photo count,
  unique image file count, pedigree depth mix, per-band photo counts and byte totals, estimated
  backup JSON bytes, estimated storage bytes, estimated collection footprint bytes, ZIP size, ZIP
  entry count, ZIP uncompressed bytes and SHA-256.
- Archive shape: each `.zip` is a complete workspace archive with `pedigree-backup.json`,
  `photos/manifest.json`, `photos/pool/*.png` and `README.txt`. The backup JSON is the real
  `exportWorkspaceBackupJson()` shape with metadata-only photo rows; the manifest carries one row
  per photo record and points at a shared pool image. `parseBackupArchiveInput` reconstructs each
  photo from the manifest and the pool image, so the restored snapshot has one full data URL per
  photo record.
- Tier wording comes from `src/domain/deviceCapability.ts`: Tier 1 `maxRecommendedRecords: 1000`,
  Tier 2 `3000`, Tier 3 `10000`, Tier 4 `25000` (`25,000+ records`). The four sets sit at 1,000,
  3,000, 10,000 and 25,000 animals.
- Image bands: compact 960×720 px (8 unique PNGs, 51,212–69,417 B), middle 1280×960 px (12 unique
  PNGs, 89,034–151,355 B), large 2048×1536 px (4 unique PNGs, 156,725–201,705 B). Thumbnails are
  64×48, 80×60 and 96×72 px. Photo band assignment is deterministic: every 67th photo is large,
  every 4th non-large photo is compact, the rest are middle.
- Pedigree scaffold: an 8-generation line with 4 animals per generation (2 male, 2 female), a
  4-generation line with 8 animals per generation (4 male, 4 female), then deep subjects (1, 5, 20,
  60) and four-generation subjects (50, 150, 500, 1,250). The rest have no parents. All parent links
  are same-species, sire male, dam female, and older than the offspring.
- No app estimate, ceiling, gate or budget was changed. The generator imports the real exporter and
  parser; it does not edit them.
