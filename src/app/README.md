# `src/app/` — Composition Root (`@app/*`)

The only layer allowed to import every other layer. It binds the content-agnostic engine, the reusable
feature modules and the livestock domain into one runnable app: adapters, configuration, ports and the
React bridge context. It owns wiring, not rules — biology stays in `@domain/*`, generic codecs in
`@features/*` and `@engine/*`.

## Wiring

This folder is the app's composition root, so the joint it owns is § 1 of
[`docs/WIRING_GUIDE.md`](../../docs/WIRING_GUIDE.md): the order the bridge, storage adapter, store and
route table are built in. § 2 (storage adapter choice) and § 3 (native bridge) also meet here. The
folder's own rules below say what may import what.

## Catalog

| File | Owns |
| --- | --- |
| `appConfig.interface.ts` | Re-exports the sterilized `IAppConfiguration` contract and `isModuleEnabled` from `@engine/primitives/appConfig` (app metadata + module registrations), keeps `AppRuntimeServices`, and adds this app's `IPedigreeAppConfiguration` domain fields. |
| `adminData.ts` | Unpacks the build-compressed Admin payload (`virtual:admin-data`): the owner register rows with their reviewed-on stamp and the operator markdown pages, inflated once when the lazy Admin chunk loads; the source of truth stays `@domain/humanAttentionRegister` and `src/app/adminDocs/*.md`. |
| `adminViewHost.ts` | Host adapters for the Admin sub-views (`buildAdminPluginProps` and the per-view builders): each reads an app-owned registry, port or callback and returns the plain props contract in `@domain/adminPluginTypes`, so the Admin screens stay free of app and hook imports. |
| `backupNowAction.ts` | The Admin rescue screen's **Back Up Now** action (`saveBackupNowAction`): hydrates the snapshot for export when offered, reads and merges OPFS cold-store bundles (counting an unreadable store instead of failing the rescue), refuses an empty export over a non-empty live herd, names `pedigree-full-backup-<stamp>.json` through `formatTimestampedBackupSlug`, and streams `generateWorkspaceBackupJsonChunks` through the local `downloadTextChunks` save with no network and no new backup format. |
| `readOnlySafeModeBackup.ts` | The Read-Only Safe Mode banner's **Export Backup** action (`saveReadOnlySafeModeBackup`): the same local full-backup path as `saveBackupNowAction`, kept in an app port so the lazy banner imports no storage singleton. |
| `vetDocsReminderShell.ts` | The vet PDF backup reminder shell hook: loads the vet docs folder storage chunk on demand when healthReference is enabled, keeps its stored metadata and event listeners in sync, and returns the banner state plus Mark Backed Up and Snooze actions. |
| `displayPrefsPort.ts` | The app's door to the saved display preferences (text size, Barn Sunlight, Calm Interface): re-exports the storage module so UI components do not import storage singletons directly. |
| `devHmrClientStub.ts` | The stand-in Vite serves as `/@vite/client` in development, as a string so the served module and the tested one cannot drift: no HMR socket, a hot context of no-ops, and real `updateStyle`/`removeStyle` because CSS injection is part of the dev module contract (IMP-566). |
| `engineExtractionReport.ts` | The read-only data behind the “Engine extraction readiness” panel: `EXTRACTION_SURFACES` names the `@engine` and `@features` packages meant to leave with their proving gate, `moduleExtractionTier` splits the chart into reusable plumbing, this app's own shell and content screens, and `summarizeEngineExtraction` / `describeEngineExtraction` count and word it from `MODULE_STATUS`. No `fs`, no storage, no screen. |
| `activeNavParent.ts` | `NAV_CATALOG` — the one nav metadata source for `PrimaryNav` and `MobileBottomNav`: route id, label, lit parent, global order, hidden module id, icon key, shortcut and nav surfaces, plus `resolveActiveNavRoute`, `ACTIVE_NAV_PARENT` and catalog helpers. Keyed by route id, so the app layer keeps off `src/hooks/`. |
| `routeHeadMetadata.ts` | The one description sentence each prerendered screen puts in the page head, kept identical to `PRERENDERED_PAGE_COPY` by `src/app/__tests__/routeHeadMetadata.test.ts`, plus `canonicalRouteFor`: a screen with no page of its own names the landing address. The tab title is composed in `src/hooks/useRouteChrome.ts`, so the app layer keeps off `src/hooks/`. |
| `moduleChangelog.ts` | The words a changelog may use for each switchable module, and the pure rule both ways: a line offering a module this build hides fails, and a hidden module the changelog never mentions fails (`scripts/changelog-modules.ts`). |
| `moduleCrosstalk.ts` | `MODULE_TALKS_TO`: for each registered module, the other modules it mounts, reads records from or hands data to — the reference chart's "Talks to" column. Data only, read by Admin. |
| `contentPluginManifest.ts` | Declarative metadata manifest (`id`, `kind`, `defaultStatus`, `routePath`, `deepLinkable`, `modulePath`, `exportName`) for all 25 content modules (18 route-backed screens and 7 route-less panels). Dependency-free so `moduleHiderIds.ts`, route registration, and build scripts can read it without layer violations. |
| `moduleHiderIds.ts` | The dependency-free leaf: every framework module id (one per import/export format family — herdboss, csv-importer, csv-exporter, pedigree-print, pedigree-cards, cage-cards, binder-export, report-dto — plus backup-vault, ics-calendar, ocr-parser, p2p-sync, cloud-sync, importExport, admin, prompts, suggestions, hider-helper, hide-module, workflows, development, documentation), every content screen id, the `MODULE_STATUS` record that is the one-word hide switch, `HIDDEN_MODULE_IDS` for the build plugin, `MODULE_OWNERS` and the pure `isRouteVisibleWithHidden` rule. No imports, so Node build config can read it. |
| `uiItemSwitches.ts` | Central registry (`UI_ITEM_SWITCHES`) for small, module-less one-off UI item switches, with `where`, `description` and `status`, plus `isUiItemEnabled`, `listUiItemSwitches`, `summarizeUiItemSwitches` and `buildUiItemSwitchesSnippet`. |
| `moduleSharedCode.ts` | The fourth way a module's code can leave the build decision: `MODULE_SHARED_CODE` names the route-less modules whose code is genuinely shared with a staying screen, with the files that keep importing it. Read by `verify:module-hidability` at build time only, so its prose stays out of the boot graph. |
| `ModuleHider.ts` | The Module Hider the app reads: turns `MODULE_STATUS` into `APP_MODULES`, re-exports the ids, owners and status word, and adds `PEDIGREE_APP_CONFIG` plus `isAppRouteEnabled` (the one visibility check); `isAppRouteEnabled` gates routes, navigation, shortcuts and `?route=` deep links, and the import/export hub and Settings read it per capability so a hidden framework module loses its panels and buttons too, `MODULE_OWNERS` makes the prompts and suggestions screens follow `admin`, and `MODULE_HIDER_BEHAVIOUR` states what hiding does and does not do. |
| `index.ts` | The `@app` entry surface, re-exporting the config, wiring, print/calendar adapters and the bridge context. |
| `pedigreeAppWiring.ts` | The composition root itself: builds the storage adapter, the platform bridge and the feature modules, and hands them to the store. It holds no import of `@features/ics-calendar`: the task-to-feed adapter moved to `pedigreeTasksIcsFeed.ts` so a hideable feature is not in the boot closure. It also keeps no eager import of `@app/pedigreeCalendarClient`; it registers a hooks loader that the binding resolves on demand, so the calendar binding chunk stays out of boot. |
| `pedigreeCalendarClient.ts` | The app's Google Calendar client: owns the build client-ID variable, the OAuth state prefix, session keys, redirect URI, online check and in-memory token, delegates the PKCE and REST protocol to `@features/google-calendar`, and gives each task its event payload from `@domain/calendarExport`. |
| `pedigreePdfActions.ts` | Binds `document-export` and the PDF/file utilities to real pedigree jobs: pedigrees, cage cards, herd sheets. |
| `pedigreeTasksIcsFeed.ts` | Binds `@features/ics-calendar` to `WorkspaceTask` rows. Tested, but no screen calls it yet; the feed the app ships is `buildIcsCalendarForTasks` in `@domain/calendarExport`. Its own module, and absent from `src/app/index.ts`, so the boot wiring never imports the hideable calendar feature. |
| `storageStressRun.ts` | The Admin Storage Stress page's write and remove plans: one database write per table at any size, so a run's cost grows with its rows and not with the square of them. |
| `simulatedFaults.ts` | The Admin Simulate errors page's in-memory fault switch list, the visible SIMULATED marker with its one Stop all simulations button, and the global bridge the storage, connectivity, update and OCR seams read (including the `saveFault` throw helper and the long error messages, which keep them out of the precached chunks). No fault is persisted, so a reload clears every one; each fault logs a SIMULATED entry to the live diagnostic log. Imported only by the Admin page, so a keeper build leaves it out. |
| `adminQuickAddPack.ts` | Admin Quick Add's photo-pack cache: parses and validates `public/admin-quick-add-pack.json`, caches it on the device under a fixed virtual Cache API key, loads the cached pack for offline use, and fetches/validates/caches the public pack from the Admin installer builds page. |
| `pdfPrintWarningStore.ts` | Holds the one question a PDF download asks before it builds — go back, or print with the marks — and answers it when the dialog closes. |
| `saveFailureNoticeStore.ts` | Remembers the last save that failed and the area that owns it (`SaveFailureScope`), so the short "Not saved." line can stand at the control where the save was made; cleared by a later successful save or the banner's Dismiss. The store's `reportPersistenceFailure` is its only writer. |
| `speciesDueCountsStore.ts` | Shares live overdue and due-today chore counts across species with the species switcher bar, so it updates at once when a task is added or completed; tiny external store read through `useSyncExternalStore`. |
| `readOnlySafeModeGate.ts` | App-layer Read-Only Safe Mode helpers for the hidden `read-only-safe-mode` module: `ReadOnlySafeModeError`, `ReadOnlySafeModeError` recognition, `isStorageWriteMethod`, and the explicit enable/exit/sync actions that set the browser-local module override. The boot write guard itself is `withReadOnlySafeModeGuard` in `pedigreeAppWiring.ts`; this module is used by the lazy banner and its suite so it stays out of boot. |
| `localSaveNotice.ts` | One shared keeper save-notice sentence for store actions and UI screens: keeps the online sentence unchanged, and when `getEffectiveOnlineStatus()` says the app is not effectively online, says the work stayed on this device and was not sent (`on this device only. Not sent.`). |
| `adminWorkflowCatalog.ts` | Parsing and grouping rules for the Admin Workflows catalog: reads a workflow's `name:` and its `PART 1 — FOR HUMANS` paragraph, and sorts each file into one of five utility groups. Pure — the script reads the files, the app imports the output. |
| `installerBuilds.ts` | Read-only public GitHub API client and pure freshness rule for the Admin Installer builds panel: newest successful Android APK and Windows installer runs on `main` in the active deployment's repo (dev preview or live `AskKim/Pedigree`), stale when `main` moved or an expected artifact is expired or missing, newer in-progress run reported plainly, and exact run/workflow links since artifact downloads need a GitHub sign-in; never sends a token or stores anything. |
| `adminWorkflows.ts` | GENERATED: every `.github/workflows/*.yml` file with its name, group and human summary, plus `ADMIN_WORKFLOW_SECTIONS` for the page. Written by `npm run workflows:write`; `src/app/__tests__/adminWorkflowsCatalog.test.ts` fails when it drifts from the YAML. |
| `adminModuleReference.ts` | Human copy for the Admin module chart: what each registered module does, what hiding it actually removes, and the suite that drives it. Keyed by `AppModuleId`, so a registry change fails the typecheck until the chart describes it. |
| `animalCsvConfig.ts` | The animal column schema and field mappings the CSV importer and exporter are configured with. |
| `pedigreeOcrSummary.ts` | The pedigree card's six OCR fields — name, tattoo, birth date, registration number, breed, weight — as rules over the generic extractor in `@features/ocr-parser`. Its own module so the boot wiring does not import the hidden OCR module: load it at the click that runs a scan. |
| `animalProfileSchema.ts` | The animal record schema: required fields, validation and the serialized profile shape. |
| `enterOnceBridges.ts` | The shared "enter once" handoff seam (IDEA-256): builds labeled Owner, Vet, Emergency Contact and Backup Sitter lines, plus plain ledger and mileage payloads from a breeding fee, a show expense or trip, and a feed receipt, so modules and plugins reuse one contract instead of copying forms. Pure shapes and builders only; it owns no UI and writes nothing. |
| `PlatformBridgeContext.tsx` | React context that gives every screen the platform bridge without threading it through props. |
| `moduleReferenceTable.ts` | Raw Admin module reference data: each module's backing, evidence status, check author and hide effect, split from the module reference helper so chart helpers stay cheap to read. |

