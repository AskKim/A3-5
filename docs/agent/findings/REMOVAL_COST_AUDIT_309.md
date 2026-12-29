SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Removal-cost audit 309 — file weight no earlier audit covered

Read-only audit. No source file, budget, ceiling, deleted file or merged branch was changed.

Branch `audit/removal-cost-309` is cut from `origin/main` `aa08bdeed2485b4a4b2f0770a550da9fde04a533` (2026-12-29).

## Method

- Sizes are exact bytes from the checked-out tree (`stat` on every `git ls-files` file).
  Thresholds are exact: 20 KiB = 20,480 B, 30 KiB = 30,720 B, 40 KiB = 40,960 B, 60 KiB = 61,440 B.
- Token figures are estimates: `round(bytes / 4)`, a rough four-bytes-per-token proxy, not an exact tokenizer count.
- Keeper build: `npm run build`. Its `dist/sw.js` manifest lists **102 entries, 4,737,070 B = 4,626.04 KiB**
  (the gate's ceiling arithmetic reports 4627 KiB because it rounds up). `npm run verify:chunks` reports
  **103 chunks, 580 static edges, 0 cycles, boot closure 16 chunks / 1,186 KiB, precache 102 entries**, PASS.
- Chunk ownership comes from the build's own `node_modules/.cache/pedigree/boot-map.json`
  (`scripts/vite-plugin-boot-map.ts`), not from chunk-name guessing.
- All-modules illustration: `npm run build:audit` built the hidden-module audit tree (140 precache entries /
  6289.07 KiB) to locate the Admin payload; the keeper build was then rebuilt for the numbers above.

## PART 1 — FOR HUMANS

Four things stand out.

1. **No checked-in JSON or data file over 20 KiB is in the keeper precache.** Ten JSON files are over 20 KiB.
   Only `src/domain/humanAttentionRegister.data.json` is imported by app source (`src/domain/humanAttentionRegister.ts`),
   and it is not in the keeper bundle at all because Admin is hidden in the keeper build. Admin's build-time plugin
   reads it and packs its display fields into `virtual:admin-data`; the audit build's `adminViewHost` chunk is
   120,216 B. `public/admin-quick-add-pack.json` is fetched by Admin Quick Add, copied to `dist/`, and deliberately
   excluded from the precache glob. The other eight files are read by tests, scripts, npm or the build only.

2. **The heaviest text is team history, not app code.** `docs/agent/team/wire/chats.md` alone is 986.1 KiB
   (1,009,813 B). With `bo.md`, `dana.md`, `bea.md` and `casey.md`, the five wire logs are 1,836,669 B (1,793.6 KiB,
   about 459,167 estimated tokens). No `docs/` page enters the app bundle or the keeper precache. The wire logs are
   read by the wire index tool and tests; `chats.md` and `bo.md` also hold one owner-register evidence anchor each.
   The other big code-read docs are `docs/agent/state/OWNER-CALLS-2026-12-23.md` (35,044 B, read **64 times** by
   `verify:human-register` to check 64 anchors, 2,242,816 B of file reads per run) and `docs/README.md` (53,227 B,
   the docs index read by `audit:docs`).

3. **The fixture-sharing passes left no `__tests__` helper or fixture over 40 KiB.** Count is **0**. The largest
   helper is `src/hooks/__tests__/storeReplay.fixtures.json` at 17,828 B. The big fixtures that remain
   (`docs/fixtures/mock-herds/*.json` and `docs/fixtures/edge-cases/20-big-herd.json`) live under `docs/`, not
   `__tests__`, and are test-only; `stonebridge-rabbitry-large.json` is 3,716,370 B (3,629.3 KiB). There are still
   29 **test files** over 40 KiB, but a test file is not a helper or fixture.

4. **Two source files over 60 KiB are in the keeper boot path, and one is data that does not ship.**
   `src/App.tsx` (72,799 B) is in the entry chunk `assets/index-CKzho2iS.js` (316,062 B) and boots on every screen.
   `src/index.css` (65,519 B) compiles to `assets/index-DIpIejZG.css` (141,186 B) and boots on every screen.
   `src/domain/humanAttentionRegister.data.json` (142,327 B) is the biggest file in `src/` after two Markdown
   docs, but it has no chunk and no boot path in the keeper build.

## PART 2 — FOR AI / DEVELOPERS

Every table is sorted biggest first by bytes.

### 1. Checked-in JSON or data files over 20 KiB (10 files)

No checked-in file in this table is in the 102-entry keeper precache. The only JSON entry in the manifest is the
generated `runtime-cache-names.json` (175 B).

| File | Bytes | Est. tokens | Read by | Imported / read by app code? | Keeper precache | Cost |
| --- | ---: | ---: | --- | --- | --- | --- |
| `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` | 3,716,370 | 929,093 | `scripts/generate-mock-herds.ts`; `src/domain/__tests__/mockHerdsFixtures.test.ts` reads and compares it | No | No | 3,629.3 KiB on every checkout; parsed in tests; no bundle cost |
| `docs/fixtures/mock-herds/willow-bend-rabbitry-200.json` | 537,446 | 134,362 | same generator and test | No | No | 524.8 KiB checkout/test cost only |
| `docs/fixtures/mock-herds/meadowbrook-rabbitry-small.json` | 439,713 | 109,928 | same generator and test | No | No | 429.4 KiB checkout/test cost only |
| `package-lock.json` | 321,922 | 80,481 | npm install / lockfile consumers | No | No | dependency install metadata only |
| `docs/fixtures/edge-cases/20-big-herd.json` | 285,867 | 71,467 | `src/domain/__tests__/importMessyFiles.test.ts` | No | No | 279.2 KiB checkout/test cost only |
| `docs/decisions/decisions.json` | 146,785 | 36,696 | `verify-decisions`, `knowledge-base`, `agent-rules`, `move-no-reader-docs`, `verify-live-docs`, `reflow-app-routes`, `browser-harness`, `verify-reflow-browser` | No | No | read by gates and scripts; never bundled |
| `src/domain/humanAttentionRegister.data.json` | 142,327 | 35,582 | `src/domain/humanAttentionRegister.ts` imports it; `scripts/vite-plugin-prompts-prose.ts` reads it at build time; `verify-human-register`, `print-owner-queue`, `start-here` and tests read it directly | **Yes — app source import** (`humanAttentionRegister.ts`), but runtime bundle uses `virtual:admin-data` via `src/app/adminData.ts` | **No** | 139.0 KiB source. Not in keeper bundle or precache (Admin hidden). Raw JSON is 36,873 B gzip -9; display fields are inside the audit build's `adminViewHost-CEvi45bY.js` (120,216 B) |
| `public/admin-quick-add-pack.json` | 112,602 | 28,151 | `src/app/adminQuickAddPack.ts` and `src/app/adminViewHost.ts` fetch and validate it; `src/app/__tests__/adminQuickAddPack.test.ts` reads it raw | **Yes — fetched by app code** (Admin Quick Add), not an ES import | **No** | 110.0 KiB copied to `dist/`; excluded from precache; downloaded on Admin demand only |
| `scripts/fixtures/sample-herd.pedigree.json` | 38,171 | 9,543 | `scripts/pedigree-from-backup.mjs` default input | No | No | developer script fixture only |
| `scripts/chunk-budget.json` | 31,764 | 7,941 | build and gate scripts (`verify-chunks`, `verify-budget` family, `verify-hidden-omission`, `measure`) | No | No | build-tool config only |

### 2. Markdown or text docs under `docs/` over 30 KiB (13 files, excluding `adminDocs/team/LANDED.md`)

None of these files is in a Vite chunk, the app bundle, or the keeper precache. **No build step reads any of them.**
`npm run audit:docs` is a manual documentation-lint pass that reads the header of every `docs/` Markdown page;
that generic scan is listed separately from a direct reader.

| File | Bytes | Est. tokens | Direct code / gate reader | Build step reads it? | Cost |
| --- | ---: | ---: | --- | --- | --- |
| `docs/agent/team/wire/chats.md` | 1,009,813 | 252,453 | `wire:index` (`scripts/lib/teamWire.ts` reads all eight author files); wire tests; `verify:human-register` reads 1 evidence anchor | No | 986.1 KiB in every checkout and in wire-index/test reads; read model/context cost, no app cost |
| `docs/agent/team/wire/bo.md` | 455,096 | 113,774 | `wire:index` and wire tests; `verify:human-register` reads 1 evidence anchor | No | 444.4 KiB checkout/read cost only |
| `docs/agent/team/wire/dana.md` | 253,361 | 63,340 | `wire:index` and wire tests | No | 247.4 KiB checkout/read cost only |
| `docs/agent/rules/COVERAGE.md` | 176,368 | 44,092 | None; three test files mention its name in comments only | No | 172.2 KiB read/context cost only |
| `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` | 94,219 | 23,555 | `verify:human-register` reads 1 evidence anchor; listed in `scripts/merge-integrity.json` `mustExist` (merge-integrity check verifies it exists) | No | 92.0 KiB checkout/gate exist/anchor cost |
| `docs/agent/team/wire/bea.md` | 59,966 | 14,992 | `wire:index` and wire tests | No | 58.6 KiB checkout/read cost only |
| `docs/agent/team/wire/casey.md` | 58,433 | 14,608 | `wire:index` and wire tests | No | 57.1 KiB checkout/read cost only |
| `docs/README.md` | 53,227 | 13,307 | `audit:docs` reads the whole file as the docs index; `move-no-reader-docs`, `orphan-docs-retired-cards` and `merge-train`/`cleanup-failed-branches` name or read it | No | 52.0 KiB docs-index read/context cost |
| `docs/agent/state/SITE_FIELD_GUIDE.md` | 52,798 | 13,200 | None; `ARCHITECTURE_PASS.md` and `LIVE_DOCS.txt` say a coder should re-check it by hand | No | 51.6 KiB manual read cost only |
| `docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md` | 36,904 | 9,226 | `verify:human-register` reads 2 evidence anchors | No | 36.0 KiB read by the register gate; no bundle cost |
| `docs/app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` | 35,161 | 8,790 | `verify:human-register` reads 2 evidence anchors | No | 34.3 KiB read by the register gate; no bundle cost |
| `docs/agent/state/OWNER-CALLS-2026-12-23.md` | 35,044 | 8,761 | `verify:human-register` checks 64 evidence anchors and calls `readFileSync` for each anchor: 64 × 35,044 = 2,242,816 B (2,190.3 KiB) read per gate run | No | 34.2 KiB source; 2.1 MiB of reads per register check |
| `docs/agent/rules/ARCHITECTURE_PASS.md` | 33,554 | 8,389 | None; `LIVE_DOCS.txt` and `READING_CYCLE.md` route a manual architecture pass to it | No | 32.8 KiB manual read cost only |

Totals for these 13 pages: **2,353,944 B (2,298.8 KiB), about 588,487 estimated tokens.** No `docs/` page over
30 KiB is read by `index.html`, `vite.config.ts`, a Vite plugin, or `dist/sw.js`.

### 3. `__tests__` helper or fixture files over 40 KiB

**0 files.** There is no helper or fixture file under any `__tests__` directory over 40,960 B. For context, the
three largest remaining helpers are below the line:

| File | Bytes | Est. tokens | Used by |
| --- | ---: | ---: | --- |
| `src/hooks/__tests__/storeReplay.fixtures.json` | 17,828 | 4,457 | `src/hooks/__tests__/storeReplayGate.test.ts` (1 test file) |
| `src/domain/__tests__/testFixtures.ts` | 16,788 | 4,197 | 491 test files under `src/` |
| `src/storage/__tests__/support/collectionFixtures.ts` | 9,411 | 2,353 | 23 storage test files |

The 29 files over 40 KiB that sit under `__tests__` are all `*.test.ts(x)` test files, not shared helpers or
fixtures; the largest is `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` at 83,096 B.
The large JSON fixtures that remain are under `docs/fixtures/` and are listed in row 1.

### 4. Source files over 60 KiB in `src/`

| File | Bytes | Est. tokens | Keeper chunk | In boot path? | Cost |
| --- | ---: | ---: | --- | --- | --- |
| `src/domain/humanAttentionRegister.data.json` | 142,327 | 35,582 | **No chunk** — build-time input to `scripts/vite-plugin-prompts-prose.ts`; audit build packs it inside `assets/adminViewHost-CEvi45bY.js` (120,216 B), keeper omits that chunk because Admin is hidden | **No** | 139.0 KiB source; 0 B in keeper bundle/precache; raw gzip -9 36,873 B |
| `src/App.tsx` | 72,799 | 18,200 | `assets/index-CKzho2iS.js` (316,062 B = 308.7 KiB, the entry and largest code chunk; also holds `src/main.tsx` and the `src/index.css` module in the module map) | **Yes** — entry script in `index.html`; precached; part of the 16-chunk / 1,186 KiB boot closure | shares the 308.7 KiB largest chunk and the boot/precache budget |
| `src/index.css` | 65,519 | 16,380 | compiled stylesheet `assets/index-DIpIejZG.css` (141,186 B = 137.9 KiB); Vite also attributes the module to `assets/index-CKzho2iS.js` in the boot map | **Yes** — stylesheet in `index.html`; precached; loaded for first paint | 137.9 KiB of the 102-entry keeper precache |

Excluded from this row because they are Markdown docs, not source code: `src/app/adminDocs/team/LANDED.md`
(203,366 B) and `src/components/README.md` (100,402 B). Both are checked in under `src/`; neither is imported
by app code and neither is in a chunk, the boot path or the keeper precache.
