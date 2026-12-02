# `src/components/` — Screens, Panels and Modals

The React presentation layer. Every screen is a function component that reads state from
`useWorkspaceStore()` (or an `@app/ports` port) and renders; it never opens storage, talks to `indexedDB`,
or imports `sql.js`. These are also the modules that must stay in React: the PWA is never migrated off
this stack.

## Route modules

One module per route in `routes/`. Each owns that route's `lazyNamedRoute` screen, its label and the
props the shell hands it, so adding a screen edits `routes/index.tsx` and never the boot-locked
`src/App.tsx` (or its `BOOT_ENTRY_LOCK_CHECKSUMS` hash).

| File | Owns |
| --- | --- |
| `routes/index.tsx` | `ROUTES`, the total `ROUTE_VIEWS` record and `ROUTE_LABELS`; the shell mounts `ROUTE_VIEWS[route].render(routeContext)`. |
| `routes/types.ts` | `RouteRenderContext` and `RouteView`: the read-only contract every route module implements. |
| `routes/admin.tsx` | The Admin route: module ownership, prompts and backlog entry points. |
| `routes/bench.tsx` | The Bench route: fast sequential weights, BCS, trims and moves. |
| `routes/breeding.tsx` | The Breeding Lab route: COI checks, Punnett predictions and births. |
| `routes/crm.tsx` | The Client CRM route: buyer contacts, waitlist matching and reservations. |
| `routes/dashboard.tsx` | The Species Dashboard route: the active species' overview screen. |
| `routes/development.tsx` | The developer console route: diagnostics, connectivity probes and dev tools. |
| `routes/economics.tsx` | The Economics & 4-H Ledger route. |
| `routes/feed.tsx` | The Feed Ledger route: purchases, lot tags and biosecurity purge. |
| `routes/herd.tsx` | The Herd Registry route: animal list and animal pages. |
| `routes/home.tsx` | The Home route: the multi-species workspace landing screen. |
| `routes/importExport.tsx` | The Import / Export Hub route: backups, restores, sync and exporters. |
| `routes/journal.tsx` | The Personal Journal route: date-organized notes with tags and ratings. |
| `routes/judge.tsx` | The Judge's Notebook route: show schedule, bids and expenses. |
| `routes/memo.tsx` | The Species Memo route: free-form per-species notes. |
| `routes/modules.tsx` | The Module Reference route: the generated module inventory. |
| `routes/pedigree.tsx` | The Pedigree Explorer route: the 3-6 generation ancestry tree. |
| `routes/prompts.tsx` | The Prompts Directory route, reached from Admin. |
| `routes/reports.tsx` | The Reports route: printable rosters and inventory summaries. |
| `routes/settings.tsx` | The Settings route: preferences, storage defense, sync and diagnostics. |
| `routes/suggestions.tsx` | The Suggestions Backlog route, reached from Admin. |

## Shell, onboarding and recovery

