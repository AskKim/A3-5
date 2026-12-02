# Extraction Inventory: Framework vs. Domain Modularity

**Date:** 2026-12-02 — re-measured against the tree; the 2026-11-28 delta is folded into this pass  
**Target Architecture:** Alpha 3 Three-Layer Modularity (`@engine/*`, `@features/*`, `@app/*`) — baseline lock  
**Status:** 100% non-test file classification across `src/domain/`, `src/features/`, `src/app/`, `src/storage/`, and `src/utils/`; boot-entry lock verified; zero domain terms in shared/reusable modules; zero component→storage runtime edges; `src/engine`, `src/features` and `src/utils` name no domain/app/storage/hooks/components code in sources or tests, so they are extraction-ready. Standalone `engine` (`/engine`) package creation itself is an owner scope decision (ROADMAP §2 places it out of scope for v0.1.0-alpha.3). The tree it classifies is the one `npx tsx scripts/list-modules.ts --check` renders: 67 framework/non-content modules and 1,108 content-specific ones, all accounted for here and in `MODULES.md`.

---

## 0. Phase 1 Audit & Plan Reconciliation

### 0.1 Temporary Plan Cleanup Note
- Completed temporary root plan files (the hygiene, modularity and module-scaffold plans) were removed after all hygiene, decoupling, wrapper contract, and isolated core verification gates passed.

### 0.2 Boot-Entry Lock Baseline (Read-Only Checksums)
The following startup/entry files are locked during the modularity pass to preserve active boot testing and ES2018 boot stability:
- `src/main.tsx` — SHA-256: `b77239b90e2ab0ca96469ccd8692531d17fddc73267cc9aab3a3638a49a663dc`
- `src/App.tsx` — SHA-256: `e3dfeafd012d400671cd2ce807be46fa97c6644d7f109fc35e6dc33ba4e66753`
- `index.html` — SHA-256: `f54caddb9b79694c4e3ccc70cbe8dc04b26782196a744c425e82b8b5e41b51b8`
### 0.3 Build & Test Configuration Parity Audit (Read-Only Verified)
- `tsconfig.json`: `"target": "ES2018"`, `"lib": ["ES2018", ...]`, `"exclude": ["dist", "import"]`, path aliases `@engine/*`, `@features/*`, `@app/*` active.
- `tsconfig.engine.json`: Isolated ES2018 verification profile (`npm run verify:engine`) compiling strictly `extractable-engine`, `extractable-feature`, and `extractable-ui-util` with zero domain/app/storage dependencies.
- `vite.config.ts`: `importFolderGuardPlugin()` blocks `/import/` resolution and dev HTTP serving, `server.fs.deny` includes `'import'` and `'import/**'`, `build.target` targets `['es2018', 'chrome68', 'safari12', 'firefox63', 'edge79']`.
- `vitest.config.ts`: `test.exclude` excludes `'import/**'` and `'android-wrapper/**'` with matching `@engine`, `@features`, and `@app` aliases.

### 0.4 Classification Legend
- `extractable-engine` — Zero domain terms, zero `@features/*`/`@app/*`/`components`/`hooks`/`storage` imports; ready for future standalone `engine` (`/engine`) extraction.
- `extractable-feature` — Self-contained reusable feature module in `src/features/`; zero domain terms and zero sibling feature or `@app/*` imports.
- `extractable-ui-util` — Reusable browser/React utility in `src/utils/` with domain-agnostic logic and parameterized defaults.
- `pedigree-domain` — Livestock/pedigree domain logic, Alpha 2 compatibility facades, application composition wiring, or legacy browser storage modules scheduled for later phases.

---

## 1. `src/engine/` & `src/domain/` File-by-File Inventory (1003 Non-Test Files: 36 in `src/engine/`, 967 in `src/domain/`)

### 1.1 Content-Agnostic Engine Modules (`extractable-engine` — 36 files in `src/engine/`; the two `src/domain/` compatibility shims were retired in IMP-142)
- `src/engine/index.ts` — `extractable-engine` — Top-level modular engine entry barrel exposing strictly domain-free primitives, codecs, bridge, storage, and sync surfaces.
- `src/engine/binaryEncoding.ts` — `extractable-engine` — Pure byte, UTF-8, and base64 encoding/decoding utilities.
- `src/engine/codecs/index.ts` — `extractable-engine` — Pure codecs sub-module barrel (`binaryEncoding`, `qrCodec`, `pdfDocumentExtractor`, `archiveAndCsvUtils`).
- `src/engine/sync/index.ts` — `extractable-engine` — Pure sync and integrity sub-module barrel (`genericSync`, `crypto`).
- `src/engine/primitives/index.ts` — `extractable-engine` — Pure primitives barrel export.
- `src/engine/primitives/boundedCache.ts` — `extractable-engine` — Bounded string LRU cache (`BoundedStringLruCache`) and safe object-URL revocation helper (`revokeBlobUrlSafe`).
- `src/engine/primitives/appConfig.ts` — `extractable-engine` — Sterilized module registry contract (`ModuleCategory`, `ModuleStatus`, `AppModuleRegistration`, `AppMetadataConfig`, `IAppConfiguration`) plus `isModuleEnabled`/`getActiveModules` queries.
- `src/engine/primitives/crypto.ts` — `extractable-engine` — Pure synchronous FNV-1a 64-bit hash, one-shot and streamed SHA-256 hex digests, generic AES-256-GCM/PBKDF2 envelope validation and WebCrypto encryption/decryption, JSON/ZIP extraction, and encrypted ZIP wrapper.
- `src/engine/primitives/jsonStream.ts` — `extractable-engine` — Chunked JSON text serializer (`iterateJsonTextChunks`) that reproduces `JSON.stringify` output one piece at a time so large payloads can be hashed and written without one full copy in memory.
- `src/engine/primitives/randomToken.ts` — `extractable-engine` — Platform-CSPRNG hex token helper with a clock-and-sequence fallback, shared by tab, session and outbox identifiers.
- `src/engine/primitives/sanitization.ts` — `extractable-engine` — Payload size limits, prototype-safe key guards, text sanitization, SQLite header check, zip-slip/zip-bomb safe extraction, CSV formula escaping, HTML escaping, raster data URL check, CSS hex check, external HTTP URL validation, plain dictionary sanitizer, and slugifier.
- `src/engine/primitives/themeColor.ts` — `extractable-engine` — Generic semantic palette mixing, relative luminance contrast math, and prefixed CSS custom property resolution.
- `src/engine/primitives/qrCodec.ts` — `extractable-engine` — Pure ISO 18004 QR matrix encoder (versions 1–12, Reed-Solomon ECC, mask scoring), SVG renderer, and generic query deep-link builder/parser.
- `src/engine/primitives/genericSync.ts` — `extractable-engine` — Generic operation log, deterministic LWW comparator, field diffing, schema-validated sync ops, WebRTC P2P wire/signal codec, and collection set impact diffing.
- `src/engine/primitives/genericRegistries.ts` — `extractable-engine` — Generic exporter catalog/registry and generic multi-platform importer registry contracts.
- `src/engine/primitives/deviceCapabilityProfile.ts` — `extractable-engine` — Hardware tier classification (Tiers 1–5), storage policies, workload evaluation, browser compatibility assessment, and heavy ZIP export confirmation gate.
- `src/engine/primitives/pdfDocumentExtractor.ts` — `extractable-engine` — Pure TypeScript offline PDF `/FlateDecode` vector text & `/DCTDecode` raster JPEG page extractor.
- `src/engine/bridge/index.ts` — `extractable-engine` — Platform bridge barrel export.
- `src/engine/bridge/platformBridge.interface.ts` — `extractable-engine` — Universal platform bridge contract (`IPlatformBridge`, `PlatformCapabilities`, print/export, back stack, native storage ops).
- `src/engine/bridge/desktopBridgeAdapter.ts` — `extractable-engine` — Dependency-free runtime sniffer and delegate adapter for Electron and Tauri shells.
- `src/engine/bridge/platformBridge.ts` — `extractable-engine` — Unified cross-platform bridge with capability detection, correlated iOS `WKWebView` SQLite storage replies, print/export, safe external URL dispatch, and back handler stack.
- `src/engine/storage/index.ts` — `extractable-engine` — Storage layer barrel export.
- `src/engine/storage/storageAdapter.interface.ts` — `extractable-engine` — Pure storage adapter contract (`IStorageAdapter`, capabilities, quota, batch, transactions).
- `src/engine/storage/browserProbes.ts` — `extractable-engine` — Restricted-browser storage probes, active IDB/BroadcastChannel/WebLock/transfer-lease tracking, quota/block error detection, and OPFS fallback dumper registry.
- `src/engine/storage/opfsStream.ts` — `extractable-engine` — Worker-safe OPFS `/tmp` & directory streaming, ES2018-safe Blob chunking, orphaned temp sweep, and active OPFS handle lifecycle tracking.
- `src/engine/storage/crossTabSync.ts` — `extractable-engine` — Generic Web Locks + FIFO in-tab lock serializer and BroadcastChannel/`localStorage` cross-tab commit notification bus.
- `src/engine/storage/lifecycleCoordinator.ts` — `extractable-engine` — Cooperative background freeze coordinator, auto-resume registry, and `visibilitychange`/`pagehide` handle release dispatcher.
- `src/engine/storage/lanWebRtcTransport.ts` — `extractable-engine` — Serverless local-only (`iceServers: []`) WebRTC DataChannel transport with chunk framing and reassembly.
- `src/engine/storage/browserStorageAdapters.ts` — `extractable-engine` — `MemoryStorageAdapter`, `IndexedDbStorageAdapter`, and `OpfsStorageAdapter`.
- `src/engine/storage/sqliteWasmStorageAdapter.ts` — `extractable-engine` — SQLite 3 WASM (`sql.js`) adapter over any backing `IStorageAdapter`.
- `src/engine/storage/nativeBridgeStorageAdapter.ts` — `extractable-engine` — Native bridge persistence adapter for iOS `WKWebView` anti-eviction SQLite and desktop containers.
- `src/engine/storage/resilientStorageAdapter.ts` — `extractable-engine` — Multi-tier resilient storage orchestrator with strict iOS native bridge routing and SHA-256/FNV-1a portable bundle export/restore.
- `src/engine/codecs/archiveAndCsvUtils.ts` — `extractable-engine` — Pure archive unpacking, delimited CSV/TSV parsing, encoding detection, and file normalization helpers delegating to `@engine/primitives/*`.
- `src/engine/codecs/csvCells.ts` — `extractable-engine` — Dependency-free RFC-4180 CSV cell escaping plus the plain-text and formula-injection sanitizers it composes, kept a leaf module so boot-path importers never pull `fflate`.
- `src/engine/codecs/textFormats.ts` — `extractable-engine` — Shared RFC-4180 CSV cell escaping and RFC-5545 iCalendar text/alarm encoders used by both `@features/*` and domain facades.
- `src/engine/render/htmlDocument.ts` — `extractable-engine` — The single printable-document shell (`<!DOCTYPE html>` / head / meta lines / title / style / body) that all 21 export builders render through; styles and body are inserted verbatim so each exporter keeps its bespoke CSS without re-typing the wrapper.

### 1.2 Alpha 2 Compatibility Facades in `src/domain/` (`pedigree-domain` — 27 files)

- `src/domain/improvements/entries/imp-392.ts` — `pedigree-domain` — The full suite runs two to four workers so the coverage half fits a five-minute shell: 275s to 168s measured.
- `src/domain/humanAttentionRegister.ts` — `pedigree-domain` — The owner's attention register: 24 rows in six sections, each anchored to the file and substring that make it true. Consumed by `HumanAttentionRegisterPage` and gated by `scripts/verify-human-register.ts`.
- `src/domain/improvements/prose/imp-392.ts` — `pedigree-domain` — Lazily loaded prose for IMP-392: why the worker cap is two-to-four and why the pool stays forks.

These files preserve 100% of Alpha 2 public exports and domain defaults while delegating engine algorithms to `@engine/primitives/*`:
- `src/domain/archiveInspector.ts` — `pedigree-domain` — Delegates set impact math to `@engine/primitives/genericSync`.
- `src/domain/deviceCapability.ts` — `pedigree-domain` — Delegates hardware/browser classification and gates to `@engine/primitives/deviceCapabilityProfile`.
- `src/domain/encryptedExport.ts` — `pedigree-domain` — Delegates envelope validation, ZIP wrapping, and extraction to `@engine/primitives/crypto`.
- `src/domain/exporters/exporterTypes.ts` — `pedigree-domain` — Binds `GenericExporterDescriptor` to Pedigree snapshot payloads.
- `src/domain/exporters/registry.ts` — `pedigree-domain` — Delegates exporter catalog/registry mechanics to `@engine/primitives/genericRegistries`.
- `src/domain/importers/importerTypes.ts` — `pedigree-domain` — Binds `GenericPlatformImporter` to Pedigree import previews.
- `src/domain/importers/pdfScanExtractor.ts` — `pedigree-domain` — Delegates PDF extraction to `@engine/primitives/pdfDocumentExtractor`.
- `src/domain/importers/registry.ts` — `pedigree-domain` — Delegates importer registry mechanics to `@engine/primitives/genericRegistries`.
- `src/domain/inputSanitization.ts` — `pedigree-domain` — Re-exports pure primitives from `@engine/primitives/sanitization` plus domain record sanitizers.
- `src/domain/p2pSyncProtocol.ts` — `pedigree-domain` — Delegates P2P wire/signal codecs to `@engine/primitives/genericSync`.
- `src/domain/shareTargetInbox.ts` — `pedigree-domain` — Cache API key layout where the service worker parks a share-sheet POST until the import hub collects and clears it (IMP-199).
- `src/domain/shareTargetIntake.ts` — `pedigree-domain` — Decides what a share-target POST keeps, names why it refused the rest, and prints the one sentence the worker logs and the page records (IMP-443).
- `src/domain/improvements/entries/imp-443.ts` — `pedigree-domain` — A share into the installed app now says whether it arrived: worker console line, client notice, diagnostics entry, and the whole refusal matrix under test.
- `src/domain/improvements/prose/imp-443.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-443.
- `src/domain/improvements/entries/imp-452.ts` — `pedigree-domain` — A failed save now says whether the device is full, out of memory or failed another way, and keeps a diagnostics record (IMP-452).
- `src/domain/improvements/prose/imp-452.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-452.
- `src/domain/deepLinkRoutes.ts` — `pedigree-domain` — Allowlist and guard for `?route=` deep links, shared by the boot landing branch and the Android `OPEN_ROUTE` handler (IMP-179).
- `src/domain/routePaths.ts` — `pedigree-domain` — The prerendered path for each deep-linkable screen and the reverse lookup the boot resolver and the offline worker share (IMP-417).
- `src/domain/qrCode.ts` — `pedigree-domain` — Delegates QR matrix/SVG and URL helpers to `@engine/primitives/qrCodec`.
- `src/domain/syncOutbox.ts` — `pedigree-domain` — Delegates outbox ops, LWW comparison, and field diffing to `@engine/primitives/genericSync`.
- `src/domain/syncRetention.ts` — `pedigree-domain` — Pure age-plus-cap retention policy for the sync operation log.
- `src/domain/syncConflictExpiry.ts` — `pedigree-domain` — Pure retention planner for the resolved sync-conflict review log.
- `src/domain/snapshotChecksum.ts` — `pedigree-domain` — Canonical snapshot SHA-256 (payload/order normalised) behind restore checksum verification.
- `src/domain/themePalette.ts` — `pedigree-domain` — Delegates palette math and CSS variable generation to `@engine/primitives/themeColor`.

