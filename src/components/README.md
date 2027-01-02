# `src/components/` — Screens, Panels and Modals

The React presentation layer. Every screen is a function component that reads state from
`useWorkspaceStore()` (or an `@app/ports` port) and renders; it never opens storage, talks to `indexedDB`,
or imports `sql.js`. These are also the modules that must stay in React: the PWA is never migrated off
this stack.

## Route modules

One module per route in `routes/`. Each owns that route's `lazyNamedRoute` screen, its label and the
props the shell hands it, so adding a screen edits `routes/index.tsx` and never the boot-locked
`src/App.tsx` (or its `BOOT_ENTRY_LOCK_CHECKSUMS` hash).

`routeViews/` holds the lazy half of a route whose props builder is heavy: the screen and the builder
load together when the screen is opened, so neither sits in the boot chunk. Never static-import a
`routeViews/` module from a boot path, or the builder is back in the boot closure.

| File | Owns |
| --- | --- |
| `routes/index.tsx` | `ROUTES`, the total `ROUTE_VIEWS` record and `ROUTE_LABELS`; the shell mounts `ROUTE_VIEWS[route].render(routeContext)`. |
| `routes/types.ts` | `RouteRenderContext` and `RouteView`: the read-only contract every route module implements. |
| `routeViews/SettingsRouteView.tsx` | The Settings screen with its props builder, loaded lazily by `routes/settings.tsx` so the builder stays out of the boot chunk. |
| `routeViews/DevelopmentRouteView.tsx` | The developer console with its error boundary and props builder, loaded lazily by `routes/development.tsx`. |
| `routeViews/AdminRouteView.tsx` | The Admin screen with its plugin props builder, loaded lazily by `routes/admin.tsx` so `adminViewHost` and admin-only app data stay out of the boot chunk. |
| `routeViews/HiderHelperRouteView.tsx` | The Hide Module Helper page with its host data, loaded lazily by `routes/hider-helper.tsx`. |
| `routeViews/PromptsRouteView.tsx` | The Prompts Directory with its host services, loaded lazily by `routes/prompts.tsx`. |
| `routeViews/SuggestionsRouteView.tsx` | The Suggestions Backlog with its host services, loaded lazily by `routes/suggestions.tsx`. |
| `routeViews/WorkflowsRouteView.tsx` | The Workflows screen with its host data, loaded lazily by `routes/workflows.tsx`. |
| `routeViews/README.md` | The lazy route views: Admin, Development, Hide Module Helper, Prompts Directory, Settings, Suggestions Backlog and Workflows, their data owner, their module id and their import rules. |
| `routes/admin.tsx` | The Admin route: module ownership, prompts and backlog entry points. |
| `routes/bench.tsx` | The Bench route: fast sequential weights, BCS, trims and moves. |
| `routes/breeding.tsx` | The Breeding Lab route: COI checks, Punnett predictions and births. |
| `routes/crm.tsx` | The Client CRM route: buyer contacts, waitlist matching and reservations. |
| `routes/dashboard.tsx` | The Species Dashboard route: the active species' overview screen. |
| `routes/development.tsx` | The developer console route: diagnostics, connectivity probes and dev tools. Loads `routeViews/DevelopmentRouteView` lazily, so the props builder stays out of the boot chunk. |
| `routes/economics.tsx` | The Economics & 4-H Ledger route. |
| `routes/feed.tsx` | The Feed Ledger route: purchases, lot tags and biosecurity purge. |
| `routes/growth.tsx` | The Growth & Survival Lab route: comparative weight curves and litter survival charts. |
| `routes/herd.tsx` | The Herd Registry route: animal list and animal pages. |
| `routes/home.tsx` | The Home route: the multi-species workspace landing screen. |
| `routes/importExport.tsx` | The Import / Export Hub route: backups, restores, sync and exporters. |
| `routes/journal.tsx` | The Personal Journal route: date-organized notes with tags and ratings. |
| `routes/judge.tsx` | The Judge's Notebook route: show schedule, bids and expenses. |
| `routes/tasks.tsx` | The Tasks route: the species chore list with add, tick-off and delete. |
| `routes/shows.tsx` | The Shows & Events route: a species' show entries, placements, awards and E-Legs. |
| `routes/e-legs.tsx` | The E-Legs route: the leg ledger, judges, certificate numbers and certificate vault, with log-a-leg and add-certificate writes. |
| `routes/calendar.tsx` | The Calendar route: shows, chores and breedings on one month, read-only, with Month and Agenda views. |
| `routes/memo.tsx` | The Species Memo route: free-form per-species notes. |
| `routes/hider-helper.tsx` | The Hide Module Helper route: the module reference chart and live switch list. |
| `routes/pedigree.tsx` | The Pedigree Explorer route: the 3-8 generation ancestry tree. |
| `routes/prompts.tsx` | The Prompts Directory route, reached from Admin. |
| `routes/reports.tsx` | The Reports route: printable rosters and inventory summaries. |
| `routes/settings.tsx` | The Settings route: preferences, storage defense, sync and diagnostics. Loads `routeViews/SettingsRouteView` lazily, so the props builder stays out of the boot chunk. |
| `routes/suggestions.tsx` | The Suggestions Backlog route, reached from Admin. |
| `routes/README.md` | The route table: one module per route, its labels, its props and its read-only contract, its data owner, its module id and its import rules. |
| `DailyBarnWrapUpSheet.tsx` | The calm "Today's Wrap-Up" sheet: what was logged today, what slipped to tomorrow, and one Back Up Now button. Opening it changes nothing. |

## Shell, onboarding and recovery

| File | Owns |
| --- | --- |
| `HomeSpeciesScreen.tsx` | The landing screen: name the barn on first use, then pick a species; keeps the state and wiring and composes the summary strip, Week Ahead agenda and species cards in `home/`. |
| `GettingStartedScreen.tsx` | The three-step first run: workspace name, species kept, then empty workspace, sample herd or import. The root page only; a deep-linked page shows the empty-workspace notice instead. A small `Been here before?` helper opens the welcome-back step. Each card has a top-right accept-default control naming its default (`Use My Workspace`, `Use Rabbit`, `Use sample herd`, or `Use empty workspace` when the sample cannot fit); all optional choices stay visible below. |
| `WelcomeBackPanel.tsx` | The welcome-back step inside the Getting Started route chunk: asks what happened, names the backups this browser still holds, opens the existing backup-file loader, and carries `I'm new — set me up` back to first run without changing anything. |
| `EmptyWorkspaceNotice.tsx` | The card a deep-linked page shows before the workspace has records: it says the page is empty and gives one button back to Getting Started. |
| `SampleDataNotice.tsx` | The sample-data strip shared by Home and Settings: counts, one "Explore more" button (or "Load a sample herd" on an empty workspace) that opens a short chooser naming the species with no records and loads only the species the keeper picks, and one "Remove sample data — choose a species or all" drop-down with an option per added species plus Remove all. While a load or removal runs it says what it is doing and how long it may take, and the buttons read Loading… / Removing… until it settles. |
| `SampleDataNudges.tsx` | The gentle sample-data reminder: names species with real records beside samples on Home, and warns before an export that sample animals are included — dismissible, never a block. |
| `SampleParentWarning.tsx` | The one sample-parent warning shared by the animal editor, quick-add, pairing logger, litter registration and pedigree Assign Parent: offspring of a sample parent are sample data too. |
| `SampleDataModuleNote.tsx` | The one line a module hidden by the MVP cut shows in its empty state: this module has no sample data, because the herd fills Herd, Breeding, Tasks and Shows only. Shared so ten screens cannot drift into ten wordings (decision `2026-12-12-hidden-modules-stay-empty-with-a-note`). |
| `RouteHeading.tsx` | Renders the single page `<h1>` for the routes whose screens have no heading of their own, and drives the route title/focus chrome. |
| `BackControl.tsx` | The one way back on every keeper-facing sub-screen: a 44 px control at the top-left of the screen's top bar, labeled `Back` or `Back to <Place>` by the one label rule (`backControlLabel`). |
| `SpeciesDashboardScreen.tsx` | The at-a-glance hub for one species: pregnancies, today's chores, what needs attention. |
| `GeneticsScreen.tsx` | The Genetics Lab: carrier status across the herd, the coat sandbox and predicted pairing outcomes. |
| `TasksScreen.tsx` | The task list: open chores first, add, tick off, delete, and open the animal a chore belongs to. |
| `tasksScreen/shared.ts` | Shared task helpers and types: filters, due labels and tones, status words, the Tidy reminder check, a four-month date shift and bringing a saved-task banner into view. |
| `tasksScreen/OverdueTasksPanel.tsx` | The overdue tasks panel: push to tomorrow, clear overdue and the dated confirmation rows; state stays in the Tasks screen. |
| `tasksScreen/SeasonalChecklistPanel.tsx` | The seasonal checklist panel: ready-made barn-prep packs and their add preview; state stays in the Tasks screen. |
| `tasksScreen/TaskFormSection.tsx` | The add-chore form section: task title, due date, zone, linked animal and the save control; state stays in the Tasks screen. |
| `tasksScreen/TaskListPanel.tsx` | The task list panel: open and completed chores with tick-off, edit and delete actions; state stays in the Tasks screen. |
| `tasksScreen/TaskZoneFilter.tsx` | The zone and person filter control for the task list. |
| `tasksScreen/RecurringChoreControls.tsx` | The optional "Repeat every..." selector on the Add Chore form and the quiet text badge on a repeating chore row. |
| `tasksScreen/TasksHeaderSection.tsx` | The Tasks screen header: title, back control, print and breeding tick-sheet entries. |
| `tasksScreen/TasksToolbar.tsx` | The Tasks screen toolbar: search, status filters, bulk actions and import entry. |
| `ConfirmDeletePrompt.tsx` | The one inline delete row shared by Journal, Mileage, Economics, Feed ledger, the Judge notebook, Cold store and the Vault: a sentence that names the record and says whether it can be undone, then Yes, delete / Keep. Each caller keeps its own delete lock. |
| `ShowsScreen.tsx` | The show ledger for one species: show strings and entry deadlines, entered animals, placements, awards, judge notes, E-Leg certificates, and the entry-form and remark-card previews. |
| `shows/ShowsTransferCard.tsx` | Show transfer buttons on the Shows screen: Export Shows (.JSON) writes a kind/version file, and Import Shows (.JSON) saves new rows and reports rows read and rows added. |
| `CalendarScreen.tsx` | The Calendar screen: a read-only month of shows and entry deadlines, open chores and breedings, in Month and Agenda views, with a day panel and a show name that opens the Shows screen while that module is on. |
| `calendarScreen/CalendarAgenda.tsx` | The Calendar agenda view: the month's events as a dated list with add actions. |
| `calendarScreen/CalendarDayPanel.tsx` | The selected-day panel beside the month grid, listing that day's events and add actions. |
| `calendarScreen/CalendarMonthGrid.tsx` | The month grid wrapper that renders the Calendar screen's filtered weeks. |
| `calendarScreen/useCalendarScreen.tsx` | The Calendar state hook: month navigation, selected day, category filters, moon and weather options and derived weeks. |
| `ELegsScreen.tsx` | The E-Legs screen: each animal's effective legs toward the 3-leg Grand Championship target (the highest of imported, show and logged legs), the judges and certificate numbers, the certificate vault with viewing and adding, and one log-a-leg write. |
| `SpeciesHubBlocks.tsx` | The hub's block map, moved out of the screen unchanged: one section per block id in the order the screen hands over; ordering and handlers stay with the screen. |
| `SpeciesHubBlocks.tsx` | The hub's block map: each panel (tasks, breedings, cages, feed, shows) mounted from one typed deps object, so the screen keeps state and the block markup moves out of it. |
| `HubCardHeader.tsx` | The top row of a species hub card: the drag handle, the title area and the action buttons, shared by the five hub blocks with their original wrapper classes and action spacing. |
| `speciesDashboardStoreProps.ts` | The dashboard's store seam: narrows the facades to the screen's own key door and holds the adapter calls its panels take. |
| `herdScreenStoreProps.ts` | The herd registry's store seam: narrows the facades to the screen's own `Pick` door, derives nothing twice, and holds the adapter calls the screen takes in `bindHerdScreenActions`. |
| `developmentScreenStoreProps.ts` | The same seam for the developer console: shell, backup, sync, photo, species and data facades in, `DevelopmentScreen` props out. |
| `developmentScreenPorts.ts` | The developer console port seam: re-exports the app ports the screen reads (diagnostics, device capability, off-thread worker, PWA update) and their types. |
| `settingsScreenStoreProps.ts` | The same seam for Settings & Sync: shell, species, calendar, backup, photo and sync facades in, `SettingsAndSyncScreen` props out, with the `ics-calendar` gate kept in the builder. |
| `importExportHubStoreProps.ts` | The same seam for the Import / Export Hub: the store's import, export, backup and vault keys plus the shell's snapshot and navigation callbacks in, `ImportExportHubScreen` props out. |
| `CrashErrorBoundary.tsx` | The recovery screen (and support file) shown instead of a blank page after a crash. |
| `DevBuildBanner.tsx` | A dev-only strip in the shell that says when the working tree is ahead of the page you are looking at; a production build shows nothing. |
| `ActionNotice.tsx` | The short confirmation beside the control the keeper just used: sage success with a tick, terracotta error with a warning, and a chunky Dismiss button. Also exports `GoogleSignInNotice`, the calm warm-terracotta note shown wherever Google sign-in is offered: "Google sign-in is not ready yet", with a sentence that connecting may not finish and the rest of the app works without it. |
| `AsyncErrorToastHost.tsx` | The non-blocking notice when a background job fails or pauses. |
| `ShellModals.tsx` | The four app-level lazy dialogs the shell opens: calendar sync, storage recovery, health library and documentation. |
| `StorageWarningBanner.tsx` | The strip that says storage refused a save or lost a database, and to export a backup. |
| `ReadOnlySafeModeBanner.tsx` | The persistent top strip while Read-Only Safe Mode is on: the one notice, Export Backup, Open Developer Tools and an inline-confirm Exit Safe Mode (Cancel focused, Escape cancels). Loaded lazily with `ShellBanner` inside the existing shortcuts chunk. |
| `saveFailureScope.ts` | Which save area a failed save belongs to, from the action label the reporter carries ("save location R-04" -> cages, "save Weight entry" -> care); first match wins, and an area the line never claims falls through to `screen`. Lazy, beside the line, so the boot store keeps only the label. |
| `SaveFailureNotice.tsx` | The short "Not saved. Open the warning." line, mounted once per save area with that area's `SaveFailureScope`. It sticks to the bottom of its own area, so a keeper scrolled down a long screen still sees it, and its button brings the full message in the banner into view. |
| `DialogShell.tsx` | The one overlay element every dialog renders: `role="dialog"`, `aria-modal`, the accessible name and backdrop dismissal, with focus trapping left to `useAccessibleDialog`. Scroll bodies put the More above / More below cues in flow so they never cover a field. |
| `DialogFooter.tsx` | The Cancel and submit buttons at the bottom of the five CRM dialogs and three judge modals: one shared footer that keeps each site's button order, classes, disabled state and labels. |
| `HubPageHeader.tsx` | The heading row shared by the Genetics, Calendar and E-Legs module hubs: icon and title on the left, one description line, and the Back to Home control. |
| `RecordField.tsx` | The one-label-above-control field row shared by the animal editor, litter outcome and pairing logger forms. |
| `DuplicateAnimalHint.tsx` | Quiet, non-blocking reminder shown while adding an animal if another record has a similar name or the same ID; never blocks saving or steals focus. |
| `GlossaryTermButton.tsx` | A small "?" button that opens a plain-English explanation and short farm example for a technical breeding or barn term, with no internet required; the dialog uses a body portal and returns focus to the trigger on close. |
| `common/NextTattooChip.tsx` | Optional 1-tap "Use next" tattoo/ear-tag chip for new animals, with a compact inline editor for each species' ID pattern; never overwrites typed values or existing records. |
| `common/QrCardScannerModal.tsx` | Scans a printed cage or animal QR card with the camera when supported, or lets the keeper paste the card link by hand; uses the native `BarcodeDetector` only and stops camera tracks and timers on close. |
| `common/UndoToastBanner.tsx` | The small bottom bar offering a one-tap Undo button after a reversible change, or a plain message if Undo could not run; never steals focus on appear. |
| `common/VarietyIdentifierModal.tsx` | 3-step guided variety identifier modal; never auto-saves or overwrites the genotype and only fills the variety when the keeper presses Use. |
| `PrimaryNav.tsx` | The desktop primary navigation: real anchors, filtered once, and the parent route lit for a nested screen. |
| `PrimaryNavEnhanced.tsx` | The row of screen links in the top bar on a wide screen: real anchors keep prerendered screens crawlable, in-app clicks stay instant, a nested route lights its parent, and it renders nothing when no entry is enabled. |
| `MobileBottomNav.tsx` | The phone bottom bar: one grid track per rendered button, safe-area and 44px targets from the shell CSS, parent lit for a nested screen. |
| `MobileBottomNavEnhanced.tsx` | Customizable phone bottom bar (up to 4 pinned screens) plus a More sheet with every remaining enabled screen, Quick Find and slot customization. |
| `QuickJumpDialog.tsx` | The Quick-Jump Finder (`/` or `Ctrl/Cmd+K`, or the Find button): type a screen name, animal name, ear # or tattoo, open task or memo pad to jump there offline; the index is built lazily only while the dialog is open. |
| `QuickJumpHost.tsx` | Lazy Quick-Jump host: owns the global `/` and `Ctrl/Cmd+K` triggers and renders the lazy finder. |
| `quickJump/useQuickJumpIndex.ts` | Builds the active-only Quick-Jump index (enabled screens, live animals, open tasks, memo pads) and ranks up to 25 matches for the typed query. |
| `quickJump/README.md` | The Quick-Jump parts: the results list, shared data and types, and the index builder, its data owner, its module id and its import rules. |
| `PwaInstallBanner.tsx` | The shell's install offer: one line on a phone, the full line at `sm` and up, the in-flow tap note that replaces the bar while it shows, and the one persisted dismissal flag. |
| `InstallTapNotice.tsx` | The exact install tap lines and the in-flow note that takes the bar's place under the header, never covering it. |
| `WipedStorageRecoveryModal.tsx` | Detecting browser-cleared storage and offering recovery instead of an empty barn. |
| `wipedStorageRecovery/useWipedStorageRecovery.ts` | The recovery dialog's state and handlers: restore the latest local backup, a Backup Copy, offloaded animals or an uploaded backup, confirm an unsealed older backup, and reset to sample or empty data. |
| `wipedStorageRecovery/README.md` | The wiped storage recovery parts: the three visual sections, the shared pieces and the recovery controller hook, its data owner, its module id and its import rules. |
| `AboutModal.tsx` | What the app is, and the statement that records stay on the device. |
| `HelpDocumentationModal.tsx` | In-app help: one honest sentence that the guides are still being written, and no guide content on screen. Its module data holds the drafted keeper docs (`KEEPER_HELP_DOCS`: Active, Archived, and Retired; Backups, Restore and Backup Copies; Weights and Weigh-ins; Breeding and Kindling; Litters and Kits; Tasks and the Master Task List; Care Journal Entries), not displayed yet. The `documentation` module owns this file and ships hidden, so a release build stubs it out and no door opens it. |
| `ShortcutsHelpDialog.tsx` | The keyboard quick reference: sixteen rows, each route row dropped while its screen is hidden, and the way into the guides only while the `documentation` module is on. Its own lazy chunk, so hiding the guides cannot take it out of the release. |
| `TopMenu.tsx` | The hamburger menu dropdown: Settings, Developer, Import/Export, Admin, Memo Pad, Refresh, Search and Documentation. Loaded only when the menu opens, so its items and icons stay out of the boot chunk. |
| `DeveloperRescueLink.tsx` | The link from any rescue/recovery screen to the Developer page and Read-Only Safe Mode, so a recovery screen points at the help tools without reaching into routing. |
| `shows/ShowDayPackingSection.tsx` | The show-day packing checklist and truck-load card: pick a show, tick off packed items, with active withdrawal holds flagged. |
| `shows/ShowsScreenEditorModal.tsx` | The show editor modal (fields, results, withdrawal warning, footer). |
| `shows/showsScreenFormHandlers.ts` | Show create and edit handlers and result and certificate upload handlers for the Shows screen. |
| `shows/showsScreenHandlers.ts` | Show create, edit, delete, result, upload, validation and save handlers for the Shows screen. |
| `shows/ShowsScreenModals.tsx` | The entry-form / remark-cards print preview and the E-Leg certificate lightbox. |
| `shows/showsScreenSaveHandlers.ts` | Show validation, save, submit and document-preview handlers for the Shows screen. |
| `shows/showsScreenState.ts` | Shared state types for the Shows screen parts, including the state object and handler context. |
| `shows/showsShared.ts` | Shared class constants and small helpers for the Shows screen parts. |
| `shows/useShowsScreen.ts` | All the state, memos and handlers for the Shows & Events screen. |

