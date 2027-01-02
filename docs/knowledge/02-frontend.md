## 02 — The front end

The front end is one React page with twenty-five routes, a single store hook, a Tailwind design system and a
deliberate offline/mobile posture. There is no router library: the route is a value in the store,
mirrored into the URL as `?route=` and as a real path for the prerendered pages.

### PART 1 — FOR HUMANS

**What you see.** The app opens on a 10-second plain-English welcome (`GettingStartedScreen`) with **"Set Up My Barn"** and a one-tap **"Just Exploring? Open with Sample Rabbits"** shortcut, or on a landing page listing every species you keep. Core herd, breeding/kindling, tasks/calendar, pedigrees, import/export, backups and recovery stay always on; advanced tools (Show/Judge, Money/Mileage, CRM, Feed/Processing/Wool, Youth Books) stay opt-in. Planned **Barn Quick-Entry** targets gloved-hand use (Log Breeding, Record Kindling & Kit Count, Log Weight, Foster Kits) using large tap targets and steppers.

**How it behaves on a phone.** Screens are built for a narrow window first: large touch targets, a
bottom-safe layout that respects the notch and the home indicator, forms that shrink above the
on-screen keyboard instead of hiding the field you are typing in, and virtualised lists so a herd of
thousands does not freeze the page. Every screen is lazy-loaded, so opening the app does not download
screens you never visit.

**What happens when something breaks.** A crash shows a recovery screen with a downloadable support
file rather than a blank page. A failed background job raises a dismissible toast instead of blocking
the screen. If the browser has cleared its storage, the app notices and offers recovery instead of
pretending the barn is empty. If a new version is available, the app tells you and reloads once, on
your terms.

**Look and feel.** A warm paper-and-forest palette with a terracotta accent, three self-hosted type
faces (Fraunces for headings, Plus Jakarta Sans for text, JetBrains Mono for figures), and a real dark
theme. Fonts are served from the app itself, so the first offline launch still renders correctly.

### PART 2 — FOR AI / DEVELOPERS

**Boot sequence.** `index.html` → `src/main.tsx`:

1. `src/utils/es2018Shims` loads first (the build targets ES2018 / Chrome 68 / Safari 12).
2. `installGlobalCrashHandlers()` (from `src/storage/crashLogger.ts`) is installed unless a preflight
   block flag is set.
3. In a production build `initPwaUpdater(registerSW)` owns service-worker registration and the
   single-reload update handshake; in dev the app unregisters any worker, clears caches and reloads
   once so a stale preview cannot serve old code.
4. `createRoot(...).render(<CrashErrorBoundary><App /></CrashErrorBoundary>)`, then
   `window.__PEDIGREE_BOOT_OK__ = true`.

`src/App.tsx` is boot-locked and must not be edited casually. It owns the shell chrome, not screens:
the header (route title, species switcher, theme toggle, install/offline banner, overflow menu), the
route render, the four app-level lazy dialogs (`ShellModals`), keyboard inset, route memory, and the
`PlatformBridgeProvider`. It reads `isAppRouteEnabled` so a hidden module's route, navigation, shortcut
and `?route=` deep link all disappear together.

**Route table (generated).**

<!-- KB:GENERATED:ROUTES -->

The table below is generated from `src/components/routes/index.tsx` (the ids), each route module's `label`, `src/domain/deepLinkRoutes.ts` and `MODULE_STATUS`. 25 routes exist; 16 accept an outside `?route=` link.

A route that is not deep-linkable is reachable by in-app navigation only: a `?route=` for it (or for an id that does not exist) resolves to the dashboard. A `hidden` module loses its route, navigation item, shortcut and deep link together, and the build stops emitting its screen module.