| File | Owns |
| --- | --- |
| `HomeSpeciesScreen.tsx` | The landing screen: name the barn on first use, then pick a species. |
| `GettingStartedScreen.tsx` | The three-step first run: workspace name, species kept, then empty workspace, sample herd or import. |
| `SampleDataNotice.tsx` | The sample-data strip shared by Home and Settings: counts, Explore more and one-click removal. |
| `RouteHeading.tsx` | Renders the single page `<h1>` for the routes whose screens have no heading of their own, and drives the route title/focus chrome. |
| `SpeciesDashboardScreen.tsx` | The at-a-glance hub for one species: pregnancies, today's chores, what needs attention. |
| `SpeciesHubBlocks.tsx` | The hub's block map, moved out of the screen unchanged: one section per block id in the order the screen hands over; ordering and handlers stay with the screen. |
| `SpeciesHubBlocks.tsx` | The hub's block map: each panel (attention alerts, breedings, feed, cages, shows, chores) mounted from one typed deps object, so the screen keeps state and the block markup moves out of it. |
| `speciesDashboardStoreProps.ts` | The dashboard's store seam: narrows the facades to the screen's own key door and holds the adapter calls its panels take. |
| `herdScreenStoreProps.ts` | The herd registry's store seam: narrows the facades to the screen's own `Pick` door, derives nothing twice, and holds the adapter calls the screen takes in `bindHerdScreenActions`. |
| `developmentScreenStoreProps.ts` | The same seam for the developer console: shell, backup, sync, photo, species and data facades in, `DevelopmentScreen` props out. |
| `settingsScreenStoreProps.ts` | The same seam for Settings & Sync: shell, species, calendar, backup, photo and sync facades in, `SettingsAndSyncScreen` props out, with the `ics-calendar` gate kept in the builder. |
| `importExportHubStoreProps.ts` | The same seam for the Import / Export Hub: the store's import, export, backup and vault keys plus the shell's snapshot and navigation callbacks in, `ImportExportHubScreen` props out. |
| `CrashErrorBoundary.tsx` | The recovery screen (and support file) shown instead of a blank page after a crash. |
| `AsyncErrorToastHost.tsx` | The non-blocking notice when a background job fails or pauses. |
| `ShellModals.tsx` | The four app-level lazy dialogs the shell opens: calendar sync, storage recovery, health library and documentation. |
| `DialogShell.tsx` | The one overlay element every dialog renders: `role="dialog"`, `aria-modal`, the accessible name and backdrop dismissal, with focus trapping left to `useAccessibleDialog`. |
| `PWAInstallButton.tsx` | The install offer and the offline banner. |
| `WipedStorageRecoveryModal.tsx` | Detecting browser-cleared storage and offering recovery instead of an empty barn. |
| `AboutModal.tsx` | What the app is, and the statement that records stay on the device. |
| `HelpDocumentationModal.tsx` | In-app help: the basic workflow plus per-species guides. |

## Herd, animals and species

| File | Owns |
| --- | --- |
| `HerdScreen.tsx` | The herd page's composition shell: it owns the state, handlers and effects, and composes the panels, list and overlays below. |

| `herd/herdSelectors.ts` | The herd list's derivation maths — filter-tab counts, the filter+sort pass, the virtual-window slice, the carrier-lineage maps and the COI map — as pure functions the screen memoises. |
| `herd/useHerdFilterState.ts` | The herd list's state — search query, filter tab, sort order, carrier filters, ticked ids and the batch-delete flag — as one action-typed reducer with memoised setters that still accept a value or an updater. |
| `herd/HerdListCard.tsx` | The herd list card — the header row, virtualised animal rows with their tick boxes, withdrawal and conflict chips, the footer count and the taught empty state. |
| `herd/HerdBulkActionBar.tsx` | The bulk action bar shown while animals are ticked: batch print, growth compare, archive/restore, species migration, the two-step delete and clear. |
| `herd/HerdCarrierFilter.tsx` | The list's carrier finder — disclosure-mode select, trait search with its datalist, the match count and the clear button. |
| `herd/AnimalProfileView.tsx` | The full animal profile page — header and actions, vital cards, genetics, pedigree, photos, care journal, shows and sales panels. |
| `herd/HerdOverlays.tsx` | Every overlay the herd page opens: the sample-data question, the animal editor, archived herds, print preview, species migration, wool harvests and the E-Leg lightbox. |
| `AnimalEditorModal.tsx` | Add/edit one animal, with species-matched sire and dam pickers. |
| `animalEditor/AnimalEditorPhotoSection.tsx` | The animal editor's photo strip — the file input, the staged-count and compression-savings line, the error banner and the removable staged thumbnails; presentational, with the staged photos, optimizer busy flag and input ref owned by the modal. |
| `animalEditor/AnimalEditorArchivePrompt.tsx` | The OPFS `/archives` offload prompt shown after a Sold/Deceased save — keep in the Archived tab, or compress photos and care logs into an archive bundle; presentational, driven by the modal's prompt and offload call. |
| `animalEditor/AnimalEditorSpeciesFields.tsx` | The animal editor's species identity fields — breed with the species breed datalist, variety, and cage/pen with its live occupancy and capacity reading; presentational, with the form state and occupancy evaluation in the modal. |