## Herd, animals and species

| File | Owns |
| --- | --- |
| `HerdScreen.tsx` | The herd page's composition shell: it owns the remaining state, handlers and effects, and composes the panels, list and overlays below. |
| `herd/HerdScreenView.tsx` | The herd screen's render and its care-log, show-leg and print-preview actions; state and hooks stay in `HerdScreen`. |
| `herd/TreatmentPresetStrip.tsx` | The saved treatment preset strip on the herd care form, with apply, delete and confirm controls. |
| `herd/herdScreenView/HerdBulkActionBarSection.tsx` | The herd bulk action bar section shown while animals are ticked. |
| `herd/herdScreenView/HerdFilterBar.tsx` | The herd screen's search, filter tabs, saved views and breed, sex and age filters. |
| `herd/herdScreenView/HerdListCardSection.tsx` | The herd list card section: virtualised animal rows with photos, conflicts and tick boxes. |
| `herd/herdScreenView/HerdListHeader.tsx` | The herd list header: save-failure notice, hidden-from-active hint and carrier filter. |
| `herd/herdScreenView/HerdOverlaysSection.tsx` | The herd screen's overlays: animal editor, cold store, print preview, sale sheet, compare and QR scanner. |
| `herd/herdScreenView/HerdPendingDraftBanner.tsx` | The banner that offers to reopen a waiting animal editor draft. |
| `herd/herdScreenView/HerdProfilePanel.tsx` | The selected animal's profile panel inside the herd screen. |
| `herd/herdScreenView/HerdToolbarActions.tsx` | The herd screen's toolbar actions: add animal, quick add, batch tools and QR scan entries. |
| `herd/herdScreenView/useHerdScreenView.ts` | The herd screen view's state hook, assembling the derived data, handlers and panel state. |
| `herd/herdListCardProps.ts` | Shared props type for the herd list card and its row sub-components. |
| `herd/HerdListCardRow.tsx` | one animal row in the herd list card (checkbox, photo, name, badges, weight). |
| `herd/HerdListCardRowDetails.tsx` | the name, badges and subtitle column of one herd list row. |

| `herd/herdSelectors.ts` | The herd list's derivation maths — filter-tab counts, the filter+sort pass, the virtual-window slice, the carrier-lineage maps and the COI map — as pure functions the screen memoises. |
| `herd/useHerdFilterState.ts` | The herd list's state — search query, filter tab, sort order, carrier filters, ticked ids and the batch-delete flag — as one action-typed reducer with memoised setters that still accept a value or an updater. |
| `herd/useHerdBreedFilters.ts` | The herd list's breed, sex and age filter state plus the breed-menu refs, split out of `HerdScreen`. |
| `herd/useHerdCareLogForm.ts` | The quick cage-side care and weight log form state and its reset helper, split out of `HerdScreen`. |
| `herd/useHerdPrintState.ts` | The herd screen's print preview, certificate and batch print form state, split out of `HerdScreen`. |
| `herd/useHerdViewData.ts` | The herd screen's derived view data — withdrawal and whole-herd counts, genetics and carrier derivations, filtered and breed-scoped lists, visible facet counts, active-animal logs and show summary, wool and weight points, offspring, allele and carrier analysis, virtual-window slice, COI and carrier maps, checked-id sets — plus the e-leg lightbox and visible-care-log state with their locks and the selection, care-log-reset and scroll effects, split out of `HerdScreen`. |
| `herd/useHerdPhotoHydration.ts` | The herd screen's photo-hydration effects — the print preview's pedigree or birth-certificate photo, the family portrait's family photos, the batch-print photos and the breeder showcase photos, split out of `HerdScreen`. |
| `herd/useHerdScreenInteraction.ts` | The herd screen's interaction state and effects — the animal editor and sample-data ask, the pending editor draft banner, the first-animal arrival ask, and the cold store and species-settings modal flags, split out of `HerdScreen`. |
| `herd/HerdListCard.tsx` | The herd list card — the header row, virtualised animal rows with their tick boxes, withdrawal and conflict chips, the footer count and the taught empty state. |
| `herd/HerdBulkActionBar.tsx` | The bulk action bar shown while animals are ticked: batch print, growth compare, archive/restore, species migration, the two-step delete and clear. |
| `herd/HerdBulkActionDialogs.tsx` | The three small dialogs behind the herd bulk bar — assign a cage, set a status or For Sale flag, and log one care or weight entry — each with a count preview, inline validation and a keyboard-safe close; the bar owns the store writes. |
| `herd/HerdSaleSheetModal.tsx` | The herd's Sale Sheet dialog — options, a sandboxed preview of the sheet and the offline `.html` download. |
| `herd/ThermalLabelPresetChips.tsx` | Three one-tap buttons in the cage card print preview to switch between Big-Print, QR Barn Card and Show Carrier Tag layouts. |
| `herd/HerdCarrierFilter.tsx` | The list's carrier finder — disclosure-mode select, trait search with its datalist, the match count and the clear button. |
| `herd/HerdSavedViewsBar.tsx` | Saved 1-tap filter view chips above the Herd filter tabs, plus an inline "+ Save View" form and inline delete confirmation. |
| `herd/CompareTwoAnimalsModal.tsx` | Read-only side-by-side comparison table for two selected animals to help pick holdbacks without editing either record. |
| `herd/ParentScorecardCard.tsx` | Compact read-only scorecard showing confirmed litters, live born, weaned, survival rate, best litter, average weaned, days since last litter and dam rest status; hidden when there are no litters. |
| `herd/AnimalProfileView.tsx` | The full animal profile page — header and actions, vital cards, genetics, pedigree, photos, care journal, shows and sales panels. |
| `herd/AnimalTimelineSection.tsx` | Chronological "Lifetime Highlights" timeline inside an animal's profile, with category filter chips, newest/oldest sort toggle and Show more pagination. |
| `herd/animalProfile/AnimalProfileBreeding.tsx` | The animal profile's doe breeding and litter section: Start a breeding, each breeding event and the litter outcome rows; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalProfileCare.tsx` | The animal profile's weight sparkline, care journal, wool harvests and notes section; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalProfileGallery.tsx` | The animal profile's multi-photo gallery section; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalProfileGenetics.tsx` | The animal profile's coat color genotype, carrier disclosures and allele inference section; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalProfileHeader.tsx` | The animal profile's identity, core facts and action bar; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalProfileLineage.tsx` | The animal profile's parents and offspring lineage links; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalProfileShows.tsx` | The animal profile's show honors, Grand Champion progress and e-leg certificates; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalProfileTop.tsx` | The animal profile's top action row, status banners and offloaded-animal block; moved out of `AnimalProfileView`. |
| `herd/animalProfile/AnimalExitDialog.tsx` | One calm dialog to record an exit — Sold, Deceased, Culled or Rehomed. |
| `herd/animalProfile/AnimalProfileMemorial.tsx` | The calm Memorial Keepsake card shown on a deceased, retired or archived animal's profile. |
| `herd/animalProfile/WeightRangeBadge.tsx` | Shows a text-and-symbol breed weight range badge beside an animal's weight. |
| `herd/HerdOverlays.tsx` | Every overlay the herd page opens: the sample-data question, the animal editor, cold store, print preview, species migration, wool harvests and the E-Leg lightbox. |
| `herd/HerdDeferredDialogs.tsx` | Lazy entry for the herd dialogs that open after the screen is up: shares one later chunk for the compare and sale-sheet modals. |
| `herd/herdScreenViewPrintImports.ts` | Re-exports the domain print and show helpers the herd screen view uses, keeping its import graph small. |
| `AnimalEditorModal.tsx` | Add/edit one animal, with species-matched sire and dam pickers. |
| `herd/LegEntryButton.tsx` | The E-Legs button on the herd screen; owned by the hidden `e-legs` module, so the build stubs it out while the module is off. |
| `hub/PrintableReportsButton.tsx` | The `Printable Reports` door on the Import / Export Hub; the `reports` module's button on a screen that stays, so `MODULE_MOUNTED_PANELS.reports` stubs it out while the module is hidden. |
| `hub/HubCalendarImportSection.tsx` | The 2C calendar file import card with its review button. |
| `hub/HubExternalImportsSection.tsx` | The 2B external-platform importers and the paper/PDF OCR scanner, with the own-export notice. |
| `hub/HubImportsHeader.tsx` | The Imports banner with its title, refusal alert, feedback line and backup notice. |
| `hub/HubNativeRestoreSection.tsx` | The 2A native restore card: Merge/Restore/Replace doors, CSV import, draft and passphrase prompt. |
| `hub/HubRestoreInspectionPanel.tsx` | The backup check dry-run panel: counts, warnings, replace/merge effects and the confirm buttons. |
| `hub/hubImportsClasses.ts` | The shared class strings the imports cards use so every title and stat card matches. |
| `hub/hubImportsTypes.ts` | The shared types for the Imports panel and the backup restore locks it reads. |
| `herd/AnimalEditorSections.tsx` | The animal editor's form sections — identity and the duplicate-tattoo guard, sex/status and ownership, the sold, loss and cull details, the for-sale showcase block and the lineage parents; presentational, with every value, setter, ref and guard condition owned by the modal. |
| `herd/animalEditorSections/classification.tsx` | The animal editor's herd status and ownership classification fields. |
| `herd/animalEditorSections/saleLoss.tsx` | The animal editor's sold-stock details and mortality/loss details fields. |
| `herd/animalEditorSections/visibility.tsx` | The animal editor's visibility toggles and for-sale showcase panel. |
| `animalEditor/AnimalEditorPhotoSection.tsx` | The animal editor's photo strip — the file input, the staged-count and compression-savings line, the error banner and the removable staged thumbnails; presentational, with the staged photos, optimizer busy flag and input ref owned by the modal. |
| `animalEditor/AnimalEditorOffloadPrompt.tsx` | The OPFS `/cold` offload prompt shown after a Sold/Deceased save — keep in the Archived tab, or compress photos and care logs into a cold-store bundle; presentational, driven by the modal's prompt and offload call. |
| `animalEditor/DeleteAnimalDialog.tsx` | The screen before a delete: the animal's exact use counts, Keep it, Archive it as the recommended choice, and Delete anyway small and last; the delete step asks for the keeper's own backup and names what the marker keeps (name, id, registration, offspring and breeding links) and what is lost (record, photos, weights, breeding history). Presentational, the modal owns the write. |
| `animalEditor/AnimalEditorSpeciesFields.tsx` | The animal editor's species identity fields — the shared Breed picker and variety, plus the Cages module's cage/pen field while `cages` is on; presentational, with the form state and occupancy evaluation in the modal. |
| `BreedPicker.tsx` | The typeable combobox shared by Add Rabbit Record's Breed and Variety / Color fields and Bench Quick Add's Breed field: arrow opens without focusing the input, the list caps at five rows with its own scroll, opens upward when it cannot fit below, stays clear of the dialog footer, and reads the published keyboard state rather than stale visual-viewport numbers after keyboard close. |
| `animalEditor/AnimalEditorCageField.tsx` | The Cages module's cage/pen assignment field in the animal editor — label, cage suggestion list and live occupancy/capacity reading; mounted by `AnimalEditorSpeciesFields` only while `cages` is on, and stubbed out of the keeper build while hidden. |
| `animalEditor/AnimalEditorCageFieldPluginProps.ts` | Standalone prop contract for the `cages` plugin package: the inputs the cage assignment field takes from the animal editor, with only types crossing the boundary. |
| `animalEditor/AnimalEditorFooter.tsx` | The animal editor footer: age warning, Delete Animal flow, unsaved-changes ask row and Cancel/Save buttons; extracted from `AnimalEditorModal` with `describeDeletedAnimal`. |
| `animalEditor/AnimalEditorSaveFeedback.tsx` | Save-time messages inside the animal editor: active withdrawal status, withdrawal and capacity warning boxes, concurrent-conflict alert and save-failure alert. |
| `animalEditor/EditorWarning.tsx` | The shared warning box for the editor's save-time alerts, with headline, detail and action buttons. |

