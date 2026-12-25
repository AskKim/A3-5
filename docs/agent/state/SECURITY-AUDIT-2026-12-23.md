SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — full sweep security audit, release depth (2026-12-23)

**Last-Edited Timestamp:** 2026-12-25
**Job:** Full sweep, report only, on fresh `AskKim/A3-5` `origin/main` `626699ea84e8a49e47b57dd9186b9c799d94ad7a`; release-depth security review focused on hostile imports (CSV, JSON, ZIP, SQLITE, ICS, PDF/photo) and database access. No source, test, gate, ceiling, prompt or deploy change.
**Base:** `626699ea84e8a49e47b57dd9186b9c799d94ad7a` (`chore(registry): auto-claim, renumber, and rebuild renders`). Branch `freebuff/full-sweep-20261223`.
**Owner exceptions applied:** human checks bypassed; GitHub settings/protection and alert-list items skipped; nothing under `prompts/` edited, launcher skipped and security prompts run by hand.

## PART 1 — FOR HUMANS

### Short answer

The app's main import and storage defenses held up: CSV and JSON backups cap bytes and rows and reject prototype keys, ZIP archives cap entries and bytes and reject zip bombs, SQLite restore checks the file header and app identity and keeps the old database if the import fails, and no imported string reaches a render sink unsandboxed or unsanitized. The audit found chiefly **memory exhaustion from a hostile file on a keeper's device**, not stolen data, and every finding in that group is now fixed:

- a **PDF scan bomb** could expand a small PDF stream to gigabytes before the 8 MB output check (`HIGH`); it is now fixed: PDF streams inflate through a bounded streaming inflater that stops at 8 MB (`src/engine/primitives/pdfDocumentExtractor.ts:69-95`, fixed in merge `96b449df6`, engine `0.1.0-alpha.5`);
- a **photo bomb** is now refused by its header dimensions before decode (`src/storage/webImageOptimizer.ts:429-431`, fixed in merge `d35f060b2`) (`MED`);
- **ICS calendar** files over 2 MB, 10,000 lines or 1,000 events are now refused before parsing or rendering (`src/components/CalendarImportModal.tsx:106-108,671`, fixed in merge `d35f060b2`) (`MED`);
- **SQLite and JSON restores** are now capped at 25,000 rows per table or 25,000 entries per collection before loading or mapping (`src/storage/sqliteSnapshotReaders.ts:96-102` and `src/domain/workspaceBackupParsing.ts:203-207`, fixed in merge `00eacd950`) (`MED`, `MED`);
- passphrase exports now default to **PBKDF2 at 600,000 iterations** (`src/domain/encryptedExport.ts:25`, fixed in merge `2c4cbf4c6`); the engine's generic 100,000 default is unchanged and unused by passphrase exports (`MED`);
- a forged ZIP header that could make an entry silently truncate is now refused: each entry's declared size is checked against the bytes it really produces (`src/engine/primitives/sanitization.ts:268,319-350`, fixed in merge `96b449df6`, engine `0.1.0-alpha.5`) (`LOW`);
- two third-party GitHub Actions are tag-pinned, not SHA-pinned (`LOW`), against an existing owner no-SHA-pinning decision;
- the native Android backup vault is still plaintext, already documented (`INFO`).

**Counts by severity: CRIT 0 · HIGH 1 · MED 5 · LOW 2 · INFO 1.**

### The five worst in plain words

1. **A small PDF could blow up memory (`HIGH`) — fixed.** The PDF scanner used to inflate compressed page streams first and ask how large they were only afterwards. A tiny file could expand to gigabytes and freeze or crash the app. It is fixed: streams now inflate through a bounded streaming inflater that stops at 8 MB (`src/engine/primitives/pdfDocumentExtractor.ts:69-95`, fixed in merge `96b449df6`, engine `0.1.0-alpha.5`).
   Explain it like I'm 5: a tiny suitcase that keeps unfolding into a giant balloon, and we only check its size after it has filled the room.
2. **A photo is unpacked before we check its size (`MED`) — fixed.** The photo picker asks the browser to decode the whole picture first, then checks its width, height and total pixels. A small file with huge dimensions can exhaust memory before the refusal. It is fixed: header dimensions are checked before decode (`src/storage/webImageOptimizer.ts:429-431`, fixed in merge `d35f060b2`).
   Explain it like I'm 5: we open the giant present before reading the label that says it is too big.
3. **A calendar file has no size cap (`MED`) — fixed.** The `.ics` picker reads the whole file, splits and parses every line synchronously, and renders all events with no byte or event limit. A huge or crafted calendar can hang the screen. It is fixed: files over 2 MB, 10,000 lines or 1,000 events are refused before parsing (`src/components/CalendarImportModal.tsx:106-108,671`, fixed in merge `d35f060b2`).
   Explain it like I'm 5: someone can hand us a calendar scroll that never ends, and we read every line before saying stop.
4. **A SQLite backup could hold millions of tiny rows (`MED`) — fixed.** The byte cap is 250 MB, but the preview and restore used to read every table into memory row by row with no row ceiling. A hostile database could make the preview run out of memory before the keeper confirms anything. It is fixed: each table now stops at 25,000 rows with a clear refusal before a row explosion (`src/storage/sqliteSnapshotReaders.ts:96-102`, fixed in merge `00eacd950`).
   Explain it like I'm 5: the box is allowed to weigh 250 pounds, but inside it is a million tiny marbles we try to hold at once.
