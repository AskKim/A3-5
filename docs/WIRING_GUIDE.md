SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Wiring Guide — how the pieces of this app meet

## PART 1 — FOR HUMANS

The app is built from separate parts: a database, a phone/desktop bridge, a big state hook, the
screens, the offline worker and a few registries. Each part has its own README that lists what is in
it. This page is different: it is the map of the joints, the handful of places where one part is
plugged into another, and the order the plugs go in. If you are adding something that has to reach
across a boundary — a new storage backend, a new screen, a new file format, a new phone feature —
read the matching section here first, then the folder README it names.

The seams, in the order the app starts them:

1. **Boot and the store.** `index.html` starts the app, the app shell mounts the route table, and
   `pedigreeAppWiring.ts` builds the storage adapter, the platform bridge and the store that every
   screen shares.
2. **Where data lives.** The browser runs SQLite in WebAssembly; on a phone the same bytes are handed
   to the native side so iOS cannot evict them.
3. **The native bridge.** A small message contract the Android and Apple shells use for printing,
   backups and the back button.
4. **Screens and hiding.** One route table plus a one-word switch that can leave a module out of the
   next build.
5. **The improvement log.** Every deliberate fix becomes a small file that the ledger is rendered from.
6. **Offline.** A hand-written service worker that caches the app and accepts shared photos.
7. **Prompt pages.** The in-app reference text built from `prompts/`.
8. **Import and export formats.** Each spreadsheet or file family is a reader/writer pair with its own
   registered id.

## PART 2 — FOR AI / DEVELOPERS

This page owns the assembly. Folder READMEs stay catalogs of their own files; a wiring change is
described here once and linked from the folders it crosses. The checks named in each section are the
ones that fail when the seam is broken.

