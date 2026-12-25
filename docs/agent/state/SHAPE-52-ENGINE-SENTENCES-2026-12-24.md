SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 52 — keeper-facing sentences inside the engine (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24

**Job:** idle work shape 52 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Count keeper-facing sentences inside the engine. Done when each is counted and its file named." Reading count only: no fix, no new test or check, no engine change.

**Base used:** requested tip `b92124cc2` was still the tip when fetched. `git fetch origin main:refs/remotes/origin/main` gave `origin/main` **`b92124cc29b1a63bad64192d1efd730b27fdcffb`** (`b92124cc2`, 2026-12-24T23:13:37Z, the shape 50 landing merge). Work ran on branch `shape52-work` from that tip.

**Repo build stamp at `b92124cc2` (`npm run build`, base `/`, fresh `dist/`):** `dist/build.json` → `entry` `assets/index-BojQRUQg.js`, 377,591 B = 368.74 KiB, sha256 `78260a1a1d4dd042aa3dc8cc31dc57631d23cde0f474cbfcde3c9206d8d24b47`; `appVersion 0.1.0-alpha.4`, `builtAt` `2026-12-24T23:24:15.775Z`, `commit b92124cc`, `dev false`; `sw.js` 40,115 B, sha256 `109be0504ac1b1f6b66c1a4a1d4d575c791c733b46a89524ca152a91990cd3f4`; PWA precache 122 entries / 4,645.74 KiB.

**Engine copy walked:** `packages/engine` submodule at **`b0d65fc8cdcb10beeda46da257a0f30b87661b22`** (`v0.1.0-alpha.4`): 100 non-test `.ts` files and 76 test `.ts` files (176 `.ts`, 219 files in the copied engine folder). The installed copy `node_modules/@askkim/offline-pwa-engine/src` is the same non-test source (`diff -qr` reports only `__tests__` directories that exist only in the submodule). No `src/engine` copy exists in the app. The engine repo and engine source were not changed.

**Counting rule (all numbers below use it):**

- **Included:** plain-language strings the engine could show a keeper: error messages, refusals, confirmation/caution dialogs, button and label text, placeholders, empty-state lines, and guidance/hint prose. Plain-language engine errors are counted even when the app never shows them, so the "never shown" count is real.
- **Unit:** one keeper-visible text string is one **text unit**; its sentences are split at `.`, `!` or `?` followed by whitespace or end. Labels and fragments without terminal punctuation count as one sentence. Counts in the table are **sentences**, with text units in parentheses where they differ. Duplicate wording repeated inside one file is counted once.
- **Excluded:** code comments and doc blocks, log and diagnostic lines, developer/admin docs, test strings, feature metadata descriptions, generated file formats (ICS, PDF, HTML/CSS, SQL/DDL, encrypted-README text), SQL/URL/header/CSS identifiers and template fragments that only slot into another sentence, and developer/API assertion errors that are not addressed to a keeper (registry ids, schema chain invariants, transaction state, JSON circularity, QR version bounds).
- **Kinds:** **refusal** = limit, unsupported, damaged, or invalid input that blocks an action; **error** = an attempted operation failed (storage, bridge, network, permission, decryption, file read); **confirmation** = caution/gate copy for a choice; **label** = names, titles, buttons, badges, status names; **hint** = guidance, steps, limits, explanations, empty-state help.
- **Reachable** = rendered on a keeper-facing app screen or dialog, or shown as `err.message` in one. **Never shown** = present in engine source but not rendered on a keeper screen (app overrides it with its own copy, catches and replaces it, uses a different code path, or the module has no app screen consumer). Admin/Development telemetry is named where it applies and is not counted as a keeper screen.

## PART 1 — FOR HUMANS

### Result in one line

**539 keeper-facing sentences (493 text units) in 28 engine files.** Of those, **308 sentences are reachable** from app screens and **231 sentences are in the engine but never shown**. **Animal-specific sentences: 0.**

**Worst file:** `engine/primitives/browserRuntimeSurfaces.ts` — **219 sentences** (72 label, 147 hint), **176 reachable**, **43 never shown**.

**Next job revealed:** the engine carries a large amount of copy the app never shows — 231 sentences, of which 43 are unreachable fields/overrides in the browser guidance profiles, 36 are Google Calendar transport messages the app replaces, 20 are platform bridge errors, and 41 are portable-vault, QR-scanner and CSV-importer copy on paths with no app screen consumer. The next job is a cleanup/ownership pass over those never-shown engine sentences (and the app overrides that mask them), keeping the engine content-agnostic while removing or naming dead copy. Animal-specific copy does not need a job: the engine has none.

### What the count found

- The engine's browser guidance profiles are the single largest copy store. `browserRuntimeSurfaces.ts` holds 219 sentences: browser/brand/platform/status names, 14 runtime surfaces, install steps, next actions, storage notes, strengths, limits, platform notes and runtime report headlines. Most are shown by `src/components/DeviceCapabilityCard.tsx` on Home and Settings. The 43 never shown are worksNow/strengths lists the card never renders, the native-shell surface fields that are never an alternative option, and Safari-iOS/Chrome-Android fields that the app replaces with its own settled copy.
- `deviceCapabilityTiers.ts` (49 sentences) and `deviceCapabilityProfile.ts` (45 sentences) supply tier, caution, feature-fallback and heavy-.ZIP confirmation copy shown by the card and the heavy-export gate. Six tier hardware-summary labels/templates appear only on Development/Admin telemetry, and three profile defaults/fallbacks are overridden by app options or never reached. The 8 confirmation sentences are the heavy-.ZIP caution title, four caution reasons, and the gate advice.
- Storage warnings are reachable through `StorageWarningBanner` for write-refused, driver-unavailable and follower states; the `store-unreadable` message is never reported by any engine caller, so its three sentences are never shown. The cross-tab follower line is the same wording reported by the resilient adapter and is reachable.
- Import and OCR copy is partly reachable: 6 sentences of file-size validation, 4 archive/CSV row refusals, 7 PDF scanner sentences, 4 generic sync/P2P sentences, all 15 LAN pairing status/error sentences and 2 canvas errors reach the keeper through the hub, external importer, OCR scanner panel or Scheduler Gantt P2P drawer. The remaining import/backup/encryption transport errors are replaced by the app's own plain sentences.
- Dead or screen-less paths hold whole files of copy: `features/qr-scanner` (17 sentences), `features/backup-vault/portableVault.ts` (5), `features/csv-importer` (10), the technical storage/bridge layers (76), and `features/google-calendar/googleCalendarTransport.ts` (36). These are counted and named, not fixed.

### Per-file counts by kind

| Engine file | Refusal | Error | Confirmation | Label | Hint | Total sentences | Reachable | Never shown |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `engine/primitives/browserRuntimeSurfaces.ts` | 0 | 0 | 0 | 72 | 147 | 219 | 176 | 43 |
| `engine/primitives/deviceCapabilityTiers.ts` | 0 | 0 | 0 | 13 | 36 | 49 | 43 | 6 |
| `engine/primitives/deviceCapabilityProfile.ts` | 0 | 0 | 8 | 10 | 27 | 45 | 42 | 3 |
| `engine/primitives/crypto.ts` | 4 | 4 | 0 | 0 | 0 | 8 | 0 | 8 |
| `engine/codecs/archiveAndCsvUtils.ts` | 7 | 0 | 0 | 0 | 0 | 7 | 4 | 3 |
| `features/csv-importer/csvImporter.ts` | 6 | 0 | 0 | 0 | 0 | 6 | 0 | 6 |
| `features/csv-importer/csvParser.ts` | 4 | 0 | 0 | 0 | 0 | 4 | 0 | 4 |
| `features/backup-vault/portableVault.ts` | 4 | 1 | 0 | 0 | 0 | 5 | 0 | 5 |
| `features/document-export/htmlPrintPackage.ts` | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 1 |
| `features/qr-scanner/qrScanner.ts` | 0 | 8 | 0 | 0 | 0 | 8 | 0 | 8 |
| `features/qr-scanner/qrScannerBrowser.ts` | 1 | 8 | 0 | 0 | 0 | 9 | 0 | 9 |
| `engine/primitives/sanitization.ts` | 17 | 4 | 0 | 0 | 0 | 21 | 6 | 15 |
| `engine/primitives/pdfDocumentExtractor.ts` | 8 | 0 | 0 | 0 | 1 | 9 | 7 | 2 |
| `engine/primitives/genericSync.ts` | 5 | 0 | 0 | 0 | 0 | 5 | 4 | 1 |
| `engine/storage/lanWebRtcTransport.ts` | 5 | 7 | 0 | 0 | 3 | 15 | 15 | 0 |
| `engine/storage/storageWatch.ts` | 2 | 7 | 0 | 0 | 0 | 9 | 6 | 3 |
| `engine/storage/crossTabSync.ts` | 2 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| `engine/storage/browserStorageAdapters.ts` | 1 | 11 | 0 | 0 | 0 | 12 | 0 | 12 |
| `engine/storage/resilientStorageAdapter.ts` | 7 | 11 | 0 | 0 | 0 | 18 | 0 | 18 |
| `engine/storage/sqliteWasmStorageAdapter.ts` | 1 | 1 | 0 | 0 | 0 | 2 | 0 | 2 |
| `engine/storage/sqliteOpfsVfsAdapter.ts` | 2 | 3 | 0 | 0 | 0 | 5 | 0 | 5 |
| `engine/storage/opfsStream.ts` | 0 | 13 | 0 | 0 | 0 | 13 | 0 | 13 |
| `engine/storage/nativeBridgeStorageAdapter.ts` | 0 | 4 | 0 | 0 | 0 | 4 | 0 | 4 |
| `engine/bridge/platformBridge.ts` | 0 | 20 | 0 | 0 | 0 | 20 | 0 | 20 |
| `engine/bridge/desktopBridgeAdapter.ts` | 0 | 2 | 0 | 0 | 0 | 2 | 0 | 2 |
| `features/google-calendar/googleCalendarTransport.ts` | 4 | 31 | 0 | 2 | 0 | 37 | 1 | 36 |
| `engine/primitives/qrCodec.ts` | 1 | 0 | 0 | 1 | 0 | 2 | 0 | 2 |
| `utils/canvasUtils.ts` | 0 | 2 | 0 | 0 | 0 | 2 | 2 | 0 |
| **Totals (28 files)** | **81** | **137** | **8** | **99** | **214** | **539** | **308** | **231** |

Totals include 46 multi-sentence text units (493 text units produce 539 sentences).

### Reachable from keeper screens (308 sentences)

| File | Reachable / total | Screen path and reachable part |
| --- | ---: | --- |
| `browserRuntimeSurfaces.ts` | 176 / 219 | `DeviceCapabilityCard` (Home and Settings) shows browser identity, status, headline, limits, install steps, next actions, platform note, alternatives matrix (labels, runsAppAs, installTitle, storageNote) and support labels; app supplies its own overrides for Safari iOS and Chrome Android. |
| `deviceCapabilityTiers.ts` | 43 / 49 | `DeviceCapabilityCard` shows tier title, short label, caution notice, workload profile/reality and tier matrix targets; `workload.guidance` supplies over/approaching-limit advice. Six hardware-summary strings are Admin/Development telemetry only. |
| `deviceCapabilityProfile.ts` | 42 / 45 | Feature fallback labels/reasons/fallbacks and short `l` limits appear in `DeviceCapabilityCard`; outdated-browser reasons appear there too; heavy-.ZIP title, reason and advice appear in `HubBackupPanel` through `getGenericHeavyZipExportGate`. |
| `archiveAndCsvUtils.ts` | 4 / 7 | External importer's reader-owned refusal list and preview warnings show quoted-field, row-limit, text-limit and row-cell-mismatch sentences (`useExternalImporterBindings.ts:100-106`; warnings rendered in `ImportReviewSection`). |
| `sanitization.ts` | 6 / 21 | `validateUploadFileSize` messages are shown through `setImportError(sizeCheck.error)` in the hub, external importer, wiped-storage modal and backup vault. SQLite/ZIP detail messages are translated by app sentences before display. |
| `pdfDocumentExtractor.ts` | 7 / 9 | `PedigreeOcrScannerPanel` shows scanner `errorMessage` and warnings returned through `pedigreeOcrScanner.ts:510-570`; one engine encrypted message is overridden. |
| `genericSync.ts` | 4 / 5 | P2P pairing/outbox errors are thrown into `SchedulerGantt`'s P2P drawer and shown through `setP2pError`; app overrides the generic invalid-payload wording. |
| `lanWebRtcTransport.ts` | 15 / 15 | `SchedulerGantt` P2P drawer renders status detail through `onStateChange`/`p2pStatusText` and errors through `onError`/caught `err.message`. |
| `storageWatch.ts` | 6 / 9 | `StorageWarningBanner` in the shell renders reported write-refused, driver-unavailable and follower messages; `store-unreadable` is never reported. |
| `crossTabSync.ts` | 2 / 2 | `FOLLOWER_SAVING_LINE` is reported by `resilientStorageAdapter.ts` as the follower storage warning. |
| `googleCalendarTransport.ts` | 1 / 37 | Only the `Primary Calendar` fallback label can return to the calendar picker; app sign-in/sync catches replace all other transport messages with app copy. |
| `canvasUtils.ts` | 2 / 2 | Image decode and 2D-context failures surface through the OCR scan error path (`PedigreeOcrScannerPanel.tsx:239-254`). |
| **Reachable total** | **308** | |

### Never shown — by file and reason (231 sentences)

| File | Never shown | Why a keeper never sees it |
| --- | ---: | --- |
| `browserRuntimeSurfaces.ts` | 43 | `worksNow` (4) and all 24 surface `strengths` are computed/stored but `DeviceCapabilityCard` never renders `worksNow`; 6 overridden Safari-iOS/Chrome-Android next-action strings; 4 overridden Safari-iOS/Chrome-Android install steps; 2 overridden storage notes; 3 native-shell surface fields never appear because native-shell is not in any platform alternatives list. |
| `deviceCapabilityTiers.ts` | 6 | 3 hardware labels (`Desktop/Laptop`, `Tablet`, `Phone`) and 3 metric templates (`~… GB browser RAM`, `… CPU threads`, `… JS heap limit`) are used by `assessment.signalSummary`, shown only in Development/Admin telemetry, not keeper screens. |
| `deviceCapabilityProfile.ts` | 3 | Heavy-.ZIP gate fallback body is unreachable whenever the gate is active (a caution reason is always set); default `records` and `Timestamped Backup (.JSON)` labels are always replaced by the app's passed options. |
| `crypto.ts` | 8 | App validates minimum passphrase itself, passes its own `missingPassphraseMessage` (`src/storage/passphraseCrypto.ts:63,96`), and replaces every decrypt failure with its own sentence (`useHubBackupActions.ts:686-693`); export catches also use app sentences. |
| `archiveAndCsvUtils.ts` | 3 | Archive entry-count cap, extracted-total cap and CSV payload-byte cap are caught by the external importer's generic failure formatter rather than its reader-owned list. |
| `csvImporter.ts` | 6 | `importAnimalCsvToStorage` in `pedigreeAppWiring.ts:392-409` has no production caller; only tests call the engine CSV workflow. |
| `csvParser.ts` | 4 | Only consumed by the engine CSV importer; no app screen reaches it. |
| `portableVault.ts` | 5 | `exportPedigreePortableVault`/`restorePedigreePortableVault` (`pedigreeAppWiring.ts:452-475`) have no production caller; app uses its own `src/domain/backupVault.ts`. |
| `htmlPrintPackage.ts` | 1 | `Printable Document` fallback title is unused because every app print spec passes its own title. |
| `qrScanner.ts` | 8 | `@features/qr-scanner` is not imported by any app screen; it appears only in `engineExtractionReport.ts:178` as an extraction path name. |
| `qrScannerBrowser.ts` | 9 | Same screen-less QR scanner feature; no app import or UI path. |
| `sanitization.ts` | 15 | SQLite and ZIP detail messages are matched and replaced by `backupSentences.ts` and `describeExternalImportFailure`; only file-size messages reach the screen. |
| `pdfDocumentExtractor.ts` | 2 | Engine encrypted-PDF default is always overridden by `encryptedErrorMessage` in `pedigreeOcrScanner.ts`/`pdfScanExtractor.ts`. |
| `genericSync.ts` | 1 | Engine default invalid-payload message is overridden by `invalidPayloadMessage` in `src/domain/p2pSyncProtocol.ts:122`. |
| `storageWatch.ts` | 3 | `store-unreadable` is declared in the type and text table but no engine or app caller reports it. |
| `browserStorageAdapters.ts` | 12 | Raw IndexedDB/OPFS adapter errors are caught, wrapped or logged by app storage layers; keeper screens show app storage sentences or the fixed banner. |
| `resilientStorageAdapter.ts` | 18 | Adapter init, fallback, bundle and migration errors are caught/wrapped by app storage layers and diagnostics; they are not rendered raw to the keeper. |
| `sqliteWasmStorageAdapter.ts` | 2 | Technical DB initialization/header errors are wrapped by app storage layers; not shown raw. |
| `sqliteOpfsVfsAdapter.ts` | 5 | Technical OPFS SAH-pool errors are wrapped/logged; not shown raw. |
| `opfsStream.ts` | 13 | Low-level OPFS blob/stream errors are caught or logged; not rendered raw. |
| `nativeBridgeStorageAdapter.ts` | 4 | Native storage bridge errors are wrapped by app storage layers; not shown raw. |
| `platformBridge.ts` | 20 | Export/print/URL/storage bridge messages are diagnostics or returned result errors that app flows translate to their own sentences; `Falling back to blob download` and destroy/teardown diagnostics were excluded as log/developer lines. |
| `desktopBridgeAdapter.ts` | 2 | Electron/Tauri export boolean failures are internal bridge results, not rendered copy. |
| `googleCalendarTransport.ts` | 36 | App catches sign-in, calendar-list and event-list errors and writes its own notices (`useTaskCalendarActions.ts:129-270`); engine `(no title)` fallback is replaced by app's `Entry with no title` labels; only `Primary Calendar` data fallback can show. |
| `qrCodec.ts` | 2 | QR capacity refusal is not caught/shown by app QR callers; `Scannable QR code` default SVG aria-label is overridden by app callers (`renderPedigreeQrSvg` passes its own ariaLabel). |
| **Never-shown total** | **231** | |

### Animal-specific list

**0 sentences.** No keeper-facing string in the engine is animal-specific.

Search performed on `packages/engine/src` excluding tests and Markdown docs for `rabbit`, `bunny`, `herd`, `animal`, `pedigree`, `breed`, `breeder`, `breeding`, `litter`, `kindling`, `whelp`, `kitten`, `puppy`, `goat`, `horse`, `cattle`, `cow`, `sheep`, `pig`, `poultry`, `chicken`, `quail`, `livestock`, `ear tag`, `cage`, `barn`, `wool`, `fleece`, `meat`, `sire`, `dam`, `doe`, `buck`, `kit`, `offspring`: zero matches in engine source or string literals. The engine's promise therefore holds for more than rabbits at the copy layer. The app layer does add herd/rabbit wording in its own overrides (for example `src/components/DeviceCapabilityCard.tsx`'s `INSTALL_CARD_COPY` and `herd records` gate label), but those are app sentences, not engine sentences.

