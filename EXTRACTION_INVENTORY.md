# Extraction Inventory: Framework vs. Domain Modularity

**Date:** 2026-11-24 (delta appended 2026-11-28)  
**Target Architecture:** Alpha 3 Three-Layer Modularity (`@engine/*`, `@features/*`, `@app/*`) — baseline lock  
**Status:** 100% non-test file classification across `src/domain/`, `src/features/`, `src/app/`, `src/storage/`, and `src/utils/`; boot-entry lock verified; zero domain terms in shared/reusable modules; zero component→storage runtime edges; `src/engine`, `src/features` and `src/utils` name no domain/app/storage/hooks/components code in sources or tests, so they are extraction-ready. Standalone `engine` (`/engine`) package creation itself is an owner scope decision (ROADMAP §2 places it out of scope for v0.1.0-alpha.3).

---

## 0. Phase 1 Audit & Plan Reconciliation

### 0.1 Temporary Plan Cleanup Note
- Completed temporary root plan files (the hygiene, modularity and module-scaffold plans) were removed after all hygiene, decoupling, wrapper contract, and isolated core verification gates passed.

### 0.2 Boot-Entry Lock Baseline (Read-Only Checksums)
The following startup/entry files are locked during the modularity pass to preserve active boot testing and ES2018 boot stability:
- `src/main.tsx` — SHA-256: `b77239b90e2ab0ca96469ccd8692531d17fddc73267cc9aab3a3638a49a663dc`
- `src/App.tsx` — SHA-256: `4e8ea9976d0857074798d671d3429911a39d22574deb20479f53312cd80cb7e3`
- `index.html` — SHA-256: `eceb9f3f2107e1764725a8b7401287b34728d3a572a5f66963cf1c78624ecc15`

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

## 1. `src/engine/` & `src/domain/` File-by-File Inventory (290 Non-Test Files: 35 in `src/engine/`, 255 in `src/domain/`)

### 1.1 Content-Agnostic Engine Modules (`extractable-engine` — 35 files in `src/engine/`; the two `src/domain/` compatibility shims were retired in IMP-142)
- `src/engine/index.ts` — `extractable-engine` — Top-level modular engine entry barrel exposing strictly domain-free primitives, codecs, bridge, storage, and sync surfaces.
- `src/engine/binaryEncoding.ts` — `extractable-engine` — Pure byte, UTF-8, and base64 encoding/decoding utilities.
- `src/engine/codecs/index.ts` — `extractable-engine` — Pure codecs sub-module barrel (`binaryEncoding`, `qrCodec`, `pdfDocumentExtractor`, `archiveAndCsvUtils`).
- `src/engine/sync/index.ts` — `extractable-engine` — Pure sync and integrity sub-module barrel (`genericSync`, `crypto`).
- `src/engine/primitives/index.ts` — `extractable-engine` — Pure primitives barrel export.
- `src/engine/primitives/boundedCache.ts` — `extractable-engine` — Bounded string LRU cache (`BoundedStringLruCache`) and safe object-URL revocation helper (`revokeBlobUrlSafe`).
- `src/engine/primitives/appConfig.ts` — `extractable-engine` — Sterilized module registry contract (`ModuleCategory`, `ModuleStatus`, `AppModuleRegistration`, `AppMetadataConfig`, `IAppConfiguration`) plus `isModuleEnabled`/`getActiveModules` queries.
- `src/engine/primitives/crypto.ts` — `extractable-engine` — Pure synchronous FNV-1a 64-bit hash, one-shot and streamed SHA-256 hex digests, generic AES-256-GCM/PBKDF2 envelope validation and WebCrypto encryption/decryption, JSON/ZIP extraction, and encrypted ZIP wrapper.
- `src/engine/primitives/jsonStream.ts` — `extractable-engine` — Chunked JSON text serializer (`iterateJsonTextChunks`) that reproduces `JSON.stringify` output one piece at a time so large payloads can be hashed and written without one full copy in memory.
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

### 1.2 Alpha 2 Compatibility Facades in `src/domain/` (`pedigree-domain` — 18 files)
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
- `src/domain/deepLinkRoutes.ts` — `pedigree-domain` — Allowlist and guard for `?route=` deep links, shared by the boot landing branch and the Android `OPEN_ROUTE` handler (IMP-179).
- `src/domain/qrCode.ts` — `pedigree-domain` — Delegates QR matrix/SVG and URL helpers to `@engine/primitives/qrCodec`.
- `src/domain/syncOutbox.ts` — `pedigree-domain` — Delegates outbox ops, LWW comparison, and field diffing to `@engine/primitives/genericSync`.
- `src/domain/syncRetention.ts` — `pedigree-domain` — Pure age-plus-cap retention policy for the sync operation log.
- `src/domain/syncConflictExpiry.ts` — `pedigree-domain` — Pure retention planner for the resolved sync-conflict review log.
- `src/domain/snapshotChecksum.ts` — `pedigree-domain` — Canonical snapshot SHA-256 (payload/order normalised) behind restore checksum verification.
- `src/domain/themePalette.ts` — `pedigree-domain` — Delegates palette math and CSS variable generation to `@engine/primitives/themeColor`.