### 1.3 Pedigree Domain Engines in `src/domain/` (`pedigree-domain` — 940 files)
- `src/domain/alternativeCertificates.ts` — `pedigree-domain` — Alternative pedigree certificate templates and layouts.
- `src/domain/animalConflicts.ts` — `pedigree-domain` — Animal conflict detection and lineage validation rules.
- `src/domain/backupArchive.ts` — `pedigree-domain` — Pedigree backup ZIP builder and parser.
- `src/domain/backupStatus.ts` — `pedigree-domain` — Barn backup freshness evaluation and reminder rules.
- `src/domain/backupVault.ts` — `pedigree-domain` — Pedigree schema v6 vault envelopes, migrations, and retired-herd archive bundles.
- `src/domain/alerts.ts` — `pedigree-domain` — Barn dashboard alerts and overdue breeding/chore checks.
- `src/domain/bench.ts` — `pedigree-domain` — Quick-entry barn bench scoring and batch workflows.
- `src/domain/binder.ts` — `pedigree-domain` — Printable barn binder document assembler.
- `src/domain/binderSections.ts` — `pedigree-domain` — One printable-binder page builder per page kind (cover, species overview, per-animal dossiers, empty-scope notice, document stylesheet); consumed by binder.ts, which keeps the entry point.
- `src/domain/journal.ts` — `pedigree-domain` — Barn journal note models and timeline grouping.
- `src/domain/scheduler.ts` — `pedigree-domain` — Breeding and chore Gantt schedule builder.
- `src/domain/batchPrint.ts` — `pedigree-domain` — Multi-animal batch pedigree print packager.
- `src/domain/breederShowcase.ts` — `pedigree-domain` — Public breeder showcase page generator.
- `src/domain/breedingCalendar.ts` — `pedigree-domain` — Multi-species gestation, kindling, and weaning calendar calculator.
- `src/domain/calendarExport.ts` — `pedigree-domain` — Barn task and breeding calendar `.ics` export builder.
- `src/domain/carrierGenetics.ts` — `pedigree-domain` — Carrier trait and recessive allele tracking logic.
- `src/domain/clientCrm.ts` — `pedigree-domain` — Buyer, waitlist, and transfer CRM ledger.
- `src/domain/cloudAppFolderSync.ts` — `pedigree-domain` — Cloud folder sync manifest and delta merge policies.
- `src/domain/csvExport.ts` — `pedigree-domain` — Pedigree herd CSV exporter.
- `src/domain/dataHealthCheck.ts` — `pedigree-domain` — Pedigree snapshot integrity and orphan link diagnostics.
- `src/domain/importedAnimalCompleteness.ts` — `pedigree-domain` — The completeness gate for imported animals: a record needs a name or a tattoo before it may join the herd.
- `src/domain/economicsLedger.ts` — `pedigree-domain` — Farm income, expense, and cost-per-animal ledger.
- `src/domain/facilityBoard.ts` — `pedigree-domain` — Hutch, cage, pen, and stall occupancy board logic.
- `src/domain/feedInventory.ts` — `pedigree-domain` — Feed lot inventory and consumption tracking.
- `src/domain/feedManufacturerDirectory.ts` — `pedigree-domain` — Commercial livestock feed brand directory.
- `src/domain/formatTags.ts` — `pedigree-domain` — Format-tag matcher: canonical `pedigree-*` tags for writers and readers, exact-match only since the pre-rename names were retired (IMP-199, IMP-200, IMP-257).
- `src/domain/geneticsEngine.ts` — `pedigree-domain` — Coat color locus calculator and Punnett square predictor.
- `src/domain/growthAnalytics.ts` — `pedigree-domain` — Weight gain curve and litter survival analytics.
- `src/domain/healthReference.ts` — `pedigree-domain` — Species health reference notes and medication logs.
- `src/domain/imageOptimizationSpec.ts` — `pedigree-domain` — Pedigree photo compression presets and target specs.
- `src/domain/importers/conflictResolver.ts` — `pedigree-domain` — Animal deduplication and merge conflict resolver.
- `src/domain/importers/csvColumnMapper.ts` — `pedigree-domain` — Pedigree CSV column alias mapper.
- `src/domain/importers/csvStarterTemplate.ts` — `pedigree-domain` — Species-specific starter CSV template generator.
- `src/domain/importers/herdBossImporter.ts` — `pedigree-domain` — Third-party herd software backup importer.
- `src/domain/importers/pedigreeOcrParser.ts` — `pedigree-domain` — 2D paper pedigree card tree OCR parser.
- `src/domain/importers/universalPedigreeImporter.ts` — `pedigree-domain` — Universal pedigree CSV/archive importer.
- `src/domain/improvementRegistry.ts` — `pedigree-domain` — Anti-wipeout invariant registry, boot-entry lock checksums, and recovery log formatter.
- `src/domain/improvementClaims.ts` — `pedigree-domain` — Reconciles an improvement claim with its landed entry after a merge, and picks which ids are free.
- `src/domain/improvements/rationales.ts` — `pedigree-domain` — Invariant rationale prose keyed by entry/file/ordinal, loaded only for markdown and JSON export.
- `src/domain/improvements/granularity.ts` — `pedigree-domain` — Advisory detection of over-granular logging (same-day volume, same-category file overlap, same-topic cross-category slices), consumed by `scripts/verify-improvements.ts`; never fails a gate.
- `src/domain/improvements/topics.ts` — `pedigree-domain` — The ten threads the improvement log is read by, their scopes, the category fallback and the ledger's topic index.
- `src/domain/improvements/entries/imp-450.ts` — `pedigree-domain` — IMP-450: the log reads by topic and renders by decision.
- `src/domain/improvements/prose/imp-450.ts` — `pedigree-domain` — Lazily loaded prose for IMP-450: why the log carries topics and why the compact ledger keeps the checklist elsewhere.
- `src/domain/improvements/types.ts` — `pedigree-domain` — Shared registry types (entry, invariant, category, release) so part modules avoid a registry import cycle.
- `src/domain/improvements/registry-part-01.ts` — `pedigree-domain` — Registry entries IMP-001 … IMP-017.
- `src/domain/improvements/registry-part-02.ts` — `pedigree-domain` — Registry entries IMP-018 … IMP-034.
- `src/domain/improvements/registry-part-03.ts` — `pedigree-domain` — Registry entries IMP-035 … IMP-051.
- `src/domain/improvements/registry-part-04.ts` — `pedigree-domain` — Registry entries IMP-052 … IMP-068.
- `src/domain/improvements/entries/index.ts` — `pedigree-domain` — Generated import list (`NEW_ENTRIES`) of the per-entry registry modules, in id order.
- `src/domain/improvements/entries/imp-310.ts` — `pedigree-domain` — One registry entry per file, so two chats adding entries touch disjoint files.
- `src/domain/improvements/entries/imp-349.ts` — `pedigree-domain` — The Chat Title Names The Topic, Then The Plan.
- `src/domain/improvements/entries/imp-350.ts` — `pedigree-domain` — A Wiped or Corrupted Herd Comes Back Instead of Vanishing.
- `src/domain/improvements/entries/imp-351.ts` — `pedigree-domain` — The Silent Startup Repairs Reach The Disk.
- `src/domain/improvements/entries/imp-352.ts` — `pedigree-domain` — The Herd Survives a SQLite That Will Not Start.
- `src/domain/improvements/entries/imp-353.ts` — `pedigree-domain` — The Backup Sync Folder Answers Before It Writes.
- `src/domain/improvements/entries/imp-354.ts` — `pedigree-domain` — Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade.
- `src/domain/improvements/entries/imp-355.ts` — `pedigree-domain` — The Flat Collections Are Tested Where They Normalise and Tombstone.
- `src/domain/improvements/entries/imp-356.ts` — `pedigree-domain` — Sync Orchestration Is Tested Where It Moves a Barn Between Devices.
- `src/domain/improvements/entries/imp-357.ts` — `pedigree-domain` — Every SQLite Collection Is Saved and Read Back, Not Just Mapped.
- `src/domain/improvements/entries/imp-358.ts` — `pedigree-domain` — A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right.
- `src/domain/improvements/entries/imp-359.ts` — `pedigree-domain` — Private Browsing Keeps Working Instead of Failing Every Save.
- `src/domain/improvements/entries/imp-360.ts` — `pedigree-domain` — A human-gated release step records `awaiting_human` and moves on, queuing its owner checks in `docs/HUMAN_ACK.md` for the release workflow to enforce.
- `src/domain/improvements/entries/imp-311.ts` — `pedigree-domain` — Report body switch split into 28 named report builders, one registry entry per file.
- `src/domain/improvements/entries/imp-312.ts` — `pedigree-domain` — The corruption-recovery dump streams rows in 200-row cursor batches instead of holding every store.
- `src/domain/improvements/entries/imp-313.ts` — `pedigree-domain` — The sweep/CI parity gate's entry; one file per registry entry.
- `src/domain/improvements/entries/imp-326.ts` — `pedigree-domain` — The isolation-trial and registry-prose measurements; one file per registry entry.
- `src/domain/improvements/entries/imp-314.ts` — `pedigree-domain` — One normalizeRecordStamps helper replaces five copied stamp blocks.
- `src/domain/improvements/entries/imp-315.ts` — `pedigree-domain` — Native backup doors stay with every format module off, and document-export retires.
- `src/domain/improvements/entries/imp-318.ts` — `pedigree-domain` — One registry entry per file, kept above the frozen parts.
- `src/domain/improvements/entries/imp-317.ts` — `pedigree-domain` — Generated registry index and regenerated ledgers: the append collision stops at the last shared line.
- `src/domain/improvements/entries/imp-319.ts` — `pedigree-domain` — The measured dead-export sweep: 131 names stopped being exported.
- `src/domain/improvements/entries/imp-322.ts` — `pedigree-domain` — The id allocator, its token-checked claims and the gate that refuses an unclaimed id; one registry entry per file.
- `src/domain/improvements/entries/imp-320.ts` — `pedigree-domain` — Snapshot reload earned its own slice; the slice-core reload port and the silent cross-tab reload live together.
- `src/domain/improvements/entries/imp-323.ts` — `pedigree-domain` — The preflight writer signs its own Phase A/Phase B exits so a Freebuff run passes through both blocks.
- `src/domain/improvements/entries/imp-321.ts` — `pedigree-domain` — Idle monthly backup and export canary left the store for their own gated effect.
- `src/domain/improvements/entries/imp-325.ts` — `pedigree-domain` — The sync stores read by cursor and the copy toast clears its timer.
- `src/domain/improvements/entries/imp-327.ts` — `pedigree-domain` — The first dead-export slice: 131 names stopped being exported.
- `src/domain/improvements/entries/imp-328.ts` — `pedigree-domain` — The finished dead-export sweep: every unreachable name is module-private.
- `src/domain/improvements/entries/imp-340.ts` — `pedigree-domain` — Build gates describe a hidden-module release: boot removals warn, screenless modules are named.
- `src/domain/improvements/entries/imp-331.ts` — `pedigree-domain` — Registry entry per file: hidden modules leave the build, not just the menu.
- `src/domain/improvements/entries/imp-333.ts` — `pedigree-domain` — The store split ends at the contract: 1,790 lines, with the boundary stated in the slice README; one registry entry per file.
- `src/domain/improvements/entries/imp-342.ts` — `pedigree-domain` — The four S4 small tools: boot relock, the handoff index, generated inventory counts and sweep hygiene; one registry entry per file.
- `src/domain/improvements/entries/imp-343.ts` — `pedigree-domain` — Photo hydration needs ids and the vault backup streams instead of stringifying twice.
- `src/domain/improvements/entries/imp-330.ts` — `pedigree-domain` — The device-capability engine pinned by tests: tiers, heap caps and workload ceilings.
- `src/domain/improvements/entries/imp-332.ts` — `pedigree-domain` — Handoff claim files: one registry entry per chat-owned handoff, one file per registry entry.
- `src/domain/improvements/entries/imp-334.ts` — `pedigree-domain` — Store-split close-out: the split ends at the contract, and one registry entry per file keeps the merge disjoint.
- `src/domain/improvements/entries/imp-337.ts` — `pedigree-domain` — The ledger keeps one append-only shape: the rolling churn section is declined, with the rules that decided it pinned as invariants.
- `src/domain/improvements/entries/imp-341.ts` — `pedigree-domain` — The granularity advisory compares working files only, so registry parts and ledgers can no longer fake a shared series.
- `src/domain/improvements/entries/imp-335.ts` — `pedigree-domain` — A parent handoff and its secondary plans are held as one claim, so a second chat cannot take the child work.
- `src/domain/planClaims.ts` — `pedigree-domain` — Reads the per-chat handoff claims under `docs/plans/` so two runs cannot hold the same plan, and feeds `verify:plans`.
- `src/domain/improvements/entries/imp-336.ts` — `pedigree-domain` — The OPFS leaf pinned by fake-handle tests; one registry entry per file.
- `src/domain/improvements/entries/imp-344.ts` — `pedigree-domain` — Vault retention pinned at its boundary, with the declared-cap finding; recovered after a concurrent chat reused IMP-339.
- `src/domain/improvements/entries/imp-347.ts` — `pedigree-domain` — The ledger render's prose map: the async seam that lets prose leave the entries without changing the ledger.
- `src/domain/improvements/entries/imp-339.ts` — `pedigree-domain` — Alpha 3 notes stop claiming the unbuilt QR exchange; the tested-module list and the V4/V5 shelves are recorded.
- `src/domain/improvements/entries/imp-338.ts` — `pedigree-domain` — Coverage entry restored after a merge; describe the module when it next changes.
- `src/domain/improvements/entries/imp-345.ts` — `pedigree-domain` — The V4 list schedules claim safety and a handoff landing check instead of leaving them as advice.
- `src/domain/improvements/entries/imp-346.ts` — `pedigree-domain` — A quiet hold is adoptable and a live hold has an owner: claims read `origin/main`, touch/release prove the label.
- `src/domain/improvements/entries/imp-348.ts` — `pedigree-domain` — Crawl-surface repair: static first paint, a real nav link graph, JSON-LD enrichment, and the robots/sitemap/404 cleanup that took the crawl audit from 42 to 74.
- `src/domain/improvements/entries/imp-417.ts` — `pedigree-domain` — Twelve-URL prerendered surface: one page per screen, a per-path worker navigation handler, per-URL structured data and the standing indexability gate (IMP-417).
- `src/domain/improvements/entries/imp-418.ts` — `pedigree-domain` — The Reflow Sweep Measures the Screens It Names.
- `src/domain/improvements/entries/imp-420.ts` — `pedigree-domain` — A current iPhone is not an old browser: the outdated verdict reads version majors, not a failed WebP-encode probe.
- `src/domain/improvements/entries/imp-421.ts` — `pedigree-domain` — A waived owner row is carried to the next version, never deleted, so a later release reads the same queue.
- `src/domain/improvements/prose/imp-421.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-421.
- `src/domain/improvements/entries/imp-422.ts` — `pedigree-domain` — The crash screen names why the workspace copy is missing instead of returning a bare null.
- `src/domain/improvements/prose/imp-422.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-422.
- `src/domain/improvements/entries/imp-423.ts` — `pedigree-domain` — Every way the export canary fails now says why, and a recorded failure really cools the retry off.
- `src/domain/improvements/prose/imp-423.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-423.
- `src/domain/improvements/entries/imp-424.ts` — `pedigree-domain` — The always-loaded rules keep their meaning and lose their wall, with the detail on named pages under `docs/agent/`.
- `src/domain/improvements/prose/imp-424.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-424.
- `src/domain/improvements/entries/imp-425.ts` — `pedigree-domain` — The boot guard and the first-paint CSS leave the boot-locked page for two small public files.
- `src/domain/improvements/prose/imp-425.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-425.
- `src/domain/improvements/entries/imp-427.ts` — `pedigree-domain` — Zero circular chunk imports: the allowlist is emptied at the imports that made the cycles.
- `src/domain/improvements/prose/imp-427.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-427.
- `src/domain/improvements/entries/imp-426.ts` — `pedigree-domain` — The largest registry part starts giving its entries their own files, starting with ten.
- `src/domain/improvements/prose/imp-426.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-426.
- `src/domain/improvements/entries/imp-428.ts` — `pedigree-domain` — One claim rule every platform reads, and a gate that compares wording.
- `src/domain/improvements/prose/imp-428.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-428.
- `src/domain/improvements/entries/imp-429.ts` — `pedigree-domain` — The species hub takes the store facades through its own narrow door instead of forty-six shell props.
- `src/domain/improvements/prose/imp-429.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-429.
- `src/domain/improvements/entries/imp-430.ts` — `pedigree-domain` — The Import / Export Hub gets its own store builder, the last screen on the facade plan.
- `src/domain/improvements/prose/imp-430.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-430.
- `src/domain/improvements/entries/imp-434.ts` — `pedigree-domain` — The crash logger reports its own failed IndexedDB write, read, prune and clear through a pre-interception fallback, once per message and without re-entering itself.
- `src/domain/improvements/prose/imp-434.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-434.
- `src/domain/improvements/entries/imp-441.ts` — `pedigree-domain` — The species hub calls the store at the use site, and the seam keeps only the six calls that are not a rename.
- `src/domain/improvements/prose/imp-441.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-441.
- `src/domain/improvements/entries/imp-069.ts` — `pedigree-domain` — Decouples `src/utils/lazyRoute.tsx` (`app_chunk_reload_ts`, `--ui-*` CSS aliases in `src/index.css`, injectable diagnostic hooks), `src/utils/webFileActions.ts`….
- `src/domain/improvements/entries/imp-070.ts` — `pedigree-domain` — Fixes a critical `WebSqliteAdapter` persistence bug where `persistToDiskLocked` and `findRecoveredBackupSnapshot` short-circuited on `!getSafeIndexedDb()` before….
- `src/domain/improvements/entries/imp-071.ts` — `pedigree-domain` — Moves `binaryEncoding` and `archiveAndCsvUtils` into `src/engine` (shims remain in `src/domain`); renames `src/core/` to `src/domain/` (`@domain`) with the `App.tsx`….
- `src/domain/improvements/entries/imp-072.ts` — `pedigree-domain` — Adds `scripts/rehearse-engine-extraction.ts` (`npm run verify:extraction`) which copies `src/engine`, `src/features`, `src/utils`, `tsconfig.json`, and….
- `src/domain/improvements/entries/imp-073.ts` — `pedigree-domain` — Consolidates duplicated image-blob decoding, ObjectURL/bitmap teardown, and contrast-grayscale OCR canvas preprocessing into `src/utils/canvasUtils.ts`….
- `src/domain/improvements/entries/imp-074.ts` — `pedigree-domain` — Reorganizes `SettingsAndSyncScreen.tsx` into 8 clean, logically ordered subunits beneath a prominent page header and quick-jump navigation bar linking to Prompts….
- `src/domain/improvements/entries/imp-075.ts` — `pedigree-domain` — Removes unused `autoprefixer` (and its unused transitive PostCSS helpers) since Tailwind CSS v4 (`@tailwindcss/vite`) handles prefixing natively via Lightning CSS;….
- `src/domain/improvements/entries/imp-076.ts` — `pedigree-domain` — Extends zero-dependency `src/utils/es2018Shims.ts` with non-enumerable, frozen-host-safe shims for `queueMicrotask`, `Object.hasOwn`, `String.prototype.replaceAll`,….
- `src/domain/improvements/entries/imp-077.ts` — `pedigree-domain` — Consolidates duplicated Quick Launchers (Backup Hub, Health Library, Help Guides, Developer, About, Prompts) into a single unified bar inside the Top Unit of….
- `src/domain/improvements/entries/imp-078.ts` — `pedigree-domain` — Updates `GEMINI.md` Startup Check notice from `NO PENDING PLANS OR HANDOFFS` to `NO PENDING WORK` with explicit cross-model/read-only applicability; reconciles….
- `src/domain/improvements/entries/imp-369.ts` — `pedigree-domain` — The Admin operator documents: the pre-release sweep and the agent rules, read in place.
- `src/domain/improvements/entries/imp-378.ts` — `pedigree-domain` — The OPFS prune warning and the backup-flush result are checked, including the count that accumulates across two prunes.
- `src/domain/improvements/entries/imp-375.ts` — `pedigree-domain` — The preflight scripts folder keeps its lowercase rule, so `preflight:lint` is green again.
- `src/domain/improvements/entries/imp-376.ts` — `pedigree-domain` — A release is a manual workflow dispatch everywhere: the tag-push copy in the release guides, README and preflight prompts says so and warns against pushing a tag.
- `src/domain/improvements/entries/imp-377.ts` — `pedigree-domain` — Sweep hygiene warns when the Node running the gate is a different major from `.nvmrc`.
- `src/domain/improvements/entries/imp-373.ts` — `pedigree-domain` — The OPFS recovery half is covered: vault and archive read-back, index rebuild, the salvage dump and namespace diagnostics.
- `src/domain/improvements/entries/imp-372.ts` — `pedigree-domain` — Agent rule files are gated: drift, a retired close-out and a dead citation each fail `npm run verify:agent-config`.
- `src/domain/improvements/entries/imp-370.ts` — `pedigree-domain` — `MarkdownLite` renders those pages instead of their source; one registry entry per file.
- `src/domain/improvements/entries/imp-371.ts` — `pedigree-domain` — The claim-protocol plan's two open checkpoints move to the V4 list, so the plan can be deleted without losing them.
- `src/domain/improvements/entries/imp-374.ts` — `pedigree-domain` — One suite run per sweep, and a parity gate that fails when the sweep table drops a gate CI runs.
- `src/domain/improvements/entries/imp-379.ts` — `pedigree-domain` — One registry entry per file, so two chats adding entries touch disjoint files.
- `src/domain/improvements/entries/imp-380.ts` — `pedigree-domain` — The WCAG 2.2 AA remediation: measured contrast tokens, one heading per route, live route titles, dialog inertness and table scopes.
- `src/domain/improvements/entries/imp-385.ts` — `pedigree-domain` — Tagging and releasing stay with the owner: every agent rule file says so and `verify:agent-config` enforces it.
- `src/domain/improvements/entries/imp-381.ts` — `pedigree-domain` — A claim reserves an id only once it is on main, so an unpushed claim now fails the entry gate.
- `src/domain/improvements/entries/imp-382.ts` — `pedigree-domain` — The gates half of `verify` states that the coverage floor has not run, so a green short half cannot be quoted as a full pass.
- `src/domain/improvements/entries/imp-383.ts` — `pedigree-domain` — Landing authority: any agent may commit, push and merge to `main` on its own judgement, with the gates and the live-hosting lock as the guardrails.
- `src/domain/improvements/entries/imp-384.ts` — `pedigree-domain` — The registry data ceiling is derived from the registry source size, so a new ledger entry no longer forces a `dataChunkKiB` re-pin.
- `src/domain/improvements/entries/imp-389.ts` — `pedigree-domain` — A merged plan hold rebuilds its `held_by` marker from the claim's heartbeat, so two chats' merges no longer leave `verify:plans` red.
- `src/domain/improvements/entries/imp-394.ts` — `pedigree-domain` — The brand faces ship with the app: self-hosted `woff2`, a latin `unicode-range`, and a forbidden-substring guard against the font CDN returning.
- `src/domain/improvements/entries/imp-398.ts` — `pedigree-domain` — A Hidden Build May Shorten A Cycle, Never Invent One.
- `src/domain/improvements/entries/imp-404.ts` — `pedigree-domain` — The Owner Queue Has One Page, and a Gate That Keeps It Honest.
- `src/domain/improvements/entries/imp-400.ts` — `pedigree-domain` — The built page carries a hashed CSP, and a report has somewhere to land.
- `src/domain/improvements/entries/imp-402.ts` — `pedigree-domain` — An open plan is the next request, not "nothing".
- `src/domain/improvements/entries/imp-387.ts` — `pedigree-domain` — The scan engine ships at the app origin: same-origin OCR assets, a script-free print preview and a bounded share inbox.
- `src/domain/improvements/entries/imp-388.ts` — `pedigree-domain` — A hand-resolved merge rebuilds the rendered ledgers in `pre-commit`, so no commit can carry a stale render.
- `src/domain/improvements/entries/imp-397.ts` — `pedigree-domain` — Every restore path — JSON, vault, archive ZIP, import, boot — refuses a file from a newer build by name, from one shared guard.
- `src/domain/improvements/entries/imp-386.ts` — `pedigree-domain` — Rendered coverage for the species hub cage capacity prompt, unassign path, show save and withdrawal overlap confirm.
- `src/domain/improvements/prose/imp-035.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-035.
- `src/domain/improvements/prose/imp-036.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-036.
- `src/domain/improvements/prose/imp-037.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-037.
- `src/domain/improvements/prose/imp-038.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-038.
- `src/domain/improvements/prose/imp-039.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-039.
- `src/domain/improvements/prose/imp-040.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-040.
- `src/domain/improvements/prose/imp-041.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-041.
- `src/domain/improvements/prose/imp-042.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-042.
- `src/domain/improvements/prose/imp-043.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-043.
- `src/domain/improvements/prose/imp-044.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-044.
- `src/domain/improvements/prose/imp-045.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-045.
- `src/domain/improvements/prose/imp-046.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-046.
- `src/domain/improvements/prose/imp-047.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-047.
- `src/domain/improvements/prose/imp-048.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-048.
- `src/domain/improvements/prose/imp-049.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-049.
- `src/domain/improvements/prose/imp-050.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-050.
- `src/domain/improvements/prose/imp-051.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-051.
- `src/domain/improvements/prose/imp-052.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-052.
- `src/domain/improvements/prose/imp-053.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-053.
- `src/domain/improvements/prose/imp-054.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-054.
- `src/domain/improvements/prose/imp-055.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-055.
- `src/domain/improvements/prose/imp-056.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-056.
- `src/domain/improvements/prose/imp-057.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-057.
- `src/domain/improvements/prose/imp-058.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-058.
- `src/domain/improvements/prose/imp-059.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-059.
- `src/domain/improvements/prose/imp-060.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-060.
- `src/domain/improvements/prose/imp-061.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-061.
- `src/domain/improvements/prose/imp-062.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-062.
- `src/domain/improvements/prose/imp-063.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-063.
- `src/domain/improvements/prose/imp-064.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-064.
- `src/domain/improvements/prose/imp-065.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-065.
- `src/domain/improvements/prose/imp-066.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-066.
- `src/domain/improvements/prose/imp-067.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-067.
- `src/domain/improvements/prose/imp-068.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-068.
- `src/domain/improvements/prose/imp-069.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-069.
- `src/domain/improvements/prose/imp-070.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-070.
- `src/domain/improvements/prose/imp-071.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-071.
- `src/domain/improvements/prose/imp-072.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-072.
- `src/domain/improvements/prose/imp-073.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-073.
- `src/domain/improvements/prose/imp-074.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-074.
- `src/domain/improvements/prose/imp-075.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-075.
- `src/domain/improvements/prose/imp-076.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-076.
- `src/domain/improvements/prose/imp-077.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-077.
- `src/domain/improvements/prose/imp-078.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-078.
- `src/domain/improvements/prose/imp-079.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-079.
- `src/domain/improvements/prose/imp-080.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-080.
- `src/domain/improvements/prose/imp-081.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-081.
- `src/domain/improvements/prose/imp-082.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-082.
- `src/domain/improvements/prose/imp-083.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-083.
- `src/domain/improvements/prose/imp-084.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-084.
- `src/domain/improvements/prose/imp-085.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-085.
- `src/domain/improvements/prose/imp-086.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-086.
- `src/domain/improvements/prose/imp-087.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-087.
- `src/domain/improvements/prose/imp-088.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-088.
- `src/domain/improvements/prose/imp-089.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-089.
- `src/domain/improvements/prose/imp-090.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-090.
- `src/domain/improvements/prose/imp-091.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-091.
- `src/domain/improvements/prose/imp-092.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-092.
- `src/domain/improvements/prose/imp-093.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-093.
- `src/domain/improvements/prose/imp-094.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-094.
- `src/domain/improvements/prose/imp-095.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-095.
- `src/domain/improvements/prose/imp-096.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-096.
- `src/domain/improvements/prose/imp-097.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-097.
- `src/domain/improvements/prose/imp-098.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-098.
- `src/domain/improvements/prose/imp-099.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-099.
- `src/domain/improvements/prose/imp-100.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-100.
- `src/domain/improvements/prose/imp-101.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-101.
- `src/domain/improvements/prose/imp-102.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-102.
- `src/domain/improvements/prose/imp-103.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-103.
- `src/domain/improvements/prose/imp-104.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-104.
- `src/domain/improvements/prose/imp-105.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-105.
- `src/domain/improvements/prose/imp-106.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-106.
- `src/domain/improvements/prose/imp-107.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-107.
- `src/domain/improvements/prose/imp-108.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-108.
- `src/domain/improvements/prose/imp-109.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-109.
- `src/domain/improvements/prose/imp-110.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-110.
- `src/domain/improvements/prose/imp-111.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-111.
- `src/domain/improvements/prose/imp-112.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-112.
- `src/domain/improvements/prose/imp-113.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-113.
- `src/domain/improvements/prose/imp-114.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-114.
- `src/domain/improvements/prose/imp-115.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-115.
- `src/domain/improvements/prose/imp-116.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-116.
- `src/domain/improvements/prose/imp-117.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-117.
- `src/domain/improvements/prose/imp-118.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-118.
- `src/domain/improvements/prose/imp-119.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-119.
- `src/domain/improvements/prose/imp-120.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-120.
- `src/domain/improvements/prose/imp-121.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-121.
- `src/domain/improvements/prose/imp-122.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-122.
- `src/domain/improvements/prose/imp-123.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-123.
- `src/domain/improvements/prose/imp-124.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-124.
- `src/domain/improvements/prose/imp-125.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-125.
- `src/domain/improvements/prose/imp-126.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-126.
- `src/domain/improvements/prose/imp-127.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-127.
- `src/domain/improvements/prose/imp-128.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-128.
- `src/domain/improvements/prose/imp-129.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-129.
- `src/domain/improvements/prose/imp-130.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-130.
- `src/domain/improvements/prose/imp-131.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-131.
- `src/domain/improvements/prose/imp-132.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-132.
- `src/domain/improvements/prose/imp-133.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-133.
- `src/domain/improvements/prose/imp-134.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-134.
- `src/domain/improvements/prose/imp-136.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-136.
- `src/domain/improvements/prose/imp-137.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-137.
- `src/domain/improvements/prose/imp-138.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-138.
- `src/domain/improvements/prose/imp-139.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-139.
- `src/domain/improvements/prose/imp-140.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-140.
- `src/domain/improvements/prose/imp-141.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-141.
- `src/domain/improvements/prose/imp-142.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-142.
- `src/domain/improvements/prose/imp-143.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-143.
- `src/domain/improvements/prose/imp-144.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-144.
- `src/domain/improvements/prose/imp-145.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-145.
- `src/domain/improvements/prose/imp-146.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-146.
- `src/domain/improvements/prose/imp-147.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-147.
- `src/domain/improvements/prose/imp-148.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-148.
- `src/domain/improvements/prose/imp-149.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-149.
- `src/domain/improvements/prose/imp-150.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-150.
- `src/domain/improvements/prose/imp-151.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-151.
- `src/domain/improvements/prose/imp-152.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-152.
- `src/domain/improvements/prose/imp-153.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-153.
- `src/domain/improvements/prose/imp-154.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-154.
- `src/domain/improvements/prose/imp-155.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-155.
- `src/domain/improvements/prose/imp-156.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-156.
- `src/domain/improvements/prose/imp-157.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-157.
- `src/domain/improvements/prose/imp-158.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-158.
- `src/domain/improvements/prose/imp-159.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-159.
- `src/domain/improvements/prose/imp-160.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-160.
- `src/domain/improvements/prose/imp-161.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-161.
- `src/domain/improvements/prose/imp-162.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-162.
- `src/domain/improvements/prose/imp-163.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-163.
- `src/domain/improvements/prose/imp-164.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-164.
- `src/domain/improvements/prose/imp-165.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-165.
- `src/domain/improvements/prose/imp-166.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-166.
- `src/domain/improvements/prose/imp-167.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-167.
- `src/domain/improvements/prose/imp-168.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-168.
- `src/domain/improvements/prose/imp-169.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-169.
- `src/domain/improvements/prose/imp-170.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-170.
- `src/domain/improvements/prose/imp-171.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-171.
- `src/domain/improvements/prose/imp-172.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-172.
- `src/domain/improvements/prose/imp-173.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-173.
- `src/domain/improvements/prose/imp-174.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-174.
- `src/domain/improvements/prose/imp-175.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-175.
- `src/domain/improvements/prose/imp-176.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-176.
- `src/domain/improvements/prose/imp-177.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-177.
- `src/domain/improvements/prose/imp-178.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-178.
- `src/domain/improvements/prose/imp-179.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-179.
- `src/domain/improvements/prose/imp-180.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-180.
- `src/domain/improvements/prose/imp-181.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-181.
- `src/domain/improvements/prose/imp-182.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-182.
- `src/domain/improvements/prose/imp-183.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-183.
- `src/domain/improvements/prose/imp-184.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-184.
- `src/domain/improvements/prose/imp-185.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-185.
- `src/domain/improvements/prose/imp-186.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-186.
- `src/domain/improvements/prose/imp-187.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-187.
- `src/domain/improvements/prose/imp-188.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-188.
- `src/domain/improvements/prose/imp-189.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-189.
- `src/domain/improvements/prose/imp-190.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-190.
- `src/domain/improvements/prose/imp-191.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-191.
- `src/domain/improvements/prose/imp-192.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-192.
- `src/domain/improvements/prose/imp-193.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-193.
- `src/domain/improvements/prose/imp-194.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-194.
- `src/domain/improvements/prose/imp-195.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-195.
- `src/domain/improvements/prose/imp-196.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-196.
- `src/domain/improvements/prose/imp-197.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-197.
- `src/domain/improvements/prose/imp-198.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-198.
- `src/domain/improvements/prose/imp-199.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-199.
- `src/domain/improvements/prose/imp-200.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-200.
- `src/domain/improvements/prose/imp-201.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-201.
- `src/domain/improvements/prose/imp-202.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-202.
- `src/domain/improvements/prose/imp-203.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-203.
- `src/domain/improvements/prose/imp-204.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-204.
- `src/domain/improvements/prose/imp-205.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-205.
- `src/domain/improvements/prose/imp-206.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-206.
- `src/domain/improvements/prose/imp-207.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-207.
- `src/domain/improvements/prose/imp-208.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-208.
- `src/domain/improvements/prose/imp-209.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-209.
- `src/domain/improvements/prose/imp-210.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-210.
- `src/domain/improvements/prose/imp-211.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-211.
- `src/domain/improvements/prose/imp-212.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-212.
- `src/domain/improvements/prose/imp-213.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-213.
- `src/domain/improvements/prose/imp-214.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-214.
- `src/domain/improvements/prose/imp-215.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-215.
- `src/domain/improvements/prose/imp-216.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-216.
- `src/domain/improvements/prose/imp-217.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-217.
- `src/domain/improvements/prose/imp-218.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-218.
- `src/domain/improvements/prose/imp-219.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-219.
- `src/domain/improvements/prose/imp-220.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-220.
- `src/domain/improvements/prose/imp-221.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-221.
- `src/domain/improvements/prose/imp-222.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-222.
- `src/domain/improvements/prose/imp-223.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-223.
- `src/domain/improvements/prose/imp-224.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-224.
- `src/domain/improvements/prose/imp-225.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-225.
- `src/domain/improvements/prose/imp-226.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-226.
- `src/domain/improvements/prose/imp-227.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-227.
- `src/domain/improvements/prose/imp-228.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-228.
- `src/domain/improvements/prose/imp-229.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-229.
- `src/domain/improvements/prose/imp-230.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-230.
- `src/domain/improvements/prose/imp-231.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-231.
- `src/domain/improvements/prose/imp-232.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-232.
- `src/domain/improvements/prose/imp-233.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-233.
- `src/domain/improvements/prose/imp-234.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-234.
- `src/domain/improvements/prose/imp-235.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-235.
- `src/domain/improvements/prose/imp-236.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-236.
- `src/domain/improvements/prose/imp-237.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-237.
- `src/domain/improvements/prose/imp-238.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-238.
- `src/domain/improvements/prose/imp-239.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-239.
- `src/domain/improvements/prose/imp-240.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-240.
- `src/domain/improvements/prose/imp-241.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-241.
- `src/domain/improvements/prose/imp-242.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-242.
- `src/domain/improvements/prose/imp-243.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-243.
- `src/domain/improvements/prose/imp-244.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-244.
- `src/domain/improvements/prose/imp-245.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-245.
- `src/domain/improvements/prose/imp-246.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-246.
- `src/domain/improvements/prose/imp-247.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-247.
- `src/domain/improvements/prose/imp-248.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-248.
- `src/domain/improvements/prose/imp-249.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-249.
- `src/domain/improvements/prose/imp-250.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-250.
- `src/domain/improvements/prose/imp-251.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-251.
- `src/domain/improvements/prose/imp-252.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-252.
- `src/domain/improvements/prose/imp-253.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-253.
- `src/domain/improvements/prose/imp-254.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-254.
- `src/domain/improvements/prose/imp-255.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-255.
- `src/domain/improvements/prose/imp-256.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-256.
- `src/domain/improvements/prose/imp-257.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-257.
- `src/domain/improvements/prose/imp-258.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-258.
- `src/domain/improvements/prose/imp-259.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-259.
- `src/domain/improvements/prose/imp-260.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-260.
- `src/domain/improvements/prose/imp-261.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-261.
- `src/domain/improvements/prose/imp-262.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-262.
- `src/domain/improvements/prose/imp-263.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-263.
- `src/domain/improvements/prose/imp-264.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-264.
- `src/domain/improvements/prose/imp-265.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-265.
- `src/domain/improvements/prose/imp-266.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-266.
- `src/domain/improvements/prose/imp-267.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-267.
- `src/domain/improvements/prose/imp-268.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-268.
- `src/domain/improvements/prose/imp-269.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-269.
- `src/domain/improvements/prose/imp-270.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-270.
- `src/domain/improvements/prose/imp-271.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-271.
- `src/domain/improvements/prose/imp-272.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-272.
- `src/domain/improvements/prose/imp-273.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-273.
- `src/domain/improvements/prose/imp-274.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-274.
- `src/domain/improvements/prose/imp-275.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-275.
- `src/domain/improvements/prose/imp-276.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-276.
- `src/domain/improvements/prose/imp-277.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-277.
- `src/domain/improvements/prose/imp-278.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-278.
- `src/domain/improvements/prose/imp-279.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-279.
- `src/domain/improvements/prose/imp-280.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-280.
- `src/domain/improvements/prose/imp-281.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-281.
- `src/domain/improvements/prose/imp-282.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-282.
- `src/domain/improvements/prose/imp-283.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-283.
- `src/domain/improvements/prose/imp-284.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-284.
- `src/domain/improvements/prose/imp-285.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-285.
- `src/domain/improvements/prose/imp-286.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-286.
- `src/domain/improvements/prose/imp-287.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-287.
- `src/domain/improvements/prose/imp-288.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-288.
- `src/domain/improvements/prose/imp-289.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-289.
- `src/domain/improvements/prose/imp-290.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-290.
- `src/domain/improvements/prose/imp-291.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-291.
- `src/domain/improvements/prose/imp-292.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-292.
- `src/domain/improvements/prose/imp-293.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-293.
- `src/domain/improvements/prose/imp-294.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-294.
- `src/domain/improvements/prose/imp-295.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-295.
- `src/domain/improvements/prose/imp-296.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-296.
- `src/domain/improvements/prose/imp-297.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-297.
- `src/domain/improvements/prose/imp-298.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-298.
- `src/domain/improvements/prose/imp-299.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-299.
- `src/domain/improvements/prose/imp-300.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-300.
- `src/domain/improvements/prose/imp-301.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-301.
- `src/domain/improvements/prose/imp-302.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-302.
- `src/domain/improvements/prose/imp-303.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-303.
- `src/domain/improvements/prose/imp-304.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-304.
- `src/domain/improvements/prose/imp-305.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-305.
- `src/domain/improvements/prose/imp-306.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-306.
- `src/domain/improvements/prose/imp-307.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-307.
- `src/domain/improvements/prose/imp-308.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-308.
- `src/domain/improvements/prose/imp-309.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-309.
- `src/domain/improvements/prose/imp-001.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-001.
- `src/domain/improvements/prose/imp-002.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-002.
- `src/domain/improvements/prose/imp-003.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-003.
- `src/domain/improvements/prose/imp-004.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-004.
- `src/domain/improvements/prose/imp-005.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-005.
- `src/domain/improvements/prose/imp-006.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-006.
- `src/domain/improvements/prose/imp-007.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-007.
- `src/domain/improvements/prose/imp-008.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-008.
- `src/domain/improvements/prose/imp-009.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-009.
- `src/domain/improvements/prose/imp-010.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-010.
- `src/domain/improvements/prose/imp-011.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-011.
- `src/domain/improvements/prose/imp-012.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-012.
- `src/domain/improvements/prose/imp-013.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-013.
- `src/domain/improvements/prose/imp-014.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-014.
- `src/domain/improvements/prose/imp-015.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-015.
- `src/domain/improvements/prose/imp-016.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-016.
- `src/domain/improvements/prose/imp-017.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-017.
- `src/domain/improvements/prose/imp-018.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-018.
- `src/domain/improvements/prose/imp-019.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-019.
- `src/domain/improvements/prose/imp-020.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-020.
- `src/domain/improvements/prose/imp-021.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-021.
- `src/domain/improvements/prose/imp-022.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-022.
- `src/domain/improvements/prose/imp-023.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-023.
- `src/domain/improvements/prose/imp-024.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-024.
- `src/domain/improvements/prose/imp-025.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-025.
- `src/domain/improvements/prose/imp-026.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-026.
- `src/domain/improvements/prose/imp-027.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-027.
- `src/domain/improvements/prose/imp-028.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-028.
- `src/domain/improvements/prose/imp-029.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-029.
- `src/domain/improvements/prose/imp-030.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-030.
- `src/domain/improvements/prose/imp-031.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-031.
- `src/domain/improvements/prose/imp-032.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-032.
- `src/domain/improvements/prose/imp-033.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-033.
- `src/domain/improvements/prose/imp-034.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-034.
- `src/domain/improvements/prose/imp-310.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-310.
- `src/domain/improvements/prose/imp-311.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-311.
- `src/domain/improvements/prose/imp-312.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-312.
- `src/domain/improvements/prose/imp-313.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-313.
- `src/domain/improvements/prose/imp-314.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-314.
- `src/domain/improvements/prose/imp-315.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-315.
- `src/domain/improvements/prose/imp-317.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-317.
- `src/domain/improvements/prose/imp-318.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-318.
- `src/domain/improvements/prose/imp-319.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-319.
- `src/domain/improvements/prose/imp-320.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-320.
- `src/domain/improvements/prose/imp-321.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-321.
- `src/domain/improvements/prose/imp-322.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-322.
- `src/domain/improvements/prose/imp-323.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-323.
- `src/domain/improvements/prose/imp-325.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-325.
- `src/domain/improvements/prose/imp-326.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-326.
- `src/domain/improvements/prose/imp-327.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-327.
- `src/domain/improvements/prose/imp-328.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-328.
- `src/domain/improvements/prose/imp-330.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-330.
- `src/domain/improvements/prose/imp-331.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-331.
- `src/domain/improvements/prose/imp-332.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-332.
- `src/domain/improvements/prose/imp-333.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-333.
- `src/domain/improvements/prose/imp-334.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-334.
- `src/domain/improvements/prose/imp-335.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-335.
- `src/domain/improvements/prose/imp-336.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-336.
- `src/domain/improvements/prose/imp-337.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-337.
- `src/domain/improvements/prose/imp-338.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-338.
- `src/domain/improvements/prose/imp-339.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-339.
- `src/domain/improvements/prose/imp-340.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-340.
- `src/domain/improvements/prose/imp-341.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-341.
- `src/domain/improvements/prose/imp-342.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-342.
- `src/domain/improvements/prose/imp-343.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-343.
- `src/domain/improvements/prose/imp-344.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-344.
- `src/domain/improvements/prose/imp-345.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-345.
- `src/domain/improvements/prose/imp-346.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-346.
- `src/domain/improvements/prose/imp-347.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-347.
- `src/domain/improvements/prose/imp-348.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-348.
- `src/domain/improvements/prose/imp-417.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the twelve-URL crawl surface, IMP-417.
- `src/domain/improvements/prose/imp-418.ts` — `pedigree-domain` — Lazily loaded prose for IMP-418: why the sweep counted the dashboard eight times, and how a browser that dies mid-run now reads.
- `src/domain/improvements/prose/imp-349.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-349.
- `src/domain/improvements/prose/imp-350.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-350.
- `src/domain/improvements/prose/imp-351.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-351.
- `src/domain/improvements/prose/imp-352.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-352.
- `src/domain/improvements/prose/imp-353.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-353.
- `src/domain/improvements/prose/imp-354.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-354.
- `src/domain/improvements/prose/imp-355.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-355.
- `src/domain/improvements/prose/imp-356.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-356.
- `src/domain/improvements/prose/imp-357.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-357.
- `src/domain/improvements/prose/imp-358.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-358.
- `src/domain/improvements/prose/imp-359.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-359.
- `src/domain/improvements/prose/imp-360.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-360.
- `src/domain/improvements/prose/imp-369.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-369.
- `src/domain/improvements/prose/imp-370.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-370.
- `src/domain/improvements/prose/imp-371.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-371.
- `src/domain/improvements/prose/imp-372.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-372.
- `src/domain/improvements/prose/imp-373.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-373.
- `src/domain/improvements/prose/imp-374.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-374.
- `src/domain/improvements/prose/imp-375.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-375.
- `src/domain/improvements/prose/imp-376.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-376.
- `src/domain/improvements/prose/imp-377.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-377.
- `src/domain/improvements/prose/imp-378.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-378.
- `src/domain/improvements/prose/imp-379.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-379.
- `src/domain/improvements/prose/imp-380.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the WCAG 2.2 AA remediation, IMP-380.
- `src/domain/improvements/prose/imp-385.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the owner-only release rules, IMP-385.
- `src/domain/improvements/prose/imp-381.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the claim-publication gate, IMP-381.
- `src/domain/improvements/prose/imp-382.ts` — `pedigree-domain` — Lazily loaded prose for IMP-382: why the gates half states the coverage floor has not run.
- `src/domain/improvements/prose/imp-383.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the landing authority, IMP-383.
- `src/domain/improvements/prose/imp-384.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the derived registry data ceiling, IMP-384.
- `src/domain/improvements/prose/imp-389.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the plan-hold reconcile step, IMP-389.
- `src/domain/improvements/prose/imp-394.ts` — `pedigree-domain` — Lazily loaded prose for the self-hosted brand faces, IMP-394.
- `src/domain/improvements/prose/imp-398.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the hidden-build cycle ratchet, IMP-398.
- `src/domain/improvements/prose/imp-404.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the attention register entry, IMP-404.
- `src/domain/improvements/prose/imp-400.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the hashed CSP and report endpoint, IMP-400.
- `src/domain/improvements/prose/imp-402.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the open-plan handoff line, IMP-402.
- `src/domain/improvements/prose/imp-387.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the same-origin OCR engine and script-free print preview, IMP-387.
- `src/domain/improvements/prose/imp-388.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the pre-commit render hook, IMP-388.
- `src/domain/improvements/prose/imp-397.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the one shared newer-schema guard, IMP-397.
- `src/domain/improvements/prose/imp-386.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the species hub cage/show render suite, IMP-386.
- `src/domain/improvements/prose/index.ts` — `pedigree-domain` — Generated import list (`IMPROVEMENTS_PROSE`) of the per-id prose modules, dynamic-imported by `loadImprovementsProse()`.
- `src/domain/improvements/entries/imp-396.ts` — `pedigree-domain` — One registry entry per file, so two chats adding entries touch disjoint files.
- `src/domain/improvements/prose/imp-396.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-396.
- `src/domain/improvements/entries/imp-395.ts` — `pedigree-domain` — The ledger prose chunk counts as data with its own derived ceiling, so recording an entry no longer re-pins `largestChunkKiB`.
- `src/domain/improvements/entries/imp-403.ts` — `pedigree-domain` — A Merge Checks Main Before It Lands.
- `src/domain/improvements/prose/imp-395.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the ledger-prose data chunk, IMP-395.
- `src/domain/improvements/prose/imp-403.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-403.
- `src/domain/releaseCopyAudit.ts` — `pedigree-domain` — The push-a-tag rule the rendered Admin page and prompt corpus are checked against, kept pure so it can be unit tested.
- `src/domain/judgeNotebook.ts` — `pedigree-domain` — Show judge comments and placement notebook engine.
- `src/domain/ledgerContract.ts` — `pedigree-domain` — Append-only ledger header contract and new-entry shape validator shared by `IMPROVEMENTS.md` and `PROMPT_CHANGES.md`.
- `src/domain/mileageTaxLog.ts` — `pedigree-domain` — Agricultural travel mileage and tax deduction calculator.
- `src/domain/milestones.ts` — `pedigree-domain` — Youth 4-H/FFA and breeder milestone trackers.
- `src/domain/models.ts` — `pedigree-domain` — Canonical livestock/pedigree TypeScript domain interfaces.
- `src/domain/moduleCatalog.ts` — `pedigree-domain` — Live workspace module split classifier (`engine-non-content` vs `content-specific`) and framework filename guard.
- `src/domain/onboarding.ts` — `pedigree-domain` — First-run setup-state classifier: pristine, sample-only or real workspace, and whether Getting Started should ask.
- `src/domain/namingPolicy.ts` — `pedigree-domain` — Retired-brand spelling rule behind `verify:naming`, with its three deliberate exemptions.
- `src/domain/pairingMatrix.ts` — `pedigree-domain` — Multi-pair inbreeding and coat outcome comparison matrix.
- `src/domain/pdfExporter.ts` — `pedigree-domain` — Printable HTML/PDF pedigree certificate generator.
- `src/domain/pedigreeAnalysis.ts` — `pedigree-domain` — Founder contribution and line-breeding analysis.
- `src/domain/pedigreeAnalytics.ts` — `pedigree-domain` — Herd-wide pedigree completeness and diversity metrics.
- `src/domain/pedigreeCalculator.ts` — `pedigree-domain` — Wright's COI, ancestor tree traversal, and kinship math.
- `src/domain/pedigreePrintStyles.ts` — `pedigree-domain` — Print stylesheet tokens for pedigree certificates.
- `src/domain/photoMaintenance.ts` — `pedigree-domain` — Orphan photo cleanup and storage size estimator.
- `src/domain/promptRegistry.ts` — `pedigree-domain` — Anti-overwrite prompt changelog invariant registry and recovery formatter (`PROMPT_CHANGES.md`).
- `src/domain/promptsCatalog.ts` — `pedigree-domain` — Repository prompt index manifest builder.
- `src/domain/reportCatalog.ts` — `pedigree-domain` — Registry report metadata catalog.
- `src/domain/reportGenerators.ts` — `pedigree-domain` — Herd, breeding, and show report generators.
- `src/domain/sampleData.ts` — `pedigree-domain` — Multi-species sample herd fixtures.
- `src/domain/shareablePedigreeCard.ts` — `pedigree-domain` — Shareable pedigree summary card generator.
- `src/domain/showDocuments.ts` — `pedigree-domain` — Show entry form and coop card generators.
- `src/domain/showResults.ts` — `pedigree-domain` — Show legs, wins, and grand champion tracking.
- `src/domain/speciesMemo.ts` — `pedigree-domain` — Species-specific management memo engine.
- `src/domain/speciesMigration.ts` — `pedigree-domain` — Cross-species record migration helpers.
- `src/domain/suggestionsBacklog.ts` — `pedigree-domain` — Feature suggestions backlog parser.
- `src/domain/supportBundle.ts` — `pedigree-domain` — Diagnostics support bundle serializer.
- `src/domain/syncAndExports.ts` — `pedigree-domain` — Barn JSON backup export/import and sync helpers.
- `src/domain/taskMaster.ts` — `pedigree-domain` — Barn chore recurrence and task scheduling engine.
- `src/domain/developmentGuardrails.ts` — `pedigree-domain` — Advanced developer tools guardrails and safety checks.
- `src/domain/upgradeGate.ts` — `pedigree-domain` — Schema migration gate and version comparison checks.
- `src/domain/woolFiber.ts` — `pedigree-domain` — Wool/fiber harvest yield and micron tracking.

---

- `src/domain/improvements/entries/imp-393.ts` — `pedigree-domain` — Settings is wired by one builder instead of 32 attributes inside the app.
- `src/domain/improvements/prose/imp-393.ts` — `pedigree-domain` — The written explanation for IMP-393, kept out of the boot payload.
- `src/domain/improvements/entries/imp-401.ts` — `pedigree-domain` — One registry entry per file, so two chats adding entries touch disjoint files.
- `src/domain/improvements/prose/imp-401.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-401.
- `src/domain/improvements/entries/imp-406.ts` — `pedigree-domain` — Browser identity (brand × platform), install path and the per-platform option matrix behind the capability card.
- `src/domain/improvements/prose/imp-406.ts` — `pedigree-domain` — Lazily loaded prose for browser identity and per-platform guidance, IMP-406.
- `src/domain/improvements/entries/imp-408.ts` — `pedigree-domain` — One registry entry per file, so two chats adding entries touch disjoint files.
- `src/domain/improvements/entries/imp-409.ts` — `pedigree-domain` — The Sweep Asks Whether The Answers Changed, Not Just Whether The Code Is Tidy.
- `src/domain/improvements/entries/imp-399.ts` — `pedigree-domain` — Handoff Sync: Check `main` At The Start And Land Each Block.
- `src/domain/improvements/entries/imp-407.ts` — `pedigree-domain` — Loading The Three Binding Rules Is A Step, Not A Hope.
- `src/domain/improvements/entries/imp-410.ts` — `pedigree-domain` — One Module Per Route, Outside The Boot-Locked Shell.
- `src/domain/improvements/entries/imp-411.ts` — `pedigree-domain` — A Pedigree Link Table Is Not A Second Herd.
- `src/domain/improvements/entries/imp-412.ts` — `pedigree-domain` — A Busy Plan Without A Claim Is Reported As Worked.
- `src/domain/improvements/entries/imp-414.ts` — `pedigree-domain` — The HMR Client Stops Dialling A Socket It Was Never Given.
- `src/domain/improvements/entries/imp-415.ts` — `pedigree-domain` — A Rule File Must Be One Document Before A Gate May Call It Green.
- `src/domain/improvements/entries/imp-416.ts` — `pedigree-domain` — Hold The OCR Parser Out Of This Release.
- `src/domain/improvements/entries/imp-419.ts` — `pedigree-domain` — A Cancelled Folder Picker Says So Instead Of Looking Untouched.
- `src/domain/improvements/entries/imp-445.ts` — `pedigree-domain` — Stub A Hidden Module’s Panel Out Of The Build.
- `src/domain/improvements/prose/imp-408.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-408.
- `src/domain/improvements/prose/imp-409.ts` — `pedigree-domain` — Lazily loaded prose for IMP-409: the regression-check step, why behaviour was the gap, and how to keep it read-only.
- `src/domain/improvements/prose/imp-399.ts` — `pedigree-domain` — Lazily loaded prose for IMP-399: why syncing before each block is part of the work, not overhead.
- `src/domain/improvements/prose/imp-407.ts` — `pedigree-domain` — Lazily loaded prose for IMP-407: what the rules receipt proves and what it cannot see.
- `src/domain/improvements/prose/imp-410.ts` — `pedigree-domain` — Lazily loaded prose for IMP-410: the per-route module split and what the boot-locked shell still owns.
- `src/domain/improvements/prose/imp-411.ts` — `pedigree-domain` — Lazily loaded prose for IMP-411: the underscore word-boundary miss, why the sample herd was never the problem, and the round-trip check.
- `src/domain/improvements/prose/imp-412.ts` — `pedigree-domain` — Lazily loaded prose for IMP-412: why a busy plan without a claim reads as worked and how the claim heartbeat fixes it.
- `src/domain/improvements/prose/imp-414.ts` — `pedigree-domain` — Lazily loaded prose for IMP-414: why the tag strip looked correct while the client still loaded, and how to verify the stub from the served module.
- `src/domain/improvements/prose/imp-415.ts` — `pedigree-domain` — Lazily loaded prose for IMP-415: why a conflicted rule file passed every needle check, and what now stops it.
- `src/domain/improvements/prose/imp-416.ts` — `pedigree-domain` — Lazily loaded prose for IMP-416: why the scanner is off for this release, and why its shared code and payload still ship.
- `src/domain/improvements/prose/imp-419.ts` — `pedigree-domain` — Lazily loaded prose for IMP-419: the swallowed `AbortError`, why a cancel is not an error, and the three mutually exclusive statuses.
- `src/domain/improvements/prose/imp-420.ts` — `pedigree-domain` — Lazily loaded prose for IMP-420: why a capability gap is a limit to name, not evidence of age.
- `src/domain/improvements/prose/imp-445.ts` — `pedigree-domain` — Lazily loaded prose for IMP-445: how the stub channel closes the gap between the payload and screen channels, and what the gate now checks.
- `src/domain/improvements/entries/imp-079.ts` — `pedigree-domain` — Reusable Modularity Check & Reusability Check Prompts + Two-Pass Boundary & Utility Consolidation.

- `src/domain/improvements/entries/imp-080.ts` — `pedigree-domain` — Dev Lucide ESM Resolution, Boot Graph Decoupling & Parallel SQLite Startup Hydration.

- `src/domain/improvements/entries/imp-081.ts` — `pedigree-domain` — Prompt Changelog Registry, Core Hygiene/PII Prompt & Split Module Catalog System.

- `src/domain/improvements/entries/imp-082.ts` — `pedigree-domain` — Three-Phase Full-Sweep Routine, Catalog/Inventory Sync & Typed Memory Probe.

- `src/domain/improvements/entries/imp-083.ts` — `pedigree-domain` — Complete Gradle Wrapper, Static Android Gate & Remote APK Dispatch.

- `src/domain/improvements/entries/imp-084.ts` — `pedigree-domain` — Preflight Workflow Validation Fix (Never-Starting CI Job).

- `src/domain/improvements/entries/imp-085.ts` — `pedigree-domain` — CI Honesty: Pages Deploy Guard & Dependency Audit Trigger Fix.

- `src/domain/improvements/entries/imp-086.ts` — `pedigree-domain` — Registry Maintainability: Five Part Modules & On-Demand Rationale Prose.

- `src/domain/improvements/entries/imp-087.ts` — `pedigree-domain` — Production Chunk-Cycle Gate (Dev-Passes/Prod-Breaks Guard).

- `src/domain/improvements/entries/imp-088.ts` — `pedigree-domain` — Diagnostics Chunks Stay Precached (Offline-First Beats Install Size).

- `src/domain/improvements/entries/imp-089.ts` — `pedigree-domain` — Barn Store Surface Contract (Prerequisite for the Slice Decomposition).

- `src/domain/improvements/entries/imp-090.ts` — `pedigree-domain` — Barn Store Decomposition Begins: Pure Policy Leaves First.

- `src/domain/improvements/entries/imp-091.ts` — `pedigree-domain` — Backup-Reminder Policy Extracted From the Barn Store.

- `src/domain/improvements/entries/imp-092.ts` — `pedigree-domain` — Backup-Reminder Callbacks Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-093.ts` — `pedigree-domain` — Photo Cache Cluster Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-094.ts` — `pedigree-domain` — Task & Memo Alert Dismissals Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-095.ts` — `pedigree-domain` — Cloud-Sync Settings & PKCE Actions Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-096.ts` — `pedigree-domain` — OPFS Vault Save/Describe/Delete/Restore Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-097.ts` — `pedigree-domain` — Sync-Conflict Dismissal Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-098.ts` — `pedigree-domain` — Sync-Conflict Resolution Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-099.ts` — `pedigree-domain` — Rolling IndexedDB Backup Actions Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-100.ts` — `pedigree-domain` — OPFS /archives Offload Moved Into a Sub-Hook.

- `src/domain/improvements/entries/imp-101.ts` — `pedigree-domain` — Typed Facades Over the Barn Store Surface.

- `src/domain/improvements/entries/imp-102.ts` — `pedigree-domain` — Animal CRUD Moved Into `useAnimalsCrud`.

- `src/domain/improvements/entries/imp-103.ts` — `pedigree-domain` — One Destructive-Restore Orchestrator With Verified Rollback.

- `src/domain/improvements/entries/imp-104.ts` — `pedigree-domain` — Sweep Hardening: Quota Tests, Import A11y, No Blanket Host Allow.

- `src/domain/improvements/entries/imp-105.ts` — `pedigree-domain` — Backlog Workflow Gate Now Covers Open Handoffs, Not Just Plans.

- `src/domain/improvements/entries/imp-106.ts` — `pedigree-domain` — Photo Mutations Moved Into `usePhotoMutations`.

- `src/domain/improvements/entries/imp-107.ts` — `pedigree-domain` — Breeding Lifecycle Moved Into `useBreeding`.

- `src/domain/improvements/entries/imp-108.ts` — `pedigree-domain` — React-Free Store Ports Factory (`createStorePorts`).

- `src/domain/improvements/entries/imp-109.ts` — `pedigree-domain` — Milestone Closure Is Not a Turn Boundary.

- `src/domain/improvements/entries/imp-110.ts` — `pedigree-domain` — Sync Outbox Retention (Age Window Plus Hard Cap).

- `src/domain/improvements/entries/imp-111.ts` — `pedigree-domain` — Bulk Sync-Conflict Resolution in One Merge.

- `src/domain/improvements/entries/imp-112.ts` — `pedigree-domain` — Seeded Property Tests for `mergeDeltaOperations`.

- `src/domain/improvements/entries/imp-113.ts` — `pedigree-domain` — Bulk Conflict Resolution Is Reachable From the Review Log.

- `src/domain/improvements/entries/imp-114.ts` — `pedigree-domain` — Contract-Change Gate Requires a Recorded Reason.

- `src/domain/improvements/entries/imp-115.ts` — `pedigree-domain` — Coverage Provider With a Ratcheted Floor.

- `src/domain/improvements/entries/imp-116.ts` — `pedigree-domain` — Timing Instrumentation for Restores.

- `src/domain/improvements/entries/imp-117.ts` — `pedigree-domain` — Conflicts Can Be Cleared by Expiry Without a Delete Path.

- `src/domain/improvements/entries/imp-118.ts` — `pedigree-domain` — Development Page Is Called Development Again.

- `src/domain/improvements/entries/imp-119.ts` — `pedigree-domain` — Build-Time Site Identity: One Authored URL Instead of Hardcoded /Pedigree/ Paths.

- `src/domain/improvements/entries/imp-120.ts` — `pedigree-domain` — Development Rename Reaches Files, Symbols and the Route Key.

- `src/domain/improvements/entries/imp-121.ts` — `pedigree-domain` — Sync-Conflict Slice Leaves Prop Drilling.

- `src/domain/improvements/entries/imp-122.ts` — `pedigree-domain` — Append-Only Ledgers Generated From Their Registries.

- `src/domain/improvements/entries/imp-123.ts` — `pedigree-domain` — Vault State Moves to Its Own Slice.

- `src/domain/improvements/entries/imp-124.ts` — `pedigree-domain` — Sync State Moves to Its Own Slice.

- `src/domain/improvements/entries/imp-125.ts` — `pedigree-domain` — Rev-Keyed Memoised Species Selectors.

- `src/domain/improvements/entries/imp-126.ts` — `pedigree-domain` — Selector Cache Flushed on Dataset Replacement.

- `src/domain/improvements/entries/imp-127.ts` — `pedigree-domain` — Render-Level Store Harness.

- `src/domain/improvements/entries/imp-128.ts` — `pedigree-domain` — Checksum-Level Restore Verification.

- `src/domain/improvements/entries/imp-129.ts` — `pedigree-domain` — Prompt Changelog Wires Up Like the Improvements Ledger.

- `src/domain/improvements/entries/imp-130.ts` — `pedigree-domain` — The Prompt Ledger Rejects Half-Opted-In Entries.

- `src/domain/improvements/entries/imp-131.ts` — `pedigree-domain` — Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths.

- `src/domain/improvements/entries/imp-132.ts` — `pedigree-domain` — Storage Adapters Exercised Through Their Failure Arms.

- `src/domain/improvements/entries/imp-133.ts` — `pedigree-domain` — Ledger Opt-In Gates for New Entries & Prompt Verification in CI.

- `src/domain/improvements/entries/imp-134.ts` — `pedigree-domain` — Tier A Screens and the Backup/Export Surfaces Render-Tested.

- `src/domain/improvements/entries/imp-136.ts` — `pedigree-domain` — SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter.

- `src/domain/improvements/entries/imp-137.ts` — `pedigree-domain` — Handoff Closure Must Scan Every Handoff File.

- `src/domain/improvements/entries/imp-138.ts` — `pedigree-domain` — Coverage Ratchet Raised and the CSV Exporter Executed End to End.

- `src/domain/improvements/entries/imp-139.ts` — `pedigree-domain` — Ratchet Tests That Freeze the Pinned Legacy ID Lists.

- `src/domain/improvements/entries/imp-140.ts` — `pedigree-domain` — Store Entity CRUD and Backup Import Controllers.

- `src/domain/improvements/entries/imp-141.ts` — `pedigree-domain` — Barn Store Cascade Controllers and One Shared Slice-Port Bundle.

- `src/domain/improvements/entries/imp-142.ts` — `pedigree-domain` — Retire the Domain Binary/Archive Compatibility Shims.

- `src/domain/improvements/entries/imp-143.ts` — `pedigree-domain` — Ledger Gates Reject Impossible Dates and Dangling Replacements.

- `src/domain/improvements/entries/imp-144.ts` — `pedigree-domain` — Diagnostics Panel Drops In-Flight Refreshes After Unmount.

- `src/domain/improvements/entries/imp-145.ts` — `pedigree-domain` — Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port.

- `src/domain/improvements/entries/imp-146.ts` — `pedigree-domain` — Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions.

- `src/domain/improvements/entries/imp-147.ts` — `pedigree-domain` — Move the Offline Ideas Backlog Behind an @app Port.

- `src/domain/improvements/entries/imp-148.ts` — `pedigree-domain` — Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests.

- `src/domain/improvements/entries/imp-149.ts` — `pedigree-domain` — Lift the Species Profile Save Out of useBarnStore.

- `src/domain/improvements/entries/imp-150.ts` — `pedigree-domain` — Give useBarnStore Section Banners and Move the Inline Return Closures Out.

- `src/domain/improvements/entries/imp-151.ts` — `pedigree-domain` — Route the Crash Surfaces Through an Injectable Diagnostics Port.

- `src/domain/improvements/entries/imp-152.ts` — `pedigree-domain` — Developer Console and External Importer Render Coverage.

- `src/domain/improvements/entries/imp-153.ts` — `pedigree-domain` — Fail the Verify Suite on a Finished Handoff or Plan File.

- `src/domain/improvements/entries/imp-154.ts` — `pedigree-domain` — Drain the Diagnostics Panel and Photo Compression Through @app Ports.

- `src/domain/improvements/entries/imp-155.ts` — `pedigree-domain` — Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port.
- `src/domain/improvements/entries/imp-431.ts` — `pedigree-domain` — Seventy-six more fixes leave the largest registry part.
- `src/domain/improvements/prose/imp-431.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-431.
- `src/domain/improvements/entries/imp-432.ts` — `pedigree-domain` — Another seventy-seven fixes leave the largest registry part.
- `src/domain/improvements/prose/imp-432.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-432.
- `src/domain/improvements/entries/imp-156.ts` — `pedigree-domain` — Close the Component→Storage Coupling Ledger at Zero.

- `src/domain/improvements/entries/imp-157.ts` — `pedigree-domain` — Mount the Memo, Wool, Mileage and Founder Species Panels.

- `src/domain/improvements/entries/imp-158.ts` — `pedigree-domain` — Lazy-Load the Home Species Screen Off the Boot Bundle.

- `src/domain/improvements/entries/imp-159.ts` — `pedigree-domain` — Prove the Framework Layers Stand Alone Before Any /engine Extraction.

- `src/domain/improvements/entries/imp-160.ts` — `pedigree-domain` — Mount the Health Reference and Settings Screens.

- `src/domain/improvements/entries/imp-161.ts` — `pedigree-domain` — Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph.

- `src/domain/improvements/entries/imp-162.ts` — `pedigree-domain` — Mount the Reports, Journal and Bench Screens.

- `src/domain/improvements/entries/imp-163.ts` — `pedigree-domain` — Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner.

- `src/domain/improvements/entries/imp-164.ts` — `pedigree-domain` — Cover the Weather Client and the LAN WebRTC Transport.

- `src/domain/improvements/entries/imp-165.ts` — `pedigree-domain` — Protect Live Hosting From Any Dev Copy, Not Just This One.

- `src/domain/improvements/entries/imp-166.ts` — `pedigree-domain` — Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”.

- `src/domain/improvements/entries/imp-167.ts` — `pedigree-domain` — Render the Weather Drawer\'s Failed Refresh.

- `src/domain/improvements/entries/imp-168.ts` — `pedigree-domain` — Move the Print-Stage Presenters Into the Document-Export Feature.

- `src/domain/improvements/entries/imp-169.ts` — `pedigree-domain` — Cover the Barn Scheduler Gantt Timeline.

- `src/domain/improvements/entries/imp-170.ts` — `pedigree-domain` — Add a Pure Reminder Schedule Builder for On-Device Delivery.

- `src/domain/improvements/entries/imp-171.ts` — `pedigree-domain` — Cover Gantt Drag, Resize and Keyboard Rescheduling.

- `src/domain/improvements/entries/imp-172.ts` — `pedigree-domain` — Cover the Gantt LAN Handshake Wiring.

- `src/domain/improvements/entries/imp-173.ts` — `pedigree-domain` — Add the Web Reminder Delivery Port and Persisted Opt-In.

- `src/domain/improvements/entries/imp-174.ts` — `pedigree-domain` — Cover the Crash Logger Config, Toasts and Retention.

- `src/domain/improvements/entries/imp-175.ts` — `pedigree-domain` — Carry Reminders and Shared Files Across the Android Boundary.

- `src/domain/improvements/entries/imp-176.ts` — `pedigree-domain` — Cover the Crash Logger Boot Wiring and Memory Sampler.

- `src/domain/improvements/entries/imp-177.ts` — `pedigree-domain` — Folder READMEs Are Gated, Starting With `src/utils`.

- `src/domain/improvements/entries/imp-178.ts` — `pedigree-domain` — Every Layer Ships a README.

- `src/domain/improvements/entries/imp-179.ts` — `pedigree-domain` — Honour ?route= Deep Links and Ship Matching App Shortcuts.

- `src/domain/improvements/entries/imp-180.ts` — `pedigree-domain` — Cover the Import & Export Hub Backup and Restore Paths.

- `src/domain/improvements/entries/imp-181.ts` — `pedigree-domain` — Say Which Plan a Chat Is Actually Working On.

- `src/domain/improvements/entries/imp-182.ts` — `pedigree-domain` — Cover the Species Hub Blocks, Chore Views and Breeding Shortcuts.

- `src/domain/improvements/entries/imp-183.ts` — `pedigree-domain` — Cover the Pedigree Explorer Depth, Zoom and Parent Assignment.

- `src/domain/improvements/entries/imp-184.ts` — `pedigree-domain` — Leave the Standalone Engine Package Unbuilt Until a Project Needs It.

- `src/domain/improvements/entries/imp-185.ts` — `pedigree-domain` — Pin A One-Line Chat Status In AGENTS.md.

- `src/domain/improvements/entries/imp-186.ts` — `pedigree-domain` — Close Every Reply With The Next Owner Action.

- `src/domain/improvements/entries/imp-187.ts` — `pedigree-domain` — Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log.

- `src/domain/improvements/entries/imp-188.ts` — `pedigree-domain` — Exempt the Identity the Repository Declares for Itself From the PII Scan.

- `src/domain/improvements/entries/imp-189.ts` — `pedigree-domain` — Scan for Real Addresses and Contributor Identity, Not Just Names.

- `src/domain/improvements/entries/imp-190.ts` — `pedigree-domain` — One Hygiene List, With Preflight Pointing at It.

- `src/domain/improvements/entries/imp-191.ts` — `pedigree-domain` — Keep the PII Scan on Committed Content, Not User Records.

- `src/domain/improvements/entries/imp-192.ts` — `pedigree-domain` — Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track.

- `src/domain/improvements/entries/imp-193.ts` — `pedigree-domain` — List Every Prompt in the Directory, Including the Preflight Step Library.

- `src/domain/improvements/entries/imp-194.ts` — `pedigree-domain` — Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run.

- `src/domain/improvements/entries/imp-195.ts` — `pedigree-domain` — Cover the Economics Ledger, Yield and Project-Book Tabs.

- `src/domain/improvements/entries/imp-196.ts` — `pedigree-domain` — Bring @types/node Up To The Installed Node Major.

- `src/domain/improvements/entries/imp-197.ts` — `pedigree-domain` — Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts.

- `src/domain/improvements/entries/imp-198.ts` — `pedigree-domain` — Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client.

- `src/domain/improvements/entries/imp-199.ts` — `pedigree-domain` — Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots.

- `src/domain/improvements/entries/imp-200.ts` — `pedigree-domain` — Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab.

- `src/domain/improvements/entries/imp-201.ts` — `pedigree-domain` — Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row.

- `src/domain/improvements/entries/imp-202.ts` — `pedigree-domain` — Cover the Animal Editor Status Transitions, Listing, Guards and Delete.

- `src/domain/improvements/entries/imp-203.ts` — `pedigree-domain` — Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff.

- `src/domain/improvements/entries/imp-204.ts` — `pedigree-domain` — Prove the Storage Quota, Abort and Web-Lock Fallback Paths Adversarially.

- `src/domain/improvements/entries/imp-205.ts` — `pedigree-domain` — Prove Every Historical SQLite user_version Migrates Forward.

- `src/domain/improvements/entries/imp-206.ts` — `pedigree-domain` — Pin the Native Bridge Wire Contract in One Executable Spec.

- `src/domain/improvements/entries/imp-207.ts` — `pedigree-domain` — Prove the PWA Update Governor State Machine.

- `src/domain/improvements/entries/imp-208.ts` — `pedigree-domain` — Turn the Bundle Budgets Into Hard Measured Ratchets.

- `src/domain/improvements/entries/imp-209.ts` — `pedigree-domain` — Redact the Support Bundle Before It Leaves the Device.

- `src/domain/improvements/entries/imp-210.ts` — `pedigree-domain` — Cover the Print Preview Option Rails, Logo Upload and File-Action States.

- `src/domain/improvements/entries/imp-211.ts` — `pedigree-domain` — Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths.

- `src/domain/improvements/entries/imp-212.ts` — `pedigree-domain` — Move Every Coverage Floor Up to What the Suite Actually Holds.

- `src/domain/improvements/entries/imp-213.ts` — `pedigree-domain` — Write Down What Every Depth Gate Fails On.

- `src/domain/improvements/entries/imp-214.ts` — `pedigree-domain` — Cover the External Importer Staging Guards and Review Queue.

- `src/domain/improvements/entries/imp-215.ts` — `pedigree-domain` — Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions.

- `src/domain/improvements/entries/imp-216.ts` — `pedigree-domain` — Rename the App to The Free Pedigree Project.

- `src/domain/improvements/entries/imp-217.ts` — `pedigree-domain` — Clear the Old Brand From Identifiers, Metadata and Download Names.

- `src/domain/improvements/entries/imp-218.ts` — `pedigree-domain` — Move Persisted Storage and Export Names to the New Brand.

- `src/domain/improvements/entries/imp-219.ts` — `pedigree-domain` — Clip Internal Identifiers Down to the Content-Neutral Pedigree Token.

- `src/domain/improvements/entries/imp-220.ts` — `pedigree-domain` — Take the Barn Binder Export Down to the Content-Neutral Binder.

- `src/domain/improvements/entries/imp-221.ts` — `pedigree-domain` — Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names.

- `src/domain/improvements/entries/imp-222.ts` — `pedigree-domain` — Catch the Calendar Metadata and Store-Contract Filenames the Earlier Renames Missed.

- `src/domain/improvements/entries/imp-223.ts` — `pedigree-domain` — Sweep the Framework Layers for Livestock Terms and Close the Plural Bypass.

- `src/domain/improvements/entries/imp-224.ts` — `pedigree-domain` — Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current.

- `src/domain/improvements/entries/imp-225.ts` — `pedigree-domain` — Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot.

- `src/domain/improvements/entries/imp-226.ts` — `pedigree-domain` — Stop the Development Screen Refreshing State After It Has Gone.

- `src/domain/improvements/entries/imp-227.ts` — `pedigree-domain` — Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary.

- `src/domain/improvements/entries/imp-228.ts` — `pedigree-domain` — Give the Evans Pedigree Export Its Own File-Name Builder.

- `src/domain/improvements/entries/imp-229.ts` — `pedigree-domain` — Delete the Pre-Rename Encrypted Envelope Reader.

- `src/domain/improvements/entries/imp-230.ts` — `pedigree-domain` — Cover the Breeding Logger, Litter Ledger and Outcome Workflow.

- `src/domain/improvements/entries/imp-231.ts` — `pedigree-domain` — Rename the Application-State Model Cluster to the Workspace Vocabulary.

- `src/domain/improvements/entries/imp-232.ts` — `pedigree-domain` — Pages Publishes Only On A Manual Press, So No Push Can Publish.
- `src/domain/improvements/entries/imp-233.ts` — `pedigree-domain` — Rename the Application-State Model Cluster to the Workspace Vocabulary.

- `src/domain/improvements/entries/imp-234.ts` — `pedigree-domain` — Rename the State Hook and Its Slices to the Workspace Vocabulary.

- `src/domain/improvements/entries/imp-235.ts` — `pedigree-domain` — One Node.js Version: `.nvmrc` Feeds Every Workflow.

- `src/domain/improvements/entries/imp-236.ts` — `pedigree-domain` — Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder.

- `src/domain/improvements/entries/imp-237.ts` — `pedigree-domain` — Point the Architecture Docs at the Current Type and Adapter Names.

- `src/domain/improvements/entries/imp-238.ts` — `pedigree-domain` — Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo.

- `src/domain/improvements/entries/imp-239.ts` — `pedigree-domain` — Cover HerdBoss Re-Import Merges and the Breeder Vocabulary.

- `src/domain/improvements/entries/imp-240.ts` — `pedigree-domain` — Cover the Species Schedule Editor, Milestone Rules and Breed Overrides.

- `src/domain/improvements/entries/imp-241.ts` — `pedigree-domain` — Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary.

- `src/domain/improvements/entries/imp-242.ts` — `pedigree-domain` — Cover the Workspace Store Pedigree Neighborhood Load.

- `src/domain/improvements/entries/imp-243.ts` — `pedigree-domain` — Exclude the Diagnostics Ledger From the Precache and Cache It on First Use.

- `src/domain/improvements/entries/imp-244.ts` — `pedigree-domain` — Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes.

- `src/domain/improvements/entries/imp-245.ts` — `pedigree-domain` — Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets.

- `src/domain/improvements/entries/imp-246.ts` — `pedigree-domain` — Cover the Growth, Rate of Gain and Litter Survival Lab.

- `src/domain/improvements/entries/imp-247.ts` — `pedigree-domain` — Cover the personal barn journal timeline, editor and exports.

- `src/domain/improvements/entries/imp-248.ts` — `pedigree-domain` — Finish the content-word sweep: Workspace, Facility and Bench everywhere.

- `src/domain/improvements/entries/imp-249.ts` — `pedigree-domain` — Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks.

- `src/domain/improvements/entries/imp-250.ts` — `pedigree-domain` — Reword the copy the vocabulary sweep left stiff.

- `src/domain/improvements/entries/imp-251.ts` — `pedigree-domain` — Cover the Platform Import Write and the Archived Herd Bundle Restore Paths.

- `src/domain/improvements/entries/imp-252.ts` — `pedigree-domain` — Cover the Photo Footprint Measurement and Cleanup Actions.

- `src/domain/improvements/entries/imp-253.ts` — `pedigree-domain` — Register the native file ingress the shell already implements.

- `src/domain/improvements/entries/imp-254.ts` — `pedigree-domain` — Cover Chore Completion, Rescheduling and Care-Log Writes.

- `src/domain/improvements/entries/imp-255.ts` — `pedigree-domain` — Cover Delta Operation Merge and the Wiped-Recovery Actions.

- `src/domain/improvements/entries/imp-256.ts` — `pedigree-domain` — Cover Species Removal and Animal Migration.

- `src/domain/improvements/entries/imp-257.ts` — `pedigree-domain` — Retire the Pre-Rename Brand Spellings.

- `src/domain/improvements/entries/imp-258.ts` — `pedigree-domain` — Gate the Retired Pre-Rename Brand Spelling.

- `src/domain/improvements/entries/imp-260.ts` — `pedigree-domain` — Finish the Pre-Rename Cleanup and Strip It From Every Artifact.

- `src/domain/improvements/entries/imp-259.ts` — `pedigree-domain` — Cover the Diagnostics Repairs and Species Cleanup Writes.

- `src/domain/improvements/entries/imp-261.ts` — `pedigree-domain` — Chunk Budgets Get Measured Headroom for the Registry.

- `src/domain/improvements/entries/imp-275.ts` — `pedigree-domain` — Emit Each Registry Part as Its Own Lazy Data Chunk.

- `src/domain/improvements/entries/imp-262.ts` — `pedigree-domain` — Clip Long Prose in the Two Generated Ledgers.

- `src/domain/improvements/entries/imp-263.ts` — `pedigree-domain` — Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec.

- `src/domain/improvements/entries/imp-264.ts` — `pedigree-domain` — Give the App Shell One Spelling per Route Name.

- `src/domain/improvements/entries/imp-265.ts` — `pedigree-domain` — Unify the Three Drifted ISO Date Parsers.

- `src/domain/improvements/entries/imp-266.ts` — `pedigree-domain` — Collapse Ten Species-Switch Reset Effects Into One Hook.

- `src/domain/improvements/entries/imp-267.ts` — `pedigree-domain` — Classify the Comment-Only Catches That Stated No Reason.

- `src/domain/improvements/entries/imp-268.ts` — `pedigree-domain` — Gate Every Optional Storage Member Behind a Capability Flag.

- `src/domain/improvements/entries/imp-269.ts` — `pedigree-domain` — One Engine Page Shell for 21 Export Documents.

- `src/domain/improvements/entries/imp-270.ts` — `pedigree-domain` — Split the Care-Log Mutations Out of the Workspace Store.

- `src/domain/improvements/entries/imp-271.ts` — `pedigree-domain` — One Move Rule for Species Cards and Species-Hub Blocks.

- `src/domain/improvements/entries/imp-272.ts` — `pedigree-domain` — Settings Writes Leave the Store Function.

- `src/domain/improvements/entries/imp-273.ts` — `pedigree-domain` — Species Profile Writes Get Their Own Slice.

- `src/domain/improvements/entries/imp-274.ts` — `pedigree-domain` — Ledger Prose Stops Moving the Code Budgets.

- `src/domain/improvements/entries/imp-277.ts` — `pedigree-domain` — The Crash Log Stays Capped While the App Is Open.

- `src/domain/improvements/entries/imp-276.ts` — `pedigree-domain` — The Suggestions Backlog Protection Is Now a Checked Invariant.

- `src/domain/improvements/entries/imp-278.ts` — `pedigree-domain` — Species Backups and Migration Leave the Store Function.

- `src/domain/improvements/entries/imp-279.ts` — `pedigree-domain` — Entity Adapters and Their CRUD Calls Leave the Store Function.

- `src/domain/improvements/entries/imp-280.ts` — `pedigree-domain` — Breeding Writes and the Task Save Leave the Store Function.

- `src/domain/improvements/entries/imp-281.ts` — `pedigree-domain` — Workspace Store Split: Species Purges and Task Calendar Surface.

- `src/domain/improvements/entries/imp-282.ts` — `pedigree-domain` — Workspace Store Split: Shows, Collections and Sync Surface.

- `src/domain/improvements/entries/imp-283.ts` — `pedigree-domain` — Module Status Is the Single Visibility Gate for Screens, Routes and Chunks.

- `src/domain/improvements/entries/imp-284.ts` — `pedigree-domain` — The Pages Publication Pipeline Is a Gated Invariant, Not Prose.

- `src/domain/improvements/entries/imp-285.ts` — `pedigree-domain` — Storage Housekeeping Is Its Own Store Slice.

- `src/domain/improvements/entries/imp-286.ts` — `pedigree-domain` — Species Selection Is a Derived, Tested Slice.

- `src/domain/improvements/entries/imp-287.ts` — `pedigree-domain` — Any Registered Module Can Be Hidden, Framework or Content.

- `src/domain/improvements/entries/imp-288.ts` — `pedigree-domain` — Backup Hydration Is Its Own Tested Slice.

- `src/domain/improvements/entries/imp-289.ts` — `pedigree-domain` — Pedigree Lookup Is Its Own Slice.

- `src/domain/improvements/entries/imp-290.ts` — `pedigree-domain` — Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window.

- `src/domain/improvements/entries/imp-291.ts` — `pedigree-domain` — Framework Capabilities Are Gated Inside the Hub and Settings.

- `src/domain/improvements/entries/imp-292.ts` — `pedigree-domain` — Store Facades Get Their First Consumer.

- `src/domain/improvements/entries/imp-293.ts` — `pedigree-domain` — Backup File Transfers Are Their Own Slice.

- `src/domain/improvements/entries/imp-294.ts` — `pedigree-domain` — Admin Page: The Hide List Read Back as a Chart.

- `src/domain/improvements/entries/imp-295.ts` — `pedigree-domain` — The Hide List Becomes the Module Hider, With a Written Contract.

- `src/domain/improvements/entries/imp-296.ts` — `pedigree-domain` — Admin Owns the Prompts Directory and the Suggestion Backlog.

- `src/domain/improvements/entries/imp-297.ts` — `pedigree-domain` — Herd Registry Props Builder, and Tests for the Facade Seam.

- `src/domain/improvements/entries/imp-298.ts` — `pedigree-domain` — The OPFS Leaf Helpers Skip the App Facade.

- `src/domain/improvements/entries/imp-299.ts` — `pedigree-domain` — The Verify Sweep Runs the Suite Once, Locally and in CI.

- `src/domain/improvements/entries/imp-300.ts` — `pedigree-domain` — The Plan Status Is One Line, Not a Name List.

- `src/domain/improvements/entries/imp-301.ts` — `pedigree-domain` — Diagnostics Show Their Retention and Honor a Saved Support Address.

- `src/domain/improvements/entries/imp-302.ts` — `pedigree-domain` — The Sync Outbox and Conflict Log Can No Longer Grow Forever.

- `src/domain/improvements/entries/imp-303.ts` — `pedigree-domain` — Milestones Are Progress Notes, Not Stopping Points.

- `src/domain/improvements/entries/imp-304.ts` — `pedigree-domain` — Developer Console Props Builder.

- `src/domain/improvements/entries/imp-305.ts` — `pedigree-domain` — Screens Reach the Store Only Through the Facades.

- `src/domain/improvements/entries/imp-306.ts` — `pedigree-domain` — The Last App Config Compat Shim Is Gone.

- `src/domain/improvements/entries/imp-307.ts` — `pedigree-domain` — Import and Export Formats Are Separate Modules.

- `src/domain/improvements/entries/imp-308.ts` — `pedigree-domain` — The Two Static Audits Are Preflight Steps, Not Pasted Text.

- `src/domain/improvements/entries/imp-309.ts` — `pedigree-domain` — The Module Unit Has Its Own Page.
- `src/domain/improvements/entries/imp-433.ts` — `pedigree-domain` — The last registry part is deleted, not just shrunk.
- `src/domain/improvements/prose/imp-433.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-433.
- `src/domain/models/clientRecords.ts` — `pedigree-domain` — Client, waitlist and reservation records with their normalisers, re-exported from models.ts.
- `src/domain/reportGenerators/reportTypes.ts` — `pedigree-domain` — The report, column and row shapes the generators and serialisers share.
- `src/domain/reportGenerators/exportFormats.ts` — `pedigree-domain` — CSV and printable-HTML report serialisers.
- `src/domain/syncAndExports/thermalCageCard.ts` — `pedigree-domain` — The thermal cage card and PDF-ready snapshot builders, re-exported from syncAndExports.ts.
- `src/domain/improvements/entries/imp-435.ts` — `pedigree-domain` — Refactor slice recorded as IMP-435.
- `src/domain/improvements/prose/imp-435.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-435.
- `src/domain/improvements/entries/imp-436.ts` — `pedigree-domain` — Refactor slice recorded as IMP-436.
- `src/domain/improvements/prose/imp-436.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-436.
- `src/domain/improvements/entries/imp-437.ts` — `pedigree-domain` — Refactor slice recorded as IMP-437.
- `src/domain/improvements/prose/imp-437.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-437.
- `src/domain/improvements/entries/imp-438.ts` — `pedigree-domain` — Refactor slice recorded as IMP-438.
- `src/domain/improvements/prose/imp-438.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-438.
- `src/domain/improvements/entries/imp-439.ts` — `pedigree-domain` — Coverage-gate repair recorded as IMP-439.
- `src/domain/improvements/prose/imp-439.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-439.
- `src/domain/improvements/entries/imp-440.ts` — `pedigree-domain` — Mobile touch ergonomics recorded as IMP-440.
- `src/domain/improvements/prose/imp-440.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-440.
- `src/domain/improvements/entries/imp-442.ts` — `pedigree-domain` — Preflight Coverage Fails When A Track, Report Or Gate Loses Its Owner (IMP-442).
- `src/domain/improvements/entries/imp-447.ts` — `pedigree-domain` — Rule Files That Can Be Followed Literally, And Text That Is Data (IMP-447).
- `src/domain/improvements/prose/imp-447.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-447.
- `src/domain/improvements/prose/imp-446.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-446.
- `src/domain/improvements/entries/imp-448.ts` — `pedigree-domain` — The Reflow Sweep Finishes All 24 Measurements, And Its Font Crash Is Named (IMP-448).
- `src/domain/improvements/prose/imp-448.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-448.
- `src/domain/workspaceBackupParsing.ts` — `pedigree-domain` — One JSON-backup reader per entity family (header/envelope, settings, species, animals, herd records, operations, client registers); `syncAndExports.ts` keeps the entry point.
- `src/domain/improvements/entries/imp-475.ts` — `pedigree-domain` — One Backup Reader Per Entity Family (IMP-475).
- `src/domain/improvements/prose/imp-475.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-475.
- `src/domain/improvements/entries/imp-483.ts` — `pedigree-domain` — One Collection Action Family Per Hook (IMP-483).
- `src/domain/improvements/prose/imp-483.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-483.
- `src/domain/improvements/entries/imp-486.ts` — `pedigree-domain` — The Add Chore Form Stands On Its Own (IMP-486).
- `src/domain/improvements/prose/imp-486.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-486.
- `src/domain/improvements/entries/imp-488.ts` — `pedigree-domain` — The Breeding Checkoff Stands On Its Own (IMP-488).
- `src/domain/improvements/prose/imp-488.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-488.
- `src/domain/improvements/entries/imp-489.ts` — `pedigree-domain` — The Hooks Floor Holds, And Four Untested Screens Speak For Themselves (IMP-489).
- `src/domain/improvements/prose/imp-489.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-489.
- `src/domain/improvements/entries/imp-490.ts` — `pedigree-domain` — The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested (IMP-490).
- `src/domain/improvements/prose/imp-490.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-490.
- `src/domain/improvements/entries/imp-453.ts` — `pedigree-domain` — The Binder Is Built One Page At A Time (IMP-453).
- `src/domain/improvements/prose/imp-453.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-453.
- `src/domain/improvements/prose/imp-442.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-442.
- `src/domain/improvements/entries/imp-444.ts` — `pedigree-domain` — The Drive and OneDrive Transports and the PKCE Hand-Off Are Checked (IMP-444).
- `src/domain/improvements/prose/imp-444.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-444.
- `src/domain/improvements/entries/imp-449.ts` — `pedigree-domain` — The Herd Registry Takes One Store Door (IMP-449).
- `src/domain/improvements/prose/imp-449.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-449.
- `src/domain/improvements/entries/imp-446.ts` — `pedigree-domain` — Landscape safe-area gutters, tap targets and keyboard-over-sheet follow-ups from IMP-440, recorded as IMP-446.
- `src/domain/improvements/prose/imp-484.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-484.
- `src/domain/improvements/prose/imp-485.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-485.
- `src/domain/improvements/entries/imp-484.ts` — `pedigree-domain` — The print-stage sanitiser fixed point, whitespace-tolerant tag regexes, single-pass entity decode and shared URL-scheme predicate, recorded as IMP-484.
- `src/domain/improvements/entries/imp-485.ts` — `pedigree-domain` — The CSPRNG token helper that replaced `Math.random` in tab, session and outbox identifiers, recorded as IMP-485.
- `src/domain/improvements/prose/imp-456.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-456.
- `src/domain/improvements/entries/imp-456.ts` — `pedigree-domain` — The eleven single-reference exports removed by the 2026-12-02 spaghetti audit, recorded as IMP-456.
- `src/domain/improvements/prose/imp-457.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-457.
- `src/domain/improvements/entries/imp-457.ts` — `pedigree-domain` — The four components moved onto the `@app/ports/cloudAppFolderSync` port, recorded as IMP-457.
- `src/domain/improvements/prose/imp-458.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-458.
- `src/domain/improvements/entries/imp-458.ts` — `pedigree-domain` — The sync slice callback list collapsed into one memoised handlers object, recorded as IMP-458.
- `src/domain/improvements/entries/imp-451.ts` — `pedigree-domain` — The Idea Store Keeps Its IndexedDB Copy, OPFS Mirror And Native Bridge (IMP-451).
- `src/domain/improvements/prose/imp-451.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-451.
- `src/domain/improvements/entries/imp-455.ts` — `pedigree-domain` — Coverage-timing rule change recorded as IMP-455.
- `src/domain/improvements/prose/imp-455.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-455.
- `src/domain/improvements/entries/imp-454.ts` — `pedigree-domain` — A brand-new workspace starts empty: the setup-state classifier and the end of automatic sample seeding (IMP-454).
- `src/domain/improvements/prose/imp-454.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-454.
- `src/domain/improvements/entries/imp-469.ts` — `pedigree-domain` — Getting Started, one-click sample add/remove and the per-import sample purge (IMP-469).
- `src/domain/improvements/prose/imp-469.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-469.





