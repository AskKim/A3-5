# `src/domain/` — Livestock & Pedigree Domain (`@domain/*`)

The pedigree domain itself: the record shapes, the biology, the calendar maths, the import/export
formats, sync reconciliation and the engineering registries. Pure TypeScript — no React, no JSX, and
no `window`/`document`/`localStorage` access (the only two exceptions are the boot-lock checksums in
`bootEntryLocks.ts` and the page generator in `breederShowcase.ts`).

Imports: `@engine/*` and its own files only. The domain is never imported by `@engine/*` or
`@features/*`; `src/app`, `src/hooks`, `src/storage` and `src/components` consume it.

## Records, schema and safety

| File | Owns |
| --- | --- |
| `models.ts` | The core record shapes — animals, litters, housing, health, settings — the shared id/date helpers, and the one species parent-label helper (`getSpeciesParentLabels`). |
| `customSpeciesFields.ts` | Lets each species add up to 5 optional extra fields (like Horn Status or Fleece Micron) without changing species that do not need them. |
| `arbaIdentity.ts` | The two fields Kim ruled are identity, not layout — the ARBA registration number and the Grand Champion number — and the rule that hiding may remove their row and nothing else; the guard is `src/domain/__tests__/arbaIdentityFields.test.ts`. |
| `inputSanitization.ts` | Cleaning and refusal of anything arriving from a file or form: oversize payloads, prototype keys, zip-slip paths, CSV/HTML escaping, and the shared CSV row reader `readCsvFileRows` used by both CSV importers. |
| `importedAnimalCompleteness.ts` | The gate an imported animal record must pass: a name or a tattoo, so nothing anonymous reaches the herd and shows up as "Unnamed". |
| `snapshotChecksum.ts` | The snapshot fingerprint a restore uses to prove it brought back exactly what was saved. |
| `backupIntegrity.ts` | The JSON backup seal (`_backupByteLength`, `_backupSha256`) and the exact mismatch refusal and older-file warning sentences. |
| `dataHealthCheck.ts` | Database inspection and the safe subset of repair that never destroys good records. |
| `dataHealthCheck/animalStructureIssues.ts` | Finds missing or impossible animal details and duplicate-identity problems for the health report. |
| `dataHealthCheck/recordIntegrityIssues.ts` | Finds orphaned photos and records whose links point at missing animals in the health report. |
| `dataHealthCheck/repair.ts` | Applies the safe normalizers and returns a `HealthRepairResult` without destroying good records. |
| `dataHealthCheck/report.ts` | Runs all health issue collectors and builds the workspace health report and repair notes. |
| `dataHealthFixers.ts` | Turns herd health checks into a calm step-by-step tidy list with plain-English wording, inline quick fixes and pedigree cycle protection. |
| `moduleCatalog.ts` | Which modules are generic and which are animal-specific; read by the modularity gates. |
| `bootEntryLocks.ts` | The SHA-256 lock on `src/main.tsx`, `src/App.tsx` and `index.html`, re-pinned only by `npm run relock:boot -- --write`. |
| `namingPolicy.ts` | The retired-brand rule `verify:naming` applies, including its three exemptions; unit-tested so the gate cannot be widened by accident. |
| `coldStoreGlossary.ts` | The rule `verify:cold-store` applies: `archived` is a state of a record, the cold store is where offloaded data sits, and a hit means the storage side is being called an archive again. |
| `coldStoreNotice.ts` | The one plain line a keeper sees when an older build's saved photos and logs could not be moved into the cold store; both the move and a failed load of the move code show it. |
| `engineNamePolicy.ts` | The `core` file-name rule `verify:engine-name` applies: a path of ours may not carry the word, and only the third-party OCR file, the two layer folders and `docs/archive/` are exempt. |
| `onboarding.ts` | The first-run state: pristine, sample-only or real, how many sample records remain, and whether Getting Started should ask at all. |
| `readOnlySafeMode.ts` | The Read-Only Safe Mode state: the persisted reason key (`pedigree.readOnlySafeMode.reason.v1`), `?safe=1` URL detection, the one keeper sentence, safe localStorage fallback, explicit clear that strips the link parameter, and subscriber notifications. |
| `binderSections.ts` | The printable binder's page builders and sections — cages with occupancy ratios, per-animal show legs and the reference pages — behind `binder.ts`'s entry point. |
| `binderSections/animalDossiers.ts` | Printable per-animal binder dossiers — pedigree, profile and genetics, health and litters, shows, photos and notes; moved out of `binderSections.ts`. |
| `binderSections/coverPage.ts` | Printable binder cover page — herd totals, workspace standards, breeder transfer certification and signature block; moved out of `binderSections.ts`. |
| `binderSections/emptyDossierFallback.ts` | Printable binder empty-scope notice when the selected scope holds no animals; moved out of `binderSections.ts`. |
| `binderSections/speciesOverview.ts` | Printable binder species overview — herd index, care milestones, species memo, cage directory and shows; moved out of `binderSections.ts`. |

## Pedigree, genetics and breeding