`ports/` is the boundary components are allowed to use for store and platform access, so a screen can
read what it needs without importing `src/storage` or `src/hooks/workspaceStore` internals. Each port is
listed in [`ports/README.md`](ports/README.md).

## The Module Hider

`moduleHiderIds.ts` holds the ids and the one status word per module — including the hidden `read-only-safe-mode` id (WO-58), turned on at runtime by the Developer page toggle or a `?safe=1` recovery link, never by hiding an existing screen — — `active` or `hidden` — and
`ModuleHider.ts` turns that into the registry the app reads. The leaf has no imports on purpose: the
build plugin imports it from plain Node, where the app's aliases do not exist.

Hiding is both a surface switch and a build switch:

- **Hides:** at build time `scripts/vite-plugin-omit-hidden-screens.ts` stubs a hidden route's screen
  module, so the next release build leaves it out of the bundle and the Workbox precache list — it
  cannot be served, cached or held offline afterwards, and switching the module back on returns it
  only with the next build (`npm run dev` still serves it: the plugin is build-only). At runtime it
  removes the route (so its chunk is never requested), navigation and keyboard
  shortcuts, dashboard cards and hub blocks, launcher buttons, and reminders that exist only to
  open it.
- **Keeps:** code another screen already uses (genetics inside breeding, the P2P protocol inside the
  scheduler), storage and data paths, and every record. Hiding never deletes or migrates.

