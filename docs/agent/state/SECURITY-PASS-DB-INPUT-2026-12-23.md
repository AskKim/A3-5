SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — database-access and input-hijacking security pass (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `SECURITY-PASS-1` — deeper read-only security pass on database access and input hijacking at fresh `AskKim/A3-5` `origin/main` `6a8e7ec789cf2c7358f87c79884b1f5f4c14ab3a`; report only, no source fix, no test/gate/ceiling/prompt/`AGENTS.md`/engine change.
**Base:** `6a8e7ec789cf2c7358f87c79884b1f5f4c14ab3a` (`main`). Branch `freebuff/security-pass-db-input`.
**Companion audit:** [SECURITY-AUDIT-2026-12-23.md](./SECURITY-AUDIT-2026-12-23.md) (full sweep earlier that night; F2/F3 fixed in `c1337ac26` / merge `d35f060b2`).

## PART 1 — FOR HUMANS

### Short answer

The deeper read found **no new CRIT or HIGH**. The database open/restore guards still hold, no imported value reaches a query or a render sink without the checks already recorded, and every cross-window/worker/native entry point I read is origin- or shape-checked. Two new **MED** input-shape risks remain, both memory/CPU exhaustion from a hostile import file on a keeper's device, plus one **LOW** URL-reset risk and one **INFO** SQL-identifier follow-up:

- **MED — one CSV row can carry tens of millions of cells (`archiveAndCsvUtils.ts`).** The parser checks row count and extra cells only after the whole row is in an array, and the 50 MB text cap allows a single line of commas to allocate millions of empty cells before refusal. A hostile spreadsheet can freeze or crash a phone during import preview.
  Explain it like I'm 5: the box is allowed to weigh 50 pounds, but one line of commas is a million tiny boxes we try to catch before anyone checks the line.
- **MED — a backup ZIP photo manifest can multiply one image into many copies (`backupArchive.ts`).** `photos/manifest.json` is byte-capped but its entry list has no count cap or duplicate check; each entry that names the same image turns those bytes into another base64 data URL and stores another photo object. A small manifest plus one image can allocate gigabytes on restore preview.
  Explain it like I'm 5: one photo is copied into thousands of albums before anyone asks how many albums there are.
- **LOW — `?emergency_reset=true` clears caches and unregisters the service worker without confirmation (`public/boot/guard.js`).** The URL parameter runs `purgeSwAndCachesPreservingDb`; herd data in IndexedDB/SQLite survives, but the offline cache is deleted and all CacheStorage keys — including the parked shared-file inbox — are wiped. A keeper who opens a crafted link loses offline access and any not-yet-imported shared files.
  Explain it like I'm 5: a secret word in the link empties the backpack's snack pocket and throws away the offline map, while the photo album in the safe stays safe.
- **INFO — an imported SQLite column name went into `ALTER TABLE` unquoted at this pass's base (`webSqliteSchema.ts`).** I tested it with `sql.js`: a crafted column name makes the migration statement fail before any swap and no second statement runs, so no injection into the keeper's database was demonstrated. **Fixed on main by another chat before this page landed:** commit `eae6795c4` / merge `e5fdf9629` now quotes the identifier, and `SECURITY-AUDIT-2026-12-23.md` records the fix; this pass made no fix.

**New findings this pass: CRIT 0 · HIGH 0 · MED 2 · LOW 1 · INFO 1.**

**Known open from last night's audit (not recounted here):** F1 HIGH PDF Flate expansion; F4 MED SQLite row-count ceiling; F5 MED JSON collection ceiling; F7 LOW ZIP forged-size truncation. F1 and F7 wait on the owner/engine side. F2 and F3 are fixed and landed. F6 (PBKDF2 floor) and the GitHub Actions pin question were outside this pass's scope.

### What was read and what did not produce a finding

- **Database open, read and restore:** `webSqliteAdapter.ts` open/restore/rollback, `webSqliteSchema.ts` migrations/identity guard, `sqliteSnapshotReaders.ts` every table read, `sqliteRowWriters.ts`, `sqliteRowMappers.ts`, OPFS cold/backup storage and `backupVault*.ts` bundle checks. Header, app-identity, future-schema and rollback checks hold; dynamic table/column names are internal constants; the imported-column-name case is the INFO item. Unbounded row/JSON materialisation is the already-open F4/F5.
- **Values reaching queries, handlers, URLs or render sinks:** `PrintPreviewModal.tsx`, `PreviewStage.tsx`, `public/desktop-print.js`, `public/boot/guard.js`, `MarkdownLite.tsx`, `breederShowcase.ts`, `syncExportBuilders.ts`, `school`/print builders, feed/biosecurity and calendar URLs, `openExternalUrl`, startup deep links and hash route handling. Only sanitized print HTML reaches `innerHTML`; the print HTML and Markdown paths are escaped or allow-listed; the preview iframe is sandboxed without `allow-scripts`; external URLs are constants or `https:`/`mailto:` allow-lists.
- **Window, worker, service-worker and native entries:** `shareTargetIntake.ts` origin + bounded body + per-file/total/slot caps; `sw.ts` message types; `incomingFile.tsx` share notice validation; `offThreadWorkerClient.ts` and `archiveAndImport.worker.ts` dedicated-worker protocol; `pedigreeBridge.ts` origin checks and Android `MainActivity.kt` origin-locked listener; P2P/LAN and local-folder delta validation. No unchecked cross-origin `message` listener or URL-to-wipe path besides the LOW reset item was found.
- **Hostile file shapes:** CSV byte/row/prototype guards hold (new cell-count gap is MED above); JSON field pickers and dangerous-key rejection hold (F5 remains open); ZIP archive/entry/total/count caps and null-prototype map hold (F7 remains open); ICS caps landed in F3 and date parsing is linear; photo header pre-screen landed in F2; SQLite migration/identity/rollback hold.
- **OPFS and local sync paths:** cold/backup names come from internal constants or validated metadata; File System Access rejects path separators; peer delta files are capped at `MAX_DELTA_JSON_BYTES` and `MAX_DELTA_OPERATIONS` with `isValidSyncOperation`. No path traversal or operation injection found.

## PART 2 — FOR AI / DEVELOPERS

### Verdict

`FLAG` — **new this pass: CRIT 0 · HIGH 0 · MED 2 · LOW 1 · INFO 1**; known open from `SECURITY-AUDIT-2026-12-23.md`: HIGH 1 (F1), MED 2 (F4, F5), LOW 1 (F7), all carried forward without change. Report-only; no source fixes applied. Every finding is at `path:line` with one line of proof and a smallest fix.

### Findings — sorted by severity and file/line

#### CRIT — 0

None found. Database reads and restores use internal SQL identifiers, parameterised values, and the imported DB is only swapped in after identity, header, schema-version and read checks (`src/storage/webSqliteAdapter.ts:1327-1417`); the only imported-schema-derived identifier is the INFO item below.

#### HIGH — 0

None new. The known HIGH from last night's page remains F1 (`packages/engine/src/engine/primitives/pdfDocumentExtractor.ts:76-81`, unbounded Flate inflation), carried forward and not recounted here.

#### MED — 2

- **MED-1 — CSV parser materialises a whole row of cells before the row cap/overflow check.**
  `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts:596-649` (row push at `:629`, `:632`, `:648-649`); callers `src/domain/importers/csvPedigreeImporter.ts:304` and `packages/engine/src/features/csv-importer/csvParser.ts:50`; 50 MB text cap at `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts:306-310`.
  **Proof:** the scanner loops every character and pushes one string per delimiter into `currentRow`; `commitParsedRow`/`pushRowObject` check `maxRows` and `values.length > hdrs.length` only after the entire row is allocated (`:526-537`). A 50 MB line of commas is inside the cap and produces roughly 25 million cells before refusal; there is no per-row cell limit or per-cell length limit, and a header line calls `finalizeHeaders` over every cell (`:514-525`).
  **Smallest fix:** while scanning, track `currentRow.length` and `currentCell.length` and throw the existing row/byte refusal as soon as a row exceeds a fixed cell cap (for example 512 cells) or a cell exceeds a fixed limit (for example 1 MB); also cap header cell count before `finalizeHeaders`. Keep the existing byte and row caps.

- **MED-2 — ZIP `photos/manifest.json` entries have no count cap or duplicate check and each can re-encode the same image.**
  `src/domain/backupArchive.ts:1069-1120`; manifest byte cap at `:1070`; direct assignment `manifestEntries = rawList` at `:1084`; loop at `:1086`; linear path lookup `findEntryCaseInsensitive` at `:1006-1018`; photo reconstruction at `:1103-1119`.
  **Proof:** `JSON.parse` of a manifest up to `MAX_JSON_BACKUP_BYTES` (150 MB) is assigned to `rawList` with no `length` ceiling; the loop calls `findEntryCaseInsensitive` (a scan of every unzipped entry) and then `binaryToDataUrl` + `sanitizeSafeRasterImageDataUrl` for every entry carrying the same `archivePath`, pushing a fresh photo object each time. A compact manifest of repeated references to one in-archive image therefore multiplies memory and CPU well beyond the archive's byte size; a million missing paths also makes the linear lookup quadratic in the ZIP entry count.
  **Smallest fix:** cap `rawList.length` (for example 5,000), deduplicate `archivePath` lookups with one lower-cased `Map` built from `unzipped`, refuse duplicate `(archivePath)` photo entries or ignore duplicates, and cap total reconstructed photo count/bytes before the loop. Keep the 150 MB manifest byte check.

#### LOW — 1

- **LOW — `?emergency_reset=true` performs an unconfirmed cache/SW purge on GET and deletes the share inbox.**
  `public/boot/guard.js:64-100` (`caches.keys()` loop at `:82-89`, `getRegistrations()`/`unregister()` at `:67-75`); query detection at `:180-201`; parked share cache name `src/domain/shareTargetInbox.ts:19`.
  **Proof:** any top-level navigation to the app with `?emergency_reset=true` calls `purgeSwAndCachesPreservingDb`, which unregisters every service worker and deletes every CacheStorage key, including `pedigree-share-inbox`; the page's own notice correctly says IndexedDB/SQLite records are not deleted, but parked shared files and the offline cache are removed without a button confirmation. No `frame-ancestors`/`X-Frame-Options` header or meta policy blocks embedding, so an embedded page or crafted link can trigger it where browser storage partitioning permits.
  **Smallest fix:** require an explicit confirmation button before purging, or purge only the app's precache/OCR cache names and leave `pedigree-share-inbox`; do not run the destructive branch merely from a GET query without user action. Keep crash-loop recovery using an explicit user click.

#### INFO — 1

- **INFO — imported SQLite schema column name was interpolated unquoted into `ALTER TABLE` at base `6a8e7ec78`.**
  `src/storage/webSqliteSchema.ts:199-207` (`previousKeyColumn` from `PRAGMA table_info(animals)` at `:199-201`, raw `db.run` at `:203`); callers `src/storage/webSqliteAdapter.ts:1343-1344` and `:1376-1394`.
  **Proof:** a crafted SQLite backup can define a column named `offloaded_..._key` with quotes/semicolons; Node `sql.js` probe with `offloaded_x_key TO offloaded_cold_key; DROP TABLE workspace_settings; --_key` returned `no such column` and left `workspace_settings` unchanged, because `db.run` prepares one statement and rejects the malformed identifier before any swap. Migration runs on the temp DB before the live DB is replaced (`webSqliteAdapter.ts:1371-1416`), so no keeper-store injection was demonstrated.
  **Fixed on main before this page landed:** `eae6795c4` (merge `e5fdf9629`) quotes the imported SQLite identifier and adds `webSqliteSchema.test.ts` coverage; `SECURITY-AUDIT-2026-12-23.md` records the fix. No fix was made by this pass. Smallest remaining hardening (if reopened): keep the identifier quoted and validate it against `/^[a-z0-9_]+$/` before building the `ALTER TABLE` string.

### Carried forward from `SECURITY-AUDIT-2026-12-23.md` (not recounted above)

| ID | Severity | Finding | Status |
| --- | --- | --- | --- |
| F1 | HIGH | Unbounded PDF Flate inflation (`packages/engine/src/engine/primitives/pdfDocumentExtractor.ts:76-81`) | Open, owner/engine publish side |
| F4 | MED | SQLite restore reads every table with no row ceiling (`src/storage/sqliteSnapshotReaders.ts:79-89,166-308`) | Open |
| F5 | MED | JSON backup parses/maps collections with no count ceiling (`src/domain/workspaceBackupParsing.ts:123-134`) | Open |
| F7 | LOW | ZIP declared-size forgery truncates entries (`packages/engine/src/engine/primitives/sanitization.ts:214-264`) | Open, owner side |

### Classes checked with no new finding

- **Database reads/open/restore:** `src/storage/webSqliteAdapter.ts:465-760,782-950,1280-1417`, `src/storage/webSqliteSchema.ts:130-284`, `src/storage/sqliteSnapshotReaders.ts:79-308`, `src/storage/sqliteRowWriters.ts:1-140`, `src/storage/opfsStorage.ts:200-550`, `src/domain/backupVault.ts:280-580`, `src/domain/backupVaultMerge.ts:500-820`. Parameterised statements, internal table/column constants, header/identity/future-schema checks, and rollback on failed import hold; the two known unbounded-read findings remain F4/F5.
- **Render sinks and URLs:** `src/components/PrintPreviewModal.tsx:690-760` (`sanitizePrintStageHtml` + DOM attribute scrub), `public/desktop-print.js:40-125`, `src/components/print-preview/PreviewStage.tsx:35-65` (`sandbox="allow-same-origin"` without `allow-scripts`), `public/boot/guard.js:137-178` (dynamic text escaped; footer HTML constants only), `src/components/MarkdownLite.tsx:60-90` (`SAFE_LINK_TARGET`), `src/domain/breederShowcase.ts:257-280`, `src/domain/syncExportBuilders.ts:400-520,740-855` (all imported values escaped), `src/native/pedigreeBridge.ts:537-579` (`https:`/`mailto:` only), `src/domain/feedManufacturerDirectory.ts` and `src/domain/calendarExport.ts` URLs are constants/builders with `encodeURIComponent`. No imported string reaches an unsafe HTML/URL sink.
- **Share target, service worker and worker messages:** `src/domain/shareTargetIntake.ts:128-138,250-330` (same-origin/`Sec-Fetch-Site`, bounded reader, 150 MB file / 300 MB total / 3 slot caps), `src/sw.ts:90-155,487-534`, `src/app/ports/incomingFile.tsx:235-300,323-325` (notice narrowed by `isShareIntakeResult`), `src/storage/offThreadWorkerClient.ts:130-240`, `src/storage/archiveAndImport.worker.ts:150-320`. Dedicated-worker and service-worker protocols are same-origin only; no other `message` listener accepts foreign data.
- **Native and LAN/local sync entries:** `src/native/pedigreeBridge.ts:727-780,1000-1060`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt:459-475` (main-frame + exact origin), `src/storage/p2pLanChannel.ts:55-95`, `src/domain/p2pSyncProtocol.ts:108-130`, `packages/engine/src/engine/primitives/genericSync.ts:215-258` (allowed entity/field sets, safe keys, operation cap), `packages/engine/src/engine/storage/lanWebRtcTransport.ts:140-200` (chunk total cap, 16-transfer cap, TTL), `src/storage/localSyncFolderHandles.ts:552-610,1060-1088` (`MAX_DELTA_JSON_BYTES`, `MAX_DELTA_OPERATIONS`, `isValidSyncOperation`). No unchecked path or operation injection found.
- **CSV/JSON/ZIP/ICS/photo:** `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts:452-658` (byte cap, row cap, null-prototype rows, dangerous-key guard; only MED-1 above); `src/domain/workspaceBackupParsing.ts:123-190,275-350,497-645` (shape guards/prototype keys; F5 only); `packages/engine/src/engine/primitives/sanitization.ts:186-275` (ZIP caps/null-prototype; F7 only); `packages/engine/src/features/ics-calendar/icsReader.ts:87-154` (F3 caps at app boundary, linear regex); `src/storage/webImageOptimizer.ts` header pre-screen (F2 fixed); `src/domain/importers/csvPedigreeImporter.ts:304` and `src/domain/importers/herdBossNormalization.ts:438-515` (text entries ≤50 MB via `extractVirtualEntries` at `archiveAndCsvUtils.ts:303-310`, dangerous keys skipped).
- **OPFS/local folder names:** `src/storage/opfsStorage.ts:200-430,510-560`, `src/storage/opfsTempStream.ts`, `src/storage/coldStoreMigration.ts`, `src/storage/localSyncFolderHandles.ts:1004-1090`. File names come from internal constants or sanitized metadata; browser File System Access rejects path separators; no attacker-controlled write outside the app's OPFS namespaces found.

### Checks run for this page

- `npm run verify:gates` — PASS (run on the landing branch before queueing; includes docs index, live-docs, knowledge-base, wire and landing gates).
- `npm run verify:landing-tree` — PASS.
- `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` — PASS.
- Code proof probe: `node` + `sql.js` crafted-column `ALTER TABLE` test (temporary `/tmp` script, removed; no repo file changed) — `no such column`, workspace table unchanged.
- No source/test behavior change, so no app test or build was needed for this docs-only pass. No app/browser preview run.

### Files read

`src/storage/{webSqliteAdapter,webSqliteSchema,sqliteSnapshotReaders,sqliteRowWriters,sqliteRowMappers,opfsStorage,opfsTempStream,coldStoreMigration,localSyncFolderHandles,offThreadWorkerClient,archiveAndImport.worker,pwaUpdateManager}.ts`, `src/domain/{workspaceBackupParsing,backupArchive,backupVault,backupVaultMerge,shareTargetIntake,shareTargetInbox,breederShowcase,p2pSyncProtocol,localSync*,lostAndFound,inputSanitization}.ts`, `src/domain/importers/{csvPedigreeImporter,herdBossNormalization}.ts`, `src/app/ports/{incomingFile,factoryWipe}.ts`, `src/hooks/workspaceStore/{useBackupFileTransfers,useSyncActions}.ts`, `src/components/{PrintPreviewModal,MarkdownLite,print-preview/PreviewStage,AdminWorkflowsScreen}.tsx`, `src/native/pedigreeBridge.ts`, `public/boot/guard.js`, `public/desktop-print.js`, `src/sw.ts`, `packages/engine/src/engine/{codecs/archiveAndCsvUtils,primitives/sanitization,primitives/genericSync,storage/lanWebRtcTransport}.ts`, `packages/engine/src/features/{csv-importer/csvParser,document-export/printStagePresenters,document-export/htmlPrintPackage,ics-calendar/icsReader}.ts`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, and the docs index/wire files.

### Files changed

- `docs/agent/state/SECURITY-PASS-DB-INPUT-2026-12-23.md` (this page)
- `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` (index rows for this page)
- `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md` (claim + completion wire entries)

SEVERITY: crit=0 high=0 med=2 low=1 info=1
