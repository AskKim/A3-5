SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — S1 OPFS SAH-pool driver, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `S1`, row in `AskKim/staging` `plans/handoff-opfs-sahpool-hardening.yaml` (`sqliteOpfsVfsAdapter.ts` + `probeOpfsSahPoolVfs()`).

## PART 1 — FOR HUMANS

### What changed

The fast SQLite pool driver now exists, and nothing loads it unless the browser passes the probe.
`probeOpfsSahPoolVfs()` checks `Worker`, `navigator.storage.getDirectory` and
`FileSystemFileHandle.prototype.createSyncAccessHandle` inside one try/catch, so a restricted browser
answers `false` rather than throwing. `SqliteOpfsVfsAdapter` implements the unchanged
`IStorageAdapter` over `installOpfsSAHPoolVfs` with `clearOnInit: false`; it stores entries in one
`kv_store` table and closes only the database handle (it never calls `removeVfs()`).

The driver is reached only through `createSqliteOpfsVfsAdapterOnProbe()` in
`sqliteOpfsVfsLoader.ts`: it returns `null` when the probe fails and only inside the passing probe
branch does it run `await import('./sqliteOpfsVfsAdapter')`. That keeps S5's static-import ban
(`verify:layers`) green. Runtime adapter selection is unchanged, so the driver is still unreachable
from `createResilientStorageAdapter` and is not in the app build yet.

`@sqlite.org/sqlite-wasm` is a runtime dependency at `^3.55.0-build1` (npm rejects `>=3.54` with
`ETARGET` because every published version is a prerelease; `3.55.0-build1` is above the 3.54 floor).
Its wasm binary is copied to `public/sqlite-wasm/sqlite3.wasm` (909,466 B) and the adapter points
`locateFile` at `<BASE_URL>sqlite-wasm/sqlite3.wasm` with no CDN fallback. `'sqlite-wasm/**'` is in
the Workbox `globIgnores`, so the binary stays out of the precache.

### Ceilings and placement

No gate, ceiling or budget was raised. Keeper build after the change: boot 23 chunks / 1213 KiB and
precache 127 entries / 4624 KiB (ceilings unchanged at 1213 KiB boot and 4639 KiB / 133 entries
precache); the app build is unchanged at 107 chunks and 627 static edges. The probe lives in its own
module `opfsSahPoolProbe.ts` and the loader is not imported by boot code, because `browserProbes.ts`
is inside the boot closure whose keeper headroom was only 23 bytes; touching it would have crossed
the boot ceiling. `verify:syntax-floor` still passes on 23 eager chunks, with the driver chunk
absent from this build.

### Proof

- Focused test `src/engine/storage/__tests__/sqliteOpfsVfsAdapter.test.ts` 7/7 pass: probe absent,
  throwing getter and present cases; adapter initializes against a fake VFS asserting
  `clearOnInit: false` and round-trips entries; probe-false initialize refuses; loader returns
  `null` when the probe fails and returns an adapter inside the passing branch.
- `npx tsc --noEmit` pass; `npm run build` pass; `npm run verify:gates` pass;
  `npm run verify:chunks` pass; `npm run verify:syntax-floor` pass; `npm run verify:audit-budget --
  --build` pass (136 chunks, 5441 KiB vs 5750 KiB); `npm run verify:bundle-budget` pass (dev preview
  and keeper both under ceiling); `git diff --check` clean.

## PART 2 — FOR AI / DEVELOPERS

- **New:** `src/engine/storage/sqliteOpfsVfsAdapter.ts`, `src/engine/storage/sqliteOpfsVfsLoader.ts`,
  `src/engine/storage/opfsSahPoolProbe.ts`,
  `src/engine/storage/__tests__/sqliteOpfsVfsAdapter.test.ts`, `public/sqlite-wasm/sqlite3.wasm`.
- **Changed:** `package.json` / `package-lock.json` (`@sqlite.org/sqlite-wasm`),
  `vite.config.ts` (`'sqlite-wasm/**'` precache ignore), `src/engine/storage/README.md`,
  `THIRD_PARTY_NOTICES.md`, `scripts/knowledge-base.ts` (`DEPENDENCY_PURPOSE`),
  `KNOWLEDGE_BASE.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `docs/agent/rules/AGENT_READING_MAP.md`.
- **Not touched:** `createResilientStorageAdapter`, `src/main.tsx`, `src/App.tsx`, `index.html`,
  `release`, `deploy-pages.yml`; no gate, ceiling or budget value changed.
- **Staging / wire:** S1 row note on `AskKim/staging` records what landed and the merge sha; chat
  wire line appended.
