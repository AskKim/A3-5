## 05 — Engine, features and the composition root

The lower three layers exist so the product can be extracted and reused: a content-agnostic engine
that could ship as a package, feature modules that take their vocabulary from the caller, and one app
layer that knows what a rabbit is. The rules are mechanical and gated; this chapter says what each piece
actually does.

### PART 1 — FOR HUMANS

Think of the code as a toolbox, a set of appliances, and one kitchen.

- The **toolbox** (`packages/engine/src/engine/`) holds general tools: hashing, encryption, ZIP and CSV handling, QR
  codes, browser storage adapters, platform bridges, sync primitives. Nothing in it mentions animals.
  It could be given to another project unchanged.
- The **appliances** (`packages/engine/src/features/`) are self-contained jobs — read a spreadsheet, write a
  spreadsheet, build a print document, make a calendar file, read a scanned page, decide which
  reminders are due. They are told what the columns mean by the caller, so they do not know what a
  "litter" is either.
- The **kitchen** (`src/app/`) is where recipes live: which storage to use on this device, which
  bridge exists, how a species' terminology maps onto the appliances, and how a screen reaches a
  capability. It is the only place allowed to know everything.

The reason for the split is practical: it keeps the generic parts testable without a barn, and it makes
the eventual extraction of the toolbox a move rather than a rewrite.

### PART 2 — FOR AI / DEVELOPERS

#### `packages/engine/src/engine/` — Layer 1

Import rule: `@engine/*` may import `@engine/*` and nothing else. No livestock term may appear in a
filename or an identifier; `verify:layers`, `verify:naming` and
`src/domain/__tests__/modularLayerArchitecture.test.ts` enforce it. `verify:engine` typechecks it in
isolation; `verify:extraction` copies the extractable layers into a temp directory with no `src/domain`,
`src/app`, `src/storage`, `src/hooks` or `src/components` and compiles them, which catches a dependency
that the normal build would hide.

| Path | Contents |
| --- | --- |
| `binaryEncoding.ts` | Byte, UTF-8 and base64 helpers used by hashing and the archive codecs. |
| `primitives/crypto.ts` | FNV-1a (fast content fingerprints), SHA-256 (one-shot and streamed), PBKDF2 + AES-GCM framing. |
| `primitives/sanitization.ts` | Payload limits, prototype-safe keys, zip-slip and zip-bomb guards, CSV and HTML escaping. |
| `primitives/qrCodec.ts` | ISO 18004 QR matrix generation and SVG output for cage cards and deep links. |
| `primitives/genericSync.ts` | Operation log, field diffing, last-writer-wins comparator and the P2P wire codec. |
| `primitives/genericRegistries.ts` | Generic importer/exporter catalogues (get by id, list, register). |
| `primitives/deviceCapabilityProfile.ts` | Hardware tiers, storage policy, browser identity and install guidance per platform. |
| `primitives/jsonStream.ts` | Chunked JSON text for streamed writes and incremental hashing. |
| `primitives/boundedCache.ts` | LRU used by photo hydration and lookup memoisation. |
| `primitives/randomToken.ts` | CSPRNG hex tokens with a clock+sequence fallback, shared by tab, session and outbox ids. |
| `primitives/pdfDocumentExtractor.ts` | Text-vector and embedded-image extraction from PDFs, with guards. |
| `primitives/themeColor.ts`, `primitives/appConfig.ts` | Theme colour helpers; module categories/status and app metadata contracts. |
| `codecs/archiveAndCsvUtils.ts`, `codecs/csvCells.ts`, `codecs/textFormats.ts` | ZIP/CSV primitives, RFC 4180 cell escaping kept out of the boot closure, RFC 5545 ICS lines. |
| `render/htmlDocument.ts` | The one doctype/head/body wrapper every printable/exported document uses. |
| `storage/storageAdapter.interface.ts` | `IStorageAdapter`: get/set/delete/keys/clear with optional streaming and metadata. |
| `storage/browserStorageAdapters.ts` | `MemoryStorageAdapter`, `IndexedDbStorageAdapter`, `OpfsStorageAdapter`. |
| `storage/sqliteWasmStorageAdapter.ts` | Adapter over a sql.js database image. |
| `storage/nativeBridgeStorageAdapter.ts` | Delegates reads/writes to a native shell so WebKit cannot evict them. |
| `storage/resilientStorageAdapter.ts` | Wraps an adapter with retry, quota recovery and fallback. |
| `storage/opfsStream.ts`, `storage/browserProbes.ts`, `storage/trackedTransaction.ts` | OPFS streaming helpers; capability probes; tracked three-arm IndexedDB transaction runner. |
| `storage/crossTabSync.ts`, `storage/lifecycleCoordinator.ts` | Multi-tab coordination; background-freeze pause/resume. |
| `storage/lanWebRtcTransport.ts` | WebRTC data-channel transport for LAN sync (`CP-LAN1:` signalling). |
| `bridge/platformBridge.interface.ts` | `IPlatformBridge`: print, files, back, storage replies, capability detection. |
| `bridge/platformBridge.ts` | Capability detection, back-handler stack and correlated native storage replies. |
| `bridge/desktopBridgeAdapter.ts` | Electron/Tauri adapter over the same contract. |
| `sync/index.ts` | Barrel re-exporting `genericSync` and `crypto` for sync callers. |