| Route id | Page title | Deep link | Module | Route module | Lines |
| --- | --- | --- | --- | --- | --- |
| `home` | All Species | no | shell | `src/components/routes/home.tsx` | 104 |
| `dashboard` | Species Dashboard | yes | active | `src/components/routes/dashboard.tsx` | 50 |
| `herd` | Herd Registry | yes | active | `src/components/routes/herd.tsx` | 58 |
| `bench` | Clipboard | yes | active | `src/components/routes/bench.tsx` | 44 |
| `breeding` | Breeding Record | yes | active | `src/components/routes/breeding.tsx` | 50 |
| `growth` | Growth & Survival Lab | yes | hidden | `src/components/routes/growth.tsx` | 36 |
| `genetics` | Genetics Lab | no | hidden | `src/components/routes/genetics.tsx` | 41 |
| `tasks` | Tasks | yes | active | `src/components/routes/tasks.tsx` | 42 |
| `shows` | Shows & Events | yes | hidden | `src/components/routes/shows.tsx` | 50 |
| `calendar` | Calendar | yes | hidden | `src/components/routes/calendar.tsx` | 49 |
| `pedigree` | Pedigree Explorer | yes | active | `src/components/routes/pedigree.tsx` | 60 |
| `feed` | Feed Ledger | no | hidden | `src/components/routes/feed.tsx` | 44 |
| `economics` | Economics & Yields | yes | hidden | `src/components/routes/economics.tsx` | 43 |
| `crm` | Client CRM & Waitlist | no | hidden | `src/components/routes/crm.tsx` | 43 |
| `reports` | Reports | yes | hidden | `src/components/routes/reports.tsx` | 37 |
| `memo` | Memo Pad | yes | active | `src/components/routes/memo.tsx` | 51 |
| `journal` | Personal Journal | yes | hidden | `src/components/routes/journal.tsx` | 37 |
| `judge` | Judge's Notebook | no | hidden | `src/components/routes/judge.tsx` | 40 |
| `importExport` | Import/Export | yes | active | `src/components/routes/importExport.tsx` | 93 |
| `settings` | Settings | yes | shell | `src/components/routes/settings.tsx` | 32 |
| `development` | Development | yes | active | `src/components/routes/development.tsx` | 31 |
| `prompts` | Prompts Directory | no | active | `src/components/routes/prompts.tsx` | 36 |
| `suggestions` | Suggestion Backlog | no | active | `src/components/routes/suggestions.tsx` | 35 |
| `admin` | Admin | no | hidden | `src/components/routes/admin.tsx` | 36 |
| `workflows` | Workflows | no | active | `src/components/routes/workflows.tsx` | 35 |

<!-- /KB:GENERATED:ROUTES -->

Adding a screen is one module in `src/components/routes/` (file name = route id) plus one row in each of
`ROUTES`, `ROUTE_VIEWS` and `ROUTE_LABELS`; `App.tsx` is never touched. `lazyRoute.tsx` wraps each module
in `lazyNamedRoute`, which adds a loading fallback, a chunk-load retry, a one-time reload when a stale
chunk hash 404s after a deploy, and a route-level error boundary.

Two properties of a route are easy to miss because the id alone does not imply them, which is why the
generated table has a column for each. First, only the names in `DEEP_LINKABLE_ROUTE_NAMES`
(`src/domain/deepLinkRoutes.ts`) are accepted from an outside `?route=` link; the rest are in-app
navigation only, and a link to one resolves to the dashboard rather than a half-empty screen. Second,
`MODULE_STATUS` decides whether the route exists at all: a `hidden` module loses its route, nav item,
shortcut and deep link together, and the production build omits its screen module. `home`, `settings`
and `development` are shell routes and have no module status. In practice `?route=crm` lands on the
dashboard while `?route=herd` opens, and that is the allowlist, not a bug.

**The screens.** `src/components/` holds the top-level screen/modal modules plus extracted presentational
folders. The grouping is:

| Area | Screens and panels |
| --- | --- |
| Shell and onboarding | `HomeSpeciesScreen` (all-species landing), `GettingStartedScreen` (name, species, empty/sample/import), `RouteHeading`, `PwaInstallBanner`, `SampleDataNotice`, `AboutModal`, `HelpDocumentationModal`, `DialogShell`, `CrashErrorBoundary`, `DevelopmentErrorBoundary`, `AsyncErrorToastHost`, `WipedStorageRecoveryModal`, `ShellModals` |
| Species hub | `SpeciesDashboardScreen`, `SpeciesHubBlocks`, `speciesDashboard/*` (attention alerts, pulse strip, feed block, cages list/header/new-form, shows list/editor/results/certificates, breedings block, task rows/checkoff tray/new-task form, pen card/editor/assignment) |
| Herd | `HerdScreen`, `AnimalEditorModal`, `AnimalPhotoGallery`, `SearchableParentPicker`, `CarrierTraitCombobox`, `SpeciesEditorModal`, `SpeciesMigrationModal`, `ColdStoreModal`, `herd/*` (care journal, batch print, weight trend, leg lightbox, modal suspense) |
| Breeding and genetics | `BreedingScreen`, `BreedingCalendarPanel`, `CalendarIntegrationModals`, `CoatExplorerSandbox`, `ColoredGenotypeDisplay`, `ColorGeneticsNotice`, `PairingComparisonMatrix`, `FounderAndHeritabilityPanel`, `GrowthAndSurvivalLab` |
| Pedigree and print | `PedigreeScreen`, `PrintPreviewModal` (sandboxed iframe), `PedigreeOcrScannerPanel`, `ExternalImporterPanel` |
| Records and operations | `BenchScreen`, `SchedulerGantt`, `FacilityPenBoard`, `JournalScreen`, `ReportsScreen`, `SpeciesMemoScreen`, `FeedLedgerScreen`, `WoolHarvestPanel` |
| Money, clients, shows | `ClientCrmScreen`, `EconomicsLedgerScreen`, `MileageTaxPanel`, `JudgeNotebookScreen` |
| Import/export and sync | `ImportExportHubScreen`, `UnifiedBackupVaultPanel`, `CloudAppFolderSyncPanel`, `importExport/ExportersSection` |
| Settings and developer tools | `SettingsAndSyncScreen`, `HealthReferencePanel`, `DeviceCapabilityCard`, `ImageCompressionNotice`, `DevelopmentScreen`, `DiagnosticsAndSupportPanel`, `PromptsDirectoryScreen`, `AdminScreen`, `AdminBuildStamp`, `ModuleReferenceScreen`, `HumanAttentionRegisterPage`, `SuggestionsBacklogScreen`, `MarkdownLite` |