- `src/domain/improvements/entries/imp-470.ts` — `pedigree-domain` — Rule Cost Back In Budget, Every Route Figure Measured, Roo On The Current Format (IMP-469).
- `src/domain/improvements/prose/imp-470.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for IMP-469.
- `src/domain/improvements/entries/imp-459.ts` — `pedigree-domain` — One frozen-part improvement entry, its prose and its claim are registered together.
- `src/domain/improvements/entries/imp-460.ts` — `pedigree-domain` — One frozen-part improvement entry, its prose and its claim are registered together.
- `src/domain/improvements/prose/imp-459.ts` — `pedigree-domain` — Lazily loaded prose for one frozen-part improvement entry.
- `src/domain/improvements/prose/imp-460.ts` — `pedigree-domain` — Lazily loaded prose for one frozen-part improvement entry.
- `src/domain/improvements/entries/imp-465.ts` — `pedigree-domain` — IMP-465: a new field must be classified before it multiplies.

- `src/domain/improvements/prose/imp-465.ts` — `pedigree-domain` — Lazily loaded prose for IMP-465: why the guard is structural rather than another diet.

- `src/domain/improvements/registryBudget.ts` — `pedigree-domain` — Field policy plus recorded byte budget for `ImprovementEntry`, enforced by `verify:improvements` so a new field or fatter entry is a measured decision.

- `src/domain/improvements/entries/imp-466.ts` — `pedigree-domain` — IMP-466: every invariant explanation lives in the lazy rationale map, and the budget forbids inline ones.

- `src/domain/improvements/prose/imp-466.ts` — `pedigree-domain` — Lazily loaded prose for IMP-466: the evacuation, the pruned keys and the ratchet that keeps them out.

- `src/domain/improvements/prose/imp-461.ts` — `pedigree-domain` — The written explanation for IMP-461, kept out of the boot payload.
- `src/domain/improvements/prose/imp-462.ts` — `pedigree-domain` — The written explanation for IMP-462, kept out of the boot payload.
- `src/domain/improvements/prose/imp-481.ts` — `pedigree-domain` — The written explanation for IMP-481, kept out of the boot payload.
- `src/domain/improvements/prose/imp-482.ts` — `pedigree-domain` — The written explanation for IMP-482, kept out of the boot payload.
- `src/domain/improvements/entries/imp-461.ts` — `pedigree-domain` — The sixteen copies of the track-transaction / untrack-on-every-arm / settle dance in the local sync channel are now one runner that every call site uses.
- `src/domain/improvements/entries/imp-462.ts` — `pedigree-domain` — The seven-field envelope every outbox write handed to the diff function is now built by one helper, so a new write path cannot forget the device, counter, ti...
- `src/domain/improvements/entries/imp-481.ts` — `pedigree-domain` — The last four slices of the error-logging clean-up. A failed save, an unreadable import entry, a sync checkpoint that could not be read and a bridge or remin...
- `src/domain/improvements/entries/imp-482.ts` — `pedigree-domain` — The Module Hider is now a contract every module has to satisfy: a hidden module leaves the bundle, the crawl surface and the install manifest, and a module a...

- `src/domain/improvements/prose/imp-467.ts` — `pedigree-domain` — The written explanation for IMP-467, kept out of the boot payload.
- `src/domain/improvements/entries/imp-476.ts` — `pedigree-domain` — IMP-476: the import/export hub's encrypted exports, delta guards and folder sync, plus the store's paused-write reporter and heap monitor.
- `src/domain/improvements/prose/imp-476.ts` — `pedigree-domain` — Lazily loaded prose for IMP-476: which hub controls and store guards were dark, and the port-level traps a rewrite has to know about.
- `src/domain/improvements/entries/imp-467.ts` — `pedigree-domain` — The ledger is greppable and about half its former length: every entry carries its id, legacy blocks keep the decision not the checklist, and the stale milest...

- `src/domain/improvements/prose/imp-468.ts` — `pedigree-domain` — The written explanation for IMP-468, kept out of the boot payload.
- `src/domain/improvements/entries/imp-468.ts` — `pedigree-domain` — The fold-in advice now looks at the day the log actually ends on, counts the paths the invariants pin as well as the files the entry lists, and knows where c...


## 2. `src/features/` File-by-File Inventory (20 Non-Test Files — All `extractable-feature`)

- `src/features/index.ts` — `extractable-feature` — Features layer barrel export.
- `src/features/featureModule.interface.ts` — `extractable-feature` — Reusable feature module lifecycle contract (`IFeatureModule`).
- `src/features/backup-vault/index.ts` — `extractable-feature` — Backup vault feature barrel.
- `src/features/backup-vault/portableVault.ts` — `extractable-feature` — SHA-256 verified portable vault export/restore.
- `src/features/csv-exporter/index.ts` — `extractable-feature` — CSV exporter feature barrel.
- `src/features/csv-exporter/csvExporter.ts` — `extractable-feature` — RFC-4180 CSV serializer with formula escaping.
- `src/features/csv-exporter/types.ts` — `extractable-feature` — Generic CSV exporter schema contracts.
- `src/features/csv-importer/index.ts` — `extractable-feature` — CSV importer feature barrel.
- `src/features/csv-importer/csvImporter.ts` — `extractable-feature` — Schema-driven tabular import orchestrator.
- `src/features/csv-importer/csvParser.ts` — `extractable-feature` — Delimited text parser and value normalizers.
- `src/features/csv-importer/types.ts` — `extractable-feature` — Generic CSV importer schema contracts.
- `src/features/document-export/index.ts` — `extractable-feature` — Document export feature barrel.
- `src/features/document-export/htmlPrintPackage.ts` — `extractable-feature` — Printable HTML document packager and platform bridge dispatcher.
- `src/features/reminders/index.ts` — `extractable-feature` — On-device reminders feature barrel (IMP-170).
- `src/features/reminders/reminderSchedule.ts` — `extractable-feature` — Pure reminder schedule builder over dated tasks and milestone offsets: lead reminders, watermark dedupe, snooze deferral, grace/horizon windows and deterministic ordering (IMP-170).
- `src/features/document-export/printStagePresenters.ts` — `extractable-feature` — Pure print-stage presenters lifted out of `PrintPreviewModal`: zoom clamping, `#barn-print-stage` CSS scoping, `@page`/orientation detection, executable-markup stripping and abort detection (IMP-168).
- `src/features/ics-calendar/index.ts` — `extractable-feature` — iCalendar feature barrel.
- `src/features/ics-calendar/icsBuilder.ts` — `extractable-feature` — RFC 5545 `.ics` calendar generator.
- `src/features/ocr-parser/index.ts` — `extractable-feature` — OCR parser feature barrel.
- `src/features/ocr-parser/ocrTextPipeline.ts` — `extractable-feature` — 2D word-box line grouping and schema-driven field extractor.

