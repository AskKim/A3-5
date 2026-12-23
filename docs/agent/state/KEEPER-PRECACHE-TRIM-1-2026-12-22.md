SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — KEEPER-PRECACHE-TRIM-1, 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `KEEPER-PRECACHE-TRIM-1` — remove `assets/backupArchive-*.js` from the keeper precache and fetch it on first use.

## PART 1 — FOR HUMANS

### Owner budget call (quoted)

> "Remove `assets/backupArchive-*.js` from the keeper precache and fetch it when it is needed.
> The ceiling stays 4,639 KiB. Any raise above it goes to me."

No budget file, ceiling, gate threshold, boot closure, `sql-wasm`, or `DevelopmentRouteView` was
edited. `scripts/chunk-budget.json` is untouched.

## What changed

- `vite.config.ts` (`injectManifest.globIgnores`): added `'assets/backupArchive-*.js'`. The chunk
  is already reached only through dynamic `import()` in the app (`index`, `offThreadWorkerClient`,
  `supportBundle`) and the archive worker carries its own bundled copy, so only its precache
  listing was wrong. The chunk is emitted in `dist/assets/` and is no longer listed in `dist/sw.js`.
- `src/app/__tests__/rescuePrecache.test.ts`: pinned the new exclusion and kept `sql-wasm` and
  `DevelopmentRouteView` in the precache list.
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write` (test line count moved by the
  added test lines).

## Numbers (keeper build, base `/`, fresh `origin/main` `0721316b2`; after numbers on commit `ae1331646` before merge `e9e355683`)

| Measure | Before | After |
|---|---|---|
| `npm run build` precache line | 127 entries / 4,639.12 KiB | 126 entries / 4,621.39 KiB |
| `npm run verify:chunks` precache | 127 entries / 4,642 KiB | 126 entries / 4,624 KiB |
| Precache raw bytes on disk | 4,752,503 B | 4,734,355 B (−18,148 B) |
| Keeper boot | 23 chunks / 1,200 KiB (1,227,985 B) | 23 chunks / 1,200 KiB (1,227,985 B) |
| Boot ceiling `maxKiB` | 1,213 (1,242,112 B) | 1,213 (1,242,112 B), unchanged |
| Recorded precache ceiling | 4,643 KiB in `scripts/chunk-budget.json` | 4,643 KiB, unchanged |

The after precache is under both the unchanged recorded 4,643 KiB value and the owner's 4,639 KiB
line. No ceiling was raised. `dist/sw.js` holds 126 entries and does not list
`assets/backupArchive-*.js`; `assets/archiveAndImport.worker-*.js` stays precached.

## Browser check

Cloud Chromium against the built keeper `dist/` (precache without `backupArchive`, served through a
logging proxy); viewports 390x844 and 1280x900.

- At 390x844 and 1280x900, **Timestamped Full Backup (.JSON)** downloaded
  (`pedigree-full-backup-*.json`) and **Complete Backup (.ZIP)** downloaded
  (`pedigree-archive-*.zip`). Both exports completed with no page errors.
- The precache install fetched the 126 listed files and did not request
  `assets/backupArchive-*.js`. The full request log shows no `backupArchive` request during either
  export: the precached archive worker carries its own bundled copy for the ZIP export, and the
  standalone `backupArchive` chunk stays on demand for the main-thread dynamic-import paths.
- Offline before first use at 390x844: with the network emulated offline, **Complete Backup (.ZIP)**
  still downloaded (`pedigree-archive-*.zip`) from the precached worker. It did **not** fail offline;
  the standalone `backupArchive` chunk is not needed by that worker path.

## PART 2 — FOR AI / DEVELOPERS

- **Changed:** `vite.config.ts` (`globIgnores` entry), `src/app/__tests__/rescuePrecache.test.ts`
  (new exclusion test), `KNOWLEDGE_BASE.md` (regenerated), this state page, wire entry in
  `docs/agent/team/wire/bo.md` plus `INDEX.md`.
- **Not touched:** `scripts/chunk-budget.json`, any ceiling or gate threshold, boot closure,
  `sql-wasm`, `DevelopmentRouteView`, `src/main.tsx`, `src/App.tsx`, `index.html`, scorecard,
  `release`, `.github/workflows/deploy-pages.yml`, `prompts/master_system_prompt.md`,
  `AskKim/Pedigree`.
- **Why globIgnores and not code:** the built chunk is already loaded only by dynamic `import()`
  (main-thread fallback paths) or inlined in the archive worker; the precache glob `**/*.js` was the
  only thing adding the 18,148 B chunk to `dist/sw.js`.

### Checks

- `npx tsc --noEmit` PASS
- `npx vitest run src/app/__tests__/rescuePrecache.test.ts` 6/6 PASS
- `npm run verify:gates` PASS (after `npm run rules:load` and `npm run knowledge:write`)
- `npm run build` PASS — 126 entries / 4,621.39 KiB
- `npm run verify:chunks` PASS — 107 chunks, 627 static edges, precache 126 entries / 4,624 KiB,
  boot 23 chunks / 1,200 KiB, ceilings unchanged
- `git diff --check` clean