**Post-V4 engine extensibility (`CONTRIBUTING_VISION.md`).** Generic machinery—QR encoding/decoding/budgeting, OCR/Tesseract plumbing, and Quick-Entry action slot contracts—belongs in `@engine/*` (zero livestock terms) so Full Pedigree, Mini/Express, and future bolt-on modules share one implementation; stage new plugin contracts after V4 extraction lands.

#### `packages/engine/src/features/` — Layer 2

Each folder is an engine with one public entry. No sibling imports, no React, no domain vocabulary.
`featureModule.interface.ts` defines the optional `IFeatureModule` lifecycle (`metadata`, `initialize`,
`dispose`, `getStateSnapshot`) for features that need it.

| Feature | Entry | What it guarantees |
| --- | --- | --- |
| `csv-importer` | `csvImporter.ts`, `csvParser.ts` | Schema-driven import: header normalisation, column mapping, type inference, preview rows. |
| `csv-exporter` | `csvExporter.ts` | RFC 4180 output with formula-injection escaping. |
| `backup-vault` | `portableVault.ts` | Portable vault framing with SHA-256 payload verification before restore. |
| `document-export` | `htmlPrintPackage.ts`, `printStagePresenters.ts` | Self-contained HTML print package handed to a platform print bridge; CSS scoping, `@page` detection and the abort check. Export-failure wording lives in `src/components/PrintPreviewModal.tsx` (`formatPrintPreviewFileError`). |
| `ics-calendar` | `icsBuilder.ts`, `icsReader.ts` | RFC 5545 event writing (including all-day entries) and VEVENT reading with line unfolding and text unescaping. |
| `ocr-parser` | `ocrTextPipeline.ts` | 2D line grouping and rule-based field extraction over OCR text. |
| `reminders` | `reminderSchedule.ts` | Which reminders are due within a horizon, minus delivered ones, with snoozes pushed to their wake time. Delivery belongs to `@app/ports/reminders`. |
| `viewport` | `zoomFocalPoint.ts` | Pure focal-point zoom projection math shared by the pedigree tree and the print preview. |

#### `src/app/` — Layer 3 composition

`src/app/` may import every layer; only `src/hooks` and `src/components` may import `src/app`. It
contains no rules of its own: a livestock mapping goes in `@domain/*`, a generic codec in
`@features/*`/`@engine/*`, and the assembly call here.

`pedigreeAppWiring.ts` is the order everything else depends on:

1. `createPedigreePlatformBridge` / `createPedigreeBridgeAdapter` — the engine bridge, optionally
   wrapping the native one.
2. `initializePedigreeRuntimeDefaults`, then `getDefaultPedigreeBridge`.
3. `createPedigreeDomainStorageAdapter` — the SQLite adapter, with the platform bridge injected as
   `backingStore` when a shell exists.
4. `createAnimalProfileRepository` — the domain view over that adapter.