| File | Owns |
| --- | --- |
| `pedigreeCalculator.ts` | Family-tree walking and the inbreeding coefficient. |
| `pedigreeCalculator/coiRisk.ts` | COI risk bands, ancestor contributions, `CoiAnalysis` and `PedigreeSlot` shapes. |
| `pedigreeCalculator/cycleAndAncestorAnalysis.ts` | Pedigree cycle checks, coancestry engine, subtree counts, simple paths and common-ancestor contributions. |
| `pedigreeCalculator/pedigreeCompletenessAndHerdMap.ts` | Pedigree completeness summary, species herd map and cycle-creation check. |
| `pedigreeCalculator/pedigreeSlotsAndSheet.ts` | Pedigree slot building, branch viewport, print-sheet plan and sheet notices. |
| `pedigreeCalculator/speciesCoiEvaluator.ts` | Memoized species COI evaluators and pairing and animal COI helpers. |
| `pedigreeAnalysis.ts` | Linebreeding checks and breed registration rules. |
| `pedigreeGapFinder.ts` | Ranks active animals closest to a full 3-generation pedigree and names only the highest-level missing ancestors, so the keeper knows which paper pedigrees unlock the most lineage. |
| `pedigreeAnalytics.ts` | Founder contribution and trait heritability. |
| `carrierGenetics.ts` | Which carrier traits an animal has and how they pass down. |
| `animalEditorGeneticsSectionTypes.ts` | Shared prop and handler types for the animal editor genetics section and its parts. |
| `carrierGenetics/carrierDisclosures.ts` | Species carrier trait suggestions and compact disclosure formatting; re-exports shared disclosure helpers. |
| `carrierGenetics/coatClearances.ts` | Extracts homozygous coat clearances from genotype strings using the species coat-clear rules. |
| `carrierGenetics/herdFilter.ts` | `HerdCarrierFilterMode` and `doesAnimalMatchCarrierFilter` over lineage analyses. |
| `carrierGenetics/pairingRisk.ts` | Pairing carrier risk analysis from one or two lineage analyses, including shared risks and proof labels. |
| `carrierGenetics/pedigreeSubjectGenetics.ts` | Combines genotype text and compact carrier disclosures for the pedigree view. |
| `formatTags.ts` | Persisted format tags: writers and readers share the canonical `pedigree-*` spelling through one matcher. |
| `geneticsEngine.ts` | Coat-color gene maths facade re-exporting `genetics/` (`speciesSpecs.ts`, `genotypeParsing.ts`, `alleleInference.ts`, `pairingSimulation.ts`; still marked under development). |
| `pairingMatrix.ts` | One candidate compared against several partners. |
| `geneticGoalFinder.ts` | Ranks active male × female pairings to work backward from a target coat variety, COI limit and carrier-free filter. |
| `varietyIdentifier.ts` | Deterministic matcher for the 3-step guided variety identifier, scoring only against the supplied species presets so unsupported or custom species yield no matches. |
| `breedingCalendar.ts` | Breeding dates, moon phases, holidays and seasonal markers. |
| `nestboxPlanner.ts` | Groups this month's expected births into weekly buckets and compares them to the optional available nestbox count so shortages show clearly in plain words. |
| `breedingRestWindow.ts` | A species' minimum breeding rest window (14, 21 or 30 days) and the soft advisory status under the dam picker when logging a pairing. |
| `parentProductionScorecard.ts` | Summarizes confirmed litters, survival rate, weaning stats and days since the last litter for a dam or sire profile card. |
| `rebreedPrefill.ts` | Checks whether both parents from a past litter are still available to breed again and lists helpful heads-ups (archived, sample, already pending, or rest window); never auto-saves a breeding. |
| `pairingLabel.ts` | One "Dam × Sire" name for every screen that prints a pairing, with "Unknown Sire" when the father was never recorded. |
| `fosterPairing.ts` | Foster-kit pairing between two litters born close together: lists eligible same-species dams within ±10 days and reads/writes the plain-English summary note line. |
| `calendarExport/genericIcs.ts` | Generic RFC 5545 ICS builder with escaped text, folded lines, deterministic UID and output metadata. |
| `calendarExport/googleCalendar.ts` | Deterministic Google Calendar event ids, event payloads and external calendar web URLs. |
| `calendarExport/multiSpeciesAgenda.ts` | Multi-species agenda builder returning sorted task and birth items with overdue flags. |
| `calendarExport/taskIcsBuilder.ts` | Assembles task, breeding and show VEVENTs with alarms, quiet hours and deep links into one ICS file. |
| `calendarExport/taskTitlesAndDeepLinks.ts` | Calendar export context types, alarm formatting, UTC helpers, species display tokens and deep-link builders. |
| `quietHours.ts` | Optional Quiet Hours window (default 21:00–06:30) and Morning Digest preference for local and exported calendar task reminder times; never shifts All-Day events. |
| `calendarImportApply.ts` | The keeper's three answers per calendar row (herd, create, skip) become the pairings to save and a named skip list; a title's verb sets the breeding status. |
| `calendarImportTasks.ts` | The chores a calendar breeding implies (the same generator the Breeding page uses), split into the ones to add and the ones already on that animal and day. |
| `calendarImportSettings.ts` | Species calendar codes (2–3 characters, case-insensitive, one species each), the identifier field and the pair order the importer reads. |
| `calendarImportMatching.ts` | Reads `RAB - bred Buck x Dam` titles against the herd, suggesting the closest animal and never dropping an entry. |
| `calendarImportSample.ts` | Builds the walk-through sample calendar from the keeper's own herd: one match, one misspelt name, one unknown code, one non-pairing. |
| `calendarFilters.ts` | Turns Shows, Tasks and Breedings on or off on the Calendar and remembers what was hidden; only disabled categories are stored, so new categories start on. |
| `scheduler.ts` | The barn timeline and priority ordering of upcoming jobs. |
| `ganttPrintSheet.ts` | The black-and-white printable Gantt wall schedule: clips events to a 2-week or 30-day UTC day window, sorts them chronologically, and builds the landscape sheet with text dates and hatched bars. |
| `taskMaster.ts` | The master task list and chore chaining when a chore completes. |
| `taskSnooze.ts` | Snoozes tasks by whole calendar days and lists overdue tasks accurately across month, year and leap-year boundaries; impossible calendar dates are rejected. |
| `taskZoneFilter.ts` | Optional Zone / Person tags on barn chores so helpers can filter and print just their own building or assignment sheet. |
| `bench.ts` | The fast-entry queue behind the bench screen. |
| `benchSession.ts` | Keeps the Bench walk-through checkmarks and "Repeat last" template saved across reloads per species, and computes weight changes since the previous weigh-in. |
| `bodyConditionScale.ts` | Body-condition score scale labels: new scores 1–9, old untagged scores 1–5, the quiet old-scale note, and formatting that never renumbers a stored value. |
| `animalConflicts.ts` | Import clashes — duplicate tattoos, contradictory records — flagged instead of overwritten. |
| `animalConflicts/breedingLitter.ts` | Plans litter kits and stillborn records and checks offspring tattoo clashes and parent sexes. |
| `animalConflicts/concurrentEdit.ts` | Detects stale animal saves, the overwrite field diff and concurrent-edit merging. |
| `animalConflicts/earNumberTattooCollisions.ts` | Ear-number and tattoo collision queries, clash grouping and override confirmation. |
| `animalConflicts/workspaceAnalysisImport.ts` | Builds workspace conflict summaries and applies import conflict attention flags. |
| `duplicateAnimalHint.ts` | Checks whether a new animal's name or ear/tattoo ID looks like an animal already in the records. |
| `litterKitCount.ts` | One rule for how many kit records a litter holds, the missing-kit prompt, and counting Deceased litter records. |
| `cloneLittermateDraft.ts` | Builds a clean next-littermate form draft that keeps shared litter fields — species, breed, variety, birth date, sire, dam, cage, breeder — and clears unique identity fields. |
| `litterNameThemes.ts` | Optional offline litter naming themes — pool, letter and custom — for naming a litter. |
| `weanSplitPlan.ts` | Counts the Wean & Split Litter choices (Keep, For Sale, Growout) with a sex breakdown and maps each choice onto existing kit fields. |
| `animalUsage.ts` | Every place an animal is used — breedings, pedigrees, litters, shows, care records, photos — counted exactly before a delete, plus the stub left in its place so no pedigree breaks. |
| `breedSpelling.ts` | One herd, one spelling per breed key: adopts the herd's existing spelling for the same trimmed-lowercase breed text on save, without adding an alias table. |
| `speciesMigration.ts` | Moving animals and linked records between species. |
| `speciesMemo.ts` | Per-species scratch-pad tidying and formatting. |
| `memoTemplates.ts` | Ready-made plain-text templates for each species memo pad, plus the helper that pins a short safe preview to that species' dashboard. |
| `lossTrendSummary.ts` | Groups exit and loss records by season, age group (kit / junior / senior), and cage zone, with optional cause/loss tags, so recurring health patterns are visible. Blank tags, ages or zones are grouped as "Unspecified"; nothing is guessed. |