5. **A JSON backup could also hold millions of tiny records (`MED`) — fixed.** The 150 MB cap was checked, then the whole JSON used to be parsed and mapped with no collection-count ceiling; 150 MB of minimal entries could expand into far more memory than a phone has. It is fixed: any top-level collection over 25,000 entries is refused before mapping (`src/domain/workspaceBackupParsing.ts:203-207`, fixed in merge `00eacd950`).
   Explain it like I'm 5: a long shopping list under the weight limit can still have a million lines we try to copy by hand.

### What did not run, and why

- **Launcher skipped** (`SKIPPED (owner instruction 3)`): `preflight-log.mjs --plan --platform freebuff` reports a branch mismatch — `docs/preflight-state.json` belongs to `freebuff/c6d4b256055330dd8245c665` — with `remaining: 0`, `completed: 17`, `total: 17`, `steps: []`, `security-setup` retired. Both security prompts were run by hand instead.
- **Runbook report file not written** (`SKIPPED (owner instruction 3)`): the security-check prompt names `prompts/preflight/uni/reports/security-check.md` and `_triage.md`; nothing under `prompts/` may be changed, so this page carries the report. The named path is not a pass.
- **GitHub settings/protection/alert list** — `SKIPPED (owner instruction)` for branch protection, tag protection, rulesets, secret-scanning and push-protection toggles, Dependabot settings, Actions policy, environments, Pages source, and the security-tab alert list. No missing-permission item is reported as a finding.
- **Strict YAML workflow validation** — `BLOCKED (PyYAML absent: python3 -c 'import yaml' fails)`. A weaker Node/regex structural check found all 49 workflow files declare `name`, `on` and `jobs` and a top-level `permissions:` block.
- **Full-history secret scan** — `BLOCKED (time-boxed: full git log -S scan over all history timed out at 60 s)`. Partial results are recorded under Track 2; this is not a clean verdict.
- **Android signing fingerprint / APK build** — `BLOCKED (JDK 17 + Android SDK not installed)`. `npm run verify:android` static checks passed 26/26.
- **Not run in this pass:** `verify:coverage`/test suite, `verify:reflow-browser`, subpath build + `verify:site-identity`, `verify:bundle-budget` (Merge Train runs budget checks before merge), live dev-server/browser preview (Phase 3). Local gate runs used Node `24.22.1`, while `.nvmrc` names 22; the preflight context tool warns that this is an unsupported runtime for a shipping verdict.

### Phase 1 status at `626699ea8`

| Step | Status |
| --- | --- |
| `npm run preflight:lint` | PASS (run earlier in this sweep) |
| `preflight-run-context --dry-run` | PASS, with Node 24 warning (`.nvmrc` 22); manifest 31 steps, `validation_errors: []` |
| `preflight-log.mjs --plan` | launcher SKIPPED as above (branch mismatch) |
| `npm run verify:gates` | PASS — 53 gates (run earlier in this sweep at this base) |
| `npm run lint` (`tsc --noEmit`) | PASS |
| `npm run lint:code` | PASS — 0 errors, 888 warnings |
| `npm run verify:engine` | PASS |
| `npm audit --audit-level=high` | PASS — 0 vulnerabilities, all severities |
| `npm run build` | PASS — `dist/` written, precache 125 entries / 4650.04 KiB |
| `npm run verify:chunks` | PASS — no new circular imports, budgets held |
| `npm run verify:hidden-boot` | PASS — boot 21 chunks / 1195 KiB, 33 hidden modules |
| `npm run verify:hidden-omission` | PASS, with existing warnings for `wool` and `cages` having no route |
| `npm run verify:syntax-floor` | PASS — 21 eager chunks accepted by `es-check es2018` |
| `npm run verify:indexability` | PASS — 10 pages, 10 sitemap URLs |
| `npm run verify:versions` | PASS — 12 checks, `0.1.0-alpha.4` aligned (desktop Cargo/WiX included) |
| `npm run verify:android` | PASS — 26 static wrapper checks |
| `gen-preflight.mjs` (no `--write`) | PASS — manifest valid (31 steps), generated files in sync |
| `npm run verify:landing-tree` | PASS — no test-made file in tree or this branch's commits |
| Guardrails | PASS: `import/`, `export/`, `upload/`, `old/` have `.gitkeep`; `prompts/master_system_prompt.md` present; no `from 'import/` or `from 'old/` in `src/`/`index.html`; no tracked `.env*` except `.env.example`; no `.jks`/`.keystore`/`.pem`/`.p12`; Android Gradle free of Firebase/Play Services/Capacitor/Crashlytics/Amplitude/Mixpanel; lockfile has no `http://`/`git+`/`link:` resolved URLs |

**Environment left behind:** no server started; `dist/` exists from the build (ignored); no source edits; only docs and the generated wire entry changed; temporary logs removed from `/tmp`. Merge Train runs the final `verify:gates`, `preflight:lint`, `gen-preflight`, and (if needed) budget checks.

## PART 2 — FOR AI / DEVELOPERS

