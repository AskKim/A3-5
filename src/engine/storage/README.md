# `src/engine/storage/` — Storage Contract and Adapters

The engine's storage contract, its adapters and the portable bundle that moves data between them.

## Modules

| File | Owns |
| --- | --- |
| `storageAdapter.interface.ts` | `IStorageAdapter`, `StorageCapabilities`, and the operation guards. |
| `browserStorageAdapters.ts` | Memory, IndexedDB and OPFS adapters. |
| `sqliteWasmStorageAdapter.ts` | SQLite WASM (`sql.js`) adapter over a backing store. |
| `nativeBridgeStorageAdapter.ts` | Native (iOS/desktop) bridge adapter. |
| `resilientStorageAdapter.ts` | Adapter selection, portable bundle export/restore. |
| `opfsStream.ts` | OPFS streaming helpers. |
| `browserProbes.ts` | Capability probes. |
| `crossTabSync.ts` | Cross-tab sync and writer lease. |
| `lifecycleCoordinator.ts` | Pause/resume lifecycle hooks. |
| `storageNamespace.ts` | Namespace helpers. |
| `storageKeyFilter.ts` | Key filtering. |
| `storageWatch.ts` | Storage warning watch. |
| `trackedTransaction.ts` | Tracked transactions. |
| `schemaMigrator.interface.ts` | Schema migrator contract. |
| `lanWebRtcTransport.ts` | LAN WebRTC transport (content-agnostic). |
| `index.ts` | Barrel exports. |

## Snapshot as interchange

A portable bundle (`exportPortableStorageBundle` / `restorePortableStorageBundle`) is the interchange
format between storage drivers. It carries the `driver` field of the adapter it came from, so a bundle
can be exported from one driver and restored into another without losing or rewriting its entries.

The roles:

- **Pool driver** (`opfs`, and `sqlite-wasm` over OPFS): holds the raw database image in the
  origin-private file system.
- **sql.js driver** (`sqlite-wasm`): runs SQLite in WebAssembly over a backing store.
- **Other drivers** (`memory`, `indexeddb`, `native-bridge`): fallback or platform-specific stores.

Rule: export a portable bundle from the source driver, restore it into the target driver, and keep the
`driver` field as the record of where the data came from. Do not delete fallback paths; a driver that
cannot open must fall back, not erase.

The LAN WebRTC transport (`lanWebRtcTransport.ts`) is unrelated to storage and must stay untouched by
any storage change.

## Epoch and format version

A portable bundle carries an `epoch` and a `formatVersion`. `restorePortableStorageBundle` compares
them with the pool it targets: an older epoch is refused as a downgrade, and a bundle whose format
version is below the pool's is refused so a newer pool is never migrated downward.