---

## 3. `src/app/` File-by-File Inventory (35 Non-Test Files — All `pedigree-domain`)

- `src/app/index.ts` — `pedigree-domain` — Application layer barrel export.
- `src/app/appConfig.interface.ts` — `pedigree-domain` — Re-exports the sterilized `IAppConfiguration` contract from `@engine/primitives/appConfig`, keeps `AppRuntimeServices`, and adds the `IPedigreeAppConfiguration` domain fields.
- `src/app/moduleHiderIds.ts` — `pedigree-domain` — Dependency-free leaf: framework/content module ids, the `MODULE_STATUS` hide switch, `HIDDEN_MODULE_IDS` for the build plugin, the ownership map and the shared visibility rule.
- `src/app/moduleSharedCode.ts` — `pedigree-domain` — `MODULE_SHARED_CODE`: the route-less modules whose code is genuinely shared with a staying screen, with the staying importers that keep it. Read only by `verify:module-hidability`, so its prose stays out of the boot graph.
- `src/app/ModuleHider.ts` — `pedigree-domain` — The Module Hider: framework and content module registrations (`status: 'active'`) plus this app's metadata, species and terminology configuration; exports `AppModuleId`, the two id lists the Admin chart is keyed by, `isAppRouteEnabled` and `PEDIGREE_APP_CONFIG` (the two-sided hiding contract itself lives in `adminModuleReference.ts`, off the boot chunk).
- `src/app/adminModuleReference.ts` — `pedigree-domain` — Human copy for the Admin module chart: per-module summary, hide effect, evidence class and driving suite, plus the chart/summary builders the Admin screen renders. Keyed by `AppModuleId` so registry drift is a typecheck failure.
- `src/app/animalProfileSchema.ts` — `pedigree-domain` — Domain animal profile schema normalization and JSON serialization.
- `src/app/animalCsvConfig.ts` — `pedigree-domain` — Pedigree animal CSV import/export schemas.
- `src/app/pedigreeAppWiring.ts` — `pedigree-domain` — Sole composition layer connecting `@engine/*` primitives/storage/bridges and `@features/*` to The Free Pedigree Project domain workflows.
- `src/app/PlatformBridgeContext.tsx` — `pedigree-domain` — React Context provider and `usePlatformBridge()` hook for `IPlatformBridge` dependency injection across UI components.
- `src/app/pedigreePdfActions.ts` — `pedigree-domain` — Domain PDF certificate export actions binding `src/domain/pdfExporter.ts` to content-agnostic `src/utils/webPdfActions.ts`.
- `src/app/pedigreeCalendarClient.ts` — `pedigree-domain` — Domain Google Calendar push wrapper binding `WorkspaceTask`/`CalendarSyncSettings` to content-agnostic `src/utils/googleCalendarClient.ts`.
- `src/app/ports/installPrompt.tsx` — `pedigree-domain` — Install/offline capability port: owns the `src/storage/storageProtection` import so `PWAInstallButton`/`OfflineIndicator` render from an injected `InstallPromptPort` (IMP-145).
- `src/app/ports/ideasBacklog.tsx` — `pedigree-domain` — Offline captured-ideas capability port: owns the `src/storage/capturedIdeasStore` import so `SuggestionsBacklogScreen` loads, saves, removes and clears ideas through an injected `IdeasBacklogPort` (IMP-147).
- `src/app/ports/diagnostics.ts` — `pedigree-domain` — Crash/diagnostics capability port: owns the `crashLogger`, `backgroundFreezeCoordinator` and `offThreadWorkerClient` imports so `CrashErrorBoundary`, `DevelopmentErrorBoundary` and `AsyncErrorToastHost` log, summarise and dismiss through `getDiagnosticsPort()` (IMP-151).
- `src/app/ports/imageOptimizer.ts` — `pedigree-domain` — Image-optimization capability port: owns the `webImageOptimizer` import so the animal editor, photo gallery, importer panel, print preview and three screens call `getImageOptimizerPort()` instead of compressing through a storage module (IMP-154).
- `src/app/ports/storageProtection.ts` — `pedigree-domain` — Persistent-storage, connectivity and PWA install capability port; owns the `src/storage/storageProtection` edge for the settings, calendar, health, cloud-folder, crash and diagnostics surfaces (IMP-156).
- `src/app/ports/localSyncChannels.ts` — `pedigree-domain` — Cross-tab/local sync channel capability port for the scheduler, species dashboard, backup vault and hub screens (IMP-156).
- `src/app/ports/offThreadWorkerClient.ts` — `pedigree-domain` — Off-main-thread worker capability port for the developer console, import hub and external importer (IMP-156).
- `src/app/ports/opfsStorage.ts` — `pedigree-domain` — OPFS archive/vault storage capability port for the developer console, import hub and backup vault (IMP-156).
- `src/app/ports/cloudAppFolderSync.ts` — `pedigree-domain` — Pass-through port exposing the cloud app-folder sync capability to the app layer (IMP-457).
- `src/app/ports/deviceCapabilityDetector.ts` — `pedigree-domain` — Device capability detection capability port for the developer console, import hub and diagnostics panel (IMP-156).
- `src/app/ports/backgroundFreezeCoordinator.ts` — `pedigree-domain` — Background job freeze/resume capability port for the developer console and import hub (IMP-156).
- `src/app/ports/pwaUpdateManager.ts` — `pedigree-domain` — PWA update lifecycle capability port for the developer console (IMP-156).
- `src/app/ports/storageProbes.ts` — `pedigree-domain` — Storage probe/quota measurement capability port for the developer console (IMP-156).
- `src/app/ports/photoHydration.ts` — `pedigree-domain` — Photo blob hydration and data-url normalisation capability port for the photo gallery and import hub (IMP-156).
- `src/app/ports/weatherForecast.ts` — `pedigree-domain` — Weather forecast lookup capability port for the breeding calendar (IMP-156).
- `src/app/ports/vetDocsFolder.ts` — `pedigree-domain` — Veterinary document folder capability port for the health reference panel (IMP-156).
- `src/app/ports/feedTagOcr.ts` — `pedigree-domain` — Feed-tag OCR capability port for the feed ledger (IMP-156).
- `src/app/ports/pedigreeOcrScanner.ts` — `pedigree-domain` — Pedigree OCR scanning capability port for the pedigree scanner panel (IMP-156).
- `src/app/ports/passphraseCrypto.ts` — `pedigree-domain` — Backup passphrase encryption capability port for the import hub (IMP-156).
- `src/app/ports/p2pLanChannel.ts` — `pedigree-domain` — Peer-to-peer LAN channel capability port for the barn scheduler Gantt (IMP-156).
- `src/app/ports/incomingFile.tsx` — `pedigree-domain` — Incoming-file capability port: subscribes to the bridge's `OPEN_EXTERNAL_FILE` channel and decodes the shell payload, injectable with a provider (IMP-175).
- `src/app/ports/reminders.tsx` — `pedigree-domain` — Reminders capability port: composes the `@features/reminders` schedule with `src/storage/reminderScheduler` delivery, injectable with a provider (IMP-173).
- `src/app/ports/webSqliteMaintenance.ts` — `pedigree-domain` — Web SQLite cache-purge capability port for the crash boundary (IMP-156).