| Seam | Files that meet | Procedure | Gate |
| --- | --- | --- | --- |
| Boot and composition root | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/app/pedigreeAppWiring.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/routes/index.tsx` | § 1 | `verify:layers`, `verify:improvements` |
| Storage adapter choice | `src/storage/webSqliteAdapter.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/native/pedigreeBridge.ts`, `src/app/pedigreeAppWiring.ts` | § 2 | `verify:layers`, `npm test -- src/storage` |
| Native bridge | `src/native/pedigreeBridge.ts`, `src/app/pedigreeAppWiring.ts`, `src/app/PlatformBridgeContext.tsx` | § 3 | `verify:android`, `verify:layers` |
| Routes and module hiding | `src/components/routes/index.tsx`, `src/app/moduleHiderIds.ts`, `src/app/moduleSharedCode.ts`, `scripts/vite-plugin-omit-hidden-screens.ts` | § 4 | `verify:module-hidability`, `verify:hidden-omission` |
| Improvement registry | `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/`, `prose/`, `rationales.ts`, `claims/` | § 5 | `verify:entries`, `verify:improvements` |
| Service worker / PWA | `vite.config.ts`, `src/sw.ts`, `src/storage/pwaUpdateManager.ts` | § 6 | `verify:chunks`, `verify:hidden-omission` |
| Prompts manifest | `prompts/**`, `src/domain/promptRegistry.ts`, the Prompts screen | § 7 | `verify:prompts`, `audit:docs` |
| Importer / exporter registry | `src/domain/importers/registry.ts`, `src/domain/exporters/registry.ts`, `src/app/moduleHiderIds.ts` | § 8 | `verify:module-hidability`, `verify:layers` |

### 1. Boot and the composition root

`index.html` loads `src/main.tsx`, which mounts `src/App.tsx`. Both are boot-locked by
`BOOT_ENTRY_LOCK_CHECKSUMS`; a header cannot be added to them, which is why this guide is reachable
from `src/app/README.md` and `src/README.md` rather than from the shell itself. `App.tsx` renders
`ROUTE_VIEWS[route]` from `src/components/routes/index.tsx` and nothing about a screen is added to it.

`src/app/pedigreeAppWiring.ts` is the composition root. Its factories run in this order:

1. `createPedigreePlatformBridge` / `createPedigreeBridgeAdapter` — the engine bridge, optionally
   wrapping the native one.
2. `initializePedigreeRuntimeDefaults` then `getDefaultPedigreeBridge` — the bridge the app reuses.
3. `createPedigreeDomainStorageAdapter` — the SQLite adapter, with the platform bridge injected as
   `backingStore` when one exists.
4. `createAnimalProfileRepository` — the domain view over that adapter.

`useWorkspaceStore` receives the adapter and the bridge, builds `sliceCorePorts`, and hands each slice
its ports. Screens never call the adapter: they read the store, or a port from `src/app/ports/`, which
is why a direct `src/storage` import from a component fails `verify:layers`.

Wiring a new cross-layer capability: put the generic code in `@engine/*` or `@features/*`, the livestock
mapping in `@domain/*`, the assembly call in `pedigreeAppWiring.ts` (or a slice port), the state in the
store, and the screen-facing shape in a port. `src/app/README.md` carries the import-direction rules.

### 2. Storage adapter choice

`webSqliteAdapter.ts` is the primary store: `sql.js` in WebAssembly executing `PEDIGREE_SQLITE_SCHEMA`,
with the raw `.sqlite` bytes persisted by `sqliteIdbPersistence.ts` in the browser. The adapter takes an
optional `backingStore: IStorageAdapter`; when the app is inside a native shell that store is the
bridge-delegated adapter, so the database image lands in native SQLite instead of evictable WebKit
storage. OPFS vaults (`opfsStorage.ts`) hold backups and archives, not the live database.

Choosing a backend is therefore a composition-root decision, not an adapter flag: build the
`IStorageAdapter` in `pedigreeAppWiring.ts` and pass it as `backingStore`. The Apple requirement is
recorded in [`docs/agent/IOS_STORAGE_ROUTING.md`](./agent/IOS_STORAGE_ROUTING.md); the browser/native
matrix is in [`docs/ARCHITECTURE_GUIDE.md`](./ARCHITECTURE_GUIDE.md) § 4. `src/storage/README.md` lists
the files on both sides of the boundary.

### 3. Native bridge

`src/native/pedigreeBridge.ts` is the JavaScript half of the shell contract: request/reply envelopes
with correlated ids, the back-navigation stack, native print hand-off, backup-vault delegation and
file-import delivery. The shells expose themselves as `window.AndroidBridge` / `window.pedigreeNative`;
the app detects them and never assumes a shell exists. The app layer wraps the bridge with
`createPedigreeBridgeAdapter` and publishes it through `PlatformBridgeContext`, which is how a screen
reaches a native feature without importing `src/native`.

Adding a bridge verb: extend the request/reply union in `pedigreeBridge.ts`, add the port method the app
calls, implement it in the Android and Apple wrappers, and update their contract pages
([`android-wrapper/README.md`](../android-wrapper/README.md),
[`apple-wrapper/BRIDGE_CONTRACT.md`](../apple-wrapper/BRIDGE_CONTRACT.md)). `verify:android` checks the
wrapper side statically; `verify:layers` checks that nothing below `src/app` imported the bridge.

### 4. Routes and module hiding

`src/components/routes/index.tsx` is the one route table: `ROUTES` (ids), `ROUTE_VIEWS` (one mounted
module per id) and `ROUTE_LABELS` (page chrome). A route module's file name is its route id, because
`scripts/hidden-omission-plan.ts` reads the folder to map routes to screen modules. Adding a screen is
one module in that folder plus one row in each of the three records; `src/App.tsx` is never touched.

Hiding is a second, build-time switch: `src/app/moduleHiderIds.ts` holds the ids, the one-word
`MODULE_STATUS` and `MODULE_OWNERS`; `moduleSharedCode.ts` names the route-less modules whose code is
genuinely shared. `scripts/vite-plugin-omit-hidden-screens.ts` stubs a hidden route's module in a
production build, so it leaves the bundle and the precache list; runtime gating removes the route,
navigation, shortcuts, dashboard blocks and launchers. Every registered id must be reachable by a
route, a payload, a stub or a `MODULE_SHARED_CODE` reason — `verify:module-hidability` fails otherwise,
and `verify:hidden-omission` runs after `npm run build` to prove the omission held.

### 5. Improvement registry

`src/domain/improvementRegistry.ts` assembles `entries/imp-<NNN>.ts` (one entry per file), the lazy
`prose/` and `rationales.ts`, the `claims/` pair and the boot lock, then renders `IMPROVEMENTS.md`. The
order is: claim the id and push the claim, write the entry with that token, `npm run regen:entries`,
`npm run regen:ledgers`, `npm run verify:improvements`. Each invariant needs a rationale key
`${entryId}#${filePath}#${ordinalForThatFile}` — inline rationale bytes are capped at 0. The full
procedure is [`src/domain/improvements/README.md`](../src/domain/improvements/README.md); the generated
file rules are [`docs/AGENT_RULES_GENERATED_FILES.md`](./AGENT_RULES_GENERATED_FILES.md).

### 6. Service worker and PWA

`vite.config.ts` runs `vite-plugin-pwa` in `injectManifest` mode with `filename: 'sw.ts'` because the
manifest declares a `share_target` with `method: POST`, which a generated Workbox worker cannot answer.
`src/sw.ts` therefore owns everything in this precedence order: the share-target POST handler, then
precache plus outdated-revision cleanup from `self.__WB_MANIFEST`, then the navigation fallback with its
denylist, and no cross-origin fetches. A shared file parks in the Cache API because the worker cannot
reach the page's database. The update governor is `src/storage/pwaUpdateManager.ts`; the precache size is
a `verify:chunks` budget, and a hidden module must not reappear there (`verify:hidden-omission`).

### 7. Prompts manifest

`prompts/**` is compiled into `dist/prompts-manifest.json` and listed by the Prompts screen; the registry
that describes each page is `src/domain/promptRegistry.ts`. Rendered copy must never tell a reader to
push or tag the release — `src/domain/releaseCopyAudit.ts` is the rule and `audit:docs` runs it over
`prompts/**` and `src/app/adminDocs/*.md`. Adding a prompt is a page under `prompts/` plus its registry
row, then `npm run verify:prompts`. The launcher's own generated wiring page,
[`prompts/preflight/uni/pf-launcher-uni-wiring.md`](../prompts/preflight/uni/pf-launcher-uni-wiring.md),
covers the preflight launcher only and is regenerated with `node prompts/preflight/uni/scripts/gen-preflight.mjs --write`.

### 8. Importer and exporter registry

`src/domain/importers/registry.ts` and `src/domain/exporters/registry.ts` are the tables the import and
export hubs read; each format family also has an id in `moduleHiderIds.ts`, so hiding it removes the
panel, not just the button. A new format is a reader (or writer) module beside the others, one registry
row, one module id marked `active` or `hidden`, and either a route, a payload or a `MODULE_SHARED_CODE`
entry — the same rule § 4 states. Generic parsing and serialization belong in `@features/*`; the
livestock column schema belongs in `src/app/animalCsvConfig.ts`.

### When a seam changes

1. Change the seam's own files and the guide section in the same commit.
2. Update the folder README that owns the seam, and the one-line `Wiring:` pointer in the wiring file's
   head if the section moved.
3. Run the gate named in the table above, then the landing checks (`verify:gates`, `build`,
   `verify:chunks`, `verify:coverage`).
4. If the seam has a native side, run `verify:android`; if it changes a shape a screen sees, run
   `verify:contract`.