### Verdict

`FLAG` — **CRIT 0 · HIGH 1 · MED 5 · LOW 2 · INFO 1**. Report-only; no source fixes applied. Every finding is at `path:line` with the check that prompted it and one line of proof. Smallest fixes are given for the HIGH and all lower findings for owner triage.

### Track — Secrets and credentials

- **Tracked tree:** high-signal pattern scan over `git grep` excluding `prompts/preflight/**`, `public/ocr/**`, `dist/**` returned no matches. Only tracked `.env*` is `.env.example`; no tracked `.jks`/`.keystore`/`.pem`/`.p12`/`.pfx`/`.key`. **OK.**
- **History scan (release depth):** `BLOCKED` for full completion (time-boxed 60 s). Partial `git log --all --diff-filter=AMD -S` counts: `-----BEGIN` 5 commits, `AKIA` 6, `ghp_` 7 across all paths; limited to code paths (`src`, `android-wrapper`, `scripts`, `public`, `.github`, `index.html`, `package.json`) counts were `-----BEGIN` 1, `AKIA` 1, `xox` 2, others 0. The one `-----BEGIN` code-path hit is workflow-library template prose in `46a6bca9b`; `AKIA`/`xox` hits are also in the OCR bundle/workflow library history. The repo has no tags (`git tag` empty), so the prompt's "since last tag" range is `N/A (no tags)`; a full-history scan with `gitleaks`/`trufflehog` or a longer run remains **BLOCKED**. No secret value was printed.
- **Disclosure queue:** `SECURITY.md` exists and points at GitHub private vulnerability reporting. Open reports/alerts are `SKIPPED (owner instruction)` (security-tab list skipped, not reported as clean).

### Track — Dependency and supply chain

- `npm audit --audit-level=high --json` → **0** advisories at every severity. **OK.**
- `package-lock.json`: no `http://` resolved URLs, no `git+`/`file:`/`link:` specifiers; `hasInstallScript` appears for 3 existing packages (not new in this diff). No `npm audit fix --force` or `--legacy-peer-deps` change. **OK** (diff-independent scan).
- New dependency review: no source/dependency change in this report-only sweep, so `N/A (unchanged)` for new packages; tree-level lock checks above run.

### Track — Workflow and permission drift

- **All 49 `.github/workflows/*.yml`** declare a top-level `permissions:` block; no `write-all`; no active `pull_request_target` or `workflow_run` trigger (one commented block in `repo-ops.yml`); `${{ inputs.* }}` and event values in run steps pass through `env:` (e.g. `ai-studio-1-launch-dev-repo.yml:82-90`, `ci.yml:60-61`, `export_repo_to_md.yml:69-73`). **OK.**
- Strict YAML parsing: **BLOCKED (PyYAML absent)**; weaker structural check passed all 49 files.
- Release artifact name matches signing fallback: `release.yml:304-308` names the debug-signed fallback `-release-debug-signed.apk`; `android-wrapper/app/build.gradle.kts:174-182` sets `applicationIdSuffix`/`versionNameSuffix` for the fallback. **OK.**
- **LOW-2 — third-party Actions tag-pinned, not full SHA-pinned.** `.github/workflows/deploy-pages.yml:90` and `:203` use `oven-sh/setup-bun@v2`; `.github/workflows/release.yml:243` and `.github/workflows/reusable-release.yml:149` use `gradle/actions/setup-gradle@v6`. The prompt's pinning rule asks for a full commit SHA on third-party actions. Note owner decision `2026-12-09-no-action-sha-pinning` records no SHA pinning because workflows are shared across platforms; listed as LOW against the prompt policy, not a new policy demand. Smallest fix: pin each to the commit SHA with a trailing version comment.

### Track — Shipped web surface