---

## 4. `src/storage/` File-by-File Inventory (32 Non-Test Files — Phase 3 Storage Alignment)

All legacy browser/worker storage modules are classified `pedigree-domain` in Phases 1–3 (`storageProbes`, `opfsTempStream`, `passphraseCrypto`, `backgroundFreezeCoordinator`, `p2pLanChannel`, `photoHydration`, `localSyncChannels`, `storageProtection`, `cloudAppFolderSync`, and `weatherForecast` delegate engine primitives to `@engine/storage/*` & `@engine/primitives/*`):
- `src/storage/archiveAndImport.worker.ts` — `pedigree-domain` — Off-thread `.ZIP` backup and external archive import Web Worker.
- `src/storage/reminderScheduler.ts` — `pedigree-domain` — Persisted reminder opt-in, snoozes, delivered-key watermark and service-worker notification delivery (IMP-173).
- `src/storage/backgroundFreezeCoordinator.ts` — `pedigree-domain` — Page lifecycle freeze/resume flush coordinator facade over `@engine/storage/lifecycleCoordinator`.
- `src/storage/ocrEngineAssets.ts` — `pedigree-domain` — The single `OCR_ENGINE_PATHS` object both tesseract `createWorker` call sites spread, so the engine resolves from the app origin instead of a CDN (IMP-387).
- `src/storage/capturedIdeasStore.ts` — `pedigree-domain` — Local storage store for captured user ideas.
- `src/storage/cloudAppFolderSync.ts` — `pedigree-domain` — File System Access API / OAuth cloud folder sync driver.
- `src/storage/crashLogger.ts` — `pedigree-domain` — Boot crash loop guard and diagnostic ring buffer.
- `src/storage/deviceCapabilityDetector.ts` — `pedigree-domain` — Browser hardware signal probe and capability hook.
- `src/storage/feedTagOcr.ts` — `pedigree-domain` — Feed tag image OCR runner.
- `src/storage/localSyncChannels.ts` — `pedigree-domain` — Cross-tab mutex/commit bus facade over `@engine/storage/crossTabSync` and directory handle store.
- `src/storage/offThreadWorkerClient.ts` — `pedigree-domain` — Main-thread Web Worker RPC client with fallback.
- `src/storage/opfsStorage.ts` — `pedigree-domain` — OPFS `/tmp`, `/backups`, `/archives` vault manager and IDB rescue dumps.
- `src/storage/opfsTempStream.ts` — `pedigree-domain` — Streaming OPFS temporary export writer facade over `@engine/storage/opfsStream`.
- `src/storage/p2pLanChannel.ts` — `pedigree-domain` — WebRTC DataChannel peer sync facade over `@engine/storage/lanWebRtcTransport`.
- `src/storage/passphraseCrypto.ts` — `pedigree-domain` — WebCrypto PBKDF2 + AES-256-GCM passphrase encryption facade over `@engine/primitives/crypto`.
- `src/storage/pedigreeOcrScanner.ts` — `pedigree-domain` — Browser `TextDetector` / Tesseract OCR pipeline for pedigree cards.
- `src/storage/photoHydration.ts` — `pedigree-domain` — Bounded LRU photo data URL cache (`@engine/primitives/boundedCache`) and lazy hydration helpers.
- `src/storage/pwaUpdateManager.ts` — `pedigree-domain` — Service Worker registration and update prompt controller.
- `src/storage/sqliteIdbPersistence.ts` — `pedigree-domain` — IndexedDB persistence, quota recovery, and browser cache purge helpers for `WebSqliteAdapter`.
- `src/storage/sqliteRowMappers.ts` — `pedigree-domain` — SQLite row-to-domain mappers (`mapSettingsRow`, `mapSqliteAnimalRow`, `mapCageRow`, …) that rebuild barn models from query rows for `WebSqliteAdapter`.
- `src/storage/sqliteMutationHelpers.ts` — `pedigree-domain` — Transaction envelope plus generic batch-write and multi-row delete helpers (`runSqliteTransaction`, `writeRowsInTransaction`, `deleteRowsForIds`) shared by every `WebSqliteAdapter` write path.
- `src/storage/sqliteRowWriters.ts` — `pedigree-domain` — SQLite row upsert/delete writers (`upsertSettingsRow`, `upsertAnimalRow`, …) that bind barn models to statements inside `WebSqliteAdapter` transactions.
- `src/storage/sqliteSnapshotReaders.ts` — `pedigree-domain` — Snapshot row readers (`readSnapshotFromDatabase`, `queryObjectsFromDb`, `mapAnimalRow`) that rebuild every barn table into a `WorkspaceSnapshot` for `WebSqliteAdapter`.
- `src/storage/sqliteSchema.ts` — `pedigree-domain` — Canonical SQLite schema DDL (`PEDIGREE_SQLITE_SCHEMA`) shared across SQLite adapters.
- `src/storage/storageAdapter.ts` — `pedigree-domain` — Alpha 2 `StorageAdapter` contract.
- `src/storage/sampleSeedSnapshot.ts` — `pedigree-domain` — The one lazy door to the sample-herd builder for storage callers (IMP-469).
- `src/storage/storageProbes.ts` — `pedigree-domain` — Browser storage quota and probe facade over `@engine/storage/browserProbes`.
- `src/storage/storageProtection.ts` — `pedigree-domain` — Persistent storage request and eviction guardrails (decoupled via `configureStorageProtectionBridge` and `@engine/storage/browserProbes`).
- `src/storage/vetDocsFolder.ts` — `pedigree-domain` — Local vet document attachment folder storage.
- `src/storage/weatherForecast.ts` — `pedigree-domain` — Local weather advisory cache.
- `src/storage/webImageOptimizer.ts` — `pedigree-domain` — Offscreen/Canvas WebP/JPEG image compressor.
- `src/storage/webSqliteAdapter.ts` — `pedigree-domain` — Alpha 2 SQLite WASM + IndexedDB barn database engine with optional `IStorageAdapter` backing store seam for iOS `WKWebView`.