Each `*StoreProps.ts` seam (`herdScreenStoreProps`, `settingsScreenStoreProps`,
`importExportHubStoreProps`, `developmentScreenStoreProps`, `speciesDashboardStoreProps`) narrows the
store to a `Pick` for that screen. `npm run verify:static` (the facades check) fails when a component imports the workspace store
directly instead of going through a facade.

**The store.** `src/hooks/useWorkspaceStore.ts` is the one public state surface — a flat object of
state plus actions with **207 frozen keys**, checked by `verify:contract` against
`src/hooks/__tests__/storeContract.keys.json` and documented in `docs/contracts/store-contract.md`.
Its internals are 122 modules under `src/hooks/workspaceStore/`, split by concern rather
than by feature: pure policy (`backupReminder`, `photoCacheBudget`, `speciesSelectors`), controllers
(`entityCrudController`, `backupImportController`, `restoreOrchestrator`), ports and slice plumbing
(`slicePorts`, `storePorts`, `collectionActionDeps`), context slices (`syncStateSlice`,
`syncConflictSlice`) and the `use*` sub-hooks that each own one cluster of actions. A mutation belongs
in a sub-hook + controller; a new storage path is not allowed — every write goes through the store's
queue and every restore through `runDestructiveRestore`.

**State rules.** Species isolation is computed with `isSameSpecies(...)`; switching species resets
selected animal ids so one species' records cannot leak into another's screens. Route resolution itself is `routePaths.ts` (route ↔ path, the `?route=` alias and the
deep-link allowlist), and `sampleData.ts` backs the "explore with a sample herd" path.
`useLastRouteMemory` stores the last deep-linkable route (a share link still wins, and unknown values
are ignored).
`useRouteChrome` sets `document.title`, scrolls the window back to the top and moves focus to the
route heading, which is how a screen change is announced to a screen reader and starts at the top
instead of wherever the previous screen had been scrolled.

**Design system.** Tailwind v4 is imported in `src/index.css` (`@import "tailwindcss"`), with a
`@custom-variant dark` on `.dark`. Design tokens are CSS custom properties, not Tailwind theme colours:
`--workspace-canvas/surface/subtle/border/control-border/ink/muted`, `--workspace-sage*`,
`--workspace-terracotta*`, `--workspace-slate*`, `--workspace-danger*`, each with a light and a dark
value; `--ui-*` aliases sit on top for shared components. Brand faces are self-hosted from
`public/fonts/` with a latin `unicode-range`, so non-latin names fall through to the platform stack
instead of rendering tofu. The in-app theme is an explicit class, not `prefers-color-scheme`;
`themeColorSync` collapses the two pre-script `theme-color` metas into the user's choice at runtime.

**Accessibility.** Every dialog renders `DialogShell` (`role="dialog"`, `aria-modal`, accessible name,
backdrop dismissal) and uses `useAccessibleDialog` for focus trap/restore and Escape; writes use
`useAsyncSubmitLock` (and `useAsyncKeyedLock` for per-row actions) so a double tap cannot submit twice.
`ComboboxNav` supplies WAI-ARIA arrow/Home/End maths. `verify:a11y-targets` fails a control smaller
than the 24px WCAG 2.5.8 floor or an icon-only control with no accessible name. `verify:reflow` and
`verify:reflow-browser` measure every deep-linkable route at 320×512, 360×640 (the narrowest phone width
in the 360px–639px band) and 640×512 for horizontal overflow or an empty render.