| `animalEditor/AnimalEditorGeneticsSection.tsx` | The animal editor's genetics body — species genotype field, locus builder and variety-preset staging, rufus intensity, and the hidden-trait carrier disclosures with clearance proofs; presentational, with every value, setter and handler owned by the modal. |
| `animalEditor/useAnimalEditorForm.ts` | The animal editor's form state as one action-typed reducer — the 41 edited fields, their initial values from the animal and species defaults, and memoised setters that still accept a value or an updater. |
| `AnimalPhotoGallery.tsx` | The profile photo gallery with downscaling and full-size viewing. |
| `SearchableParentPicker.tsx` | Searchable parent selection, including archived animals on request. |
| `CarrierTraitCombobox.tsx` | Type-ahead multi-select for suspected/confirmed carrier traits. |
| `SpeciesEditorModal.tsx` | A species' biological schedule (gestation, milestones) and master task list. |
| `SpeciesMigrationModal.tsx` | Move animals and linked records to another species. |
| `ArchivedHerdsModal.tsx` | Retired herds packed into archive files, with restore. |

## Breeding, genetics and analytics

| File | Owns |
| --- | --- |
| `BreedingScreen.tsx` | The breeding workspace: pair selection, possible coat colours, logging. |
| `BreedingCalendarPanel.tsx` | The offline month calendar with moon phases and the opt-in weather strip. |
| `CalendarIntegrationModals.tsx` | Google Calendar dispatch dialogs and their offline fallback. |
| `CoatExplorerSandbox.tsx` | What-if pairing playground for coat colours. |
| `ColoredGenotypeDisplay.tsx` | Colour-coded genotype rendering with its legend. |
| `ColorGeneticsNotice.tsx` | The inline "this is a prediction, not a certainty" note. |
| `PairingComparisonMatrix.tsx` | One animal side by side with several partners. |
| `FounderAndHeritabilityPanel.tsx` | Founder contribution and trait heritability readouts. |
| `GrowthAndSurvivalLab.tsx` | Weight-gain and litter-survival charts. |

## Pedigree, printing and import/export

| File | Owns |
| --- | --- |
| `PedigreeScreen.tsx` | The pedigree explorer (three to six generations). |
| `PrintPreviewModal.tsx` | Sandboxed print preview of pedigrees and cage cards. |
| `printPreviewGestures.ts` | The print preview's pinch, Ctrl/Cmd-wheel and pan listener wiring, taking the modal's refs and zoom callbacks (IMP-553). |
| `PedigreeOcrScannerPanel.tsx` | Paper-pedigree OCR from a photo or scanned PDF, queued for review. |
| `ExternalImporterPanel.tsx` | Importing from other apps (including the two-file HerdBoss export) with staged files. |
| `ImportExportHubScreen.tsx` | The single place for backups, imports, device-to-device sync and exports. |
| `UnifiedBackupVaultPanel.tsx` | Every backup the app holds, with restore and export. |
| `CloudAppFolderSyncPanel.tsx` | The optional cloud app-folder sync panel with a stop switch. |

## Barn operations

| File | Owns |
| --- | --- |
| `BenchScreen.tsx` | The fast sequential chore-entry screen down a row of cages. |
| `SchedulerGantt.tsx` | The drag-and-drop barn timeline, priority warnings and device reconciliation. |
| `JournalScreen.tsx` | The private, date-organised journal per species. |
| `SpeciesHubBlocks.tsx` | The species-hub block map: task, breeding, cage and show panels wired to the dashboard's handlers. |
| `FacilityPenBoard.tsx` | The visual cage/hutch/pasture board by barn row and occupancy. |
| `facility/FacilityPenCard.tsx` | One pen card on the board: label, capacity, occupants, feed and maintenance strips, edit and assign mounts. |
| `facility/FacilityPenEditDraft.tsx` | The inline pen editor and `buildEditDraftFromCage`, moved out of the board verbatim. |
| `facility/FacilityPenAssignment.tsx` | The + Assign menu and the soft over-capacity confirmation it raises. |
| `ReportsScreen.tsx` | The species reports built from stored records. |
| `SpeciesMemoScreen.tsx` | The permanent per-species scratch pad. |
| `FeedLedgerScreen.tsx` | Feed stock, lot numbers from a photo, expiry clearing. |
| `WoolHarvestPanel.tsx` | Wool/fibre harvests scored on the IAGARB scale (lazy-loaded). |

## Money, clients and shows