---

## 5. `src/utils/` File-by-File Inventory (12 Non-Test Files — All `extractable-ui-util`)

### 5.1 Reusable UI & Runtime Utilities (`extractable-ui-util` — 12 files)
- `src/utils/canvasUtils.ts` — `extractable-ui-util` — Pure browser `<canvas>` / `OffscreenCanvas` GPU memory release and safe pixel-area clamping helpers.
- `src/utils/comboboxNav.ts` — `extractable-ui-util` — Pure keyboard navigation state helper for accessible comboboxes.
- `src/utils/es2018Shims.ts` — `extractable-ui-util` — Minimal ES2018 browser compatibility shims (`globalThis`, `allSettled`, `fromEntries`, `flat`/`flatMap`, `Blob` readers).
- `src/utils/googleCalendarClient.ts` — `extractable-ui-util` — Content-agnostic Google Calendar REST transport with `CalendarTaskRecord` and `CalendarEventPayloadBuilder` DI.
- `src/utils/lazyRoute.tsx` — `extractable-ui-util` — Content-agnostic code-splitting `lazyNamedRoute`, `RouteLoadingFallback`, and `RouteErrorBoundary` using `--ui-*` tokens and `configureLazyRouteDefaults`.
- `src/utils/useAccessibleDialog.ts` — `extractable-ui-util` — Accessible modal focus trap and Escape-key hook.
- `src/utils/useAsyncSubmitLock.ts` — `extractable-ui-util` — Re-entrancy guard hook for async form submissions.
- `src/utils/useSpeciesReset.ts` — `extractable-ui-util` — Species-switch reset trigger hook: runs the caller's field-reset callback once per change, read through a ref so no dependency suppression is needed.
- `src/utils/useVirtualWindow.ts` — `extractable-ui-util` — ES2018 scroll window virtualizer hook for large lists and tables.
- `src/utils/perfTiming.ts` — `extractable-ui-util` — Bounded labelled timing recorder for long operations.
- `src/utils/webFileActions.ts` — `extractable-ui-util` — Bridge-agnostic browser/native binary download and share helpers configured via `configureWebFileBridge`.
- `src/utils/webPdfActions.ts` — `extractable-ui-util` — Content-agnostic offscreen-canvas raster-to-JPEG encoder and generic `buildAndDownloadPdfDocument` helper.