| `animalEditor/AnimalEditorGeneticsSection.tsx` | The animal editor's genetics body — species genotype field, locus builder and variety-preset staging, rufus intensity, and the hidden-trait carrier disclosures with clearance proofs; presentational, with every value, setter and handler owned by the modal. |
| `animalEditor/useAnimalEditorForm.ts` | The animal editor's form state as one action-typed reducer — the 41 edited fields, their initial values from the animal and species defaults, and memoised setters that still accept a value or an updater. |
| `animalEditor/useAnimalEditorConflictState.ts` | The animal editor modal's warning prompts and remote-sync state — offload, withdrawal and capacity prompts, the concurrent-conflict banner, and applying a newer copy of the animal to the form. |
| `animalEditor/useAnimalEditorFieldInputs.ts` | The animal editor modal's field inputs — weight unit and weight error, the three birth-date boxes, and the species labels, currency and age warning shown beside them. |
| `animalEditor/useAnimalEditorGeneticsRules.ts` | The animal editor's genetics and carrier rules: genotype parsing, variety presets and carrier-trait helpers. |
| `animalEditor/useAnimalEditorModalUnits.ts` | The animal editor modal's unsaved-changes guard and its photo picker, kept together as two small hooks. |
| `animalEditorModalDomainRules.ts` | Re-exports the domain rules the animal editor uses: custom-field sanitizing, breed spelling, littermate drafts, date checks, guard messages, conflict error and withdrawal warning. |
| `animalEditor/EarNumberCollisionDialog.tsx` | The dialog that replaces a silent duplicate-ear-number save — it lists the clashing animals at the species' uniqueness level and offers Edit, a link to the species settings and Add anyway, which saves with the fix-later marker; the modal owns the collision check and the save. |
| `AnimalPhotoGallery.tsx` | The profile photo gallery with downscaling and full-size viewing. |
| `PhotoCompareDialog.tsx` | The Before & After photo compare dialog opened on demand from `AnimalPhotoGallery`: side-by-side or slider modes, dated photo pickers and an optional date stamp; it reads stored photos only, never writes or re-encodes them. |
| `animalPhotoGallery/AnimalPhotoEmptyState.tsx` | The empty photo drop zone, or the photos-off notice on a low-memory device. |
| `animalPhotoGallery/AnimalPhotoLightbox.tsx` | The full-screen photo viewer with step arrows, caption and close button. |
| `animalPhotoGallery/AnimalPhotoPrimaryPicker.tsx` | The primary-photo prompt, Compare 2 Photos button and thumbnail strip shown with 2+ photos. |
| `animalPhotoGallery/AnimalPhotoShowcase.tsx` | The active photo tile with cover controls, step arrows, caption editor and delete confirmation. |
| `animalPhotoGallery/AnimalPhotoUploadHeader.tsx` | The animal photo section header, upload button, footprint line and error notices. |
| `animalPhotoGallery/galleryText.ts` | The one restore hint the photo gallery shows when a synced photo has no bytes on this device. |
| `animalPhotoGallery/photoDisplayPrefs.ts` | Remembers, per animal, the keeper's cover photo focal point; a browser-only display preference. |
| `VetPacketButton.tsx` | The Vet Visit Packet button on an animal profile: opens a one-page printable summary of weights, care notes and active withdrawal holds in the print preview; hidden until the `vet-visit-packet` module is on and stubbed in the keeper build. |
| `SearchableParentPicker.tsx` | Searchable parent selection, including archived animals on request. |
| `CarrierTraitCombobox.tsx` | Type-ahead multi-select for suspected/confirmed carrier traits. |
| `SpeciesEditorModal.tsx` | A species' biological schedule (gestation, milestones), master task list, and — when the host supplies the settings writer — its 2–3 character calendar-import code, saved with the species through the shared `calendarImport` settings. |
| `SpeciesMigrationModal.tsx` | Move animals and linked records to another species. |
| `speciesMigration/FooterActions.tsx` | The Back, Next and Move buttons at the bottom of the species migration dialog. |
| `speciesMigration/MigrationPreview.tsx` | Shows what the species migration will move before the keeper confirms it, in configure and confirm steps. |
| `speciesMigration/TargetSpeciesPicker.tsx` | Lets the keeper pick a predefined species or type a custom one to migrate into. |
| `speciesMigration/useSpeciesMigration.ts` | The migration form state and rules: movable animals, connected pedigree family, target options, validation and confirm write. |
| `speciesMigration/README.md` | The species migration dialog parts: the target species picker, migration preview, footer actions, shared styles and types, and the form state and rules hook, its data owner, its module id and its import rules. |
| `ColdStoreModal.tsx` | Retired herds packed into archive files, with restore. |

## Breeding, genetics and analytics

| File | Owns |
| --- | --- |
| `BreedingScreen.tsx` | The breeding workspace: pair selection, possible coat colors, logging. |
| `BreedingCalendarPanel.tsx` | The offline month calendar with moon phases and the opt-in weather strip. |
| `breedingCalendar/BreedingCalendarPanelPart1.tsx` | The breeding calendar header: month controls, title, event counts and view toggles. |
| `breedingCalendar/BreedingCalendarPanelPart2.tsx` | The breeding calendar summary strip: weather prompt, month event counts and legend. |
| `breedingCalendar/BreedingCalendarPanelPart3.tsx` | The optional online 7-day weather forecast drawer for the breeding calendar. |
| `breedingCalendar/BreedingCalendarPanelPart4.tsx` | The breeding calendar month grid and selected-day details panel. |
| `breedingCalendar/useBreedingCalendarPanel.ts` | The breeding calendar state hook: month, selected day, moon phases, holidays, weather cache and events. |
| `breedingCalendar/README.md` | The breeding calendar split parts: header, summary strip, weather drawer, month grid, shared props and state hook, their data owner, their module flag and their import rules. |
| `CalendarIntegrationModals.tsx` | Google Calendar dispatch dialogs and their offline fallback. |
| `CalendarImportModal.tsx` | Calendar-import review: matched rows from an `.ics` file or from entries a caller already fetched (`initialEvents`, same matcher), every entry behind one checkbox, three answers per row (use a herd animal, create the animal the title names, or skip), a named count of the rows that stay behind, and an injected `onCreateBreedings` write path that creates breedings only for confirmed rows (read-only when the host supplies none). |
| `calendarImport/CalendarImportSections.tsx` | Thin entry for the calendar import dialog: re-exports the dialog body and its helpers from `CalendarImportSectionsBody.tsx`. |
| `calendarImport/CalendarImportSectionsBody.tsx` | Thin entry for the calendar import dialog body: re-exports `icsRefusal`, `icsTextCapRefusal`, `emptyCalendarKindFor` and the default dialog from `calendarImportBodyHelpers.tsx`. |
| `calendarImport/calendarImportBodyHelpers.tsx` | The calendar import dialog render — modal shell and chrome, date window, file picker, status and empty states, review list and apply panel — plus the `.ics` line and event-cap refusal helpers; moved out of `CalendarImportModal`. |
| `calendarImportWrite.ts` | The one writer behind both calendar-review doors: saves the animal a title names (name and species from the row), then writes the breeding through the store's cascade so it reaches the Breeding page's month grid. |
| `CoatExplorerSandbox.tsx` | What-if pairing playground for coat colors. |
| `ColoredGenotypeDisplay.tsx` | Color-coded genotype rendering with its legend. |
| `ColorGeneticsNotice.tsx` | The inline "this is a prediction, not a certainty" note. |
| `PairingComparisonMatrix.tsx` | One animal side by side with several partners. |
| `pairingComparisonMatrix/CandidatePickerPanel.tsx` | The candidate picker panel: search, same-breed and visible-select actions and the toggle list of partner animals. |
| `pairingComparisonMatrix/ComparisonControlsRow.tsx` | The comparison controls row: anchor animal and role, sync from logger, sort, COI filter and danger-risk toggle. |
| `pairingComparisonMatrix/ComparisonSummaryStrip.tsx` | The summary strip that states how many pairings matched the filters out of all evaluated pairings. |
| `pairingComparisonMatrix/ComparisonTableSection.tsx` | The compared-pairings table: expandable rows, filters and the action that loads a pairing in the logger. |
| `pairingComparisonMatrix/GoalFinderPanel.tsx` | The goal finder panel: target variety, COI limit, carrier-free filter and ranked best pairs for the goal. |
| `pairingComparisonMatrix/PairingComparisonMatrixHeader.tsx` | The matrix header with the anchor role toggle and the Compare / Goal Finder mode switch. |
| `pairingComparisonMatrix/README.md` | The pairing comparison matrix parts: the header, controls, candidate picker, summary, table, goal finder, host, shared types and index, its data owner, its module id and its import rules. |
| `FounderAndHeritabilityPanel.tsx` | Founder contribution and trait heritability readouts. |
| `GrowthAndSurvivalLab.tsx` | Weight-gain and litter-survival charts. |
| `GrowthAndSurvivalScreen.tsx` | Dedicated page wrapper for `GrowthAndSurvivalLab` with back-to-breeding navigation and page heading. |

## Pedigree, printing and import/export

| File | Owns |
| --- | --- |
| `PedigreeScreen.tsx` | The pedigree explorer (three to eight generations). |
| `pedigree/EmergencySummaryDialog.tsx` | Print-ready Emergency Print Herd Summary dialog listing each animal's name, tag, sex, parents, birth date and status without extra downloads. |
| `pedigree/PedigreeGapFinderModal.tsx` | Lists active animals closest to a full 3-generation pedigree so keepers can fill the highest-payoff missing ancestor records first. |
| `pedigree/TransferPacketExportDialog.tsx` | Exports one animal and its 3- or 4-generation pedigree as an offline `.pedigree-transfer.json` file with no private seller data. |
| `Descendants.tsx` | The Descendant Poster button on the Pedigree offspring strip: shows child, grandchild and descendant counts, opens a printable descendant chart, and has an Active only box; owned by the hidden-by-default `descendants` module and stubbed in the keeper build. |
| `LinebreedingMap.tsx` | The optional Linebreeding Map layer on the Pedigree canvas: letter badges and counts on repeated ancestors, a legend with Sire and Dam counts, and tap-to-highlight with dimmed copies and Escape to clear; owned by the hidden-by-default `linebreeding-map` module and stubbed in the keeper build. |
| `PrintPreviewModal.tsx` | Sandboxed print preview of pedigrees and cage cards, and the one place a PDF download asks about characters the font cannot print. |
| `printPreview/FooterActionRow.tsx` | The print preview footer action row, re-exporting the shared `PreviewToolbar` under the split name. |
| `printPreview/HeaderBlock.tsx` | The optional module badge shown in the print preview header. |
| `printPreview/PdfPrintWarningBanner.tsx` | Host for the PDF print warning dialog, mounted by the print preview. |
| `printPreview/PreviewStageBlock.tsx` | The print preview stage block, re-exporting the shared `PreviewStage` under the split name. |
| `printPreview/attempts.ts` | Guards and runs print-preview file actions, including the share-sheet timeout. |
| `printPreview/usePrintPreviewFileActions.ts` | The print-preview share, download and PDF action hook. |
| `printPreview/usePrintPreviewLogoSummary.ts` | The print-preview logo and summary hook: loads, optimizes and remembers the breeder logo. |
| `printPreview/usePrintPreviewPrintStage.ts` | The print-preview print-stage hook: builds the scoped print document and triggers printing. |
| `printPreview/usePrintPreviewZoom.ts` | The print-preview zoom hook: fit zoom, pinch and wheel zoom, and document sizing. |
| `printPreview/README.md` | The print preview split parts: the footer action row, header badge, PDF warning banner, stage block, file-action guards, shared types and the file-action, logo, print-stage and zoom hooks, its data owner, its module id and its import rules. |
| `Watermark.tsx` | Optional watermark panel in the print preview: enable, custom label, year and position controls for shared cards, with saved preferences; hidden when the `pedigree-cards` module is off. |
| `PrintPreviewButton.tsx` | The Print button and the print preview it opens, shared by the Breeding Tick Sheet and task-list print buttons; each caller builds its document and keeps its own filter state. |
| `PdfPrintWarningDialog.tsx` | Names the field, the value and the characters a PDF would lose, and offers go back or print with the marks. |
| `print-preview/PreviewToolbar.tsx` | Print-preview title row: close, per-export toggles, zoom, share/download/PDF, copy summary, e-mail and print. |
| `print-preview/PedigreeStylePanel.tsx` | Pedigree export bar: format switch, orientation, colour/border/layout presets, quick styles, genotype/weight switches and the breeder logo. |
| `print-preview/BinderOptionsPanel.tsx` | Binder bar: cover/signature, species overview, health/litters, shows/kinship, photos, colour mode and archived switch; also exports the hidden `binder` module's WO-62 controls (divider tabs by breed/sex/cage section and the Ink-Saver black-and-white toggle). |
| `print-preview/BatchPrintPanel.tsx` | Batch-print bar: layout picker, paper mode, cut lines, genotypes, weights, photos, QR codes and breeder footer. |
| `print-preview/PreviewNotices.tsx` | Preview notice rows: extra toolbar content, genetics reminder, file-action error and blocked-print banner. |
| `print-preview/PreviewStage.tsx` | Scrolling viewport, sizer and sandboxed iframe that render the preview document. |
| `print-preview/printPreviewTypes.tsx` | `PrintPreviewModalProps`, `PrintPreviewController`/`PrintPreviewBindings` and the file-action types the panels take `Pick` slices of. |
| `printPreviewGestures.ts` | The print preview's pinch, Ctrl/Cmd-wheel and pan listener wiring, taking the modal's refs and zoom callbacks (IMP-553). |
| `PedigreeOcrScannerPanel.tsx` | Paper-pedigree OCR from a photo or scanned PDF, queued for review. |
| `ExternalImporterPanel.tsx` | Importing from other apps (including the two-file HerdBoss export) with staged files. |
| `ImportExportHubScreen.tsx` | The single place for backups, imports, device-to-device sync and exports. |
| `AnimalSubsetExportPanel.tsx` | Preview and download a small JSON file with only the chosen animals and their linked ancestors; used by the herd bulk bar and the Import/Export hub. |
| `importExport/useImportExportHubScreenState.ts` | The Import / Export Hub screen's own local state, state-owned refs, effects and state-only handlers, lifted out of `ImportExportHubScreen` as one hook with a flat return tuple. |
| `UnifiedBackupVaultPanel.tsx` | Every backup the app holds, with restore and export. |
| `unifiedBackupVault/UnifiedBackupVaultCards.tsx` | The header, warning and action cards of the Local Backups panel. |
| `unifiedBackupVault/UnifiedBackupVaultCompareModal.tsx` | The compare and backup-check modal wiring for the Local Backups panel; lazily loads the dialog and diff. |
| `unifiedBackupVault/UnifiedBackupVaultList.tsx` | The Local Backups list: Backup Copies and rolling fallback rows with restore, delete and check confirmations. |
| `unifiedBackupVault/useUnifiedBackupVaultController.ts` | State and actions for the Local Backups panel. |
| `unifiedBackupVault/README.md` | The Local Backups (vault) parts: the header, warning and action cards, the vault list, the compare modal, the shared constants and helpers, and the controller hook, its data owner, its module id and its import rules. |
| `backup/BackupCompareModal.tsx` | Read-only preview dialog comparing a saved backup with the live herd before a restore; Escape closes, focus moves into Close on open and returns to the trigger on close. |
| `backup/BackupSafetyCheckCard.tsx` | Plain-English 3-2-1 backup safety check card with the real vault check date, an honest Downloads reminder, the keeper-logged USB/SD copy date and short Android/computer copy steps; never invents unverified dates. |
| `CloudAppFolderSyncPanel.tsx` | The optional cloud app-folder sync panel with a stop switch. |