Other app modules: `appConfig.interface.ts` (the app configuration contract), `moduleHiderIds.ts`
(every module id and the one-word `MODULE_STATUS`), `ModuleHider.ts` (`isAppRouteEnabled`, the one
visibility check), `moduleSharedCode.ts` (route-less modules whose code is genuinely shared),
`adminModuleReference.ts` (human copy for the Admin chart, keyed by `AppModuleId` so a registry change
fails the typecheck), `animalCsvConfig.ts`, `animalProfileSchema.ts`,
`pedigreeCalendarClient.ts` (the app's Google Calendar binding: it owns the build client-ID variable,
the OAuth state prefix, session keys, redirect URI, online check and in-memory token, delegates the
   PKCE and REST protocol to `@features/google-calendar`, and supplies each task's event payload from
   `calendarExport.ts`; app wiring registers a hooks loader it resolves on demand, so the binding
   chunk stays out of the boot closure), `pedigreePdfActions.ts` (document
export bound to pedigree/cage-card jobs) and `PlatformBridgeContext.tsx` (the React context that lets a
screen reach the bridge without importing it).

`ports/` is the capability boundary screens use: `backgroundFreezeCoordinator`,
`cloudAppFolderSync`, `deviceCapabilityDetector`, `diagnostics`, `feedTagOcr`, `ideasBacklog`,
`imageOptimizer`, `incomingFile`, `installPrompt`, `localSyncChannels`, `offThreadWorkerClient`,
`opfsStorage`, `p2pLanChannel`, `passphraseCrypto`, `pedigreeOcrScanner`, `photoHydration`,
`pwaUpdateManager`, `reminders`, `storageProbes`, `storageProtection`, `vetDocsFolder`,
`weatherForecast`, `webSqliteMaintenance`. A port declares a contract and is injected; the browser
implementation stays in `src/storage` or the store, and a host shell can replace it without touching a
screen. `scripts/ui-storage-coupling-budget.json` must stay empty.

**Module hiding.** `MODULE_STATUS` is the build switch. At build time
`scripts/vite-plugin-omit-hidden-screens.ts` stubs a hidden route's module so it leaves the bundle and
the precache; at runtime `isAppRouteEnabled` removes the route, nav, shortcuts, dashboard blocks and
launchers, and the import/export hub and Settings read it per capability. Hiding never deletes or
migrates data. Every registered id must be reachable by a route, a payload, a stub or a
`MODULE_SHARED_CODE` reason (`verify:module-hidability`), and `verify:hidden-omission` proves after a
build that a hidden screen's chunk, precache entry, prerendered page and sitemap entry are gone.

#### `src/utils/` — the browser edge

Permitted import direction: `utils: ['engine']`. Files: `canvasUtils` (offscreen canvas teardown and
safe-area clamping), `comboboxNav` (WAI-ARIA index maths), `es2018Shims` (zero-dependency runtime
patches), `lazyRoute.tsx` (route splitting, retry, chunk reload recovery, route error boundary), `perfTiming`
(duration ring that runs in every build), `useAccessibleDialog`, `useAsyncSubmitLock`, `useSpeciesReset`,
`useVirtualWindow`, `webFileActions` and `webPdfActions`.

`src/utils/` is the layer a native port reviews first: files and PDF output are deliberately
concentrated in `webFileActions.ts` and `webPdfActions.ts`, so a shell swaps those two for native
sharing/printing. Other files here also touch browser APIs (`lazyRoute`, `staleShell`, `canvasUtils`,
the browser hooks, `es2018Shims`) and need a native check.

#### Layer verification

`npm run verify:layers` (import direction, sibling rules, DOM globals, empty coupling budget),
`npm run verify:engine` (isolated typecheck), `npm run verify:extraction` (compile with no app layers
present), `npm run verify:static` (screens use facades and colours pass contrast), `npm run verify:readmes` (each layer README
names its modules) and `npm run verify:dual-audience` (every module header has both halves).

#### Pre-extraction boundary realities (V4 engine split)