---

## 6. UI, State Store & Native Shell Boundaries (Reference Summary)
- **UI Components (`src/components/*`):** Domain screens, editors, and modals remaining in the application layer.
- **State Store (`src/hooks/useWorkspaceStore.ts`):** Pedigree Zustand store orchestrating domain state and Alpha 3 app wiring.
- **Native Packaging Shells:** `src/native/pedigreeBridge.ts`, `android-wrapper/*` (AndroidX WebView wrapper, `minSdk = 26`, Gradle-parameterized), `ios-wrapper/*` (`WKWebView` native SQLite storage bridge contract preventing 7-day WebKit eviction).

---

## 7. Browser Storage Touchpoints Inventory (Native SQLite Bridge Routing Guide)

Guide for routing persistence through `@engine/bridge/*` and `@engine/storage/nativeBridgeStorageAdapter.ts` to native SQLite in Apple `WKWebView` (preventing 7-day WebKit eviction) and desktop containers:

### 7.1 `localStorage` Touchpoints (Key-Value Browser State)
- `src/hooks/useWorkspaceStore.ts`: `pedigree.lastBackupMeta.v1` (backup timestamp and format metadata) & `pedigree.backupReminderSnoozedUntil.v1` (snoozed reminder expiry).

### 7.2 `sessionStorage` Touchpoints (Tab/Process Lifecycle State)