## Herd, housing and daily work

| File | Owns |
| --- | --- |
| `growoutSpaceCalc.ts` | Calculates separate male, female and unknown-sex growout pen counts so known males and females are never planned in the same pen. |
| `alerts.ts` | Which alerts a species shows: overdue breedings, low feed, chores due. |
| `speciesDueCounts.ts` | Counts overdue and due-today chores for each species so the species switcher shows which barn needs attention first, with no clutter when nothing is due. |
| `seasonalTaskPacks.ts` | Ready-made seasonal barn-prep chore packs (Winter Freeze, Summer Heat, Show Season Kickoff, Spring Sanitize) that preview before adding and skip open duplicates. |
| `batchWeightDrafts.ts` | Validates Bench table-mode draft rows, counts good and bad entries, and builds the weight save list, skipping blank New Wt rows. |
| `bulkHerdUpdates.ts` | Exact field changes for the bulk herd actions — assign a cage, set a status or the For Sale flag, and log one care or weight entry — so a batch update changes only what the keeper chose. |
| `recurringChore.ts` | The repeat rule for everyday barn chores: the next due date (pure UTC date math), the duplicate guard and the device-local map that remembers which chore repeats. |
| `ownershipAttribution.ts` | Builds the one ownership line a pedigree card shows when an animal is co-owned, leased or at stud service; a custom line always wins. |
| `adjacentAnimalNav.ts` | Steps to the previous or next animal in the current herd list without going back to the list screen. |
| `ageBadge.ts` | Turns a birth date into a short readable age badge (days, weeks, or years and months) plus a full spoken description for screen readers; rejects malformed, impossible and future dates. |
| `animalTimeline.ts` | Merges one animal's dated life milestones, weights, breeding records, health notes and show honors into one chronological timeline; never invents a blank or invalid date. |
| `animalExit.ts` | Builds the record changes for one calm exit: sale, death, cull or rehome; archives the animal, clears the cage if asked and adds one timestamped note line without deleting the record. |
| `photoOrder.ts` | Pure helpers that reorder an animal's gallery photos and pick the CSS position class for a cover photo's focal point. |
| `quickSnapPhotoTarget.ts` | Picks the animal the quick Snap Animal Photo button suggests first. |
| `compareTwoAnimals.ts` | Builds the side-by-side comparison rows for two selected animals, marks differences case-insensitively and uses '—' for missing or blank values. |
| `savedViews.ts` | Remembers the last list filter and saves named 1-tap views (like "For Sale" or "Active Withdrawal") per species, keeping sample herd views separate. |
| `sequentialTattooId.ts` | Remembers an optional per-species tattoo or ear-tag pattern (like WC26-01) and suggests the first unused number in that species. |
| `reportGenerators.ts` | Building each species report from stored records. |
| `binder.ts` | A printable herd binder for one species; `binderSections.ts` holds its page sections — the cage capacity table, show placements, judge notes and E-Leg pages — which `binder.ts` assembles into one printable document. |
| `growthAnalytics/chartModel.ts` | Comparative growth chart model and shared chart colours. |
| `growthAnalytics/dayMath.ts` | Signed and non-negative day differences and meteorological season resolution. |
| `growthAnalytics/growthSeries.ts` | Target-weight interpolation, per-animal growth series and the workspace cohort benchmark curve. |
| `growthTargetStatus.ts` | Compares an animal's weight with a target growth curve for its age: returns the interpolated target, the shortfall and one status — no target, no weight, on track or behind — without changing records. |
| `healthReferenceConcerns/vetDocsFolder.ts` | Vet PDF folder metadata normalization and PDF list filtering; moved out of the former module. |
| `healthReferenceConcerns/vetDocsReminder.ts` | The external vet PDF backup reminder schedule and messages; moved out of the former module. |
| `healthReferenceConcerns/wikiReferences.ts` | Curated health reading links, with filtering and per-species matching; moved out of the former module. |
| `healthReferenceConcerns/wikiSources.ts` | Built-in health wiki source policy — restricted and preferred source catalogs, plus the domain, URL and language rules that match them; moved out of the former module. |
| `treatmentPresets.ts` | Saved treatment presets (medication name, dose note, route, withdrawal days) that a keeper reuses for routine preventative care, stored per species on this device only. |
| `healthWatchPins.ts` | Short "Watch Closely" pins for one animal (3 or 7 days, with a reason), UTC check-in due math, and safe species-scoped storage capped at 50 active pins. |
| `weightRangeCheck.ts` | Compares an animal's weight with a breed's optional min/max weight bounds and stores the keeper's own bounds per breed on this device. |
| `barnSitterSheet.ts` | A stripped-down care sheet for a helper or family member: animal photo and name, feed scoop amount, water and diet notes, active medications with dosing times, and emergency contacts, ordered by cage row. No money, CRM, buyer or genetics data appears on it. |
| `dailyBarnWrapUp.ts` | Builds the calm "Today's Wrap-Up" summary: what was logged today (weights, completed tasks, breedings and births, treatments) and which open tasks slipped past today. |
| `feedBurnRate.ts` | Estimates how much feed is used per day from logged feed batches and intake allocations, then works out how many days of feed are left, the projected run-out date, and the cost per animal per day. Shows "Not enough usage data yet" when there is no allocation history instead of inventing a rate. |
| `feedShoppingList.ts` | Builds one feed-run checklist from low-stock feed batches and pinned Memo Pad barn supply items. Feed lines say what to buy and how much, lowest stock first. |
| `journalOnThisDay.ts` | Finds journal entries from the same calendar day in earlier years, so a keeper can compare last year's lambing, feeding or health notes with today. It also keeps one optional barn or weather photo per journal entry in safe storage that never crashes when blocked. |
| `quarantineTimer.ts` | Works out when a quarantined animal's isolation ends, how many days are left, and the gentle biosecurity reminder to keep it out of breeding pens until then. |