## Barn operations

| File | Owns |
| --- | --- |
| `BenchScreen.tsx` | The fast sequential chore-entry screen down a row of cages. |
| `BenchTreatmentPresetChips.tsx` | Quick-fill chips on the Bench care form that apply a saved treatment preset for the current species. |
| `bench/BenchQuickAddModal.tsx` | Compact barn-side Quick Add Animal modal with Dam recent-litter lookup. |
| `bench/BenchEmptyQueue.tsx` | The Bench empty state when no animal matches the filters, with Add and Reset Bench Filters actions; markup moved from `BenchScreen` and state kept in the host. |
| `bench/BenchEntryCard.tsx` | The active Bench entry card: the working-on bar, animal identity banner, entry form with notes and the save/next action footer; markup moved from `BenchScreen` and state kept in the host. |
| `bench/BenchHeaderSection.tsx` | The Bench header: back link, entry date, sheet reset, row and herd filters, breed chips, focus modes and session progress; markup moved from `BenchScreen` and state kept in the host. |
| `bench/BenchQueueList.tsx` | The Bench walkthrough queue: the tappable list of animals with cage, name, ID, sex, weight and session status; markup moved from `BenchScreen` and state kept in the host. |
| `bench/benchClasses.ts` | The shared Tailwind class strings for the Bench screen, kept in one table so every Bench panel uses the same buttons, inputs and cards. |
| `bench/benchHelpers.ts` | Small pure Bench helpers: the focus mode list, the short cage-code label shown where a photo would be, and shared button and icon props. |
| `WeightUnitSelect.tsx` | Shared weight field (number box and unit drop-down) used by every screen that types a weight: Bench, Quick Add, Care Journal, the animal editor, litter milestones, goal curves, wool harvests and processing logs. Compact unit labels (lb/oz, lb#oz, lb, kg, g) keep both 44px targets on one line with a 16px gap at 200% phone width. |
| `SchedulerGantt.tsx` | The drag-and-drop barn timeline, priority warnings and device reconciliation. |
| `schedulerGantt/SchedulerGanttImplementation.tsx` | The scheduler gantt component itself — the drag-and-drop timeline, priority warnings and device reconciliation panel; re-exported by `SchedulerGantt.tsx`. |
| `schedulerGantt/GanttPrintSheetButton.tsx` | The Print Timeline button, 2-Week / 30-Day range picker and lazy print preview for the printable Gantt wall sheet. |
| `schedulerGantt/ganttPrintLazy.ts` | Lazy loader for the Print Timeline button, hosted in the excluded `PrintUi` chunk so the Tasks Gantt chunk stays small. |
| `schedulerGantt/SchedulerGanttChart.tsx` | The scheduler gantt chart render — the day grid, task lane rows and drag/resize bars; state and handlers stay in `SchedulerGanttImplementation`. |
| `schedulerGantt/SchedulerGanttP2pDrawer.tsx` | The collapsible Local P2P / LAN outbox reconciliation drawer — pairing tokens, status, sync conflicts and manual reconcile controls; state and handlers stay in `SchedulerGanttImplementation`. |
| `schedulerGantt/README.md` | The scheduler Gantt parts: the implementation, chart, P2P drawer, print sheet button, lazy loader and shared drag state, its data owner, its module id and its import rules. |
| `JournalScreen.tsx` | The private, date-organised journal per species. |
| `journal/JournalEditorActions.tsx` | The Journal editor Cancel and Save/Create action buttons, moved from `JournalScreen`. |
| `journal/JournalEditorAttachments.tsx` | The Journal editor's tags input with preview chips and linked-animal checkboxes, moved from `JournalScreen`. |
| `journal/JournalEditorForm.tsx` | The Add/Edit Journal Entry dialog form with title, date, color, rating, pin, body, tags, linked animals and save actions; moved out of `JournalScreen`. |
| `journal/JournalEditorToolbar.tsx` | The Journal editor formatting toolbar, emoji bar, write area and rich-text preview; moved out of `JournalScreen`. |
| `journal/JournalEmptyState.tsx` | The Journal empty or no-match panel with its create or reset button; moved out of `JournalScreen`. |
| `journal/JournalEntryCard.tsx` | One Journal timeline card with its rating, pin, edit, delete, body, tags and linked animals; moved out of `JournalScreen`. |
| `journal/JournalEntryDeleteControl.tsx` | The Journal entry delete button and its confirm prompt; moved out of `JournalScreen`. |
| `journal/JournalEntryTimeline.tsx` | The month-and-date grouped Journal entry list; moved out of `JournalScreen`. |
| `journal/JournalHeaderSection.tsx` | The Personal Journal header, back and memo links, and export/create buttons; moved out of `JournalScreen`. |
| `journal/JournalRichTextBody.tsx` | The safe rich-text body renderer for a Journal entry, with checklist toggles; moved out of `JournalScreen`. |
| `journal/JournalSearchFilterSection.tsx` | The Personal Journal search box, rating/pin filters, color categories and month jump; moved out of `JournalScreen`. |
| `journal/JournalSummaryStats.tsx` | The four Personal Journal summary stat cards; moved out of `JournalScreen`. |
| `journal/editorState.ts` | The Journal editor state shape and the two small helpers that create or load an entry draft; moved out of `JournalScreen`. |
| `SpeciesHubBlocks.tsx` | The species-hub block map: task, breeding, cage and show panels wired to the dashboard's handlers. |
| `speciesHubBlocks/otherBlocks.tsx` | The species hub breedings, cages, shows and feed blocks, moved out of `SpeciesHubBlocks` unchanged. |
| `speciesHubBlocks/tasksBlock.tsx` | The species hub tasks block, moved out of `SpeciesHubBlocks` unchanged. |
| `FacilityPenBoard.tsx` | The visual cage/hutch/pasture board by barn row and occupancy. |
| `FacilityPenBoardPluginProps.ts` | Standalone prop contract for the `cages` plugin package: the inputs the full facility pen board takes from the dashboard, with only types crossing the boundary. |
| `speciesDashboard/CageOccupantChipsPluginProps.ts` | Standalone prop contract for the `cages` plugin package: the inputs the cage occupant chips take from the Cages & Pens list, with only types crossing the boundary. |
| `speciesDashboard/CagesNewCageFormPluginProps.ts` | Standalone prop contract for the `cages` plugin package: the inputs the Add Location form takes from the species hub, with only types crossing the boundary. |
| `speciesDashboard/SpeciesCagesHeaderPluginProps.ts` | Standalone prop contract for the `cages` plugin package: the inputs the Cages & Pens card header takes from the species hub, with only types crossing the boundary. |
| `speciesDashboard/SpeciesCagesListPluginProps.ts` | Standalone prop contract for the `cages` plugin package: the inputs the Cages & Pens list takes from the species hub, with only types crossing the boundary. |
| `facility/FacilityPenCard.tsx` | One pen card on the board: label, capacity, occupants, feed and maintenance strips, edit and assign mounts. |
| `facility/FacilityPenEditDraft.tsx` | The inline pen editor and `buildEditDraftFromCage`, moved out of the board verbatim. |
| `facility/FacilityPenAssignment.tsx` | The + Assign menu and the soft over-capacity confirmation it raises. |
| `facility/README.md` | The facility pen editor parts: the inline pen editor, its draft state and save flow, its data owner, its module id and its import rules. |
| `ReportsScreen.tsx` | The species reports built from stored records. |
| `reportsScreen/EmptyStates.tsx` | The empty states for ReportsScreen: no species added, and a report with no rows. |
| `reportsScreen/ReportTable.tsx` | The virtualised results table and footer for ReportsScreen. |
| `reportsScreen/ReportsDirectory.tsx` | The searchable report directory column and its no-match state. |
| `reportsScreen/ReportsPreview.tsx` | The right-hand report preview pane with header, export controls, search and the results table. |
| `reportsScreen/useReportsScreen.ts` | The Reports screen's state hook: species and report selection, search, rows, export and print preview. |
| `SpeciesMemoScreen.tsx` | The permanent per-species scratch pad. |
| `FeedLedgerScreen.tsx` | Feed stock, lot numbers from a photo, expiry clearing. |
| `feed-ledger/feedLedgerDerived.ts` | The feed ledger's derived lists and file helpers: batch filter, lot trace, manufacturer directory matches, CSV download and copy-phone reset. |
| `tasks/TasksCsvImportCard.tsx` | Brings a Task List Spreadsheet back in, previews the rows first, and says what was imported, what was already here and which rows were refused. |
| `WoolHarvestPanel.tsx` | Wool/fiber harvests scored on the IAGARB scale (lazy-loaded). |
| `WoolHarvestPanelPluginProps.ts` | Standalone prop contract for the `wool` plugin package: the inputs the wool and fiber panel takes from the animal record, with only types crossing the boundary. |
| `bench/BenchTableMode.tsx` | The Bench batch weight table, the Cards / Table view toggle, and their state hook. |
| `feed-ledger/FeedLedgerBatchModalFormSections.tsx` | The feed batch form mill lot, brand, quantity, cost and notes fields. |
| `feed-ledger/FeedLedgerBatchModalOcrCapture.tsx` | The feed batch modal tag-photo capture box, OCR progress bar, candidate lot chips, stored photo preview and raw OCR text. |
| `feed-ledger/FeedLedgerBurnRateCard.tsx` | The feed burn-rate card: estimates how long feed batches last and the run-out forecast from allocations and animal count. |
| `journal/JournalEntryPhotoControl.tsx` | Add, view and remove one optional photo on a journal entry. If photo storage is blocked or full, a plain notice says so and the entry text stays untouched. |
| `journal/JournalOnThisDayCard.tsx` | A small card above the journal timeline that shows entries from this same calendar day in earlier years. It hides itself when no earlier year matches today. |
| `journal/README.md` | The Journal split parts: the editor, timeline, search and filter, summary stats and On This Day card, its data owner, its module id and its import rules. |
| `speciesDashboard/dashboardClasses.ts` | Shared class strings for the species dashboard cards and buttons, kept in one place for the precached dashboard chunk. |
| `speciesDashboard/TodaysWrapUpLauncher.tsx` | The calm "Today's Wrap-Up" button on the species dashboard. It opens the summary sheet only when the keeper presses it; nothing opens by itself. |

## Money, clients and shows

| File | Owns |
| --- | --- |
| `ClientCrmScreen.tsx` | Buyers, waitlists, reservations and deposits. |
| `client-crm/CrmClientPicker.tsx` | The "Saved Client" picker shared by the CRM reservation and waitlist dialogs. |
| `EconomicsLedgerScreen.tsx` | Project costs, income, yields and 4-H/FFA book figures. |
| `economics/economicsModals/LedgerEntryModal.tsx` | The add/edit ledger entry modal. |
| `economics/economicsModals/ProcessingModal.tsx` | The add/edit meat and pelt processing log modal. |
| `economics/economicsModals/ProjectBookModal.tsx` | The add/edit youth project record book modal. |
| `economics/economicsModals/ReceiptLightboxModal.tsx` | The receipt photo lightbox modal. |
| `economics/economicsModals/useEconomicsModals.ts` | The values and handlers behind the economics overlay modals. |
| `MileageTaxPanel.tsx` | Mileage logging and the IRS-ready report inside the ledger. |
| `mileageTax/MileageEntryFormBottom.tsx` | The lower half of the mileage entry form: rate presets, odometer and deduction preview fields. |
| `mileageTax/MileageEntryFormTop.tsx` | The upper half of the mileage entry form: trip date, purpose, route, miles and odometer fields. |
| `mileageTax/MileageEntryModal.tsx` | The add/edit business mileage trip dialog. |
| `mileageTax/MileageKpiCards.tsx` | The four mileage summary cards: deductible trips, miles, parking and tolls, and deduction. |
| `mileageTax/MileagePurposeBreakdown.tsx` | The mileage breakdown by trip purpose. |
| `mileageTax/MileageToolbar.tsx` | The mileage panel toolbar: add trip, year and purpose filters, print and export actions. |
| `mileageTax/MileageTripList.tsx` | The mileage trip ledger with search, edit, delete confirmation and the empty state. |
| `mileageTax/useMileageTaxPanel.ts` | The Mileage & Tax panel's combined state and action hook. |
| `mileageTax/useMileageTaxPanelActions.ts` | Save, delete, filter and print actions for the Mileage & Tax panel. |
| `mileageTax/useMileageTaxPanelState.ts` | The Mileage & Tax panel's state: form, filters, summary, filtered trips and report HTML. |
| `mileageTax/README.md` | The Mileage & Tax panel parts: the toolbar, KPI cards, purpose breakdown, trip ledger, entry modal, shared props, state and action hooks, its data owner, its module id and its import rules. |
| `JudgeNotebookScreen.tsx` | The optional show-judge workspace with printable contracts. |
| `SuggestionsBacklogScreen.tsx` | Offline idea capture and review. |
| `client-crm/BuyerMessagesPanel.tsx` | One-tap buyer messages. Pick a buyer record and a template, edit the wording if needed, then Copy the text or open an SMS or email draft. Nothing sends by itself. |

## Settings and developer tools

| File | Owns |
| --- | --- |
| `SettingsAndSyncScreen.tsx` | Preferences, calendar setup, appearance and the tools launchers. |
| `HealthReferencePanel.tsx` | Health links, the vet-PDF folder pointer and its backup reminder. |
| `HealthWatchUi.tsx` | The lazy-loaded "Watch Closely" control for an animal page and the compact Health Watch card for the species dashboard: pins an animal for 3 or 7 days, then clears, extends or opens its care journal. |
| `healthReference/HealthReferenceBackupReminder.tsx` | The reminder strip for backups of the external vet-PDF folder, with Mark Backed Up Today, Snooze and cadence controls. |
| `healthReference/HealthReferencePdfFolder.tsx` | The local vet-PDF folder pointer: connect, re-authorize, refresh, disconnect, search and upload controls. |
| `healthReference/HealthReferencePdfList.tsx` | The searchable list of local vet PDFs with preview and Save / Share Copy actions. |
| `healthReference/healthReferencePanelStateType.ts` | The `HealthReferencePanelState` shape shared by the panel hooks and part components. |
| `healthReference/useHealthReferencePanel.ts` | The Health Reference panel's combined state and actions hook. |
| `healthReference/useHealthReferencePanelActions.ts` | The action bundle joining the folder and wiki action hooks. |
| `healthReference/useHealthReferencePanelActionsFolder.ts` | Folder, PDF preview and upload actions for the Health Reference panel. |
| `healthReference/useHealthReferencePanelActionsWiki.ts` | Wiki-link and source-policy actions for the Health Reference panel. |
| `healthReference/useHealthReferencePanelState.ts` | The Health Reference panel's state hook: folder entries, preview, form drafts, wiki source lists and reminder state. |
| `HealthReferencePanelPluginProps.ts` | Standalone prop contract for the `healthReference` plugin package: the inputs the Health Reference library takes, including the vet-PDF folder storage port, with only types crossing the boundary. |
| `DeviceCapabilityCard.tsx` | What this device/browser can manage, with storage and memory warnings. |
| `ImageCompressionNotice.tsx` | What the chosen image quality costs in storage. |
| `DevelopmentScreen.tsx` | The developer/troubleshooting console workspaces. |
| `DevelopmentErrorBoundary.tsx` | Fault containment for those developer screens. |
| `DevelopmentErrorBoundaryImpl.tsx` | Contains faults inside the developer screens, so a problem there cannot take down the rest of the app; logs crash telemetry and lets the keeper recover locally or exit safely. |
| `development/useDevelopmentScreenHandlers.ts` | The Developer screen's action handlers: storage quota probe, OPFS export canary, orphan temporary-file sweep, vault sync flush, idle worker stop, update policy choice, test diagnostic event, pre-reset backup download, and the guarded purge, clear, wipe and factory-restore actions. |
| `development/RescueBundlePanel.tsx` | The one-tap Rescue Bundle controls on the Developer page and the quiet link in Backup Copies: one read-only button gathers the diagnostics, error logs, database image, JSON mirror, rolling safety copies and storage lane summary into one zip. |
| `development/RescueBundlePanelPluginProps.ts` | Standalone prop contract for the `rescue-bundle` plugin package: the inputs the Rescue Bundle card and backup link take from the app, with only types crossing the boundary. |
| `BootLogPanel.tsx` | The "Boot and crash log" card beside Logs & Support: the last twenty openings and every boot notice in full, newest first, with one button that copies the whole record as plain text. |
| `DiagnosticsAndSupportPanel.tsx` | Crash and memory collection into one support file; the composition shell over the nine `diagnostics/` cards and the group guards. |
| `diagnostics/useDiagnosticsBindings.ts` | Every hook, handler, probe, lock and reset-phrase gate behind the diagnostics panel, returning one typed binding bag. |
| `diagnostics/diagnosticsTypes.ts` | The diagnostics props interface and the live-log filter union. |
| `diagnostics/DiagnosticsMetricsCard.tsx` | Diagnostics card: stored logs, errors/crashes, memory alerts and live JS heap. |
| `diagnostics/DiagnosticsStorageCard.tsx` | Diagnostics card: honest storage persistence and native-container truth. |
| `diagnostics/DiagnosticsRetentionCard.tsx` | Diagnostics card: retention window and verbose-mode controls. |
| `diagnostics/DiagnosticsSupportExportCard.tsx` | Diagnostics card: support-bundle options, TXT/JSON/.ZIP exports, share sheet and mailto. |
| `diagnostics/DiagnosticsLogViewer.tsx` | Diagnostics card: the expandable live log viewer with its three filters. |
| `diagnostics/DiagnosticsPhotoPrunerCard.tsx` | Diagnostics card: photo footprint analysis and the orphan-attachment pruner. |
| `diagnostics/DiagnosticsDatabaseHealthCard.tsx` | Diagnostics card: self-service health scan and non-destructive repair. |
| `diagnostics/DiagnosticsCacheRecoveryCard.tsx` | Diagnostics card: connection reset and corrupted-cache recovery with its phrase gate. |
| `diagnostics/ScopedCacheResetPanel.tsx` | The path-scoped cache and service-worker reset on the Developer page: previews which browser caches and workers belong to this deployment path, clears only those, and leaves sibling deployments, herd records and photos untouched. |
| `diagnostics/ScopedCacheResetPanelPluginProps.ts` | Standalone prop contract for the `scoped-cache-reset` plugin package: the inputs the Scoped Cache Reset panel takes from the Developer page, with no imports. |
| `diagnostics/diagnosticsSupportBundleTypes.ts` | The support bundle parameter type and the mailto link builder for the built bundle. |
| `diagnostics/useDiagnosticsLogTransfer.ts` | Downloading the support log text or JSON, and copying the support text. |
| `diagnostics/useDiagnosticsSupportBundle.ts` | The support bundle builder — include options, heavy-bundle and quota warnings, the built bundle share or download, and the mailto link to attach it. |
| `diagnostics/useDiagnosticsSupportLogActions.ts` | The support text and log helpers — retry and retention settings, the support email field, downloading or copying the log text and JSON, and the copied notice timer. |
| `diagnostics/HerdTidyWizardModal.tsx` | Calm step-by-step "Clean Up My Herd" card for fixing missing birth dates, ear tags and sex without hunting through profiles; species-isolated with inline validation and concurrent-edit re-checks. |
| `diagnostics/README.md` | The crash-log and support panel parts: the binding hook, the nine cards, the support bundle and log transfer hooks, the types, the scoped cache reset and the herd tidy wizard. |
| `PromptsDirectoryScreen.tsx` | The prompt inventory and what each prompt is for. |
| `AdminBuildStamp.tsx` | The admin-owned stamp at the top of Settings: the version, the running build's reference and, when `/build.json` names a different entry chunk, an "Outdated copy" line with a Reload. Hidden with the `admin` module. |
| `LostAndFoundPage.tsx` | The owner's pre-release look at the screens, dialogs and error states nobody sees for months: one row each, a link or a Show me panel that renders the real component, a Mark as seen control, and a 30-day summary. Drawn inside the Admin chunk; the seen log is the browser's own copy plus `src/domain/adminSeenLog.json`. |
| `MarkdownLite.tsx` | A small dependency-free Markdown renderer (headings, lists, tables, fenced code, quotes, inline bold/code/links) for the Admin operator pages, so they read as formatted text rather than raw source. |
| `ActiveSpeciesSwitcher.tsx` | The "Species:" bar above a species workspace, lifted out of the boot-locked shell. It decides for itself whether it belongs on the route: hidden on Home, Settings, Import/Export, Developer and every Admin-owned screen (`showsSpeciesSwitcher`), so a new Admin sub-page needs no shell edit. |
| `AdminScreen.tsx` | The owner's toolkit: a list of doors to the prompts directory, the suggestion backlog, the module reference and the workflows directory (all four leave Settings), plus the in-place Simulate errors, Storage Stress, Lost & Found and Run pages. Hiding `admin` takes the page and every screen it owns with it. |
| `AdminWorkflowsScreen.tsx` | The Admin -> Workflows page: every GitHub workflow grouped by the work it does, each row opening that file's own `PART 1 — FOR HUMANS` summary and saying plainly when a workflow has none. Read-only, owned by `admin` through the `workflows` module. |
| `AdminInstallerBuildsPage.tsx` | The Admin Installer builds page, opened in place by `AdminScreen`: newest successful Android APK and Windows installer runs on `main`, plain Fresh/Stale with reasons, newer in-progress notice, run commit, build date, artifact names with expiry state, exact run Artifacts and workflow links, plain failure card with retry, and a Quick-add photo pack card that downloads, validates and caches `admin-quick-add-pack.json` on this device for offline Admin Quick Add. Public GitHub API reads, no token, no record writes; the pack cache is local only. |
| `AdminQuickAddPanel.tsx` | The Admin-owned **Admin Quick Add** button and inline panel at the top of Add Rabbit Record: presets 5/10/25/50 and custom 1–200, fresh random `qadd-` rabbits with varied text fields, cached-pack photos or text-only fallback, and a Clear button that removes only `qadd-` rows. Declared in `MODULE_MOUNTED_PANELS.admin`, so a keeper build stubs it to `() => null` and drops the button. |
| `AdminQuickAddPanelHost.tsx` | Host wrapper for Admin Quick Add: supplies the app callbacks and is stubbed to `() => null` with the hidden `admin` module, so `adminViewHost` and its admin-only data leave the keeper build. |
| `ModuleReferenceScreen.tsx` | The module chart: a read-only table of every registered module in four groups — framework, framework modules that travel with Admin, content, and the modules that cannot be hidden — each with what hiding it really does, plus a quick jump to any group. Owned by `admin`. |
| `FactoryResetPanel.tsx` | The shared factory reset: says what will be deleted and that it cannot be undone, offers a backup download, and needs the typed phrase `ERASE EVERYTHING` from `@domain/developmentGuardrails` before it calls `@app/ports/factoryWipe` and opens the first-run screen. Rendered by the Settings page and the Storage Stress page; a later placement adds the same element. Not the developer console's sample-herd restore. |
| `SimulateErrorsPage.tsx` | The Admin Simulate errors page: eight tiles (save did not hold, storage full, ArrayBuffer memory failure, OCR failure, offline, update-check failure, boot panic, unhandled render error) fail a real storage, connectivity, update or OCR seam or throw into the real CrashErrorBoundary or DevelopmentErrorBoundary, say what will happen and which recovery route to look for, log a SIMULATED entry, and show a global SIMULATED marker with the one Stop all simulations button; a reload clears every fault. Loaded lazily by the Admin route and kept out of the precache, so it leaves a keeper build whole and adds no static chunk edge. |
| `StorageStressPage.tsx` | The Admin Storage Stress tool: four named sizes that write generated herd rows into their own species, `Find the edge` that writes growing batches until the browser refuses or the tool's cap is reached (100,000 rows or 2 GiB written by the run, whichever comes first) and names the rows and bytes at that point; Clear removes every marked row in its own "Remove the set" section, Export, a progress line and a report that names quota, a refused contiguous block or a crash. Detonate, Clear and the growing run each ask once, in the page, before they act; a safe size runs on one press. Drawn inside the Admin chunk, so it leaves a build with Admin. |
| `HumanAttentionRegisterPage.tsx` | The owner's tick-list page, opened in place from Admin and sorted by topic into release checks, version and modules, build and browsers, first-run and phone wording, Herd and Shows, Reports and Economics, imports and offline, pedigree and printing, repo and housekeeping, accounts and secrets, repository settings, and device proofs. Ticks are local convenience only. Rendered inside the `admin` chunk; `verify:human-register` keeps its rows current. |
| `RunPage.tsx` | The Admin run page, opened in place: the four plan counts from the committed `adminPlanRunSummary` snapshot, the queue plan by plan, and two short Markdown blocks that point at `docs/decisions/decisions.json` and state whose permissions the page talks about. Read-only — no store, no writes; the admin module hides it in the live build. |
| `TeamworkViewerPage.tsx` | The Admin Teamwork viewer, opened in place by `AdminScreen`: lists the four team files (Team README, State of play, Ownership, Landed) and renders the selected file with `MarkdownLite` from its copy in the build under `assets/teamwork/`; read-only, shows an alert when a copy cannot be loaded, and leaves the build with the hidden Admin module. |
| `ModuleBadgeInspector.tsx` | The off-by-default Module Badge inspector: a locally remembered switch plus the pill every route screen and every route-less panel (health reference, calendar modals, OCR, binder, backup vault) renders, printing its exact `AppModuleId` so an unfinished screen can be found before a release; a panel whose header corner already holds a control takes the pill inline instead of over it. Shell routes that are not modules render no badge, and the shared print modal prints one only for the preview that names its module. |
| `ModuleBadgeInspectorHost.tsx` | Host wrapper for the Module Badge inspector: binds `@app/moduleHiderIds` and the safe local storage port to `ModuleBadgeInspector`, so screens and components import the bound API here. |
| `ModuleOwned.tsx` | Zero-layout `display: contents` ownership wrapper that gates a mounted panel on `isModulePanelOn(moduleId)` and tags active DOM with `data-module-owner` / `data-module-label` for the inspector and screen inventory. |
| `ModuleOwnershipInventory.tsx` | Read-only "This screen's module ownership" card mounted beside the badges toggle in `ModuleMaintenanceSection`: scans `document.body` on open/refresh (no polling) and groups elements by nearest `[data-module-owner]`. |
| `HideModuleHelperPage.tsx` | The Hide Module Helper page: one screen for both halves of module hiding — the module chart (Module reference) and the live switch list (Show Module Badges, filters, copyable `MODULE_STATUS` block) — reached from the Admin "Hide Module Helper" door. Each half is an independent disclosure whose heading is the toggle, so both can be folded away, compared open side by side, or one parked while the other is used. One title, no duplicate control. |
| `EngineExtractionSection.tsx` | The fourth disclosure on the Hide Module Helper page: which `@engine`/`@features` packages are meant to leave with their proving gate, how the module chart splits into reusable, app-shell and content, and the commands that decide readiness. Read-only, stateless — renders `@app/engineExtractionReport`. |
| `ModuleMaintenanceSection.tsx` | The switch list the Hide Module Helper page carries: the full framework-then-content module table with live active/hidden status, an active/hidden filter, the Show Module Badges toggle, and a copyable `MODULE_STATUS` block. Read-only — hiding stays a one-word edit in `moduleHiderIds.ts`. |
| `UiItemSwitchesSection.tsx` | The one-off UI item switches section on the Hide Module Helper page: lists every tracked module-less UI item from `uiItemSwitches.ts` with its id, location, description, active/hidden filter and copyable `UI_ITEM_SWITCHES` block. |

## Rules

- **No storage imports.** Screens read through `useWorkspaceStore()` or an `@app/ports` port;
  `scripts/ui-storage-coupling-budget.json` must stay empty and `verify:layers` enforces it.
- **Dialogs** use `useAccessibleDialog` for focus trapping/restore, and `useAsyncSubmitLock` for any
  action that writes, so a double tap cannot submit twice.
- **Lazy routes.** Screens are loaded through `lazyRoute`; a new screen is registered there, not
  imported eagerly into the app shell.
- **No domain maths inline.** A calculation belongs in `@domain/*` with a test; the component renders
  the result.

## Verification

```bash
npm test -- src/components       # render/smoke suites for the Tier A screens
npm run verify:layers            # import direction and UI coupling budget
npm run verify:readmes           # this README names every module in this folder
```

## Sections extracted from the largest screens

Each of these is a presentational piece lifted verbatim out of a screen, with the values and
callbacks it already read passed in as props. The screen still owns the state; the file owns the markup.

| File | Holds |
| --- | --- |
| `SpeciesHubBlocks.tsx` | The Species Hub's extracted block map — the memoised header, cage, pairing, chore-row, checkoff, feed and show blocks the dashboard mounts, so each one is imported once and handed its handlers from the screen. |
| `speciesDashboard/SpeciesDashboardOverlays.tsx` | The per-species Settings section and the species hub's overlays — facility board, print preview, species editor and migration dialogs, the show editor and the E-Leg certificate; one `deps` object carries every value the screen owns, so state, handlers and guard conditions stay with the screen. |
| `speciesDashboard/CagesNewCageForm.tsx` | The Cages & Pens "Add Location" card — eleven fields, the collapsible feedlot / maintenance section, Cancel and Save; field state, the section flag and the submit handler stay with the screen. |
| `speciesDashboard/SpeciesFeedBlock.tsx` | The Feed Inventory & Lot Ledger card body — heading row, recall banner, three stock figures and the first three lots; batches, the summary memo and navigation stay with the screen. |
| `speciesDashboard/SpeciesShowWithdrawalWarning.tsx` | The amber warning in the show editor when a medication withdrawal period overlaps the show date, with Adjust Selection and Save Show Anyway; presentational, with the pending warning and submit lock kept by the screen. |
| `speciesDashboard/SpeciesShowFieldsGrid.tsx` | The top of the show editor — name, location, sanctioning body, date, entry deadline, notes, the archive toggle and the entered-animal checkbox picker with its photo error; all fields and setters stay with the screen. |
| `speciesDashboard/SpeciesShowFooter.tsx` | The show editor footer — the entered-animal hint plus Cancel and Save/Saving; presentational, reading the submit lock, the photo busy marker, the edit-mode id and the entered animals from the screen. |
| `speciesDashboard/SpeciesShowResultsEditor.tsx` | The per-animal results rows inside the show editor — placement, awards, judge notes, legs and points, and the E-Leg certificate vault with its uploads and previews; the results state and handlers stay with the screen. |
| `speciesDashboard/SpeciesShowsList.tsx` | The shows list — empty state and each show row with its leg badges, details, Entry Form / Remark Cards / edit / delete actions and E-Leg thumbnails; the handlers and lightbox stay with the screen. |
| `speciesDashboard/SpeciesShowEditorHeader.tsx` | The show editor dialog's heading row — Award title switching between Add and Edit, explanation line and the close button; the submit lock and close handler stay with the screen. |
| `speciesDashboard/SpeciesShowsHeader.tsx` | The "Shows & Events" header row — drag handle, title with block number, species subtitle, reorder controls and Add Show; the editor state and reorder wiring stay with the screen. |
| `speciesDashboard/SpeciesCagesList.tsx` | The Cages & Pens list body — each location's row with occupancy and occupants, edit/remove buttons, the inline edit form, the quick-assign select and the over-capacity prompt; every value, setter, lock and handler stays with the screen. |
| `home/HomeSummaryStrip.tsx` | The landing screen's four-metric summary strip — species count, active gestations, open tasks and startup setting — cut out of `HomeSpeciesScreen`, with `summaryPicker` state and the heading focus kept by the screen. |
| `home/HomeWeekAheadAgenda.tsx` | The landing screen's Week Ahead card — next 7 or 14 days, horizon switch, species filter, ICS and Google Calendar export — cut out of `HomeSpeciesScreen`, with open, horizon and filter state kept by the screen. |
| `home/HomeSpeciesCard.tsx` | One Home species card — drag grip, linked species name, sample badge, card number, Open Hub button and reorder arrows — cut out of `HomeSpeciesScreen`, with drag state, card order and alert rows kept by the screen. |
| `home/HomeSpeciesCardAlerts.tsx` | The species card's six alert boxes — withdrawal holds, babies due soon, records needing attention, over-capacity cages, due tasks and the memo reminder — cut out of the card unchanged. |
| `home/homeScreenProps.ts` | `HomeSpeciesScreenProps`, the input list shared by the screen and its sibling extracts, in a leaf module so the imports do not cycle. |
| `home/homeClasses.ts` | Shared Home class strings used by the screen and its sibling extracts to stay under the bundle ceilings; values match the original literals. |
| `home/README.md` | The Home landing screen parts: the summary strip, the Week Ahead agenda, the species cards and their alert boxes, the shared props type and class strings, its data owner, its module id and its import rules. |
| `speciesDashboard/CageOccupantChips.tsx` | The animal chips inside a cage row of the Cages & Pens list — the name opens the animal, the × removes it; presentational, with the unassign lock and store call kept by the screen. |
| `speciesDashboard/SpeciesCagesHeader.tsx` | The "Cages & Pens" header row — drag handle, title with over-capacity/maintenance/low-feed flags, Board/List switch, Expand, QR cards and Add Location; presentational, with the view mode, form flag and QR print kept by the screen. |
| `speciesDashboard/SpeciesBreedingsBlock.tsx` | The "Upcoming Kindlings & Active Pairings" card — pairings, their dates and COI, the Breeding Lab button and each pairing's post-birth shift button; presentational, with the reorder controls, recalc lock and store call kept by the screen. |
| `speciesDashboard/TaskRowChrome.tsx` | One chore row's header (checkoff slot, title, due date, animal link, "opened from calendar" note) and its calendar/copy/delete buttons — presentational, with the flags and handlers kept by the screen. |
| `speciesDashboard/TaskCheckoffTray.tsx` | A breeding chore row's checkoff — the palpation outcome buttons and the birth tray that records live/stillborn counts — presentational, with the open tray and its fields kept by the screen. |
| `speciesDashboard/NewTaskForm.tsx` | The Add Chore form under the task board — presentational, with the field state kept by the screen. |
| `speciesDashboard/SpeciesTaskListPrintButton.tsx` | The "Print list" button beside the List / Gantt toggle — opens the one-page print preview of the open chores; it owns the preview's open state and loads the shared preview modal lazily, so the hub's chunk does not grow. |
| `WithdrawalPoster.tsx` | The hidden withdrawal strip and Print Hold Board button mounted by the species dashboard; it owns the poster preview state and loads the print modal lazily. |
| `WithdrawalPosterPluginProps.ts` | Standalone prop contract for the `withdrawal-poster` plugin package: the inputs the withdrawal hold strip takes from the species dashboard, with only types crossing the boundary. |
| `tasks/TasksPrintButton.tsx` | The "Print task list" button on the Tasks screen — opens the print preview of the rows the screen is showing right now, with the same filter and order; it owns the preview's open state and imports the shared preview modal statically, as the Breeding Tick Sheet button does. |
| `tasks/README.md` | The Tasks parts: the CSV import card and the print button, its data owner, its module id and its import rules. |
| `speciesDashboard/SpeciesPulseStrip.tsx` | The species dashboard's summary metrics, route cards and links. |
| `speciesDashboard/BackupDrillReminderStrip.tsx` | A calm, dismissible monthly strip that reminds you to run the read-only "Test My Latest Backup" check when the last verified check is older than 30 days or never run. |
| `speciesDashboard/QuickSnapPhotoButton.tsx` | One button on the species dashboard that opens the camera, then asks which animal the photo is for before saving it. |
| `speciesDashboard/useSpeciesDashboardDerived.ts` | The dashboard's derived view values: active gestations, open tasks, upcoming shows, alerts, cage occupancy and facility board. |
| `speciesDashboard/SpeciesAttentionAlerts.tsx` | The needs-attention and over-capacity notices. |
| `speciesDashboard/CertificateLightbox.tsx` | The E-Leg certificate dialog, driven by the screen's accessible-dialog ref. |
| `calendar/MonthGrid.tsx` | The shared month grid — seven weekdays, moon and holiday markers, event chips and the selected day — used by both the breeding calendar and the Calendar screen; one grid, one set of markers. |
| `calendar/README.md` | The shared month grid module: its purpose, the day cells and markers it renders, its data owner, its module id and its import rules. |
| `herd/HerdCareJournal.tsx` | The herd screen's care/show-leg log form, entry history and weight sparkline. |
| `herd/HerdBatchPrintPreview.tsx` | The batch print preview and its HTML, page-count and file-name memos. |
| `herd/WeightTrendSvg.tsx` | The weight sparkline SVG and its ARIA labeling. |
| `herd/HerdLegLightbox.tsx` | The herd screen's E-Leg certificate lightbox. |
| `herd/HerdModalSuspenseBoundary.tsx` | The Suspense boundary that keeps a lazy modal from blanking the herd screen. |
| `development/DestructiveResetLab.tsx` | The developer console's destructive-reset lab section. |
| `development/DevelopmentHeader.tsx` | The console header: engine and schema badge, back-to-settings, the hub links and the collapse-or-open-everything control. |
| `development/ReadOnlySafeModePanel.tsx` | The Developer page toggle for Read-Only Safe Mode: on/off status, turn-on button, and an inline-confirm exit (Cancel focused, Escape cancels). Writes the browser-local module override and reason key directly. |
| `development/HostTelemetryStrip.tsx` | The collapsible host telemetry strip: tier, storage headroom, database footprint and the network/update/outbox counters. |
| `development/CapabilityMatrix.tsx` | The permanent, non-closeable five-tier capability and memory hierarchy reference with its comparison table. |
| `development/ConsoleWorkspaceTabs.tsx` | The segmented four-workspace switcher, with the unresolved-conflict count beside its icon. |
| `development/StorageWorkspace.tsx` | Workspace 1: quota pre-flight, persistence lock, OPFS inspector and canary, prior-use sentinel and the collection footprint. |
| `development/RuntimeSyncWorkspace.tsx` | Workspace 2: connectivity governor, clock skew, update policy and release-gate diff, feature matrix, live handles and the sync outbox. |
| `development/LogsSupportWorkspace.tsx` | Workspace 3: the support panel, the validated manual diagnostic trigger and the sample-data seeding tool. |
| `development/MaintenanceWorkspace.tsx` | Workspace 4: the maintenance panel and the safeguarded destructive reset lab. |
| `development/developmentTypes.ts` | The console's shared types: its own props, the live-handle snapshot and the browser-matrix row. |
| `development/runtimeBrowserMatrix.ts` | The pure builder behind the fourteen-signal browser compatibility matrix. |
| `development/developmentClasses.ts` | The shared Tailwind class strings used across the developer console files. |
| `hub/HubHeader.tsx` | The import/export hub's page header, quick route controls, telemetry strip and section jump bar. |
| `hub/HubSyncPanel.tsx` | Hub section: pairing and provider controls, passphrase options, folder sync, the cloud circuit-breaker warning and both bulk-conflict controls. |
| `hub/HubBackupPanel.tsx` | Hub section: the backup card, optional encryption, redundant full-system ZIP backups and the OPFS vault card. |
| `hub/HubImportsPanel.tsx` | Hub section: native merge/replace/SQLite entries, the encrypted-archive prompt, dry-run inspector, external importers, the paper OCR scanner and the calendar (`.ICS`) review entry. |
| `hub/TidyPanel.tsx` | The System Backup tidy card: plain-words remove/keep explanation, Confirm tidy agree group, status/error feedback, and the four-month Tidy app data chore. |
| `hub/RestoreResultCard.tsx` | The restore result card: the summary lines the restore returned, rendered on their own so the words do not depend on the import panel staying drawn. |
| `hub/backupSentences.ts` | The two plain sentences a keeper reads when a backup cannot be read, or one that read fine could not be restored; shared by the hub's restore doors and the wiped-storage recovery dialog, so no thrown parser text is ever shown; names a foreign SQLite backup from another program (`OLD-FILE-5`), a too-small or cut-short SQLite backup (`OLD-FILE-6`), and a truncated SQLite file whose header still passes (`OLD-FILE-8`). |
| `hub/backupSavedSentence.ts` | The one sentence the hub says after a complete archive is saved: animals, photo files and size, plus binder files only when this build can make them. The binder clause is absent when `binder-export` is hidden (defect BIND-1), so the line still reads whole. Pure, so its test is a string test. |
| `hub/transferPreviewSentence.ts` | The one sentence a keeper reads on a single-animal transfer preview: the sire and dam are not in the file, both parent links will be removed, and the reason is saved in the animal's notes. Pure, so its test is a string test. |
| `hub/useHubBackupActions.ts` | The hub's backup export handlers: timestamped JSON, records-only JSON, complete and photos-only ZIPs, raw SQLite dump, archive upload and the pending-restore commit; the restore doors peek the file's first bytes so a renamed SQLite/JSON/ZIP backup is routed by contents, not extension (`OLD-FILE-7`). |
| `hub/useHubImportActions.ts` | The hub's import and sync handlers: delta uploads, resumable directory sync and the exporter runner. |
| `hub/hubDirectorySyncTypes.ts` | The parameter type for the folder sync handlers. |
| `hub/hubImportActionsTypes.ts` | The parameter type for the hub import, sync and exporter action group. |
| `hub/useHubDirectorySync.ts` | The folder sync handlers — the resumable directory sync, the picked-folder sync, and their pause and resume cards. |
| `hub/useHubImportUnits.ts` | The two small import-hub handlers kept together — the delta sync file upload and the optional exporter runner. |
| `hub/hubClasses.ts` | The shared Tailwind class strings used across the Import/Export Hub screen files. |
| `judge/JudgeHeader.tsx` | The notebook's header: back-to-hub and economics links, year filter, CSVs, annual report, re-enable banner, double-booking warning, KPI strip and tab bar. |
| `judge/JudgeShowsTab.tsx` | The shows and bids table with its search, bid, contract and timeframe filters and quick bid/contract actions. |
| `judge/JudgeContractsTab.tsx` | The contracts and pipeline table with its agreement preview and mark-signed/paid controls. |
| `judge/JudgeExpensesTab.tsx` | The expenses and mileage table with its search, category filter and reimbursement toggle. |
| `judge/JudgeClubsTab.tsx` | The club contacts table with its add control and empty state. |
| `judge/JudgeAssignmentModal.tsx` | The show/bid editor: validation, money fields, delete confirmation and its dialog ref. |
| `judge/JudgeClubModal.tsx` | The club-contact editor and its validation. |
| `judge/JudgeExpenseModal.tsx` | The expense editor: amount parsing, reimbursable toggle and validation. |
| `judge/JudgeModalNotesField.tsx` | The shared Notes textarea used by the club-contact and expense dialogs. |
| `judge/JudgePrintPreviews.tsx` | The printable agreement and annual-summary previews. |
| `judge/judgeNotebookTypes.ts` | The notebook's section union and three form states, types only. |
| `judge/judgeStatusTone.ts` | The pure bid-status tint switch. |
| `client-crm/ClientCrmHeader.tsx` | The Client CRM header: back-to-species, buyer-CRM badge, the five KPI cards and the follow-up/deposit reminder board. |
| `client-crm/CrmWorkspace.tsx` | The CRM workspace chrome — tab bar, CSV export, search and the per-tab filter selects — framing the three tabs below. |
| `client-crm/ReservationsTab.tsx` | Reservations & deposits tab: one article per reservation with its deposit progress bar, balances and the row actions. |
| `client-crm/WaitlistTab.tsx` | Buyer waitlist tab: ranked inquiries with the stock-match panel and promote-to-hold. |
| `client-crm/ClientsTab.tsx` | Client directory tab: buyer cards with contact preferences, tags and per-client counts. |
| `client-crm/ClientFormDialog.tsx` | New/edit client contact dialog. |
| `client-crm/WaitlistFormDialog.tsx` | New/edit waitlist inquiry dialog. |
| `client-crm/ReservationFormDialog.tsx` | New/edit reservation dialog. |
| `client-crm/CrmOptionList.tsx` | The shared saved-client and pairing option lists used by the reservation and waitlist dialogs. |
| `client-crm/PaymentDialog.tsx` | Record-payment dialog. |
| `client-crm/CompleteSaleDialog.tsx` | Complete-handoff dialog, including the active-withdrawal disclosure. |
| `client-crm/SourceBreedersPanel.tsx` | Read-only Source Breeders directory aggregated from `Animal.breederName`, with search and expandable groups; never creates CRM contacts or mixes in owner or buyer names. |
| `client-crm/crmSelectors.ts` | Pure selectors: client map, reservable-stock and open-pairing lists, the three tab filters and the next queue rank. |
| `client-crm/crmTypes.ts` | The CRM props interface, tab/filter unions, the three editor drafts, the cents parsers and the `CrmBindings` surface. |
| `settings-sync/SettingsOverviewPanel.tsx` | The settings page's top panel: title, version, Offline-First badge, Open All / Collapse All, quick launchers, section jump navigation and the live status ribbon. |
| `settings-sync/IdentitySection.tsx` | Settings subunit: farm name, contact block, address, logo upload against its sanitised sink and the breeder identity lines used on pedigrees. |
| `settings-sync/SpeciesStandardsSection.tsx` | Settings subunit: the species roster, preferred weight unit, default generations, report currency and the judge/pedigree toggles. |
| `settings-sync/StorageMemorySection.tsx` | Settings subunit: storage quota, persistence lock, image-optimisation preset and the retired-animal offload control. |
| `settings-sync/AppearanceSection.tsx` | Settings subunit: light/dark preview, warm-theme presets, the per-role colour pickers and the reset control. |
| `settings-sync/CalendarSection.tsx` | Settings subunit: calendar sync settings, alarm lead, the Google connection, the ICS import entry and its sample fixture. |
| `settings-sync/calendarSection/CalendarSectionPart1.tsx` | The calendar destination mode choice: Google Calendar links with ICS fallback, external calendar app or offline ICS only. |
| `settings-sync/calendarSection/CalendarSectionPart2.tsx` | The Google Calendar connect, calendar list, event fetch and disconnect controls. |
| `settings-sync/calendarSection/CalendarSectionPart3.tsx` | The incoming calendar import card: file or Google Calendar review, species fallback and task export entries. |
| `settings-sync/calendarSection/CalendarSectionPart4.tsx` | The automatic task dispatch, alarm lead times, Quiet Hours and morning digest controls. |
| `settings-sync/BackupInstallShortcutsSection.tsx` | Settings subunit: cloud folders, peer sync, install prompts, the APK offer and the shortcut list. |
| `settings-sync/DesktopSandboxSection.tsx` | Settings subunit (Tauri desktop shell only): create, switch, rename, back up and delete named record sandboxes and toggle ask-on-launch. |
| `settings-sync/settingsSyncTypes.tsx` | The settings screen's props interface, section ids, unit labels and the pure module-scope helpers the panels share. |
| `settings-sync/SettingsSectionFrame.tsx` | Shared collapsible Settings section frame: heading, summary badge, note and open state. |
| `settings-sync/settingsClasses.ts` | The shared Tailwind class strings used across the Settings screen files. |
| `settings-sync/useSettingsSyncBindings.tsx` | Every hook, handler, probe, lock and reset-phrase gate behind the settings screen, returned as typed bindings the panels take a slice of. |
| `settings-sync/useSettingsSyncFormState.ts` | The settings screen's form, modal and save-notice state, split out of `useSettingsSyncBindings`. |
| `settings-sync/useSettingsCalendarImportState.ts` | The settings screen's Google Calendar import and event-preview state, split out of `useSettingsSyncBindings`. |
| `settings-sync/useSettingsViewDerived.tsx` | Install probes, photo and record totals, jump items, storage summary and view helpers for the settings screen. |
| `settings-sync/StorageForecastCard.tsx` | The Storage Forecast card inside Device Storage: how full storage is and what it projects it to become. |
| `settings-sync/StorageForecastCardPluginProps.ts` | Standalone prop contract for the `storage-forecast` plugin package: the inputs the Storage Forecast card takes from Device Storage, with only types crossing the boundary. |
| `settings-sync/useSettingsAppearanceBindings.ts` | The Settings screen's appearance controls: theme colors and the breeder logo upload and clear actions. |
| `settings-sync/useSettingsCalendarIntegration.ts` | The Settings screen's calendar integration: calendar sync settings, `.ics` import, Google Calendar connect, preview and download. |
| `settings-sync/useSettingsInstallEnvironment.ts` | Install probes, the platform bridge and the Android APK releases link for Settings. |
| `settings-sync/useSettingsSaveFeedback.ts` | The Settings screen's save feedback and preference savers: the saved notice, the failed message and each preference setter. |
| `settings-sync/useSettingsStorageSummary.ts` | The Settings storage summary and the sanitised breeder logo for the view. |
| `settings-sync/README.md` | The Settings & Sync parts: the overview panel, the identity, species standards, storage and memory, appearance, calendar, backup/install/shortcuts and desktop sandbox sections, the shared frame, types, classes and hooks, and the calendar sub-parts, its data owner, its module id and its import rules. |
| `settings-sync/HealthReferenceCards.tsx` | The health reference wiki cards section (condition cards, treatment protocols, and species-specific health guidance) extracted from `HealthReferencePanel`. |
| `feed-ledger/FeedLedgerHeader.tsx` | The feed ledger header: back-to-hub link, title block, export and recall actions, the biosecurity recall banner, the KPI strip and the three section tabs. |
| `feed-ledger/FeedRecallExposureModal.tsx` | Printable and copyable exposure impact modal for recall-flagged feed batches; joins by feed batch id even when the lot number is blank and never auto-emails buyers. |
| `feed-ledger/FeedLedgerInventoryTab.tsx` | The inventory tab: search, filter chips, feed batch cards with mill lot rows, stock progress, tag-photo lifecycle status, the inline recall editor and the card actions. |
| `feed-ledger/FeedLedgerAllocationsTab.tsx` | The intake allocations tab: the allocation form with cage-feed sync and the allocation history table with its delete confirmations. |
| `feed-ledger/FeedLedgerBiosecurityTab.tsx` | The biosecurity tab: the tag-photo auto-purge policy, the lot traceability lookup and the offline manufacturer emergency directory. |
| `feed-ledger/FeedLedgerBatchModal.tsx` | The feed batch editor modal: the pre-compression OCR capture box, OCR candidate chips, mill lot override fields, brand and product, bag and quantity math, cost, review and save. |
| `feed-ledger/FeedLedgerTagPhotoLightbox.tsx` | The full tag-photo lightbox dialog. |
| `feed-ledger/feedLedgerTypes.ts` | The feed ledger's props interface, tab and filter unions, the batch draft type and its pure builders. |
| `feed-ledger/useFeedLedgerBindings.tsx` | Every hook, derived summary, handler, lock and reset gate behind the feed ledger, returned as typed bindings the panels take a slice of. |
| `feed-ledger/README.md` | The feed ledger re-export shim: the types and bindings re-exported from `@askkim/pedigree-feed`, its data owner, its module id and its import rules. |
| `pedigree/pedigreeTypes.ts` | The pedigree screen's props interface, the 20%–200% tree-zoom band and `clampTreeZoom`, shared by the panels and the bindings hook. |
| `pedigree/usePedigreeScreenBindings.tsx` | Every hook, handler, memo, probe, ref and lock behind the pedigree explorer, returned as typed bindings the panels take a slice of. |
| `pedigree/pedigreeScreenHelpers.ts` | The pedigree screen's props type and its pure zoom and drawing-depth helpers. |
| `pedigree/usePedigreeBranchData.ts` | The pedigree tree's derived data: scoped ancestors, slots, branch expansion, allele provenance, incest analysis and summary figures. |
| `pedigree/usePedigreeDialogs.ts` | The pedigree screen's print and blank-template dialogs, photo hydration for the print sheet, and the link-parent candidate lists. |
| `pedigree/usePedigreeHistory.ts` | Which animal the pedigree shows, its primary photo, and the history trail for moving between animals. |
| `pedigree/usePedigreeLayout.ts` | The pedigree chart's card sizes, column widths, node positions and connector curves. |
| `pedigree/usePedigreeZoom.ts` | The pedigree chart's zoom, pinch, pan, fit and keyboard controls. |
| `pedigree/PedigreeControlsPanel.tsx` | The pedigree controls toolbar: subject picker, 3–8 generation depth, zoom, export entries, the conflict alert, the retained soft warning and the ARBA readiness banner. |
| `pedigree/PedigreeCanvas.tsx` | The pinch-to-zoom Bezier chart itself: node cards, genotype and flag overlays, connector paths, branch expanders, loading skeletons and the subject card. |
| `pedigree/PedigreeOffspringStrip.tsx` | The quick jump strip of the subject's offspring, with their sex and tattoo. |
| `pedigree/PedigreeFounderAnalytics.tsx` | The lazily loaded founder-contribution and heritability panel, behind its own route error boundary. |
| `pedigree/PedigreeLinkParentDialog.tsx` | The assign-parent dialog: candidate list, archived toggle, search, inline create form and footer. |
| `pedigree/BlankTemplatePrintPreview.tsx` | The blank-pedigree print preview modal, with its generation and farm-header options and PDF download. |
| `pedigree/PedigreeEmptyState.tsx` | The pedigree empty state before a subject exists, plus the blank-template print entry. |
| `breeding/growthChartHits.ts` | Chart hit-target helpers that spread overlapping 44 px point buttons and resolve a pointer tap to the nearest point, shared by the growth and survival charts. |
| `breeding/PairingLoggerSection.tsx` | The cage-side pairing logger: sire and dam pickers, quick-add, date, status, service fee, notes and the auto-scheduled task preview. |
| `breeding/pairingLoggerSectionView.tsx` | The pairing logger panel itself, taking a `Pick<BreedingBindings, …>` slice; it owns no state, and every hook, handler, lock and gate stays in the screen's bindings hook. |
| `breeding/GeneticsBreakdownSection.tsx` | The live Wright COI and coat-color Punnett column for the selected pair. |
| `breeding/BreedingLabsPanels.tsx` | The genetics-owned coat explorer, comparison matrix and heritability trends wrappers beneath the logger. |
| `breeding/BreedingCalendarModal.tsx` | Accessible dialog wrapper around `BreedingCalendarPanel` opened from the Breeding screen. |
| `breeding/BreedingLedgerSection.tsx` | The species breeding and litter history ledger with its search, status filter, virtual window and two-press delete. |
| `breeding/LitterOutcomeModal.tsx` | The litter and birth outcome dialog: counts, ultrasound, milestones, offspring drafts, the tattoo-conflict override and chore shifting. |
| `breeding/litterOutcome/LitterMilestonesPanel.tsx` | The litter weight-gain milestones panel in the litter outcome dialog: presets, editable rows and removal. |
| `breeding/litterOutcome/LitterOutcomeCountsPanel.tsx` | The litter outcome counts panel: live, stillborn, fostered and weaned counts with the ultrasound panel; state stays in the modal. |
| `breeding/litterOutcome/LitterOutcomeDateFields.tsx` | The litter outcome date fields: breeding status, birth date, weaned date and the conflict message; state stays in the modal. |
| `breeding/litterOutcome/LitterOutcomeFooter.tsx` | The litter outcome footer: notes, zero-kit confirmation, certificate preview, Cancel and Save; state stays in the modal. |
| `breeding/litterOutcome/LitterOutcomeGrowoutPanel.tsx` | The litter outcome growout panel: per-pen limits, sex previews and space summary; state stays in the modal. |
| `breeding/litterOutcome/LitterOutcomeHerdToggle.tsx` | The litter outcome add-kits-to-herd toggle with the kit-count prompt and sample-parent note; state stays in the modal. |
| `breeding/litterOutcome/LitterOutcomeOffspringPanel.tsx` | The litter outcome offspring panel: kit names, sexes, statuses and litter-prefix controls; state stays in the modal. |
| `breeding/litterOutcome/FosterPairSection.tsx` | The optional Foster Pair picker shown in the litter outcome dialog while a non-zero foster count is typed, plus the pure helper it needs. |
| `breeding/KindlingCsvImportCard.tsx` | The kindling import door: a file picker over the kindling CSV reader that says on screen how many rows came in, how many were already here, and each refused row with its line and reason. |
| `breeding/BreedingTickSheetPrintButton.tsx` | The Tasks screen's Breeding Tick Sheet button and its 35 / 60 day choice, which opens the print preview of the breedings made in that window. |
| `breeding/useBreedingBindings.tsx` | Every hook, handler, lock and gate behind the breeding screen, returned as typed bindings the panels take a slice of. |
| `breeding/useBreedingLoggerForm.ts` | The pair logger form state, split out of `useBreedingBindings`. |
| `breeding/useBreedingOutcomeFormState.ts` | The litter outcome modal's counts, ultrasound, milestones and task state, split out of `useBreedingBindings`. |
| `breeding/useBreedingOutcomeModal.ts` | Litter outcome modal open/close, submission and follow-up actions, split out of `useBreedingBindings`. |
| `breeding/useBreedingPairingPreview.ts` | Pairing preview calculations and conflict checks, split out of `useBreedingBindings`. |
| `breeding/NestboxPlannerStrip.tsx` | Compact strip showing expected births per week this month and whether the available nestboxes cover each week; filters to the active species and always announces a shortfall in plain text. |
| `external-importer/ExternalImporterHeader.tsx` | The importer header: title, platform badge and summary line. |
| `external-importer/PlatformSpeciesSelector.tsx` | Source-platform picker plus the instant-open default-species combobox, its listbox and its hint line. |
| `external-importer/ArchiveStagingSection.tsx` | The multi-ZIP/CSV/JSON staging controls, the staged-file tray, the starter template download and the parse notices. |
| `external-importer/ImportPreviewSection.tsx` | The live preview card: the summary grid and the three review sections it mounts in order. |
| `external-importer/ImportMappingSection.tsx` | The spreadsheet column mapper, the unresolved sire/dam links and the device-capability caution. |
| `external-importer/ImportReviewSection.tsx` | The lifecycle review, custom-species schedule card, conflict resolver, photo optimisation, media notice and progress bar. |
| `external-importer/ImportCommitSection.tsx` | The ZIP manifest inspector and the merge button with its running progress. |
| `external-importer/useExternalImporterBindings.tsx` | Every hook, parser call, staged-archive state, lock and handler behind the importer, returned as typed bindings the sections take a slice of. |
| `external-importer/externalImporterTypes.ts` | The importer's props contract. |
| `external-importer/externalImporterMessages.ts` | Plain keeper sentences and receipt row counts for an external import. |
| `external-importer/externalImporterStaging.ts` | Staging picked import files: read, size-check and add them to the tray. |
| `external-importer/useExternalImporterArchivePreview.ts` | Off-thread archive parsing state for the external importer. |
| `external-importer/useExternalImporterCommit.ts` | Commit, photo-optimisation and receipt state for the external importer. |
| `external-importer/useExternalImporterDiagnostics.ts` | Diagnostic copy and starter-template download actions for the external importer. |
| `external-importer/useExternalImporterSetup.ts` | Platform, species and CSV date-window state for the external importer. |
| `external-importer/ownHerdRosterExport.ts` | Shared detector for the app's own Herd Records Spreadsheet preview, used by the review header, the 2B lines and the own-export block. |
| `external-importer/ImportBatchHistorySection.tsx` | Lets keepers undo a recent spreadsheet import and see the last 10 imports, explaining which animals will be removed and which are kept safe. |
| `external-importer/TransferPacketImportSection.tsx` | Lets the keeper import a single-animal `.pedigree-transfer.json` packet safely, showing what will come in and requiring confirmation before saving. |
| `hub/hubBackupActionTypes.ts` | Parameter contract shared by the hub backup and restore action units. |
| `hub/hubBackupArchiveActions.ts` | Complete and photos-only ZIP export handlers for the Import/Export hub. |
| `hub/hubBackupExportSnapshot.ts` | Cold-store and sample-data preparation shared by the hub backup export handlers. |
| `hub/hubBackupImportActions.ts` | Archive, SQLite and encrypted-backup restore handlers for the Import/Export hub. |
| `hub/hubBackupJsonActions.ts` | JSON, SQLite and CSV export handlers for the Import/Export hub. |
| `hub/hubBackupMessages.ts` | Plain sentences and byte sniffing shared by the hub backup and restore action units. |
| `importExport/ExportersSection.tsx` | Hub section 03: the exporter grid and its category icons. |
| `importExport/useImportExportHub.ts` | The Import/Export hub's five data and action hooks behind one call: sync conflict, vault, sync state, backup actions and import actions, in that order. |
| `importExport/README.md` | The Import/Export Hub split parts: the screen state, the five data and action hooks, the Exporters section, its data owner, its module id and its import rules. |
| `economics/ledgerDrafts.ts` | The economics ledger's draft types and pure record/form conversions. |
| `economics/EconomicsHeaderBar.tsx` | The economics header bar and its four section tabs, with the per-section action cluster and the dismissable action notice. |
| `economics/LedgerTab.tsx` | The expenses, receipts and P&L section: KPI cards, category breakdown, filter bar, ledger table with its two-step delete, and the per-animal/litter margins. |
| `economics/ledgerTab/LedgerFilterBar.tsx` | The ledger tab search box, category filter and Add Entry button; state stays in `LedgerTab`. |
| `economics/ledgerTab/LedgerKpiCards.tsx` | The ledger tab income, expense and net KPI cards. |
| `economics/ledgerTab/LedgerMargins.tsx` | The ledger tab per-animal and per-litter profit margin tables. |
| `economics/ledgerTab/LedgerTable.tsx` | The ledger entries table with edit, receipt and two-step delete actions. |
| `economics/ledgerTab/shared.ts` | Shared `LedgerTabProps` and draft, filter and margin helpers for the split ledger tab files. |
| `economics/ProcessingTab.tsx` | The meat and pelt section: butcher-schedule alerts, yield KPIs, the status filter and the harvest log list. |
| `economics/ProjectsTab.tsx` | The 4-H / FFA section: project book cards with their financial strip and inline feed-log drawer. |
| `economics/EconomicsModals.tsx` | The economics overlay stack: ledger editor, receipt lightbox, harvest editor, project editor and the completion report preview. |
| `storageStress/ClearedPanel.tsx` | The Storage Stress Cleared panel — rows removed, time taken and the browser storage estimate change; moved out of `StorageStressPage`. |
| `storageStress/ConfirmPress.tsx` | One in-page confirm question and two buttons used by the Storage Stress write and remove panels; moved out of `StorageStressPage`. |
| `storageStress/EdgeReportPanel.tsx` | The Storage Stress Find the edge report panel — where the phone refused or where the tool stopped at its cap; moved out of `StorageStressPage`. |
| `storageStress/FailurePanel.tsx` | The Storage Stress Failed panel — the named failure, its numbers and the way forward; moved out of `StorageStressPage`. |
| `storageStress/FinishedReportPanel.tsx` | The Storage Stress Finished panel — rows, seconds, rows per second, bytes written and the space the site uses; moved out of `StorageStressPage`. |
| `storageStress/LastNumbersPanel.tsx` | The Storage Stress Last numbers panel — the live counter and its time, kept until the keeper presses Dismiss; moved out of `StorageStressPage`. |
| `storageStress/LastRunPanel.tsx` | The Storage Stress Last run panel — the record a hard crash could not take with it; moved out of `StorageStressPage`. |
| `storageStress/OutsideToolsPanel.tsx` | The Storage Stress Tools on other sites panel — the hand-back warning and the outside links; moved out of `StorageStressPage`. |
| `storageStress/ProgressPanel.tsx` | The Storage Stress progress panel — phase word, live row count, elapsed time and the progress bar; moved out of `StorageStressPage`. |
| `storageStress/RemoveSetPanel.tsx` | The Storage Stress Remove the set panel — the Clear button and its confirm question; moved out of `StorageStressPage`. |
| `storageStress/StorageStressHeader.tsx` | The Storage Stress header — title, plain description and the Back to Admin control; moved out of `StorageStressPage`. |
| `storageStress/WorkspacePanel.tsx` | The Storage Stress workspace panel — the stress species, the marked row count and the refusal messages; moved out of `StorageStressPage`. |
| `storageStress/WriteSetPanel.tsx` | The Storage Stress Write a set panel — the four sizes, Detonate and Find the edge questions, and Export; moved out of `StorageStressPage`. |
| `storageStress/classNames.ts` | The shared Tailwind class strings for the Storage Stress page and its panels, kept in one table the 24px target-size gate can read; moved out of `StorageStressPage`. |
| `storageStress/lastRunRecord.ts` | The synchronous last-run record — fixed storage key, heartbeat and stall constants, write and read; moved out of `StorageStressPage`. |
| `storageStress/outsideTools.ts` | The outside storage tools row type and the parser that shows no rows for a broken content file; moved out of `StorageStressPage`. |
| `storageStress/stressRows.ts` | Gather and merge the Storage Stress rows from the snapshot, the last fixed run and every growth batch; moved out of `StorageStressPage`. |
| `storageStress/useStorageStressRun.ts` | The Storage Stress run hook — state, the fixed-size write and growing edge run loops, Clear, Export, timer and run record; moved out of `StorageStressPage`. |
| `storageStress/README.md` | The Storage Stress parts: the panels, shared types, classes, formatting helpers, stress rows, last-run record, outside tools and the run hook, its data owner, its module id and its import rules. |
| `coatExplorer/SandboxGenotypeEditor.tsx` | The single-genotype editor for the Coat Explorer Sandbox: seed from the herd, load a variety preset, see the live coat prediction and pick locus alleles. |
| `coatExplorer/README.md` | The Coat Explorer Sandbox split parts: the single-genotype editor, its preset, locus and helper-dialog state, its data owner, its module id and its import rules. |
| `eLegs/ELegsLedgerAndVault.tsx` | The E-Legs ledger filters, rows, certificate upload panel and certificate lightbox, moved from ELegsScreen.tsx. |
| `eLegs/ELegsLegRow.tsx` | One animal row in the E-Legs ledger, with leg counts and certificate actions; moved from ELegsScreen.tsx. |
| `eLegs/eLegsRows.ts` | Certificate helpers and the E-Legs row builder, moved from ELegsScreen.tsx. |
| `eLegs/useELegsScreen.ts` | E-Legs screen state, refs and handlers, moved from ELegsScreen.tsx. |
| `gettingStarted/GettingStartedSampleEstimateForm.tsx` | The Getting Started start-mode form: choose an empty workspace, sample herd or import, with sample-size estimate and low-memory refusal. |
| `gettingStarted/gettingStartedShared.ts` | Shared Getting Started class strings, choice and estimate types, step labels and first-run messages. |
| `gettingStarted/GettingStartedSteps.tsx` | The three Getting Started steps: workspace name, species selection and start mode, including the install banner and finish controls. The accept-default button is owned by `@askkim/pedigree-admin` (`AcceptDefaultButton`). |
| `gettingStarted/useGettingStartedScreen.ts` | Getting Started screen state, sample-size estimate loading, species selection and finish handlers. |
| `gettingStarted/README.md` | The Getting Started split parts: the three steps, the start-mode form, the shared types and class strings, the screen hook, its data owner, its module id and its import rules. |
| `judgeNotebook/JudgeNotebookDisabledGate.tsx` | The gate shown when the Judge Notebook is disabled for a species, with Back to Hub and Enable actions. |
| `judgeNotebook/judgeNotebookFormAdapters.ts` | Form adapters for Judge Notebook assignments, clubs and expenses: defaults, cents and number parsing, and form to record conversions. |
| `judgeNotebook/useJudgeNotebookPanels.tsx` | State hooks for the Judge Notebook assignment, club and expense panels, including their form drafts and save actions. |
| `judgeNotebook/useJudgeNotebookState.ts` | The Judge Notebook screen state hook: assignments, clubs, expenses, filters, conflict detection and derived counts. |
| `keeperHelpDocumentation.ts` | Drafted keeper help documents for the documentation module; the modal does not render them yet. |
| `pedigreeOcr/PedigreeOcrScannerPanelPart1.tsx` | The Pedigree OCR scanner panel's first part: capture and page controls for source pages, scanning actions and status. |
| `pedigreeOcr/PedigreeOcrScannerPanelPart2.tsx` | The Pedigree OCR scanner panel's second part: page review, page list, active page and raw OCR text controls. |
| `pedigreeOcr/PedigreeOcrScannerPanelPart3.tsx` | The Pedigree OCR scanner panel's third part: generation groups, parent slot editor and parsed value controls. |
| `pedigreeOcr/PedigreeOcrScannerPanelPart4.tsx` | The Pedigree OCR scanner panel's fourth part: slot confirmation, unknown-value and review controls. |
| `pedigreeOcr/usePedigreeOcrScanner.ts` | Pedigree OCR scanner state and handlers: scan session, page navigation, slot drafts and import preview. |
| `pedigreeOcr/README.md` | The Pedigree OCR scanner panel parts: the four parts, shared props and the state hook, its data owner, its module id and its import rules. |
| `speciesMemo/inlineTokens.tsx` | Renders inline memo tokens such as species names, links and checkboxes for the memo preview. |
| `speciesMemo/SpeciesMemoEditor.tsx` | The Species Memo editor: formatting toolbar, inline token preview, checklist blocks and save and pin controls. |
| `speciesMemo/SpeciesMemoList.tsx` | The Species Memo list and preview: checklist blocks and inline token rendering. |
| `speciesMemo/useSpeciesMemoScreen.ts` | The Species Memo screen state hook: species scope, draft, preview mode, save state and flush handling. |
| `suggestions/BacklogSectionsView.tsx` | The Suggestions Backlog list view: section cards, severity descriptions and links to the backlog file. |
| `suggestions/IdeaCaptureComposer.tsx` | The idea capture composer: draft input, validation, add and cancel actions and save status. |
| `suggestions/useSuggestionsBacklogScreen.ts` | The Suggestions Backlog screen state hook: ideas, backlog markdown, filters, copy, download and delete actions. |

- `SyncConflictHarnessPanel.tsx` — development-only panel that runs the sync conflict harness; renders only with `?devHarness=1`.
- `dev/syncConflictHarness.ts` — development-only harness: fabricates a second device that edits the same `weightGrams` field on up to 2,500 animals and calls the real `mergeDeltaOperations`. It exercises op validation, field-level replay and the conflict rule; it does not exercise transport, the resolution UI or persisting the merged copy.

## Additional modules

| File | Owns |
| --- | --- |
| `PedigreeHostUiBridge.tsx` | Bridge between the PWA host and the pedigree shell. |
| `HelpAFriendCard.tsx` | One-page card that tells a friend how to get the app and start; the newest-build check loads only when the keeper presses Check. |
| `MorningBarnBriefingCard.tsx` | The Morning Barn Briefing card: the full readable text always, with Read Aloud below it when the host has a speech engine. |
| `ReadAloudControl.tsx` | Reusable Play, Pause and Stop control that reads the visible text aloud, hides itself with no speech engine and stops when the text changes. |
| `animalPhotoGallery/animalPhotoGalleryTypes.ts` | Shared types for the animal photo gallery. |
| `animalPhotoGallery/useAnimalPhotoGalleryHandlers.ts` | Handlers for the animal photo gallery. |
| `animalPhotoGallery/useAnimalPhotoGalleryHydration.ts` | Photo hydration effects for the gallery. |
| `animalPhotoGallery/useAnimalPhotoGalleryState.ts` | State for the animal photo gallery. |
| `bench/benchEntryCardBcs.tsx` | BCS block of the bench entry card. |
| `bench/benchEntryCardBody.tsx` | Body of the bench entry card. |
| `bench/benchEntryCardCage.tsx` | Cage block of the bench entry card. |
| `bench/benchEntryCardContext.ts` | Context type for the bench entry card. |
| `bench/benchEntryCardFooter.tsx` | Footer of the bench entry card. |
| `bench/benchEntryCardHeader.tsx` | Header of the bench entry card. |
| `bench/benchEntryCardNotes.tsx` | Notes block of the bench entry card. |
| `bench/benchEntryCardTrim.tsx` | Trim block of the bench entry card. |
| `bench/benchEntryCardWeight.tsx` | Weight block of the bench entry card. |
| `bench/benchScreenTypes.ts` | Shared types for the bench screen. |
| `bench/useBenchScreenDraftState.ts` | Draft state for the bench screen. |
| `bench/useBenchScreenHandlers.ts` | Handlers for the bench screen. |
| `bench/useBenchScreenQueueState.ts` | Queue state for the bench screen. |
| `bench/useBenchScreenState.ts` | State for the bench screen. |
| `development/RuntimeSyncPanels.tsx` | Runtime sync panels for the developer console. |
| `development/useDevelopmentScreenHandlers.ts` | Handlers for the developer console. |
| `development/useDevelopmentScreenState.ts` | State for the developer console. |
| `external-importer/ImportMappingColumns.tsx` | Column mapping for external imports. |
| `keeperHelpDocumentationContent.ts` | Keeper help documentation content. |
| `keeperHelpDocumentationContentPart1.ts` | Keeper help documentation content, part 1. |
| `keeperHelpDocumentationContentPart2.ts` | Keeper help documentation content, part 2. |
| `DeviceCapabilityCardCopy.ts` | Copy strings for the device capability card. |
| `DeviceCapabilityCardTierMatrix.tsx` | Tier matrix for the device capability card. |
| `navCatalogIcons.ts` | Icon keys for the navigation catalog. |

## Merged modules


| File | Owns |
| --- | --- |
| `src/components/DeviceCapabilityCardBody.tsx` | DeviceCapabilityCardBody.tsx |
| `src/components/SimpleModeCard.tsx` | SimpleModeCard.tsx |
| `src/components/bench/benchQuickAddModalBottom.tsx` | benchQuickAddModalBottom.tsx |
| `src/components/bench/benchQuickAddModalTop.tsx` | benchQuickAddModalTop.tsx |
| `src/components/bench/useBenchQuickAddModalState.ts` | useBenchQuickAddModalState.ts |
| `src/components/development/RuntimeSyncBrowserMatrixPanel.tsx` | RuntimeSyncBrowserMatrixPanel.tsx |
| `src/components/development/RuntimeSyncConnectivityPanel.tsx` | RuntimeSyncConnectivityPanel.tsx |
| `src/components/development/RuntimeSyncHandlesFreezePanel.tsx` | RuntimeSyncHandlesFreezePanel.tsx |
| `src/components/development/RuntimeSyncOutboxPanel.tsx` | RuntimeSyncOutboxPanel.tsx |
| `src/components/development/RuntimeSyncPanelHeader.tsx` | RuntimeSyncPanelHeader.tsx |
| `src/components/development/RuntimeSyncUpdatePolicyPanel.tsx` | RuntimeSyncUpdatePolicyPanel.tsx |
| `src/components/development/runtimeSyncShared.ts` | runtimeSyncShared.ts |
| `src/components/external-importer/ImportReviewSectionBody.tsx` | ImportReviewSectionBody.tsx |
| `src/components/external-importer/importReview/ActiveArchivedSection.tsx` | ActiveArchivedSection.tsx |
| `src/components/external-importer/importReview/ConflictsSection.tsx` | ConflictsSection.tsx |
| `src/components/external-importer/importReview/DeferredMediaSection.tsx` | DeferredMediaSection.tsx |
| `src/components/external-importer/importReview/LikelyMatchesSection.tsx` | LikelyMatchesSection.tsx |
| `src/components/external-importer/importReview/MatchedExistingNotice.tsx` | MatchedExistingNotice.tsx |
| `src/components/external-importer/importReview/NewSpeciesSection.tsx` | NewSpeciesSection.tsx |
| `src/components/external-importer/importReview/ReviewWarningsSection.tsx` | ReviewWarningsSection.tsx |
| `src/components/external-importer/importReview/StagedPhotosSection.tsx` | StagedPhotosSection.tsx |
| `src/components/founderAndHeritability/FounderCohortChart.tsx` | FounderCohortChart.tsx |
| `src/components/founderAndHeritability/FounderPedigreeSection.tsx` | FounderPedigreeSection.tsx |
| `src/components/founderAndHeritability/README.md` | The founder and heritability panel parts: the cohort chart and the pedigree founder section, its data owner, its module id and its import rules. |
| `src/components/herd/HerdCareJournalContent.tsx` | HerdCareJournalContent.tsx |
| `src/components/herd/HerdOverlaysContent.tsx` | HerdOverlaysContent.tsx |
| `src/components/herd/herdScreenView/ResumePositionRibbon.tsx` | ResumePositionRibbon.tsx |
| `src/components/incoming/IncomingFileTriageDialog.tsx` | IncomingFileTriageDialog.tsx |
| `src/components/incoming/QuickFileConverterPanel.tsx` | QuickFileConverterPanel.tsx |
| `src/components/incoming/README.md` | The incoming file triage and converter parts: the triage drawer and the quick file converter panel, its data owner, its module id and its import rules. |
| `src/components/settings-sync/CareContactsBlock.tsx` | CareContactsBlock.tsx |
| `src/components/tasksScreen/taskFormActions.ts` | taskFormActions.ts |
| `src/components/tasksScreen/taskToggle.ts` | taskToggle.ts |
| `src/components/tasksScreen/useOverdueTaskActions.ts` | useOverdueTaskActions.ts |
| `src/components/tasksScreen/useSeasonalChecklist.ts` | useSeasonalChecklist.ts |
| `src/components/tasksScreen/useTaskListWindow.ts` | useTaskListWindow.ts |
| `src/components/tasksScreen/useTasksScreenState.ts` | useTasksScreenState.ts |