### 7.3 `IndexedDB` Touchpoints (Browser Relational & Blob Persistence)

### 7.4 `OPFS` (Origin Private File System) Touchpoints

### 7.5 `SQLite WASM` (`sql.js`) Touchpoints
- Native Routing Strategy: Under native Apple `WKWebView` or desktop shells, `NativeBridgeStorageAdapter` intercepts `IStorageAdapter` calls and delegates directly to host native SQLite via `window.webkit.messageHandlers.pedigreeStorage` or desktop IPC, completely bypassing browser WebKit storage eviction.


---

## 8. Delta since 2026-11-24 (appended 2026-11-28)

The file-by-file lists above are the original audit. Modules added or split since then are classified
here so the inventory keeps matching the tree without rewriting the sections above.

### 8.1 `src/engine/` additions (all `extractable-engine`)

- `binaryEncoding.ts` — the encoding helpers moved down from `src/domain/`; the domain shim was
  retired in IMP-142 once every caller imported `@engine/binaryEncoding` directly.
- `primitives/boundedCache.ts`, `primitives/deviceCapabilityProfile.ts` — bounded LRU and hardware-tier
  policy lifted out of `src/storage/`.
- `storage/browserStorageAdapters.ts` — memory and IndexedDB adapters.
- `storage/sqliteWasmStorageAdapter.ts`, `storage/resilientStorageAdapter.ts` — `sql.js` execution and
  the retry/fallback wrapper.
- `storage/opfsStream.ts`, `storage/crossTabSync.ts`, `storage/lifecycleCoordinator.ts`,
  `storage/lanWebRtcTransport.ts`, `storage/browserProbes.ts` — OPFS streaming, cross-tab commit bus,
  background-freeze lifecycle, WebRTC transport and storage probes.
- `bridge/desktopBridgeAdapter.ts` — Electron/Tauri runtime sniffer and delegate.

### 8.2 `src/storage/` split (`pedigree-domain`, browser implementation)

`webSqliteAdapter.ts` now delegates to six modules that carry no UI concerns of their own:
`sqliteSchema.ts` (canonical DDL, shared with the native wrappers), `sqliteIdbPersistence.ts`
(persistence, quota recovery, cache cleanup), `sqliteRowMappers.ts` (row → domain),
`sqliteSnapshotReaders.ts` (SELECTs + snapshot assembly), `sqliteRowWriters.ts` (domain → row) and
`sqliteMutationHelpers.ts` (transaction envelope, batch write, multi-row delete). `backgroundFreezeCoordinator.ts`, `opfsTempStream.ts`,
`p2pLanChannel.ts`, `passphraseCrypto.ts` and `storageProbes.ts` are thin domain-wired facades over
`@engine/*`; they stay `pedigree-domain` because they configure app-specific keys and policies.

### 8.3 `src/hooks/workspaceStore/` (new folder, `pedigree-domain`)

Forty-nine modules split out of `useWorkspaceStore.ts`, which closes the series at 1,790 lines
(IMP-332): two pure policy modules (`photoCacheBudget`, `backupReminder`), the restore orchestrator,
rev-keyed species selectors, the typed facades and React-free ports, three context slices
(`syncConflictSlice`, `vaultSlice`, `syncStateSlice`), the `storeNoticeActions` factories behind the
frozen return literal, and thirty-six sub-hooks — the twenty-two from the first pass (`useAnimalsCrud`,
`usePhotoMutations`, `useBreeding`, `useSpeciesProfileActions`, `useReservationSale`, `useAlertDismissals`,
`useCloudSyncActions`, `useOpfsVaultActions`, `useRollingBackupActions`, `useOpfsArchiveOffload`,
`useSyncConflictResolution`, `useSyncConflictDismissal`, `usePhotoCache`, `useBackupReminderActions`,
`useCareLogActions`, `useSpeciesOrdering`, `useSettingsActions`, `useSpeciesProfileWrites`,
`useSpeciesBackupAndMigration`, `useEntityAdapters`, `useBreedingAndTasks`) plus fourteen added since
(`useShowAndFeedActions`, `useDiagnosticsMaintenance`, `useSpeciesSelection`, `useBackupExports`,
`usePedigreeLookup`, `useCollectionActions`, `useBackupFileTransfers`, `useStorageStatus`,
`useStartupHydration`, `useSnapshotReload`, `useIdleMaintenance`, `useWorkspaceShellEffects`,
`useSyncActions`).
See `src/hooks/workspaceStore/README.md` for the map, the boundary (state, ports, wiring and the
200-key return stay in the store) and the contract rules.

### 8.4 `src/domain/` additions (`pedigree-domain`)

- `improvements/` — the registry split into `registry-part-01…05.ts`, shared `types.ts` and
  `rationales.ts`; `improvementRegistry.ts` remains the public surface.
- `ledgerContract.ts` — the append-only ledger header and entry shape used by both verifiers.
- `syncRetention.ts` — 120-day window plus 20k hard cap for the sync outbox.
- `syncConflictExpiry.ts` — resolved conflicts expire; unresolved ones never do.
- `moduleCatalog.ts` — classification rules behind `MODULES.md`.

### 8.5 Tooling (`ci-tooling`, outside the runtime layers)

`scripts/verify-chunk-graph.ts` (`verify:chunks`), `scripts/verify-contract-changelog.ts`
(`verify:contract`), `scripts/verify-site-identity.ts` + `scripts/siteIdentity.ts`, and
`scripts/regen-ledgers.ts` (`regen:ledgers`). The gate map is `scripts/README.md`.

### 8.6 Documentation added

`docs/README.md` (index), `docs/contracts/store-contract.md`, `docs/decisions/0001-destructive-restore.md`,
and the layer READMEs in `src/engine/`, `src/features/`, `src/storage/`, `src/hooks/workspaceStore/`,
`src/domain/improvements/` and `scripts/`.

### 8.7 Extraction-readiness closure (IMP-156, IMP-159)

- `src/app/ports/` grew from 4 to 20 capability ports; every remaining component→storage runtime
  import moved behind one of them and `scripts/ui-storage-coupling-budget.json` is now `[]`.
- Three UI tests moved out of the framework layer to sit with the components they exercise:
  `printPreviewFileActions.test.ts`, `printPreviewHelpers.test.ts` and `parentPickerAndMemory.test.ts`
  now live in `src/components/__tests__/`.
- `scripts/rehearse-engine-extraction.ts` (`verify:extraction`) now also fails when any file in
  `src/engine`, `src/features` or `src/utils` — tests included — imports from `src/domain`,
  `src/app`, `src/storage`, `src/hooks` or `src/components`: the reach-back `tsc` cannot see, because
  it skips `__tests__`.