- **Boot-locked relative imports into `hooks/` and `utils/`:** `src/main.tsx` imports
  `./utils/es2018Shims` and `src/App.tsx` imports `./hooks/useKeyboardInset`, `./utils/lazyRoute`,
  `./utils/useAccessibleDialog` and `./utils/useAsyncSubmitLock`. Because both files are SHA-256
  pinned in `BOOT_ENTRY_LOCK_CHECKSUMS`, moving `useKeyboardInset` to `src/utils/` or moving shared
  React hooks into an extracted package subpath requires keeping 1-line re-export shims at those local
  paths unless the owner explicitly unlocks and re-pins the boot files.
- **Relative cross-boundary leaks and missing barrels:** Content and test modules still carry 21
  relative filesystem imports (`../engine/...`, `../../engine/...`, `../features/ics-calendar/icsReader`)
  across `src/components/`, `src/domain/`, `src/native/` and `src/storage/`, which `verify:layers`
  allows today because they resolve to lower layers but which break as soon as `packages/engine/src/engine/` and
  `packages/engine/src/features/` move to a package. Seven barrel/audit gaps also remain pre-split:
  `packages/engine/src/engine/storage/index.ts` omits `trackedTransaction.ts`; `packages/engine/src/engine/codecs/index.ts` omits
  `csvCells.ts`; `packages/engine/src/engine/render/` has no `index.ts` barrel and is omitted from
  `EXTRACTABLE_CORE_FILES` / `PURE_ZERO_DOM_CORE_FILES` in `modularLayerArchitecture.test.ts`;
  `packages/engine/src/engine/index.ts` omits `./render` and full `./codecs`; `packages/engine/src/features/ics-calendar/index.ts`
  omits `icsReader.ts`; `packages/engine/src/features/viewport/` has no `index.ts` barrel; and `packages/engine/src/features/index.ts`
  omits `reminders` and `viewport`.
- **Decision invariants that move with the framework: none, audited 2026-12-12.** Of the 77 rows in
  `docs/decisions/decisions.json`, 24 carry `invariants[].filePath` entries, and not one of them names a
  file under `packages/engine/src/engine/` or `packages/engine/src/features/`. So the repository move needs no decision edit before it
  happens: every gated invariant points at `scripts/`, `docs/` or a Pedigree-layer file, and those stay
  where they are. Re-run this audit before the move — a new `[gated]` decision that pins an engine file
  would have to move its `filePath`, and `verify:decisions` is the gate that would notice a path that is
  gone.
- **Protocol versus meaning (`2026-12-07-split-by-protocol-not-by-read-write`):** Stateless format
  writers and protocol transports belong in the framework even when they write. The dependency-free PDF
  1.4 writer (`packages/engine/src/engine/render/pdfWriter.ts`, re-exported by the `@domain` shims, with the generation
  column titles `GEN_COLUMN_TITLES` and `formatAncestorLabel` staying in `src/domain/pdf/pdfPrimitives.ts`)
  pairs with `@engine/primitives/pdfDocumentExtractor.ts` inside `@engine/render/`. Likewise, the
  stateless PKCE + Google Calendar v3 REST transport lives in `@features/google-calendar`, while the
  build-time `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` variable, the `'cpcal_'` state prefix, session keys,
  redirect URI, online check and in-memory token stay in `@app/pedigreeCalendarClient.ts`. The
  extracted framework stays free of Vite build globals and app session state.
- **Host-to-engine contract alignment:** `FeatureLifecycleContext` (`packages/engine/src/features/featureModule.interface.ts`)
  needs optional `diagnostics?: IDiagnosticSink` and `eventBus?: IEngineEventBus` slots;
  `AppModuleRegistration` / `AppRouteDescriptor` in `@engine/primitives/appConfig.ts` must model
  optional parent ownership (`ownerId?: string`, cycle-safe, matching `MODULE_OWNERS`) and shell routes
  without a `moduleId` so `isRouteEnabled` matches `isRouteVisibleIn`; and byte-level file/share codecs
  (`@engine/codecs/contentCodec.interface.ts`) stay distinct from UI importer/exporter catalog
  descriptors (`@engine/primitives/genericRegistries.ts`).