### 1.3 Pedigree Domain Engines in `src/domain/` (`pedigree-domain` — 237 files)
- `src/domain/alternativeCertificates.ts` — `pedigree-domain` — Alternative pedigree certificate templates and layouts.
- `src/domain/animalConflicts.ts` — `pedigree-domain` — Animal conflict detection and lineage validation rules.
- `src/domain/backupArchive.ts` — `pedigree-domain` — Pedigree backup ZIP builder and parser.
- `src/domain/backupStatus.ts` — `pedigree-domain` — Barn backup freshness evaluation and reminder rules.
- `src/domain/backupVault.ts` — `pedigree-domain` — Pedigree schema v6 vault envelopes, migrations, and retired-herd archive bundles.
- `src/domain/alerts.ts` — `pedigree-domain` — Barn dashboard alerts and overdue breeding/chore checks.
- `src/domain/bench.ts` — `pedigree-domain` — Quick-entry barn bench scoring and batch workflows.
- `src/domain/binder.ts` — `pedigree-domain` — Printable barn binder document assembler.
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
- `src/domain/improvements/rationales.ts` — `pedigree-domain` — Invariant rationale prose keyed by entry/file/ordinal, loaded only for markdown and JSON export.
- `src/domain/improvements/granularity.ts` — `pedigree-domain` — Advisory detection of over-granular logging (same-day volume, same-category file overlap), consumed by `scripts/verify-improvements.ts`; never fails a gate.
- `src/domain/improvements/types.ts` — `pedigree-domain` — Shared registry types (entry, invariant, category, release) so part modules avoid a registry import cycle.
- `src/domain/improvements/registry-part-01.ts` — `pedigree-domain` — Registry entries IMP-001 … IMP-017.
- `src/domain/improvements/registry-part-02.ts` — `pedigree-domain` — Registry entries IMP-018 … IMP-034.
- `src/domain/improvements/registry-part-03.ts` — `pedigree-domain` — Registry entries IMP-035 … IMP-051.
- `src/domain/improvements/registry-part-04.ts` — `pedigree-domain` — Registry entries IMP-052 … IMP-068.
- `src/domain/improvements/registry-part-05.ts` — `pedigree-domain` — Frozen legacy entries IMP-069 … IMP-299; new entries never append here.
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
- `src/domain/improvements/entries/imp-381.ts` — `pedigree-domain` — A claim reserves an id only once it is on main, so an unpushed claim now fails the entry gate.
- `src/domain/improvements/entries/imp-383.ts` — `pedigree-domain` — Landing authority: any agent may commit, push and merge to `main` on its own judgement, with the gates and the live-hosting lock as the guardrails.
- `src/domain/improvements/entries/imp-384.ts` — `pedigree-domain` — The registry data ceiling is derived from the registry source size, so a new ledger entry no longer forces a `dataChunkKiB` re-pin.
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
- `src/domain/improvements/prose/imp-381.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the claim-publication gate, IMP-381.
- `src/domain/improvements/prose/imp-383.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the landing authority, IMP-383.
- `src/domain/improvements/prose/imp-384.ts` — `pedigree-domain` — Lazily loaded prose (summary, user intent, restore playbook) for the derived registry data ceiling, IMP-384.
- `src/domain/improvements/prose/index.ts` — `pedigree-domain` — Generated import list (`IMPROVEMENTS_PROSE`) of the per-id prose modules, dynamic-imported by `loadImprovementsProse()`.
- `src/domain/judgeNotebook.ts` — `pedigree-domain` — Show judge comments and placement notebook engine.
- `src/domain/ledgerContract.ts` — `pedigree-domain` — Append-only ledger header contract and new-entry shape validator shared by `IMPROVEMENTS.md` and `PROMPT_CHANGES.md`.
- `src/domain/mileageTaxLog.ts` — `pedigree-domain` — Agricultural travel mileage and tax deduction calculator.
- `src/domain/milestones.ts` — `pedigree-domain` — Youth 4-H/FFA and breeder milestone trackers.
- `src/domain/models.ts` — `pedigree-domain` — Canonical livestock/pedigree TypeScript domain interfaces.
- `src/domain/moduleCatalog.ts` — `pedigree-domain` — Live workspace module split classifier (`engine-non-content` vs `content-specific`) and framework filename guard.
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

## 3. `src/app/` File-by-File Inventory (33 Non-Test Files — All `pedigree-domain`)

- `src/app/index.ts` — `pedigree-domain` — Application layer barrel export.
- `src/app/appConfig.interface.ts` — `pedigree-domain` — Re-exports the sterilized `IAppConfiguration` contract from `@engine/primitives/appConfig`, keeps `AppRuntimeServices`, and adds the `IPedigreeAppConfiguration` domain fields.
- `src/app/moduleHiderIds.ts` — `pedigree-domain` — Dependency-free leaf: framework/content module ids, the `MODULE_STATUS` hide switch, `HIDDEN_MODULE_IDS` for the build plugin, the ownership map and the shared visibility rule.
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