`MODULE_HIDER_BEHAVIOUR` (in `adminModuleReference.ts`, so the prose ships with the lazy Admin route
rather than the boot chunk) is the authoritative two-sided list, and the Admin screen renders it, so
the page and this section cannot drift apart.

**Ownership.** `MODULE_OWNERS` lets one module carry a cluster: the Prompts Directory and the
Suggestion Backlog belong to `admin`, so they are open only while it is, whatever their own `status`
says. That is why the owner's toolkit leaves with a single word instead of leaving two orphan routes
and dead launchers behind. An id that nothing reads hides nothing at all — the Admin
chart labels those “Is this even a thing?”.

## Rules

- **Import direction.** `app` may import `@engine/*`, `@features/*`, `@domain/*`, `src/utils`,
  `src/storage` and `src/native`. Nothing imports `app` except `src/hooks` and `src/components`.
- **No rules of its own.** If a mapping needs a livestock decision (gestation length, registration
  rules), it belongs in `@domain/*` and is wired here; if it needs a generic codec, it belongs in
  `@features/*`.
- **Ports, not storage.** A component reaching for data gets a port from `ports/`; a direct storage
  import from a screen fails `verify:layers` (burn-down budget
  `scripts/ui-storage-coupling-budget.json` must stay empty).
- **Boot stays locked.** `src/main.tsx`, `src/App.tsx` and `index.html` are outside this layer and
  checksum-locked; wiring changes here must remain additive.

## Verification

```bash
npm run verify:layers       # import direction and sibling rules
npm run verify:extraction   # proves this layer is not needed by the extractable ones
npm run verify:readmes      # this README names every module in this folder
npm test -- src/app         # wiring and port contract tests
```

## Additional modules

| File | Owns |
| --- | --- |
| `moduleReferenceTableData.ts` | Data backing the module reference table. |
| `moduleReferenceTableDataFramework.ts` | Framework-level module reference data backing the Admin module chart. |
| `moduleReferenceTableDataScreens.ts` | Screen-level module reference data backing the Admin module chart. |
| `moduleReferenceTableDataTools.ts` | Tool-level module reference data backing the Admin module chart. |