## Backups, sync and storage policy

| File | Owns |
| --- | --- |
| `backupArchive.ts` | Packing the whole barn (photos included) into a zip or JSON file and unpacking it; parsing follows the file's contents (ZIP magic or JSON start), not its extension (`OLD-FILE-7`). |
| `backupArchive/archiveBuilders.ts` | Builds the photos-only and complete workspace ZIP backups in memory; moved out of `backupArchive.ts`. |
| `backupArchive/archiveShared.ts` | Small helpers shared by the archive builders and the streaming writer — safe folder names, species scoping and the oversize warning; moved out of `backupArchive.ts`. |
| `backupArchive/parseMerge.ts` | Reads a backup `.json` or `.zip` back into records and photos, and merges a photos-only archive onto the local herd; moved out of `backupArchive.ts`. |
| `backupArchive/photoEntries.ts` | Chooses the photos an archive carries and places each one in its species and animal folder; moved out of `backupArchive.ts`. |
| `backupArchive/streamingZip.ts` | Streams a photos-only or complete backup ZIP chunk by chunk, so a large archive never sits whole in memory; moved out of `backupArchive.ts`. |
| `backupTimestampSlug.ts` | The date-and-random stamp used in download file names (`formatTimestampedBackupSlug`), split out of `syncAndExports.ts` so `supportBundle.ts` can name its file without loading the backup modules. |
| `backupVault.ts` | Generational snapshot vault, older-format upgrades and readability checks. |
| `backupVaultMerge.ts` | Pure SHA-256 helper, export canary round-trip, and archived-herd bundle packager/merger extracted from `backupVault.ts`. |
| `backupVaultMerge/coldStoreBundle.ts` | Builds cold-store bundle metadata, index entries and ZIP bytes from snapshot records. |
| `backupVaultMerge/coldStoreBundleUnpack.ts` | Validates and unpacks a cold-store ZIP bundle, or returns its metadata only. |
| `backupVaultMerge/exportCanary.ts` | Builds and verifies the export canary probe and computes referenced ids and safe archive names. |
| `backupVaultMerge/restoredBundleMerge.ts` | Merges a restored cold-store bundle into the snapshot and rebuilds bundles on export. |
| `coldStorePeek.ts` | Tags offloaded animal bundles with short personal notes and searches inside a bundle before restoring; the tag map is prototype-safe and wrapped in try/catch. |
| `backupStatus.ts` | Last-backup tracking and the next reminder. |
| `backupSafetyCheck.ts` | Pure helpers for the 3-2-1 backup safety check card — vault check date, downloaded file honesty message, and the keeper-logged USB/SD copy date. |
| `backupDrillReminder.ts` | Decides when the monthly Backup Drill reminder strip should appear and remembers a one-week snooze so the reminder stays quiet. |
| `backupDrillStamps.ts` | Stores the Backup Health Drill "Verified OK" stamps on this device, so a verified backup keeps its stamp after a reload. |
| `snapshotCompare.ts` | Read-only comparison between the live herd and a saved backup, plus health-drill summary wording; compares strictly by animal id and never mutates either snapshot. |
| `interruptedActionNotice.ts` | The exact three lines shown after a cut-off save, import or ZIP backup reopens in the old state. |
| `freshShellReloadKeys.ts` | The app's stored session key and precache message names for the stale-shell recovery reload; the shared helper in `src/utils/freshShellReload.ts` carries no app name. |
| `archiveInspector.ts` | Dry-run inspection of a backup before a restore. |
| `quarantineSummary.ts` | Turns a set-aside copy's raw details (date, size and reason) into plain words a keeper can read and adds up the space it takes. |
| `encryptedExport.ts` | Password-protected export envelopes. |
| `subsetExport.ts` | Builds a small, shareable JSON file holding only the animals the keeper selected plus the linked parents and grandparents needed to read their pedigrees. |
| `workspaceBackupParsing.ts` | Readers that normalize a JSON backup one entity family at a time; `syncAndExports.ts` keeps the entry point. |
| `workspaceBackupParsing/clientRegisters.ts` | Reads client contacts, waitlist entries and animal reservations from a backup; moved out of `workspaceBackupParsing.ts`. |
| `workspaceBackupParsing/speciesProfiles.ts` | Reads the species profile list from a backup, or the shipped presets when none exist; moved out of `workspaceBackupParsing.ts`. |
| `workspaceBackupHeader.ts` | Checks a JSON backup's envelope — size, JSON syntax, format tag, schema version and a known root collection — before the full backup reader loads. |
| `syncAndExports.ts` | Multi-device merging and the export formats. |
| `syncAndExports/backupEnvelope.ts` | Builds the JSON backup envelope, strips sample data and streams backup chunks; moved out of `syncAndExports.ts`. |
| `syncAndExports/backupFileNames.ts` | Builds the clean, timestamped names for backup files; moved out of `syncAndExports.ts`. |
| `syncAndExports/parseBackup.ts` | Reads a JSON backup into a workspace snapshot and reports its schema stamp; moved out of `syncAndExports.ts`. |
| `syncAndExports/platformImport.ts` | Counts what one platform import added and writes the sentence a keeper reads; moved out of `syncAndExports.ts`. |
| `syncAndExports/singleAnimalTransfer.ts` | Builds the single-animal transfer file; moved out of `syncAndExports.ts`. |
| `syncAndExports/speciesBackup.ts` | Species backup reasons and the transfer-file memo move helper; moved out of `syncAndExports.ts`. |
| `transferPacket.ts` | Builds and checks single-animal offline transfer files (`.pedigree-transfer.json`) so one animal and its 3- or 4-generation pedigree can move between devices with no cloud and no private seller data. |
| `transferPacketCodec.ts` | Transfer packet constants, types, photo checks and packet validation; split from `transferPacket.ts`, which re-exports its public names. |
| `syncExportBuilders.ts` | Pure HTML formal pedigree and blank-template export builders extracted from `syncAndExports.ts`. |
| `syncOutbox.ts` | The pending-change queue and field-level collision settlement. |
| `breedingPairingEdit.ts` | Edit an existing pairing: update the same record, recompute due date and COI, and reconcile pending linked chores without duplicates. Loaded on demand through the existing `syncAndExports` chunk. |
| `syncOutbox/conflictTypes.ts` | The recorded collision row — the interface `merge.ts` names without importing the barrel that re-exports it. |
| `syncOutbox/diffing.ts` | The diff-envelope builder — per-field operations with their own logical counters, extracted from the outbox module. |
| `syncOutbox/taskDeleteOperations.ts` | Builds the task `__delete__` outbox operations that tell other devices a task was deleted, in one place shared by the breeding save and pairing-edit paths. |
| `syncConflictExpiry.ts` | When old sync conflicts leave the review log. |
| `syncRetention.ts` | Trimming the sync log. |
| `p2pSyncProtocol.ts` | The rules two devices follow when exchanging changes on a LAN. |
| `cloudAppFolderSync.ts` | The optional cloud app-folder transport, including a clean stop on quota refused. |
| `vaultKindLabels.ts` | Display labels for each kind of Backup Copy the app writes, shared by screens that show a kind without loading the backup vault. |
| `rescueBundleManifest.ts` | Builds the plain-English `MANIFEST.txt` and JSON summary inside a Rescue Bundle, lists what was included, missing or unreadable, and redacts token-like strings before any text enters the bundle. |
| `runtimeCachePrune.ts` | The pure half of the per-entry runtime-cache prune: parses the build's shipped-file list and decides which cached entries may stay, with a full delete when the list is unusable. |
| `scopedCacheFilter.ts` | Splits browser cache names and service-worker scopes into this deployment's own entries and skipped siblings, so a reset never wipes another deployment on the same origin. |
| `runtimeCacheNames.ts` | Cache names shared by the app, the worker and the storage layer, kept identical so each reads the same cache without importing the layout modules. |
| `storageForecast.ts` | Turns a short history of browser storage readings into an honest forecast of free space, growth rate and a possible fill-up date, or says there is not enough history yet. |
| `csvExport.ts` | Writing the herd out as a readable spreadsheet. |
| `handoverPack.ts` | The handover pack: the herd CSV, the kindling CSV and a short README in one zip, so a breeder has one thing to keep or send. |
| `imageOptimizationSpec.ts` | Photo dimensions and quality per device budget. |
| `photoMaintenance.ts` | Photo footprint measurement and orphan detection. |
| `photoCompare.ts` | Pure helpers behind the Before & After photo compare view — oldest-to-newest photo order, the UTC day gap and honest labels when a date is missing. |
| `deviceCapability.ts` | How much this device can hold, from what it reports. |
| `syncAndExports/syncExportBuildersMarkup.ts` | Static HTML and CSS builders extracted from syncExportBuilders.ts so its logic stays small to read. |