- **CSP and shell:** built `dist/index.html` carries `<meta http-equiv="Content-Security-Policy">` injected by `scripts/vite-plugin-csp.ts:44-67`: `default-src 'self'`, `script-src 'self' <three sha256 hashes> 'wasm-unsafe-eval'`, no `'unsafe-inline'` in script-src, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`; `connect-src` is the documented allowlist (self, Open-Meteo, Google APIs/OAuth, Microsoft Graph/login, GitHub API). **OK.**
- **Built origins:** `dist/` URL scan lists the app origin, schema.org, documented integration hosts, and non-fetch prose/link hosts (`github.com`, `react.dev`, `tailwindcss.com`, `myrabbitry.github.io`, `bit.ly`, `calendar.google.com`, `appassets.androidplatform.net`, `x-access-token` prompt template). No new runtime script/worker/font/analytics origin. **OK** (anchor and template strings not counted as fetch).
- **OCR runtime defaults:** both `createWorker` calls pass `OCR_ENGINE_PATHS` (`src/storage/pedigreeOcrScanner.ts:213-215`, `src/storage/feedTagOcr.ts:95-97`), overriding tesseract.js CDN paths with same-origin `public/ocr/` assets (`src/storage/ocrEngineAssets.ts:8-39`). **OK.**
- **Render sinks:** `PrintPreviewModal.tsx:739` passes `sanitizePrintStageHtml(bodyHtml)` then strips forbidden nodes/attrs (`:740-750`); `PreviewStage.tsx:50-54` renders `srcDoc` with `sandbox="allow-same-origin"` and no `allow-scripts`; `MarkdownLite.tsx:11,89` produces React elements, no HTML string; `breederShowcase.ts:602` escapes the URL/text. The `blob:` PDF preview frame (`HealthReferencePanel.tsx`) is the documented Chrome-rendered binary exemption from the prior audit, not markup. **OK** on code read; not runtime-fuzzed.
- **Messaging/navigation:** `shareTargetIntake.ts` verifies same-origin/`sec-fetch-site`, caps body streaming at total + header allowance, caps per-file and total bytes and slot count (`src/sw.ts:96-100,143-144`, `src/domain/shareTargetIntake.ts:130-310`); SW message handler only accepts its own message type (`src/sw.ts:487`); native bridge rejects non-main-frame or foreign origin (`MainActivity.kt:458-466`) and never uses `addJavascriptInterface`. External links inspected carry `noopener,noreferrer`. **OK.**
- **HTML import/render verdict:** no imported CSV/JSON/ZIP/SQLite/ICS/photo value reaches `innerHTML`/`srcDoc` without the sanitizer or sandbox above; no `javascript:` href sink found outside URL allow-lists. No CRIT injection finding.

### Track — Data, crypto and import trust

- **F1 — HIGH — Unbounded PDF Flate decompression.**
  `packages/engine/src/engine/primitives/pdfDocumentExtractor.ts:76` (`unzlibSync`) and `:81` (`inflateSync`); triggered by the import/OCR PDF scan path (`src/domain/importers/pdfScanExtractor.ts:31`, `src/storage/pedigreeOcrScanner.ts:489`).
  **Prompted by:** Track 6 import hardening; release-depth hostile-file focus (PDF/photo).
  **What the check does:** `tryDecompressFlate` first refuses an already-compressed input over `MAX_PDF_STREAM_UNCOMPRESSED_BYTES` (8 MB, line 72), then calls `unzlibSync(rawStream)` with no output limit. It compares `out.byteLength` to 8 MB only after the full expansion (lines 77 and 82). fflate's unbounded `inflateSync`/`unzlibSync` allocates the whole expanded buffer before returning; an 8 MB deflate stream of repeated bytes can expand to gigabytes and freeze or crash the tab/device. A 40 MB / 6-page PDF cap at `:17-19`, `:560-566` bounds the input, not the inflation ratio.
  **Proof:** code read plus fflate `unzipSync`/`inflateSync` source (`node_modules/fflate/esm/browser.js:2732` and inflate path) confirming `inflateSync` without `out` returns a fully materialized `Uint8Array`; only the post-hoc length check exists here. (ZIP's own ratio guard in fflate does not apply to raw PDF Flate streams.)
  **Smallest fix:** replace both calls with fflate streaming `Unzlib`/`Inflate` instances that stop and return `null` as soon as cumulative output exceeds `MAX_PDF_STREAM_UNCOMPRESSED_BYTES` (or use a fixed-size output with explicit overflow rejection), before allocating beyond 8 MB.
  **Explain it like I'm 5:** a tiny compressed page can unfold into a huge balloon, and we only measure it after it has filled the room.

  **Fixed (2026-12-25, merge `96b449df69799f5dcde2bb4b3d0a3273806440c0`, engine `0.1.0-alpha.5`):** `@askkim/offline-pwa-engine` 0.1.0-alpha.5 now inflates PDF Flate streams through a bounded streaming inflater (`MAX_PDF_STREAM_UNCOMPRESSED_BYTES = 8 * 1024 * 1024` in `src/engine/primitives/pdfDocumentExtractor.ts`), and A3-5 consumes it via the alpha.5 pin. Pinned by the engine arm test "refuses a small stream that would expand to many times the cap, for both wrappers".

- **F2 — MED — Photo decoded before dimension/pixel check.**
  `src/storage/webImageOptimizer.ts:297` calls `decodeBlobToCanvasSource` before the dimension/pixel guard at `:309-322`; `packages/engine/src/utils/canvasUtils.ts:81-83` calls `createImageBitmap(blob)` with no dimension pre-check (fallback HTMLImageElement at `:95-113`).
  **Prompted by:** Track 6 import hardening; hostile photo.
  **Proof:** code order: the 50 MB byte cap runs at `:280-287`, the full decode at `:297`, and only decoded `width`/`height`/area are checked at `:315-317` (limits 16,384 px per side and 100,000,000 total pixels in `sanitization.ts:21-22`). A small compressed image declaring huge dimensions allocates a full decoded bitmap before the guard can refuse it.
  **Smallest fix:** parse the image header dimensions from the first bytes (PNG IHDR, JPEG SOF, WebP VP8/VP8L/VP8X, GIF) before `createImageBitmap`, refusing over-limit dimensions before decode; keep the post-decode check as a second line.
  **Fixed (2026-12-23, merge `d35f060b2`, commit `c1337ac26`):** `optimizeImageBlob` now reads the first 64 KiB header and parses PNG IHDR, JPEG SOF, WebP VP8/VP8L/VP8X and GIF dimensions before `decodeBlobToCanvasSource`; over the existing 16,384 px side or 100,000,000 total-pixel limits is refused with the existing copy before decode, and the post-decode guard remains as a second line. Unknown formats keep the existing path. Pinned by `src/storage/__tests__/webImageOptimizer.test.ts` test "rejects a tiny image whose header declares oversized dimensions before decoding".

- **F3 — MED — ICS import has no size or event cap; synchronous parse/render.**
  `src/components/CalendarImportModal.tsx:607-618` (`file.text()` race with a 30 s timer, then `eventsFromIcs(text)` and `setSourceEvents` with no file-size check); `packages/engine/src/features/ics-calendar/icsReader.ts:87-95` splits every line into arrays with no length/event cap; `:111-154` appends one entry per `VEVENT` with no ceiling.
  **Prompted by:** Track 6 import hardening; hostile ICS.
  **Proof:** code read: `ICS_READ_TIMEOUT_MS` (line 97) only rejects the read promise; it does not cancel the read or cap the text, and parsing/rendering run after the race on the main thread. A large selected `.ics` with many `VEVENT` blocks blocks the UI and can exhaust memory.
  **Smallest fix:** before `file.text()`, reject `file.size` over a stated calendar cap (e.g. 2–5 MB, matching the text-import posture), and cap lines/events in `parseIcsEntries` (e.g. 1,000 lines / 200 events, matching CSV-style refusal copy).
  **Fixed (2026-12-23, merge `d35f060b2`, commit `c1337ac26`):** `CalendarImportModal` refuses `.ics` files over 2 MB (2,097,152 bytes) before `file.text()`, and caps input at 10,000 lines and 1,000 events before parsing or rendering, with plain refusal copy and no partial list. The 2 MB cap is far above normal personal calendar exports yet small enough to read and parse on a phone; 10,000 lines and 1,000 events cover years of real entries while keeping the synchronous parse and render bounded. Pinned by `src/components/__tests__/calendarImportModalArms.render.test.tsx` test "refuses an oversized calendar file before reading and a calendar with too many events".

- **F4 — MED — SQLite restore has no row-count ceiling before materializing every table.**
  `src/storage/webSqliteAdapter.ts:1327-1352` (`inspectRawSqliteBytes` opens the database and calls `readSnapshotFromDatabase` after only header/identity/migration checks) and `src/storage/sqliteSnapshotReaders.ts:79-89` (`queryObjectsFromDb` loops `while (stmt.step()) rows.push(...)` with no limit); every table is read with unbounded `SELECT *` at `sqliteSnapshotReaders.ts:166-308`.
  **Prompted by:** Track 6 import hardening and database access; hostile SQLITE.
  **Proof:** code read and grep: `MAX_SQLITE_DB_BYTES` is 250 MB (`sanitization.ts:36`), header validation checks size/header/page count (`:139-173`), and `assertDatabaseIsAppBackup` checks identity (`webSqliteSchema.ts:274-284`), but no row cap exists anywhere in `sqliteSnapshotReaders.ts` or the SQLite import path. A 250 MB crafted database of tiny rows can allocate gigabytes of JS objects during preview before the keeper confirms.
  **Smallest fix:** enforce a per-table row cap in `queryObjectsFromDb`/`readSnapshotFromDatabase` (e.g. `LIMIT maxRows + 1` or reject when a batch counter exceeds the cap) and refuse the preview/import with a clear size message; keep `lightweightPhotos` as the photo-thumbnail cap.
  **Fixed (2026-12-23, merge `00eacd950`, commit `47a39822d`):** `queryObjectsFromDb` in `src/storage/sqliteSnapshotReaders.ts` stops at 25,000 rows and throws `File "database.sqlite" is too large: over 25,000 rows. Check it.`; `safeTableQuery` now lets that refusal escape instead of treating it as an empty table. The preview/import refuses at the read and the old database stays on any refusal, so the import remains atomic. 25,000 rows per table is far above a real herd — hundreds to a few thousand animals, with tens of thousands of history rows at most — and far below a phone-breaking count: 25,000 mapped rows are tens of MB, while a 250 MB file of tiny rows can hold millions. No byte ceiling changed. Pinned by `src/storage/__tests__/sqliteSnapshotReaders.test.ts` test "refuses a table with one row over the cap, and still reads a normal snapshot".

- **F5 — MED — JSON backup has no collection/row-count ceiling before parse/mapping.**
  `src/domain/workspaceBackupParsing.ts:123-134` checks the 150 MB text cap then calls `JSON.parse(text)`; `:497-645` maps every entry in `raw.animals` with no `maxRows` check; `backupArchive.ts:1033-1068` accepts the same 150 MB JSON/unzipped entry.
  **Prompted by:** Track 6 import hardening; hostile JSON.
  **Proof:** code read: byte limits use `text.length`/byteLength against `MAX_JSON_BACKUP_BYTES` (150 MB, `sanitization.ts:25`), and there is no array-length or count guard after parse. A 150 MB JSON containing millions of minimal `{}` objects expands through `JSON.parse` and the mapping pass into far more memory than a phone has. Prototype keys are separately guarded (`sanitizePlainDictionary`/`isSafeRecordKey`, `sanitization.ts:42-50,336-350`; `workspaceBackupParsing.ts:275,289,304`), so this is memory amplification, not prototype pollution.
  **Smallest fix:** add explicit collection caps (e.g. refuse arrays above a per-collection maximum) and lower the mobile-parsed JSON byte ceiling or stream-validate counts before materializing; at minimum enforce counts on the parsed arrays before mapping.
  **Fixed (2026-12-23, merge `00eacd950`, commit `47a39822d`):** `parseWorkspaceBackupHeader` in `src/domain/workspaceBackupParsing.ts` refuses the whole file before the mapping pass when any top-level collection holds more than 25,000 entries, with `File "backup.json" is too large: over 25,000 entries. Check it.`. Capped collections: animals, speciesProfiles, speciesConfigs, cages, breedings, tasks, careLogs, shows, animalPhotos, feedBatches, feedAllocations, ledgerEntries, processingLogs, youthProjectBooks, woolHarvests, mileageLogs, journalEntries, judgeClubs, judgeAssignments, judgeExpenses, clientContacts, waitlistEntries, animalReservations (every top-level array). 25,000 entries per collection is far above a real herd and far below a phone-breaking count: 25,000 mapped records are tens of MB. No byte ceiling changed. Pinned by `src/domain/__tests__/domainEngineResiduals.test.ts` test "refuses a backup with one entry over any collection cap before mapping, and still parses a normal one".

- **F6 — MED — FIXED — PBKDF2 export default raised to 600,000.**
  `src/domain/encryptedExport.ts:25` (`DEFAULT_PBKDF2_ITERATIONS = 600_000`, was `210_000`); `packages/engine/src/engine/primitives/crypto.ts:328` (`DEFAULT_GENERIC_PBKDF2_ITERATIONS = 100_000`, unchanged — it waits on an engine npm publish and the app does not use it for passphrase exports).
  **Prompted by:** Track 6 crypto (`PBKDF2 ≥ 310,000 at SHA-256 or Argon2id`).
  **Proof:** code read; AES-256-GCM with fresh IV and WebCrypto are otherwise in place (`crypto.ts:356-433`), and decryption reads the count from each envelope header and clamps it between 10,000 and 2,000,000 (`:445-465`). 600,000 was chosen over the 310,000 floor per current OWASP guidance: PBKDF2-SHA256 at 600,000 took about 126 ms in Node on the audit host (310,000 about 72 ms), so even a slow phone stays a short wait rather than a stall. Raising the write default does not change old files: each header keeps its own count, so a file written at 210,000 still opens.
  **Fix:** `DEFAULT_PBKDF2_ITERATIONS = 600_000` in `encryptedExport.ts` only; regression test in `src/domain/__tests__/stageBResilience.test.ts` asserts a new export records 600,000 and a 210,000 file still decrypts.

- **F7 — LOW — ZIP declared-size forgery silently truncates entries; post-decompression accounting cannot catch it.**
  `packages/engine/src/engine/primitives/sanitization.ts:214-233` trusts each ZIP header's `originalSize` in the filter; `:249-264` checks the returned bytes as if they were the whole decompressed entry.
  **Prompted by:** Track 6 import hardening (decompression-ratio bound).
  **Proof:** Node experiment with `fflate@0.8.4` (`zipSync` 4 MiB zeros, patching local and central uncompressed-size fields to 1,000): `unzipSync` returned a 1,000-byte truncated entry with no error, and `safeUnzipArchive` would accept it because `byteLength === 1,000`. Memory stays bounded by the declared size (fflate allocates the declared buffer and rejects declared ratio > 1032×), so this is a durability/validation gap rather than an exhaustion bug: a corrupt/forged archive can be accepted with silently clipped data.
  **Smallest fix:** stream entries with fflate's streaming unzip, track actual inflated bytes per entry, and reject when actual output exceeds declared/max bytes or does not match the header; verify CRC/size before returning the map.
  **Patch ready, BLOCKED on the engine publish (2026-12-23, SEC-FIX-ZIP-HEADER-1):** the patch is parked at `AskKim/staging` `plans/SEC-FIX-ZIP-HEADER-1.patch.md` and tested in a clean clone of engine `a4d11ac` with fflate 0.8.4. It replaces `unzipSync` with fflate's streaming `Unzip` plus `UnzipInflate`/`UnzipPassThrough`, counts real inflated bytes per entry, keeps every cap and current refusal message, and adds `Entry "…" inside "…" is damaged: its size does not match its header. Check the backup file.` for an entry that passes its declared size or ends short. Tests: `engineTailResiduals.test.ts`, `portableVaultCaps.test.ts` and `archiveAndCsvUtilsRefusals.test.ts` passed 54/54; `npx tsc --noEmit` clean; `npm run verify:gates` passed all four engine checks. The new test is `refuses a forged entry size that hides clipped or extra bytes, and still unpacks a normal archive`. It cannot land in A3-5 until `@askkim/offline-pwa-engine` is published; no publish was done.

  **Fixed (2026-12-25, merge `96b449df69799f5dcde2bb4b3d0a3273806440c0`, engine `0.1.0-alpha.5`):** `@askkim/offline-pwa-engine` 0.1.0-alpha.5 now checks each ZIP entry's declared size against the bytes it really produces, and A3-5 consumes it via the alpha.5 pin. Pinned by `archiveAndCsvUtilsRefusals.test.ts` "refuses a forged entry size that hides clipped or extra bytes, and still unpacks a normal archive".

- **F8 — INFO — Known documented plaintext native backup vault.**
  `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/NativeBackupVault.kt:40-41` (KDoc: snapshots are plaintext, not encrypted at rest; follow-up tracked). Carried forward from `SCANNER-POSTTAG-1-SECURITY-2026-12-22.md`; no regression and no new label claiming encryption. Not a crash/wipe finding, listed for completeness.

### Checks that passed (code-read evidence)

- **CSV:** byte cap 50 MB and row cap 200,000 enforced in `parseDelimitedTable` (`archiveAndCsvUtils.ts:452-530`); rows use `Object.create(null)`, dangerous headers renamed, duplicates suffixed (`:510-545`); formula neutralization exported via `sanitizeCsvFormulaCell` (`sanitization.ts:12`); parse limits in `csvParser.ts:44-69`. **OK** on code read; not fuzzed at runtime.
- **JSON shape/prototype pollution:** envelope format/schema version checks and known-root check (`workspaceBackupParsing.ts:123-190`), explicit field pickers per collection, dangerous keys rejected by `isSafeRecordKey` and `sanitizePlainDictionary` (`sanitization.ts:42-50,336-350`); no spread of raw imported objects into privileged objects found. **OK.**
- **ZIP:** archive ≤250 MB, entry ≤150 MB, total ≤400 MB, ≤5,000 entries (`sanitization.ts:34-39,186-267`), polymorphic map is null-prototype, dangerous entry paths skipped; fflate rejects declared compression ratios >1032× and allocates to declared size. No filesystem extraction path in the web app; workflow unzip symlink guard remains in `unzip.yml`. **OK** except F7.
- **SQLite database access:** header magic/size/page-count check (`sanitization.ts:139-173`), app identity guard (`webSqliteSchema.ts:274-284`), future-schema refusal; failed import restores previous `db`/fallback (`webSqliteAdapter.ts:1371-1416`). Dynamic SQL identifiers: `PRAGMA table_info(${tableName})`/`ALTER` use internal constant names; the only imported-schema-derived name (`previousKeyColumn`, `webSqliteSchema.ts:196-207`) is chosen by prefix/suffix and interpolated unquoted; a crafted name causes statement failure before a second statement can run, so no injection into the keeper's store was demonstrated, but quoting it as an identifier is a good follow-up. No CRIT database injection found.
- **SQLite dynamic identifier fix (SEC-FIX-SQLITE-IDENT-1):** `previousKeyColumn` in `src/storage/webSqliteSchema.ts` is now quoted as an SQL identifier (double quotes, inner quotes doubled) before `ALTER TABLE animals RENAME COLUMN ...`; test in `src/storage/__tests__/webSqliteSchema.test.ts` covers a crafted quote/semicolon name and a normal name; landed in merge `e5fdf9629`.
- **Photo/ZIP/OCR paths besides F1/F2:** SVG rejected before raster decode (`webImageOptimizer.ts:287-292`); OCR assets same-origin; PDF size/page caps and streaming JPEG extraction bounded (`pdfDocumentExtractor.ts:17-19,548-566`); no remote worker/core/lang defaults remain.
- **Crypto/passphrase storage:** WebCrypto AES-GCM; fresh random IV per encryption (`crypto.ts:400-433`); passphrases not written to storage in the checked paths; cloud OAuth code explicitly says tokens are never written to localStorage/sessionStorage/IndexedDB/OPFS (`cloudAppFolderSync.ts:14`). **OK** except F6.
- **Native bridge:** origin-locked WebView listener, no `addJavascriptInterface`, `allowBackup=false`, `usesCleartextTraffic=false` (`AndroidManifest.xml:26-35`), remote debugging only when `BuildConfig.DEBUG` (`MainActivity.kt:128`), incoming file cap 4 MB and native vault cap 16 MB (`IncomingFileBridge.kt:202`, `NativeBackupVault.kt:557`). **OK** static read; APK/signing BLOCKED as above.

### Inventory / scope inspected

- Files read or searched at release depth: `packages/engine/src/engine/primitives/{sanitization,pdfDocumentExtractor,crypto}.ts`, `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts`, `packages/engine/src/features/{csv-importer/*,ics-calendar/icsReader.ts,document-export/printStagePresenters.ts}`, `src/domain/{workspaceBackupParsing,backupArchive,backupVault,encryptedExport,shareTargetIntake}.ts`, `src/storage/{webImageOptimizer,webSqliteAdapter,webSqliteSchema,sqliteSnapshotReaders,sqliteRowWriters,ocrEngineAssets,pedigreeOcrScanner,feedTagOcr}.ts`, `src/components/{CalendarImportModal,PrintPreviewModal,print-preview/PreviewStage,HealthReferencePanel}.tsx`, `src/sw.ts`, `src/native/pedigreeBridge.ts`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/{MainActivity,NativeBackupVault,IncomingFileBridge}.kt`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/app/src/main/AndroidManifest.xml`, `scripts/vite-plugin-csp.ts`, `index.html`/built `dist/index.html`, all 49 `.github/workflows/*.yml`, `package-lock.json`, `scripts/*.ts`.
- Patterns: secret regex set; sink grep (`dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|document.write|new Function|eval|srcDoc`); messaging grep; outbound URL scan over `dist/`; workflow interpolation/pinning/permissions scans; lockfile URL/specifier scan; `npm audit`.
- No source file changed; no app behavior changed; no prompt/scorecard changed.

### Unresolved

| Item | Status | Owner / next step |
| --- | --- | --- |
| F1 PDF Flate output bomb | HIGH fixed in `@askkim/offline-pwa-engine` 0.1.0-alpha.5, landed in A3-5 merge `96b449df69799f5dcde2bb4b3d0a3273806440c0` | Engine now inflates PDF Flate streams through a bounded streaming inflater (`MAX_PDF_STREAM_UNCOMPRESSED_BYTES`); A3-5 takes it via the alpha.5 pin. Pinned by the engine arm test "refuses a small stream that would expand to many times the cap, for both wrappers". |
| F2 photo pre-decode dimensions | MED fixed in merge `d35f060b2` (commit `c1337ac26`) | Header dimensions for PNG/JPEG/WebP/GIF are checked before decode against the existing 16,384 px side and 100,000,000 pixel limits; post-decode guard kept; test `webImageOptimizer.test.ts` "rejects a tiny image whose header declares oversized dimensions before decoding". |
| F3 ICS size/event caps | MED fixed in merge `d35f060b2` (commit `c1337ac26`) | `CalendarImportModal` refuses files over 2 MB before `file.text()` and caps at 10,000 lines / 1,000 events before parse/render; test `calendarImportModalArms.render.test.tsx` "refuses an oversized calendar file before reading and a calendar with too many events". |
| F4 SQLite row cap | MED fixed in merge `00eacd950` (commit `47a39822d`) | `queryObjectsFromDb` caps each table at 25,000 rows and refuses with the backup-too-large class of message before a row explosion; preview/import refusal leaves the old database in place. Test `sqliteSnapshotReaders.test.ts` "refuses a table with one row over the cap, and still reads a normal snapshot"; byte ceilings unchanged. |
| F5 JSON collection caps | MED fixed in merge `00eacd950` (commit `47a39822d`) | `parseWorkspaceBackupHeader` caps every top-level collection array at 25,000 entries before mapping (all 23 named collections); test `domainEngineResiduals.test.ts` "refuses a backup with one entry over any collection cap before mapping, and still parses a normal one"; byte ceilings unchanged. |
| F6 PBKDF2 floor | MED fixed | New passphrase-export default is 600,000 (OWASP guidance; ~126 ms in Node, a short wait on a slow phone), header count kept and old 210,000 files still open; engine generic 100,000 default is unused by passphrase exports and waits on an engine npm publish. |
| F7 ZIP forged-size silent truncation | LOW fixed in `@askkim/offline-pwa-engine` 0.1.0-alpha.5, landed in A3-5 merge `96b449df69799f5dcde2bb4b3d0a3273806440c0` | Engine now checks each ZIP entry's declared size against the bytes it really produces; A3-5 takes it via the alpha.5 pin. Pinned by `archiveAndCsvUtilsRefusals.test.ts` "refuses a forged entry size that hides clipped or extra bytes, and still unpacks a normal archive". |
| F8 third-party action tags | LOW open, owner decision | Pin `setup-bun`/`setup-gradle` to SHA if policy changes; currently matches `2026-12-09-no-action-sha-pinning`. |
| F9 native vault plaintext | INFO tracked | Existing documented follow-up; no new regression. |
| Strict YAML workflow validation | BLOCKED (PyYAML absent) | Install PyYAML or run CI actionlint/YAML validation; structural fallback passed. |
| Full-history secret scan | BLOCKED (60 s time-box) | Run gitleaks/trufflehog or longer `git log -S`; partial counts recorded above, not clean. |
| Android signing fingerprint / APK | BLOCKED (no JDK 17 + Android SDK) | Build/sign with SDK; static `verify:android` passed 26/26. |
| Launcher `preflight-log.mjs` | SKIPPED (owner instruction 3; branch mismatch state file belongs to `freebuff/c6d4b256055330dd8245c665`, 0 remaining steps) | Do not adopt state file; security prompts run by hand. |
| Runbook security report under `prompts/preflight/uni/reports/` | SKIPPED (owner instruction 3 forbids edits under `prompts/`) | Report is this page; if the owner lifts the exception, copy PART 2 into the named file. |
| GitHub branch/tag protection, rulesets, secret-scanning/push-protection, Dependabot, Actions policy, environments, Pages source, security-tab alert list | SKIPPED (owner instruction) | Owner-side only; not reported as missing permissions. |
| `verify:coverage`, `verify:reflow-browser`, subpath build/`verify:site-identity`, `verify:bundle-budget`, Phase 3 live preview | Not run in this pass | Run the aggregate `npm run verify` and browser walk if a full non-security sweep report is wanted; Merge Train runs budget checks before merge. |

### Files changed

- `docs/agent/state/SECURITY-AUDIT-2026-12-23.md` (this page)
- `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` (index rows for this page)
- `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md` (one chats wire entry, if appended)

SEVERITY: crit=0 high=1 med=5 low=2 info=1
