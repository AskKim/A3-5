/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-161, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_161: ImprovementProse = {
  summary: '`webSqliteAdapter.ts` now reaches the SQLite runtime through two memoized dynamic imports (`import(\'sql.js\')` and `import(\'sql.js/dist/sql-wasm.wasm?url\')`) behind `createSqlJsStatic()`, which keeps the existing `Promise.all([...])` that compiles the WASM in parallel with the IndexedDB read. Both promises clear on rejection so a transient chunk or WASM fetch error retries on the next storage call. The build now emits `import("./vendor-sql-*.js")` from `storage-sqlite-*.js` instead of a static edge: the boot graph drops from 31 modulepreloaded files / 1,265,895 bytes to 30 / 1,207,858 bytes (-58,037 B, -56.7 KiB) and `vendor-sql` leaves the first-paint graph. In a production build the 688 KB `sql-wasm.wasm` is requested after FCP (1389 ms against FCP 924 ms, versus 1395 ms against FCP 1396 ms before), while boot and storage still round-trip: `window.__PEDIGREE_BOOT_OK__ === true`, the same 129 controls and 4,121 rendered characters, and the IndexedDB `sqlite_files` store intact across a reload. Time-to-data was then measured in clean browser contexts (service worker unregistered, caches deleted, one static server, three runs per build) to decide whether to defer the boot storage call past first paint as well. That deferral was built (two animation frames plus `requestIdleCallback`) and measured as noise, then reverted: first data 3,167 / 3,358 / 4,663 ms before against 3,496 / 3,024 / 3,019 ms after, FCP 1,728 / 1,880 / 3,172 ms against 1,672 / 1,700 / 1,628 ms, and the WASM request FCP+274 ms against FCP+260 ms — because opening the database is already asynchronous, the idle slot lands within ~30 ms of FCP either way.',
  userIntent: 'The 688,280-byte `sql-wasm.wasm` build sat on every cold start: `webSqliteAdapter.ts` imported `sql.js` and `sql-wasm.wasm?url` at module scope, so rolldown put the 58 KB `vendor-sql` chunk in the modulepreload graph and the WASM download began with the boot storage call, i.e. at first contentful paint rather than after it.',
  restorePlaybook: [
    'Load `sql.js` and `sql-wasm.wasm?url` with `import()` inside the adapter, never at module scope, and keep the memoized promises so repeated `initialize()`/`inspectRawSqliteBytes()` calls reuse one compile.',
    'Keep the `Promise.all([sqlPromise, storeReadPromise])` shape: the WASM compile and the IndexedDB read must stay concurrent so laziness does not add a serial round trip.',
    'Measure with `dist/index.html` modulepreload entries and `performance.getEntriesByType(\'paint\')` on a production build; the WASM request must land after first-contentful-paint.',
    'If the SQLite boot ever has to leave startup entirely, defer the data render behind a skeleton or an explicit idle/demand trigger — not the boot call: a first-paint gate resolves within ~30 ms of FCP and only adds latency (measured above).',
  ],
};