## Printing, shows and documents

| File | Owns |
| --- | --- |
| `pedigreeDepthRules.ts` | The ruled depth a printed or exported document draws: a floor of four while the app is in development, the keeper's own three, the target of eight, and the sentence that says where the drawing stopped. |
| `printPageBox.ts` | The printable page box in CSS pixels and the one zoom that fits a blank sheet inside it, so the sheet prints on one page. |
| `pdfExporter.ts` | A direct PDF writer — searchable pedigrees with no library. |
| `pdfPrintability.ts` | Which fields of a pedigree or certificate the built-in font cannot print, named in plain words before the file is made. |
| `grandChampionLabel.ts` | One Grand Champion string — the stored number normalized once, for both the HTML sheet and the PDF. |
| `pedigreePrintStyles.ts` | Print colors, borders and layout presets. |
| `photoWatermark.ts` | Optional watermark label and overlay markup for shared cards: custom label or herd name, optional year, three positions and sanitized text; never changes stored photo bytes. |
| `printCardTranslations.ts` | Static print-only labels for shareable pedigree and sale cards in English, Spanish, French and German, with safe label replacement; stored records and the app UI are never translated. |
| `pedigreeAncestorCell.ts` | One ancestor table cell for the formal pedigree, binder and batch print: the animal facts, genotype and carrier disclosure, with each exporter's own classes. |
| `batchPrint/` | Many documents (pedigrees, cage cards, QR and photo cards) in one pass: layouts, options, file names, document builders, the HTML generator and its barrel. |
| `batchPrint/fileName.ts` | The batch-print download file name — workspace, species, layout, animal count and date stamp. |
| `batchPrint/layouts.ts` | The batch-print layout ids and their specs — page counts, supported options and labels. |
| `batchPrint/options.ts` | Batch-print options — defaults from settings, page count and species-scoped animal selection. |
| `taskListPrint.ts` | The paper copy of a species task list: open chores only, soonest due first, each with a wide tick box and a blank writing line; overdue chores say "3 days late" in words. Letter portrait at today's row size: a short list is one sheet, a longer one breaks onto more sheets with the header and `Page 2 of 3` repeated, and past three pages the preview tells the keeper to split the job. |
| `stockSheetPrint.ts` | The tick sheet for the animals a keeper ticks in the herd: one portrait Letter page, twelve animals, each line a tick box, the animal as the keeper's naming setting shows it, its number, its birth date, a twelve-character show-class blank and one short note rule. A larger selection prints the first twelve and says so. The field list is one constant, ready for a later "choose which fields show". |
| `breedingTickSheetPrint.ts` | The tick sheet of recent breedings for the Tasks screen: one portrait Letter page, one line per breeding from the last 35 or 60 days, each a tick box, the sire, the dam, the bred date and the due date. Row height is one rule: a full page of rows reaches the bottom of the page, a short list keeps a comfortable height and stops, and a long list never squeezes below the minimum. |
| `tasksScreenPrint.ts` | The paper copy of the tasks the Tasks screen is showing: the same filtered and sorted rows, in order, each a tick box, title, due date, category, priority and linked animal. Letter portrait, black ink on white; rows never split across a page and the table header repeats on each printed page. |
| `alternativeCertificates.ts` | Printable certificates for cases the standard form does not cover. |
| `memorialKeepsakeDocument.ts` | Builds the printable Memorial Keepsake card HTML for the print preview. |
| `memorialSummary.ts` | The facts behind a deceased, retired or archived animal's memorial keepsake: lifespan, offspring counts and show honors. |
| `shareablePedigreeCard.ts` | A stand-alone pedigree card as one file. |
| `deepLinkRoutes.ts` | Which workspaces an outside `?route=` link may open, for QR links, app shortcuts and the Android shell. |
| `routePaths.ts` | The path each deep-linkable screen is prerendered at, and the reverse lookup the boot resolver and the offline worker share. |
| `swNavigationPlan.ts` | What the offline worker answers for a path: the landing page, a screen this build emits, or the not-found page. |
| `shareTargetInbox.ts` | The cache layout where a share-sheet POST parks a file until the import hub collects it. |
| `shareTargetIntake.ts` | What a share-target POST keeps, why the rest was refused, and the one sentence the worker logs and the page records. |
| `breederShowcase.ts` | A stand-alone breeder/for-sale page with no server. |
| `saleSheetExport.ts` | Builds one stand-alone "Available Animals" page for 2 to 8 ticked animals, offline and with no scripts, sharing the herd's COI and pedigree helpers with `breederShowcase.ts`. |
| `@askkim/pedigree-shows/showDocuments` | Show entry forms and remark cards. |
| `showsTransfer.ts` | Show JSON export/import file: kind, version, dated filename, and an import plan reporting rows read and rows added through the shared backup show parser. |
| `syncAndExports/thermalLabelPresetTypes.ts` | The names of the ready-made thermal cage card presets, shared so the card builder and the preset list do not import each other. |
| `syncAndExports/thermalLabelPresets.ts` | Ready-made layout presets for thermal cage cards — big print for quick barn reads, QR barn cards and show carrier tags. |
| `batchPrint/batchPrintMarkup.ts` | Static HTML and CSS templates and the compact three-generation table builder extracted from batch print documents. |
| `blankIntakeSheet.ts` | A printable blank Buy / Intake Card for a show or auction: clean boxes for Name, Ear #, Breed, Variety, Sex, DOB, Price, Sire/Dam and Breeder Contact, filled in by pen and scanned back into the app later. Black ink on pure white only, so it scans cleanly. |
| `fullBinderPack.ts` | One click builds the whole herd binder: cover sheet, table of contents, active roster, active withdrawal holds, cage layout, and optional 3-gen pedigrees, in a single printable document. |
| `importers/csvPedigreeRowReader.ts` | Multi-generation CSV row reader and its cell parsers for csvPedigreeImporter.ts. |
| `showEntryCheck.ts` | Pre-flight entry checklist for a show string: flags every entered animal that is missing an Ear #, Variety or Sex, has no recent Weight, or carries an active medication withdrawal hold, before the keeper mails or emails entries. |
| `showPackingList.ts` | Builds the show-day packing checklist from show entries, care logs, active withdrawal holds and animal needs. |
| `vetVisitPacket.ts` | Builds a one-page Veterinary Visit Packet from records the app already holds: signalment, age, body condition score, up to six recent weights, every active medication withdrawal (even when the log is older than 14 days) and the last 14 days of care notes. Missing fields print "Not recorded". All user text is escaped before it reaches the print HTML. |