### Files read with zero keeper-facing copy

The remaining 72 of the engine's 100 non-test `.ts` files hold no keeper-facing copy after the rule above: comments/doc blocks, identifiers, SQL/DDL, generated ICS/HTML/PDF syntax, logs/diagnostics, feature metadata, or developer/API assertions. Examples: `codecs/contentCodec.interface.ts`, `primitives/jsonStream.ts`, `primitives/qrPayloadBudget.ts`, `primitives/genericRegistries.ts`, `features/featurePluginHost.ts`, `storage/schemaMigrator.interface.ts`, `storage/storageAdapter.interface.ts`, `storage/trackedTransaction.ts`, `storage/lifecycleCoordinator.ts`, `render/htmlDocument.ts`, `render/pdfWriter.ts`, `features/ics-calendar/icsBuilder.ts`, `features/ics-calendar/icsReader.ts`, `features/document-export/printStagePresenters.ts`, `features/ocr-parser/ocrTextPipeline.ts`, `features/csv-exporter/csvExporter.ts`, and `bridge/nativeOAuth.ts`.

## PART 2 — FOR AI / DEVELOPERS

- **Tip:** `b92124cc29b1a63bad64192d1efd730b27fdcffb` (`b92124cc2`). Branch `shape52-work`.
- **Build stamp:** `dist/build.json` entry `assets/index-BojQRUQg.js`, 377591 B, sha256 `78260a1a1d4dd042aa3dc8cc31dc57631d23cde0f474cbfcde3c9206d8d24b47`, `builtAt 2026-12-24T23:24:15.775Z`, `commit b92124cc`, `appVersion 0.1.0-alpha.4`, `dev false`; `sw.js` 40115 B, sha256 `109be0504ac1b1f6b66c1a4a1d4d575c791c733b46a89524ca152a91990cd3f4`; precache 122 / 4645.74 KiB.
- **Engine source:** `packages/engine` submodule `b0d65fc8cdcb10beeda46da257a0f30b87661b22`; installed `node_modules/@askkim/offline-pwa-engine/src` matches non-test source; no app `src/engine` copy.
- **Totals:** 539 sentences / 493 text units / 28 files; refusal 81, error 137, confirmation 8, label 99, hint 214; reachable 308, never shown 231; animal-specific 0; worst file `engine/primitives/browserRuntimeSurfaces.ts` (219 total, 176 reachable, 43 never shown).
- **Counting inputs:** manual reading of all 100 non-test engine `.ts` files and the matching installed copy; temporary extraction aids in `/tmp` only (removed before landing). Counting split text at `.`, `!`, `?` followed by whitespace or end; duplicate wording in one file counted once. Exclusions and kind definitions are in the Counting rule above.
- **Reachability evidence:** `src/components/DeviceCapabilityCard.tsx` (browser/tier/profile copy), `src/components/StorageWarningBanner.tsx` (storage warnings), `src/components/hub/useHubBackupActions.ts` and `src/components/hub/backupSentences.ts` (backup/encryption/sanitization translation), `src/components/external-importer/useExternalImporterBindings.tsx` (archive/CSV reader-owned refusals), `src/components/PedigreeOcrScannerPanel.tsx` and `src/storage/pedigreeOcrScanner.ts` (PDF/canvas errors), `src/components/SchedulerGantt.tsx` and `src/storage/p2pLanChannel.ts` (P2P status/errors), `src/hooks/workspaceStore/useTaskCalendarActions.ts` (Google errors replaced by app notices), and `src/app/pedigreeAppWiring.ts` (CSV/portable-vault exports with no production caller).
- **Checks run:** existing docs checks only after writing (`audit:docs --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`); no new test or check added.
- **Wire:** UTC start `2026-12-24T23:16:00Z`; UTC end `2026-12-24T23:38:08Z`, both recorded in the wire entry.

### Change boundary

No app source, engine source, pinned engine file, `AGENTS.md`, master prompt, deploy file, live repo, A3-6 or AI Studio file changed. No test or gate added. Only this state page, its docs index rows, the live-doc line and the wire entry changed. The only command run beyond reading and counting was `npm run build` to record the shape 52 build stamp.