**One page heading, and the footer stays on every page (owner's decision, 2026-12-12).** Every page
carries exactly one `<h1>` and that heading has `id="page-title"`. `RouteHeading` renders it for the
five routes whose screen has no heading of its own (`home`, `dashboard`, `herd`, `breeding`,
`pedigree`); every other screen names itself, and an in-place view of the Admin screen — `RunPage`,
`HumanAttentionRegisterPage` — uses the same id. The first-run setup page marks its heading with
`data-getting-started-heading`, because the browser sweep finds it while Getting Started covers the
app. `src/components/__tests__/routeTable.test.tsx` mounts the shell heading beside every one of the
25 route views and fails on a second `<h1>`, on none, or on one without the id. The rule exists because
`useRouteChrome` moves focus to `main h1, #page-title` after a navigation: two headings give a
screen-reader user two page titles, and none drops focus on `<main>`. The keyboard-shortcut footer
stays, and it now renders on every route. It is shell chrome, not page content, and the six route
exceptions it used to carry (`settings`, `importExport`, `development`, `prompts`, `suggestions`,
`hider-helper`) made the frame change shape between screens for no gain. It keeps `hidden md:flex`, so
no phone and nothing in the 360px–639px band shows it. Do not reopen either rule without the owner.

**Mobile mechanics.** `viewport-fit=cover` plus `env(safe-area-inset-*)` handles the notch;
`interactive-widget=resizes-content` asks the browser to shrink the layout for the keyboard, and
`useKeyboardInset` publishes `--kb-inset` for browsers that ignore it. `useVirtualWindow` is a
zero-dependency scroll virtualizer used by long lists and tables.

**The dev preview is not the production build.** `npm run dev` serves every screen (nothing is hidden),
injects no CSP, does not prerender and unregisters any service worker, so a dev-only bug cannot prove a
production-only one. Two dev plugins are coupled to Vite internals and must not be "simplified":
`stripViteHmrClientPlugin` removes the client script tag and `stubViteHmrClientPlugin` answers
`/@vite/client` with a stub, because HMR/WebSocket are deliberately off. The stub must keep
`updateStyle` and `removeStyle` real: every CSS import in dev is transformed into
`import { updateStyle } from '/@vite/client'`, so no-oping them served the entire preview unstyled
while `dist/` was fine (found and fixed in IMP-566). The first visit to a heavy route in dev compiles
hundreds of modules — Import/Export takes several seconds before it replaces its loading line — which is
a dev-server cost, not a production one.

**Performance posture.** Screens are lazy routes; icons are rewritten to per-icon ESM in dev to keep the
preview under mobile Chrome's memory ceiling; inline dev sourcemaps are stripped in the dev middleware;
the production build groups vendor React, icons, SQLite, zip, storage, domain foundations and the
registry into named chunks so the boot set stays flat, and `verify:chunks` ratchets boot chunk count,
largest chunk and precache size. `photoHydration` keeps only thumbnails in the snapshot and loads full
images through a bounded LRU.

**Printing.** `PrintPreviewModal` renders generated documents in a `srcDoc` iframe with
`sandbox="allow-same-origin"` and `referrerPolicy="no-referrer"`; script never runs, but the parent can
still read `contentDocument` to paginate and print. Native shells instead hand styled HTML to the
platform print bridge.

**Error containment.** `CrashErrorBoundary` is the app-level net; `DevelopmentErrorBoundary` contains
the developer console; `AsyncErrorToastHost` surfaces failed background work; `crashLogger` keeps a
ring buffer, records memory and produces the support bundle shown on the crash screen. A crash loop is
circuit-broken so the app does not reload forever.

**Front-end invariants.** No screen imports `src/storage` or `sql.js` (use the store or an
`@app/ports` port — `verify:layers` and the empty `ui-storage-coupling-budget.json` enforce it); no
domain maths inline (a calculation belongs in `@domain/*` with a test); no boot-file edits (SHA-256
lock); no new eager import into the shell.

**Barn UX & recovery guardrails (`BARN_UX_SPEC.md`, `BACKUP_RECOVERY_SPEC.md`).**
- `GettingStartedScreen` leads with a brief plain-English value summary, one-tap sample-rabbits explore shortcut, and clear device-transfer import path.
- Never hide core herd/breeding/tasks/pedigree, import/export, backups, `WipedStorageRecoveryModal`, or stability controls behind optional module toggles.
- `WipedStorageRecoveryModal` stays free of storage jargon (`IndexedDB`/`OPFS`) in user-facing copy and links directly to Settings self-rescue tools if automatic recovery fails.
- `PrintPreviewModal` (`Print / HTML`) never blocks printing for incomplete records (missing ARBA #, weight, ancestors); surface gentle links back to the animal editor.
- Quick-Entry animal lookup reuses the existing animal-display preference (`full name` / `short name` / `ear number`).