## Money, people and fiber

| File | Owns |
| --- | --- |
| `economicsLedger/margins.ts` | Per-animal and per-litter profit margins; moved out of the former module. |
| `economicsLedger/output.ts` | CSV and HTML output formatters for the economics ledger, processing logs and youth-project report; moved out of the former module. |
| `lostAndFound.ts` | The Admin Lost & Found list as data: each row's door (a route, the 404 document, or a panel demo), the 30-day window arithmetic, and the rule that shows the newer of the committed log and the browser's own. |
| `mileageTaxLog.ts` | Business mileage and the tax-ready report. |
| `clientCrm/agreement.ts` | Generates the escaped HTML sales agreement from reservation and animal data. |
| `clientCrm/csv.ts` | CSV formatters for clients, waitlist entries and reservations. |
| `clientCrm/reminders.ts` | Evaluates CRM follow-up and deposit reminders and the dashboard summary. |
| `clientCrm/reservations.ts` | Reservation financial evaluation and suggested agreement number. |
| `clientCrm/shared.ts` | CRM interfaces, status sets, labels and re-exported shared helpers. |
| `clientCrm/waitlist.ts` | Matches waitlist entries to available animals that fit the request. |
| `sourceBreederDirectory.ts` | Read-only directory built from `Animal.breederName`, without creating CRM contacts or mixing in owner or buyer names. |
| `buyerMessageTemplates.ts` | Ready-to-edit buyer messages for waitlist matches, deposits, pickups and post-sale check-ins. Each message fills in the buyer name, animal name or tattoo, balance due and pickup date. Nothing is sent automatically; the keeper copies the text or taps a link. |

## App metadata, governance and registries