## 4. `src/storage/` File-by-File Inventory (30 Non-Test Files — Phase 3 Storage Alignment)

All legacy browser/worker storage modules are classified `pedigree-domain` in Phases 1–3 (`storageProbes`, `opfsTempStream`, `passphraseCrypto`, `backgroundFreezeCoordinator`, `p2pLanChannel`, `photoHydration`, `localSyncChannels`, `storageProtection`, `cloudAppFolderSync`, and `weatherForecast` delegate engine primitives to `@engine/storage/*` & `@engine/primitives/*`):
- `src/storage/archiveAndImport.worker.ts` — `pedigree-domain` — Off-thread `.ZIP` backup and external archive import Web Worker.
- `src/storage/reminderScheduler.ts` — `pedigree-domain` — Persisted reminder opt-in, snoozes, delivered-key watermark and service-worker notification delivery (IMP-173).
- `src/storage/backgroundFreezeCoordinator.ts` — `pedigree-domain` — Page lifecycle freeze/resume flush coordinator facade over `@engine/storage/lifecycleCoordinator`.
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
- `src/storage/weatherForecast.ts`: `pedigree.weatherForecast.v1` (cached 7-day weather forecast payload).
- `src/storage/vetDocsFolder.ts`: `pedigree.vetDocsMeta.v1` (vet document attachments manifest & user custom restricted health sources).
- `src/storage/deviceCapabilityDetector.ts`: `pedigree.deviceTierDismissed.v1` (per-device capability tier notice dismissal).
- `src/storage/crashLogger.ts`: `pedigree_crash_ring_buffer_v1` (synchronous ring buffer of critical errors for sudden-kill survival).
- `src/storage/capturedIdeasStore.ts`: fallback key-value store for user ideas when IndexedDB/OPFS are unavailable.
- `src/storage/storageProbes.ts`: synchronous read/write quota and availability probe.

### 7.2 `sessionStorage` Touchpoints (Tab/Process Lifecycle State)
- `src/utils/lazyRoute.tsx`: `pedigree_lazy_route_reload_ts` & `pedigree_pending_boot_ts` (chunk-load retry dampening and boot error recovery).
- `src/main.tsx`: `pedigree_main_reload_ts` & `pedigree_pending_boot_ts` (top-level boot error loop limiter).
- `src/storage/cloudAppFolderSync.ts`: `pedigree_cloud_pkce_pending_v1` (ephemeral OAuth PKCE code verifier and challenge state).
- `src/storage/backgroundFreezeCoordinator.ts`: `pedigree_emergency_trace_v1` (bounded emergency crash traces during background freeze).
- `src/storage/storageProbes.ts`: probe validating transient session availability.

### 7.3 `IndexedDB` Touchpoints (Browser Relational & Blob Persistence)
- `src/storage/webSqliteAdapter.ts`: `pedigree-db-store` / `sqlite_master_db` (primary browser storage holding the serialized SQLite database snapshot).
- `src/engine/storage/browserStorageAdapters.ts`: `IndexedDbStorageAdapter` (content-agnostic key-value chunk adapter backing storage engines in standard browsers).
- `src/storage/capturedIdeasStore.ts`: `pedigree_ideas_v1` (standalone offline user ideas; routes through `configureCapturedIdeasBackingStore` -> `NativeBridgeStorageAdapter` on iOS `WKWebView`).
- `src/storage/photoHydration.ts`: strictly transient in-memory `BoundedPhotoDataCache` LRU cache (zero exclusive user data outside the primary SQLite DB).
- `src/storage/storageProbes.ts`: probe checking IndexedDB factory availability and storage quota.

### 7.4 `OPFS` (Origin Private File System) Touchpoints
- `src/storage/opfsStorage.ts`: root directories `/tmp`, `/backups`, `/archives`, plus emergency rescue dumps from IndexedDB corruption.
- `src/storage/opfsTempStream.ts`: streaming temporary file writer using `FileSystemWritableFileStream` for large PDF/ZIP exports without main-thread RAM bloat.
- `src/engine/storage/browserStorageAdapters.ts`: `OpfsStorageAdapter` (content-agnostic directory handle adapter).
- `src/storage/capturedIdeasStore.ts`: `pedigree_ideas` directory fallback.
- `src/engine/primitives/deviceCapabilityProfile.ts` & `src/engine/bridge/platformBridge.ts`: OPFS capability probe (`navigator.storage.getDirectory`).

### 7.5 `SQLite WASM` (`sql.js`) Touchpoints
- `src/storage/webSqliteAdapter.ts`: `sql.js` WebAssembly relational database engine running in-memory and persisting serialized byte snapshots to IndexedDB.
- `src/engine/storage/sqliteWasmStorageAdapter.ts`: `SqliteWasmStorageAdapter` wrapping `sql.js` over swappable `IStorageAdapter` backends (`MemoryStorageAdapter`, `IndexedDbStorageAdapter`, `OpfsStorageAdapter`, or `NativeBridgeStorageAdapter`).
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
