# The device-capability detector ships as one chunk

## PART 1 — FOR HUMANS

The build shipped `deviceCapabilityDetector` as two chunks. Both were counted in the precache, so one
small file cost an extra offline install entry for the same feature.

The small chunk (145 B) was only the app's port file, `src/app/ports/deviceCapabilityDetector.ts`. It
re-exported the real detector and also held one helper, `describeDatabaseLaneForDevice`, for the
device card. That helper reads the database store, so the port imported the `storage-sqlite` chunk;
`storage-sqlite` already imports the detector. Merging the port into the detector chunk would make
those two chunks import each other, so the bundler kept the port in a second chunk named after the
same module.

The fix moves that one helper to its own port, `src/app/ports/databaseLane.ts`. Only
`DeviceCapabilityCard` imports it, so it rides inside that lazy card chunk and adds no chunk. The
device-capability port is now a pure re-export and disappears into the real detector chunk. The
detector still ships once, and both screens still call the same functions with the same behaviour.

## PART 2 — FOR AI / DEVELOPERS

### Why it split

Two modules have the basename `deviceCapabilityDetector`:

| Chunk before | Bytes | Source modules |
| --- | --- | --- |
| `deviceCapabilityDetector-BGKdctYi.js` | 145 | `src/app/ports/deviceCapabilityDetector.ts` |
| `deviceCapabilityDetector-Cp2WRjVM.js` | 11,719 | `src/storage/deviceCapabilityDetector.ts`, `src/domain/deviceCapability.ts` |

The two importers were:

- `src/App.tsx` (boot, entry chunk) imports `useDeviceCapability` directly from
  `src/storage/deviceCapabilityDetector.ts`.
- `src/components/DeviceCapabilityCard.tsx` (lazy, shared by Home, Getting Started and Settings)
  imports the controller type and `describeDatabaseLaneForDevice` from
  `src/app/ports/deviceCapabilityDetector.ts`; the other screens and panels import the detector
  functions through that port too.

The port did two jobs: `export * from '../../storage/deviceCapabilityDetector'` and a local
`describeDatabaseLaneForDevice` that imports `databaseStore` from the manually grouped
`storage-sqlite` chunk. `storage-sqlite` itself imports the detector (`opfsNamespaceAndCanary.ts`,
`webSqliteAdapter.ts`). Merging the port's own code into the detector chunk would create
`deviceCapabilityDetector -> storage-sqlite -> deviceCapabilityDetector`, so rolldown emitted the
port as its own shared chunk. Both chunks were precached because both match `assets/deviceCapabilityDetector-*`.

### The change

- Added `src/app/ports/databaseLane.ts` with `describeDatabaseLaneForDevice` and its one import from
  `src/storage/databaseStore.ts`.
- `src/app/ports/deviceCapabilityDetector.ts` is now a pure re-export of
  `src/storage/deviceCapabilityDetector.ts`.
- `src/components/DeviceCapabilityCard.tsx` imports `describeDatabaseLaneForDevice` from the new port.
- `src/app/ports/README.md` lists the new port.

`databaseLane.ts` sits inside `DeviceCapabilityCard`'s lazy chunk, not in boot or the entry chunk.
The detector stays in its shared chunk and does not move into the entry chunk or the boot set.

### Numbers before and after

Built with the current tree; "before" is the same tree rebuilt at `HEAD` in a detached worktree.

| Direction | Base | Chunks | Static edges | Precache entries | Precache KiB | Largest code chunk | Boot chunks | Boot KiB | Entry chunk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dev preview before | `/A3-5/` | 117 | 674 | 132 | 4401 | 373 KiB | 26 | 1202 | 381,622 B (`index-edWYTnco.js`, baseline worktree) |
| dev preview after | `/A3-5/` | 116 | 671 | 131 | 4401 | 373 KiB (`index-DF4YKxZE.js`) | 26 | 1201 | 381,560 B (`index-DF4YKxZE.js`) |
| keeper before | `/` | 110 | 631 | 130 | 4395 | 372 KiB | 26 | 1196 | 380,824 B (`index-BHF4oykP.js`, baseline worktree) |
| keeper after | `/` | 109 | 628 | 129 | 4395 | 372 KiB (`index-CVkmmVPI.js`) | 26 | 1196 | 380,763 B (`index-CVkmmVPI.js`) |

The detector chunks after are one: `deviceCapabilityDetector-CwfMNcBb.js` (11,719 B) in the dev preview
build and `deviceCapabilityDetector-BXF4RhjP.js` (11,719 B) in the keeper build. There is no
`databaseLane-*` chunk; `boot-map.json` puts `src/app/ports/databaseLane.ts` inside
`DeviceCapabilityCard-Cw8bKKi8.js`.

After merging `origin/main` `797e6bb1f` into the branch (`43a9241d2`), the counts and entry chunks
are the same and the size totals moved with main's other changes: dev preview 116 chunks, 671 edges,
131 entries / 4405 KiB, boot 26 chunks / 1201 KiB, entry 381,560 B (`index-CHuN1Yjh.js`); keeper 109
chunks, 628 edges, 129 entries / 4400 KiB, boot 26 chunks / 1196 KiB, entry 380,763 B
(`index-BpAqrcC7.js`).

### Record update

`scripts/chunk-budget.json` lowers `devPreview.precacheEntries` from 132 to 131 with a fresh
`precacheEntriesReason`; `precacheKiB` stays 4439 and the `chunkCount`, `staticEdges` and
`largestChunkKiB` ceilings are unchanged. The top-level keeper `precacheEntries` ceiling stays 132
(measured 129). No budget was raised.

### Checks

- `npm run build` (base `/`): exit 0, precache 129 entries (4392.69 KiB).
- `npm run verify:chunks` after: PASS (109 chunks, 628 edges, 129 entries / 4395 KiB, boot 26 chunks /
  1196 KiB).
- `npm run verify:bundle-budget` before: PASS both directions (dev preview 132 / 4401 KiB, keeper
  130 / 4395 KiB). After: PASS both directions (dev preview 131 / 4401 KiB, keeper 129 / 4395 KiB).
- Device-capability suites: `deviceCapabilityDetector.test.ts`, `DeviceCapabilityCard.test.tsx`,
  `storageTailResiduals.test.ts`, `deviceCapability.test.ts`, `deviceCapabilityProfile.test.ts` all
  green.
- `npx tsc --noEmit`: clean. `npm run verify:gates`: PASS.

No prompt, scorecard, deploy file or keep-off list was touched.