| File | Owns |
| --- | --- |
| `releaseCopyAudit.ts` | The rule the rendered Admin page and prompt corpus are checked against: a line that tells a reader to push, pin or tag the release is a finding, and a line that forbids it is not. |
| `promptsCatalog.ts` | Reads `prompts/` and lists what each prompt is for. |
| `developmentGuardrails.ts` | The safety rules the developer screens must follow. |
| `suggestionsBacklog.ts` | Reading, tidying and exporting the idea backlog. |
| `supportBundle.ts` | Packing logs (and optionally data) into one support file. |
| `supportBundleText.ts` | Pure text, JSON, e-mail and build-stamp strings for the support report; keeps the backup archive import off the Developer route. |
| `themePalette.ts` | The colour palette and custom-colour maths. |
| `themePaletteGoogle.ts` | Google sign-in mark colours. |
| `themePalettePrint.ts` | Fixed pedigree print preset colours. |
| `styleTokens.ts` | Shared pixel breakpoints and media-query strings for the app and generated pages (audit 93). |
| `displayPrefs.ts` | Local display preferences that change how screens look without changing saved records, including the Privacy Blur mask for screenshots and screen shares. |
| `dashboardPresets.ts` | Saved dashboard layout presets ("Daily Chores", "Show Season", "Minimal") that temporarily hide quiet hub blocks without deleting records or changing block order. |
| `dashboardQuickActions.ts` | Settings and slot-swapping logic for the 4-button quick-action thumb bar on the species dashboard. |
| `mobileNavPrefs.ts` | Preferences helper for the customizable mobile bottom bar (up to 4 pinned route shortcuts) and the More drawer holding every remaining enabled screen; disabled slots are backfilled and an enabled route is never orphaned. |
| `quickJumpIndex.ts` | Search matcher for the Quick-Jump Finder (`/` or `Ctrl/Cmd+K`): matches screens, animals, open tasks and memo notes offline, literal and case-insensitive, with exact matches first. |
| `settingsSearchIndex.ts` | Keyword index behind the Search settings box: everyday words (like "backup", "photo", "unit") and rescue terms (like "error log", "developer") open the right settings sections, case- and diacritic-insensitive, with title matches first. |
| `plainEnglishGlossary.ts` | Plain-English explanations and short farm examples for technical breeding, pedigree and barn measurement terms, available fully offline. |
| `upgradeGate.ts` | Evaluating the published version/status manifests before an update installs. |
| `sampleData.ts` | Example animals for trying the app safely. |
| `sampleData/buildFullPredefinedSampleSnapshot.ts` | Builds the starting workspace snapshot filled with example data for every predefined species. |
| `sampleData/buildSampleDataForSpecies.ts` | Builds the example herd for one species: animals, cages, breedings, chores, logs and a show. |
| `sampleData/buildSampleDataForSpeciesHerd.ts` | Builds the sample herd records for one species. |
| `sampleData/buildSampleDataForSpeciesRecords.ts` | Builds the sample record rows for one species. |
| `sampleData/filterSampleBundleForReload.ts` | Makes an example herd safe to load again: drops seeded rows already in the workspace and keeps the keeper's own species memo. |
| `sampleData/sampleAncestors.ts` | Holds the shapes for sample herd data and builds the earlier ancestors in an example animal's family tree. |
| `sampleData/samplePhoto.ts` | Holds the small placeholder photo that every example animal uses, as inline PNG data with its size. |
| `sampleData/seedSpecs.ts` | Names the sample species, breeds, varieties, animal names and fixed seed IDs used to build the example herds. |
| `sampleDataPurge.ts` | Pure species-scoped purge helpers (`seed-*`, non-testing, or all records) extracted from `sampleData.ts`; a sample purge also clears a kept animal's sample sire/dam links and reports the count. |
| `sampleDataNudges.ts` | Pure sample-data nudge evaluation: which species hold real records beside sample animals, the workspace sample-animal count, and a dismissal key that changes when the counts do. |
| `workspaceTidy.ts` | Pure tidy rules: which old finished chores and stale task reminder ids may go, keep counts for animals/breedings/care logs/photos, and the repeating four-month Tidy app data chore. |
| `speciesRecordBreakdown.ts` | Plain-word per-kind counts of a species' records for the clear-data buttons, loaded with the species dashboard so the wording stays out of the entry bundle. |
| `arbaBreeds.ts` | ARBA breed and variety seed data (53 rabbit, 13 cavy) with the four mutt types, `Broken <base>` offers, and a warn-only Broken-from-solid-parents predicate. |
| `milestones.ts` | Release milestones and what each must deliver. |
| `storageStress.ts` | The deterministic Admin storage-stress generator: four named sizes of animal, breeding, weigh-in and photo rows, the growing batches of `Find the edge` (thirteen sizes from 200 to 25,973 animals, 93,031 rows in all, capped at 100,000 rows or 2 GiB written by the run; each batch's ids continue where the last stopped), the `stress-` marker that Clear trusts, the safety count that refuses a species holding keeper rows, and the failure naming used on screen. |
| `adminPluginTypes.ts` | The props boundary for `AdminScreen`: the app-owned markdown pages, owner-register rows, backup action, module-chart views and service ports the host route passes in, so Admin imports no app or hook types. |
| `adminQuickAdd.ts` | Admin Quick Add's generator and strict row ownership: fresh random `qadd-a-` rabbits with varied names, breeds, dates, weights, tattoos, notes and edge cases, optional `qadd-p-` photos from the cached pack, the `admin-quick-add` tag, count presets/custom clamp, and predicates/selection that never match keeper, `seed-` or `stress-` rows. |
| `humanAttentionRegister.data.json` | Owner-register rows, section definitions and reviewed-on stamp read by `humanAttentionRegister.ts`; one row per line. |
| `humanAttentionRegister.ts` | The owner's attention register logic and types; rows and sections live in `humanAttentionRegister.data.json`, anchored to the files that keep them true and checked by `verify:human-register`. |

## Subfolders

- [`importers/`](importers/README.md) — universal/CSV/PDF/OCR pedigree importers, conflict resolution and their registry.
- [`exporters/`](exporters/README.md) — the export-format registry and the contract every exporter follows.

## Verification

```bash
npm test                      # the domain suites are the bulk of the unit tests
npm run verify:layers         # import direction, DOM globals, content terms
npm run verify:decisions      # the decision ledger, its pointers and its on-disk invariants
npm run verify:readmes        # this README names every module in this folder
```

## Sibling modules split off the largest domain files

These are re-exported from the module they came out of, so no call site moved.

| File | Holds |
| --- | --- |
| `models/clientRecords.ts` | Client, waitlist and reservation records with their normalisers. |
| `models/animalEditorGuards.ts` | Pure editor guards: identity refusal, Grand Champion and show-legs refusals, duplicate-tattoo warning, and the future-birth-date sentence helper. |
| `models/speciesAgeBounds.ts` | Generous per-species maximum plausible age table and the non-blocking birth-date age warning. |
| `models/breedingDateRules.ts` | Refusals for the breeding dates: a kindling before its breeding, and a due date before the bred date. |
| `models/breedingOutcomePatch.ts` | The one shared type-only shape of a litter outcome edit, from the outcome dialog to the store. |
| `models/primitives.ts` | Core primitive types, locales, units, and shared record normalisers. |
| `models/settingsAndSpecies.ts` | Workspace, calendar, weather, and species configuration types. |
| `models/herdRecords.ts` | Animal, cage, breeding, task, care, show, photo, and feed record shapes. |
| `models/ledgerAndModules.ts` | Ledger, processing, youth, wool, mileage, journal, judge, and `WorkspaceSnapshot` shapes. |
| `models/speciesPresets.ts` | Predefined livestock species presets and starter care milestone templates. |
| `models/speciesPack.interface.ts` | Species pack plugin contract and runtime pack registry (`ISpeciesPackPlugin`). |
| `models/helpers.ts` | Pure domain helpers: IDs, dates, weights, species resolution, snapshots, and carrier traits. |
| `models/helpers/animalStatusQueries.ts` | Animal status, herd membership, cull, sale and availability queries and normalization, re-exported from `models/helpers.ts`. |
| `models/helpers/carrierTraits.ts` | Carrier trait list normalization and suspected/confirmed/cleared reconciliation, re-exported from `models/helpers.ts`. |
| `models/helpers/clockAndIds.ts` | UUID generation, the device clock-skew offset, epoch/ISO timestamps and record stamp normalization, re-exported from `models/helpers.ts`. |
| `models/helpers/displayText.ts` | Display and label helpers: sex and breeding labels, breed/variety text, species names, name prefixes, identifier labels and date display, re-exported from `models/helpers.ts`. |
| `models/helpers/formDrafts.ts` | Local form-draft storage: versioned slots, expiry, listing, write, clear and sweep, re-exported from `models/helpers.ts`. |
| `models/helpers/schemaAndSnapshots.ts` | Backup schema version constants, schema guards, fallback settings, empty animal and empty shell snapshot builders, re-exported from `models/helpers.ts`. |
| `models/helpers/smallHelpers.ts` | Adapter guard and quick-parent builder, small numeric/text/task helpers, open-task query, input parsing and chart position; re-exported from `models/helpers.ts`. |
| `models/helpers/speciesRecordCounts.ts` | Per-species record counts and their all/testing/non-testing breakdown types; re-exported from `models/helpers.ts`. |
| `models/helpers/statusEnums.ts` | Fixed status, category, priority, care-log and sanction lists used by forms, filters and exports; re-exported from `models/helpers.ts`. |
| `models/weightInput.ts` | Weight entry helpers kept out of the boot chunk: box fill, unit examples, the ounces-15 inline message and `parseWeightInputToGrams`. |
| `reportGenerators/reportTypes.ts` | The report, column and row shapes the generators and serialisers share. |
| `reportGenerators/exportFormats.ts` | CSV and printable-HTML report serialisers. |
| `reportGenerators/reportContext.ts` | The report context and body shapes the generators pass around. |
| `reportGenerators/reportHelpers.ts` | The shared date, weight and missing-record helpers the report builders call. |
| `reportGenerators/reports/birthCalendarReports.ts` | The birth-calendar and ultrasound-schedule reports. |
| `reportGenerators/reports/rosterReports.ts` | The roster, housing-label and missing-ID reports. |
| `reportGenerators/reports/incomeReports.ts` | The male, female and sold-stock income reports. |
| `reportGenerators/reports/weightReports.ts` | The weight-gain report. |
| `reportGenerators/reports/breedingReports.ts` | The breeding history, litter survival and breed-with reports. |
| `reportGenerators/reports/healthReports.ts` | The medicine, health score, pregnancy scan and mortality reports. |
| `reportGenerators/reports/stockReports.ts` | The non-adult, male, female, cull, ID cross-reference and owned/reference stock reports. |
| `reportGenerators/reports/economicsReports.ts` | The economics, meat-and-pelt-yield and youth-project reports. |
| `reportGenerators/reports/crmReports.ts` | The CRM waitlist and reservation-deposit reports. |
| `pdf/pdfPrimitives.ts` | The PDF text folding, line wrapping, byte encoders and JPEG guard the exporter uses. |
| `pdf/pdfDocument.ts` | The PDF 1.4 object, xref and trailer writer shared by the pedigree exporters. |
| `pdf/printPageFill.ts` | The two shared print rules: the page fills with ink, and a long name is made smaller instead of cut. |
| `pdf/pedigreePdf.ts` | Prints the multi-generation pedigree chart: page ops, header, ancestor table, footer and the assembled objects. |
| `pdf/pedigreePdf/bytesWriter.ts` | Coordinates pages, layout, page ops and PDF objects into one `Uint8Array`. |
| `pdf/pedigreePdf/cellLayout.ts` | Cell line limits, name wrapping and cell block layout maths for the pedigree chart. |
| `pdf/pedigreePdf/pageOps.ts` | Creates `PedigreePageOps` and renders page headers with PDF text operations. |
| `pdf/pedigreePdf/pdfObjects.ts` | Builds the PDF base objects and concatenates page streams into the document. |
| `pdf/pedigreePdf/renderHelpers.ts` | Renders the ancestor table rows and footer text onto the pedigree PDF page ops. |
| `pdf/breedingCertificatePdf.ts` | Prints the Breeding Certificate. |
| `pdf/petBirthCertificatePdf.ts` | Prints the companion Birth Certificate keepsake. |
| `pdf/htmlDocumentPdf.ts` | Prints a printable HTML document, such as the herd roster sheet, as a PDF. |
| `pdf/blankPedigreePdf.ts` | Prints the blank pedigree sheet a breeder fills in by hand. |
| `syncAndExports/thermalCageCard.ts` | The thermal cage card and PDF-ready snapshot builders. |
| `syncOutbox/diffing.ts` | Turning two workspace snapshots into field-level sync operations. |
| `syncOutbox/merge.ts` | Replaying a peer delta field by field and recording same-field collisions. |

## Additional modules

| File | Owns |
| --- | --- |
| `barnClimate.ts` | Pure barn-climate helpers: normalizes temperature logs, converts units and checks readings against the keeper's own thresholds, with no default limits of its own. |
| `breederShowcaseContent.ts` | HTML builders for the breeder showcase. |
| `downsizePreview.ts` | Read-only downsize preview. |
| `favoriteTrips.ts` | Saved favorite trips. |
| `founderDiversityLabel.ts` | Founder diversity label helper. |
| `gcApplicationPacket.ts` | Grand champion application packet. |
| `gcLegProgress.ts` | Grand champion leg progress. |
| `litterGrowthRace.ts` | Litter growth race helper. |
| `models/barnClimate.ts` | Record types for optional barn temperature logs and the keeper's own alert thresholds. UI-free, with no species limits defined here. |
| `morningBarnBriefing.ts` | Builds the Morning Barn Briefing text from existing selectors: due tasks, expected litters, active medication holds and the age of the last backup. |
| `ocrDraftSwap.ts` | OCR draft swap helper. |
| `penMoveActions.ts` | Pen move actions. |
| `projectReadiness.ts` | Project readiness helper. |
| `showClassTransitions.ts` | Show class transitions. |
| `showHoldStatus.ts` | Show hold status. |
| `showTableCard.ts` | Show table card. |
| `voiceDictationSupport.ts` | Pure helpers for voice dictation. |
| `weatherOverlaySeries.ts` | Weather overlay series. |

## Merged modules


| File | Owns |
| --- | --- |
| `src/domain/localeFormatter.ts` | localeFormatter.ts |
| `src/domain/models/helpers/sessionPosition.ts` | sessionPosition.ts |
| `src/domain/taxPrepBundle.ts` | taxPrepBundle.ts |