| File | Owns |
| --- | --- |
| `ClientCrmScreen.tsx` | Buyers, waitlists, reservations and deposits. |
| `EconomicsLedgerScreen.tsx` | Project costs, income, yields and 4-H/FFA book figures. |
| `MileageTaxPanel.tsx` | Mileage logging and the IRS-ready report inside the ledger. |
| `JudgeNotebookScreen.tsx` | The optional show-judge workspace with printable contracts. |
| `SuggestionsBacklogScreen.tsx` | Offline idea capture and review. |

## Settings and developer tools

| File | Owns |
| --- | --- |
| `SettingsAndSyncScreen.tsx` | Preferences, calendar setup, appearance and the tools launchers. |
| `HealthReferencePanel.tsx` | Health links, the vet-PDF folder pointer and its backup reminder. |
| `DeviceCapabilityCard.tsx` | What this device/browser can manage, with storage and memory warnings. |
| `ImageCompressionNotice.tsx` | What the chosen image quality costs in storage. |
| `DevelopmentScreen.tsx` | The developer/troubleshooting console workspaces. |
| `DevelopmentErrorBoundary.tsx` | Fault containment for those developer screens. |
| `DiagnosticsAndSupportPanel.tsx` | Crash and memory collection into one support file. |
| `PromptsDirectoryScreen.tsx` | The prompt inventory and what each prompt is for. |
| `AdminBuildStamp.tsx` | The admin-owned stamp at the top of Settings: the version, the running build's reference and, when `/build.json` names a different entry chunk, an "Outdated copy" line with a Reload. Hidden with the `admin` module. |
| `MarkdownLite.tsx` | A small dependency-free Markdown renderer (headings, lists, tables, fenced code, quotes, inline bold/code/links) for the Admin operator pages, so they read as formatted text rather than raw source. |
| `AdminScreen.tsx` | The owner's toolkit: a list of doors to the prompts directory, the suggestion backlog and the module reference (all three leave Settings). Hiding `admin` takes the page and every screen it owns with it. |
| `ModuleReferenceScreen.tsx` | The module unit's own page: a read-only chart of every registered module — framework then content — with what hiding it really does, plus a quick jump to either group. Owned by `admin`. |
| `HumanAttentionRegisterPage.tsx` | The owner's tick-list page, opened in place from Admin: release checks, owner-only decisions, accounts and secrets, repository settings, device proofs, and a read-only note of the agent queue. Ticks are local convenience only. Rendered inside the `admin` chunk; `verify:human-register` keeps its rows current. |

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
| `speciesDashboard/CageOccupantChips.tsx` | The animal chips inside a cage row of the Cages & Pens list — the name opens the animal, the × removes it; presentational, with the unassign lock and store call kept by the screen. |
| `speciesDashboard/SpeciesCagesHeader.tsx` | The "Cages & Pens" header row — drag handle, title with over-capacity/maintenance/low-feed flags, Board/List switch, Expand, QR cards and Add Location; presentational, with the view mode, form flag and QR print kept by the screen. |
| `speciesDashboard/SpeciesBreedingsBlock.tsx` | The "Upcoming Kindlings & Active Pairings" card — pairings, their dates and COI, the Breeding Lab button and each pairing's post-birth shift button; presentational, with the reorder controls, recalc lock and store call kept by the screen. |
| `speciesDashboard/TaskRowChrome.tsx` | One chore row's header (checkoff slot, title, due date, animal link, "opened from calendar" note) and its calendar/copy/delete buttons — presentational, with the flags and handlers kept by the screen. |
| `speciesDashboard/TaskCheckoffTray.tsx` | A breeding chore row's checkoff — the palpation outcome buttons and the birth tray that records live/stillborn counts — presentational, with the open tray and its fields kept by the screen. |
| `speciesDashboard/NewTaskForm.tsx` | The Add Chore form under the task board — presentational, with the field state kept by the screen. |
| `speciesDashboard/SpeciesPulseStrip.tsx` | The species dashboard's summary metrics, hide control and route cards. |
| `speciesDashboard/SpeciesAttentionAlerts.tsx` | The needs-attention and over-capacity notices. |
| `speciesDashboard/CertificateLightbox.tsx` | The E-Leg certificate dialog, driven by the screen's accessible-dialog ref. |
| `herd/HerdCareJournal.tsx` | The herd screen's care/show-leg log form, entry history and weight sparkline. |
| `herd/HerdBatchPrintPreview.tsx` | The batch print preview and its HTML, page-count and file-name memos. |
| `herd/WeightTrendSvg.tsx` | The weight sparkline SVG and its ARIA labelling. |
| `herd/HerdLegLightbox.tsx` | The herd screen's E-Leg certificate lightbox. |
| `herd/HerdModalSuspenseBoundary.tsx` | The Suspense boundary that keeps a lazy modal from blanking the herd screen. |
| `development/DestructiveResetLab.tsx` | The developer console's destructive-reset lab section. |
| `importExport/ExportersSection.tsx` | Hub section 03: the exporter grid and its category icons. |
| `economics/ledgerDrafts.ts` | The economics ledger's draft types and pure record/form conversions. |
| `economics/EconomicsHeaderBar.tsx` | The economics header bar and its four section tabs, with the per-section action cluster and the dismissable action notice. |
| `economics/LedgerTab.tsx` | The expenses, receipts and P&L section: KPI cards, category breakdown, filter bar, ledger table with its two-step delete, and the per-animal/litter margins. |
| `economics/ProcessingTab.tsx` | The meat and pelt section: butcher-schedule alerts, yield KPIs, the status filter and the harvest log list. |
| `economics/ProjectsTab.tsx` | The 4-H / FFA section: project book cards with their financial strip and inline feed-log drawer. |
| `economics/EconomicsModals.tsx` | The economics overlay stack: ledger editor, receipt lightbox, harvest editor, project editor and the completion report preview. |
<<<<<<< HEAD
| `hub/HubHeader.tsx` | The import/export hub's page header, quick route controls, live telemetry strip and section jump bar. |
| `hub/HubSyncPanel.tsx` | The hub's sync and multi-device sub-unit: pairing and provider controls, passphrase options, folder sync and the cloud circuit-breaker warning. |
| `hub/HubBackupPanel.tsx` | The hub's system-backup section: backup card, optional encryption, redundant full-system archives and the OPFS vault card. |
| `hub/HubImportsPanel.tsx` | The hub's imports section: native system imports with their encrypted-archive prompt and dry-run inspector, and the external importers with the paper OCR scanner. |
| `hub/useHubBackupActions.ts` | The hub's backup and restore handler group: every archive download, the archive upload, the decrypt-and-inspect dry run, the pending-restore commit and the SQLite upload. |
| `hub/useHubImportActions.ts` | The hub's import, sync and exporter handler group: delta uploads, the resumable directory sync and the exporter runner. |
| `judge/JudgeHeader.tsx` | The Judge's Notebook header: back-to-hub and economics links, year filter, CSV downloads, the annual report button, the re-enable banner, the double-booking warning, the overview metrics and the section tab bar. |
| `judge/JudgeShowsTab.tsx` | The shows and bid pipeline: search, bid-status, contract-status and timeframe filters, the show cards with their quick bid and contract actions, and the two-step delete. |
| `judge/JudgeContractsTab.tsx` | The contract pipeline table: fee and payment state per show, the judging-agreement preview button and the edit shortcut. |
| `judge/JudgeExpensesTab.tsx` | The expense and mileage register: search, category filter, reimbursement and deductibility state, the mileage-tax link and the editor entry points. |
| `judge/JudgeClubsTab.tsx` | The host-club contact register: search, contact details and the two-step delete. |
| `judge/JudgeAssignmentModal.tsx` | The show/bid editor dialog: the full assignment form, its validation order, its error banner and its submit lock. |
| `judge/JudgeClubModal.tsx` | The host-club contact editor dialog. |
| `judge/JudgeExpenseModal.tsx` | The judging-expense editor dialog. |
| `judge/JudgePrintPreviews.tsx` | Both printable previews for the notebook: the annual summary and the per-show judging agreement, each behind `PrintPreviewModal` and its own open flag. |
| `judge/judgeNotebookTypes.ts` | The notebook's shared type surface: the section union and the three editor form states. Types only. |
| `judge/judgeStatusTone.ts` | The bid-status tint switch that colours the status pills on the show cards and in the header. |
=======
>>>>>>> origin/main
