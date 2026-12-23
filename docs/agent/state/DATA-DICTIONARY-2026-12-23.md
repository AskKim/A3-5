SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Data dictionary: every kept field, owner, home and seam (idle shape 29) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** Idle shape 29 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: “the data dictionary.” Done when one dated state page lists every field the app keeps, who owns it, and where it lives, and one known seam is easier to see against it. Read-only look; no work order and no claim. No app code, keeper word, test, gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` changed. No app build was run for this row; the evidence is source, schema and export code read on the base commit.
**Base:** fresh `AskKim/A3-5` `origin/main` `ee0ef0596e5a421cff2f7596417932b24209eb33` (fetched during this job; `41a09b276`, the name-pair merge, is in this history). Branch `freebuff/34633767ad918e1ce28feee4`.

## PART 1 — FOR HUMANS

### Start of the look

I fetched fresh `AskKim/A3-5` `origin/main` and read its SHA myself: `ee0ef0596e5a421cff2f7596417932b24209eb33`. I did not build the app. I read the record types (`src/domain/models/herdRecords.ts`, `settingsAndSpecies.ts`), the SQLite schema (`src/storage/sqliteSchema.ts`), the row mappers and writers (`src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`), the browser persistence (`src/storage/sqliteIdbPersistence.ts`), the CSV export file (`src/domain/csvExport.ts`) and the JSON backup writer (`src/domain/syncAndExports.ts`), and the screens that show each field.

**What "the store" and "the store and object store" mean here.** The app keeps records in a SQLite database whose browser copy is written into IndexedDB database `pedigree_local_db` (scoped by `scopeStorageKey`), object store `sqlite_files`, under key `pedigree_master.sqlite` (`src/storage/sqliteIdbPersistence.ts:21-23`). Each record below lives in one SQLite table (`animals` at `sqliteSchema.ts:58`, `animal_photos` at `:110`, `breedings` at `:151`, `workspace_tasks` at `:183`, `workspace_settings` at `:14`, `species_profiles` at `:30`). In the table below, `animals.<col>` means that table column; the mapper lines are in `sqliteRowMappers.ts` (`mapSqliteAnimalRow` `:458`, `mapAnimalPhotoRow` `:568`, `mapBreedingRow` `:626`, `mapTaskRow` `:671`, `mapSettingsRow` `:199`, `mapSpeciesProfileRow` `:382`). The CSV export column is the exact header in `csvExport.ts` (`HERD_ROSTER_CSV_HEADERS` `:100-142`, `TASK_CSV_HEADERS` `:285`, `BREEDING_CSV_HEADERS` `:321`); `—` means no CSV column. Every one of these records is also written whole into the JSON workspace backup (`exportWorkspaceBackupJson`, `syncAndExports.ts:768-809`).
**Owner words:** `store` = saved by the workspace store through SQLite/IndexedDB; `engine` = computed by domain/genetics or import/export code (often also stored); `export file` = written only at export time (CSV column or backup-only value); `screen state` = kept only in a screen's own memory and not saved.
**Required / optional / derived:** `required` = the type has no `?` and the insert column is `NOT NULL` with no blank fallback; `optional` = `?` or a blank-default column; `derived` = computed from another field or at export time.

### What the look found

**Count:** **167 rows across 6 record groups** = **160 kept fields** plus **7 export-only columns**. By group: animal 58 rows (52 kept fields + 6 export-only columns), breeding record 30 rows, task 15 rows (14 kept fields + 1 export-only column), photo record 17 rows, memo 4 rows (2 on `species_profiles` and 2 on the settings row), settings row 43 listed rows plus the 2 all-species memo fields listed in the memo group (45 fields on the row). Ten smaller screen-only state items are listed separately and not counted as kept fields. Every row names the keeper word a screen shows, its owner, its home (model/schema/mapper/export) and whether it is required, optional or derived.

### A. Animal (58 rows: `herdRecords.ts:29-97`, table `animals`)

| Field | Keeper word (screen) | Owner | Where it lives | Required / optional / derived |
| --- | --- | --- | --- | --- |
| `id` | none (key) | store | `animals.id`; model `:30`; no CSV | required |
| `tattoo` | `Ear Number` (`AnimalEditorSections.tsx:161`; label from `helpers.ts:959`) | store | `animals.tattoo`; CSV `Tattoo_ID` | required |
| `name` | `Animal Name *` (`AnimalEditorSections.tsx:131`) | store | `animals.name`; CSV `Name` | required |
| `species` | `Rabbit` / species name (Herd tabs, `HerdScreen.tsx`) | store | `animals.species`; CSV `Species` | required |
| `breed` | `Breed` (`AnimalEditorSpeciesFields.tsx:87`) | store | `animals.breed`; CSV `Breed` | required |
| `variety` | `Variety / Color` (`AnimalEditorSpeciesFields.tsx:109`) | store | `animals.variety`; CSV `Variety` | required |
| `sex` | `Buck` / `Doe` / `Unknown` (`AnimalEditorSections.tsx:273-282`) | store | `animals.sex`; CSV `Sex` (formatted) | required |
| `status` | `Herd Status` select (`AnimalEditorSections.tsx:316`); also written as `Sold` by a reservation sale (`useReservationSale.ts:121`) and `Archived` by cull/delete (`useAnimalsCrud.ts:459`) | store | `animals.status`; CSV `Status`; **two screens write it** | required |
| `archived` | `Archived (storage box for records)` checkbox (`AnimalEditorSections.tsx:613`) | store | `animals.archived`; CSV `Archived` (Yes/No) | optional |
| `deletedAtIso` | `Deleted` in Herd list (`HerdListCard.tsx:188`) | store | `animals.deleted_at_iso`; no CSV | optional (delete marker) |
| `needsAttention` | `Needs review (finish record details)` (`AnimalEditorSections.tsx:646`) | store | `animals.needs_attention`; CSV `Needs_Attention` | optional |
| `ignoredConflicts` | none (saved conflict dismissals) | store | `animals.ignored_conflicts_json`; no CSV | optional |
| `needsFixLater` | `Needs fix` tag (`HerdListCard.tsx:307`) | store | `animals.needs_fix_later`; no CSV | optional |
| `birthDateIso` | `Birth Date` (`AnimalEditorModal.tsx:1477`: month/day/year parts + `Choose a birth date`) | store | `animals.birth_date_iso`; CSV `Birth_Date` | required (empty string allowed) |
| `weanedDateIso` | `Weaned <date>` on Breeding ledger (`BreedingLedgerSection.tsx:226`); no editor field | store | `animals.weaned_date_iso`; no CSV | optional |
| `weightGrams` | `Weight` (`AnimalEditorModal.tsx:1553`) | store | `animals.weight_grams`; CSV `Weight_Grams` (and formatted `Weight`) | required (0 = unweighed) |
| `genotype` | none directly; edited through `Genotype` (`AnimalEditorGeneticsSection.tsx`) | engine | `animals.genotype_json`; no CSV | derived from `genotypeRaw` |
| `genotypeRaw` | `Genotype` (`AnimalEditorGeneticsSection.tsx`) | store | `animals.genotype_raw`; CSV `Genotype` | required (empty string allowed) |
| `rufusLevel` | `Rufus` intensity (`AnimalEditorGeneticsSection.tsx`) | store | `animals.rufus_level`; CSV `Rufus_Intensity` | optional |
| `suspectedCarrierOf` | `Suspected Carrier Of` (`AnimalEditorGeneticsSection.tsx`) | store | `animals.suspected_carrier_of_json`; CSV `Suspected_Carrier_Of` | optional |
| `confirmedCarrierOf` | `Confirmed Carrier Of` (`AnimalEditorGeneticsSection.tsx:437`) | store | `animals.confirmed_carrier_of_json`; CSV `Confirmed_Carrier_Of` | optional |
| `clearedCarrierOf` | `Cleared / Verified Non-Carrier Of (Stops Ancestral Propagation)` (`AnimalEditorGeneticsSection.tsx:459`) | store | `animals.cleared_carrier_of_json`; CSV `Cleared_Carrier_Of` | optional |
| `registrationNumber` | `Registration #` (`AnimalEditorModal.tsx:1693`); `Registration / GC` on the record (`AnimalProfileView.tsx:846`) | store | `animals.registration_number`; CSV `Registration_No` | required (empty string allowed) |
| `grandChampionNumber` | `Grand Champion #` (`AnimalEditorModal.tsx:1709`) | store | `animals.grand_champion_number`; CSV `Grand_Champion_No` | required (empty string allowed) |
| `legsCount` | `Show Legs Won` (`AnimalEditorModal.tsx:1589`) | store | `animals.legs_count`; CSV `Show_Legs` | required (0 default) |
| `cageLocation` | `Cage / Pen Location` (`AnimalEditorCageField.tsx:51`) | store | `animals.cage_location`; CSV `Cage_Location` | required (empty string allowed) |
| `breederName` | `Breeder` (`AnimalEditorModal.tsx:1739`) | store | `animals.breeder_name`; CSV `Breeder` | required (empty string allowed) |
| `ownerName` | `Owner` (`AnimalEditorModal.tsx:1754`) | store | `animals.owner_name`; CSV `Owner` | required (empty string allowed) |
| `ownershipType` | `Owned` / `Reference` / `Outside` (`AnimalEditorSections.tsx:394-398`) | store | `animals.ownership_type`; CSV `Ownership` | optional (`Owned` default) |
| `culled` | `Cull flag — remove from breeding` (`AnimalEditorSections.tsx:792`) | store | `animals.culled`; CSV `Culled` (Yes/No) | optional |
| `cullKind` | `Soft cull — sell or retire from breeding` / `Hard cull — terminal, butcher` (`AnimalEditorSections.tsx:808-809`) | store | `animals.cull_kind`; **no CSV column** | optional |
| `cullDateIso` | `Cull / Decision Date` (`AnimalEditorSections.tsx:844`) | store | `animals.cull_date_iso`; CSV `Cull_Date` | optional |
| `cullReason` | `Cull Reason` (`AnimalEditorSections.tsx:859`) | store | `animals.cull_reason`; CSV `Cull_Reason` | optional |
| `deceasedDateIso` | `Date Deceased` (`AnimalEditorSections.tsx:532`) | store | `animals.deceased_date_iso`; CSV `Deceased_Date` | optional |
| `deathCause` | `Cause / Category` (`AnimalEditorSections.tsx:547`) | store | `animals.death_cause`; CSV `Death_Cause` | optional |
| `soldDateIso` | `Sold Date` (`AnimalEditorSections.tsx:459`) | store | `animals.sold_date_iso`; CSV `Sold_Date` | optional |
| `salePriceCents` | `Sale Price (USD)` (`AnimalEditorSections.tsx:474`) | store | `animals.sale_price_cents`; CSV `Sale_Price` (formatted currency) | optional |
| `purchaseCostCents` | `Acquisition cost` (`AnimalEditorSections.tsx:407-410`) | store | `animals.purchase_cost_cents`; no CSV | optional |
| `buyerName` | `Buyer Name` (`AnimalEditorSections.tsx:492`) | store | `animals.buyer_name`; CSV `Buyer` | optional |
| `forSale` | `Mark Available For Sale (Include in Breeder Showcase Catalog)` (`AnimalEditorSections.tsx:682`) | store | `animals.for_sale`; no CSV | optional |
| `askingPriceCents` | `Asking Price (USD, opt.)` (`AnimalEditorSections.tsx:715`) | store | `animals.asking_price_cents`; no CSV | optional |
| `saleNotes` | `Buyer / Showcase Description (opt.)` (`AnimalEditorSections.tsx:733`) | store | `animals.sale_notes`; no CSV | optional |
| `sireId` | `Sire (Buck)` select (`AnimalEditorSections.tsx:963`) | store | `animals.sire_id`; CSV `Sire` (name/tattoo text) | required (empty = unknown) |
| `damId` | `Dam (Doe)` select (`AnimalEditorSections.tsx:991`) | store | `animals.dam_id`; CSV `Dam` (name/tattoo text) | required (empty = unknown) |
| `notes` | `Memo Pad` (`AnimalEditorModal.tsx:1771` and `AnimalProfileView.tsx:1451`) | store | `animals.notes`; CSV `Notes`; **seam field, see below** | required (empty string allowed) |
| `importShowName` | **none** (no screen) | store | JSON backup only (`workspaceBackupParsing.ts:615`); no CSV; not in `animals` table columns | optional |
| `importShowAward` | **none** (no screen) | store | JSON backup only (`workspaceBackupParsing.ts:616`); no CSV; not in `animals` table columns | optional |
| `offloadedColdKey` | `Offloaded animal (photos and care logs kept in this browser)` (`AnimalProfileView.tsx:560`) | store | `animals.offloaded_cold_key`; no CSV | optional |
| `offloadedAtIso` | same offload line, shows offload date (`AnimalProfileView.tsx:564`) | store | `animals.offloaded_at_iso`; no CSV | optional |
| `_rev` | none | engine | model only `:94`; **not a SQLite column, not mapped** (`sqliteRowMappers.ts:458-566`); no CSV | derived (in-memory sync stamp) |
| `createdAt` | none | store | `animals.created_at`; no CSV | required |
| `updatedAt` | none (sort/tie-break) | store | `animals.updated_at`; CSV `Updated_At_UTC` | required |
| `Sire_Tattoo_ID` (export only) | none | export file | CSV only (`csvExport.ts:101` header; cells `:244`) from sire lookup | derived |
| `Dam_Tattoo_ID` (export only) | none | export file | CSV only (`csvExport.ts:102`; cells `:246`) from dam lookup | derived |
| `Weight` (export only) | none | export file | CSV only (`csvExport.ts:103`; cells `:246`) formatted from `weightGrams` | derived |
| `Lineage_Potential_Carriers` (export only) | none | export file | CSV only (`csvExport.ts:104`; cells `:240`) from `analyzeAnimalCarrierLineage` | derived |
| `Photo_Count` (export only) | none | export file | CSV only (`csvExport.ts:105`; cells `:251`) from `animalPhotos` | derived |
| `Primary_Photo_File` (export only) | none | export file | CSV only (`csvExport.ts:106`; cells `:252`) from the primary photo | derived |

### B. Breeding record (30 rows: `herdRecords.ts:223-255`, table `breedings`)

| Field | Keeper word (screen) | Owner | Where it lives | Required / optional / derived |
| --- | --- | --- | --- | --- |
| `id` | none (key) | store | `breedings.id`; no CSV | required |
| `species` | species tab / `Rabbit` | store | `breedings.species`; CSV `Species` | required |
| `sireId` | `Sire` picker (`PairingLoggerSection.tsx:310`) | store | `breedings.sire_id`; no CSV | required |
| `damId` | `Dam` picker (`PairingLoggerSection.tsx:364`) | store | `breedings.dam_id`; no CSV | required |
| `sireName` | `Sire` name in pair label (`PairingLoggerSection.tsx`) | store | `breedings.sire_name`; CSV `Sire` | required |
| `damName` | `Dam` name in pair label | store | `breedings.dam_name`; CSV `Dam` | required |
| `bredDateIso` | breeding date field (`PairingLoggerSection.tsx:393`) | store | `breedings.bred_date_iso`; CSV `Bred_Date` | required |
| `expectedDueDateIso` | due date in ledger (`BreedingLedgerSection.tsx:202`) | engine | `breedings.expected_due_date_iso`; CSV `Due_Date` | derived from bred date + species schedule |
| `actualBirthDateIso` | `<Kindling> date` (`LitterOutcomeModal.tsx:517`) | store | `breedings.actual_birth_date_iso`; CSV `Kindled_Date` | required (empty string allowed) |
| `projectedCoiPercent` | `Inbreeding (COI)` (`BreedingLedgerSection.tsx:196`) | engine | `breedings.projected_coi_percent`; no CSV | derived |
| `liveCount` | `Born (kits)` (`LitterOutcomeModal.tsx:629`) | store | `breedings.live_count`; CSV `Live_Born` | required (0 default) |
| `stillbornCount` | `Stillborn (kits)` (`LitterOutcomeModal.tsx:646`) | store | `breedings.stillborn_count`; CSV `Stillborn` | required (0 default) |
| `fosteredCount` | `Fostered kits (use + for in, − for out)` (`LitterOutcomeModal.tsx:663`) | store | `breedings.fostered_count`; CSV `Fostered` | required (0 default) |
| `weanedCount` | `Weaned (kits)` (`LitterOutcomeModal.tsx:680`) | store | `breedings.weaned_count`; CSV `Weaned` | required (0 default) |
| `weanedDateIso` | `Weaning Date` (`LitterOutcomeModal.tsx:568`) | store | `breedings.weaned_date_iso`; no CSV | optional |
| `offspringCreated` | `Add these kits to the herd` checkbox (`LitterOutcomeModal.tsx:813-820`) | store | `breedings.offspring_created`; no CSV | required (false default) |
| `status` | `Status` (`LitterOutcomeModal.tsx:488`); ledger word `Pregnancy check confirmed` (`BreedingLedgerSection.tsx:33`) | store | `breedings.status`; CSV `Status` | required |
| `serviceFeeCents` | `Stud / Service Fee (Optional)` (`PairingLoggerSection.tsx:433`) | store | `breedings.service_fee_cents`; no CSV | optional |
| `serviceFeeDirection` | fee direction select (`PairingLoggerSection.tsx:437`) | store | `breedings.service_fee_direction`; no CSV | optional |
| `ultrasoundDateIso` | `Scan Date` (`LitterOutcomeModal.tsx:718`) | store | `breedings.ultrasound_date_iso`; no CSV | optional |
| `ultrasoundResult` | `Scan Result` (`LitterOutcomeModal.tsx:733`) | store | `breedings.ultrasound_result`; no CSV | optional |
| `ultrasoundFetalCount` | `Est. Fetal Count` (`LitterOutcomeModal.tsx:753`) | store | `breedings.ultrasound_fetal_count`; no CSV | optional |
| `ultrasoundProjectedDueIso` | projected due date, shown `(US est.)` (`BreedingLedgerSection.tsx:203`) | store | `breedings.ultrasound_projected_due_iso`; no CSV | optional |
| `palpationResult` | `Palpation: <result>` on ledger (`BreedingLedgerSection.tsx:207`); set from Dashboard pregnancy-check tray (`SpeciesHubBlocks.tsx:822`) | store | `breedings.palpation_result`; no CSV | optional |
| `palpationDateIso` | palpation date on ledger (`BreedingLedgerSection.tsx:209`); set with the tray result | store | `breedings.palpation_date_iso`; no CSV | optional |
| `litterWeightMilestones` | `Litter Weight-Gain Milestones` (`LitterOutcomeModal.tsx:158`) | store | `breedings.litter_weight_milestones_json`; no CSV | optional |
| `notes` | `Breeding notes` (`PairingLoggerSection.tsx:476`) | store | `breedings.notes`; CSV `Notes` | required (empty string allowed) |
| `_rev` | none | engine | model only; not in `breedings` table; no CSV | derived |
| `createdAt` | none | store | `breedings.created_at`; no CSV | required |
| `updatedAt` | none | store | `breedings.updated_at`; no CSV | required |

### C. Task (15 rows: `herdRecords.ts:261-276`, table `workspace_tasks`)

| Field | Keeper word (screen) | Owner | Where it lives | Required / optional / derived |
| --- | --- | --- | --- | --- |
| `id` | none (key) | store | `workspace_tasks.id`; no CSV | required |
| `species` | species tab / `Rabbit` | store | `workspace_tasks.species`; CSV `Species` | required |
| `title` | `Task title` (`NewTaskForm.tsx:77`) | store | `workspace_tasks.title`; CSV `Title`; also written by Master Task List cascades (`useBreeding.ts`) | required |
| `category` | `Task category` (`NewTaskForm.tsx:94`) | store | `workspace_tasks.category`; CSV `Category` | required |
| `priority` | `Task priority` (`NewTaskForm.tsx:108`) | store | `workspace_tasks.priority`; CSV `Priority` | required |
| `startDateIso` | none in task form (preserved on edit, `TasksScreen.tsx:443-445`) | store | `workspace_tasks.start_date_iso`; no CSV | optional |
| `dueDateIso` | `Task due date` (`NewTaskForm.tsx:86`); `Overdue` / `Today` on row (`TasksScreen.tsx:100-104`) | store | `workspace_tasks.due_date_iso`; CSV `Due_Date` | required |
| `linkedAnimalId` | `Linked animal` select (`NewTaskForm.tsx:120`) | store | `workspace_tasks.linked_animal_id`; CSV `Linked_Animal_ID` | required (empty = none) |
| `linkedAnimalName` | shows the linked animal name (`TasksScreen.tsx:308-309`) | store | `workspace_tasks.linked_animal_name`; CSV `Linked_Animal` | required (empty = none) |
| `linkedBreedingId` | not editable on the task form; kept from breeding cascade | store | `workspace_tasks.linked_breeding_id`; CSV `Linked_Breeding_ID` | required (empty = none) |
| `completed` | `Complete <title>` / `Reopen <title>` (`TasksScreen.tsx:665`); also toggled from the Dashboard task tray (`SpeciesHubBlocks.tsx`) | store | `workspace_tasks.completed`; CSV `Status` (Completed/Open); **two screens write it** | required |
| `_rev` | none | engine | model only; not in `workspace_tasks` table; no CSV | derived |
| `createdAt` | none | store | `workspace_tasks.created_at`; CSV `Created_At` | required |
| `updatedAt` | none | store | `workspace_tasks.updated_at`; CSV `Updated_At` | required |
| `Status` (export only) | `Completed` / open word on row (`TasksScreen.tsx:691`) | export file | CSV only (`csvExport.ts:285`; cells `:308`) from `completed` | derived |

### D. Photo record (17 rows: `herdRecords.ts:389-407`, table `animal_photos`)

| Field | Keeper word (screen) | Owner | Where it lives | Required / optional / derived |
| --- | --- | --- | --- | --- |
| `id` | none (key) | store | `animal_photos.id`; no CSV | required |
| `species` | species tab | store | `animal_photos.species`; no CSV | required |
| `animalId` | photo belongs to the open animal profile (`AnimalProfileView.tsx:888-899`) | store | `animal_photos.animal_id`; no CSV | required |
| `isPrimary` | `Primary photo` / `Choose Your Primary Photo` (`AnimalPhotoGallery.tsx:773-833`); set also when the first photo is added from the edit form | store | `animal_photos.is_primary`; no CSV | required (false default) |
| `sortOrder` | photo order in the gallery (`AnimalPhotoGallery.tsx`) | store | `animal_photos.sort_order`; no CSV | derived |
| `caption` | caption box above thumbnails (`AnimalPhotoGallery.tsx:689-698`) | store | `animal_photos.caption`; no CSV | required (empty string allowed) |
| `originalFileName` | file name shown in metadata line (`AnimalPhotoGallery.tsx`) | store | `animal_photos.original_file_name`; no CSV | required |
| `mimeType` | none | store | `animal_photos.mime_type`; no CSV | derived |
| `width` | dimensions shown in gallery metadata (`AnimalPhotoGallery.tsx`) | engine | `animal_photos.width`; no CSV | derived |
| `height` | dimensions shown in gallery metadata | engine | `animal_photos.height`; no CSV | derived |
| `originalBytes` | size shown in gallery metadata | engine | `animal_photos.original_bytes`; no CSV | derived |
| `storedBytes` | size shown in gallery metadata | engine | `animal_photos.stored_bytes`; no CSV | derived |
| `thumbnailDataUrl` | thumbnail image | engine | `animal_photos.thumbnail_data_url`; no CSV | derived |
| `dataUrl` | full-size photo (`View photo full size`, `AnimalProfileView.tsx:690`) | store | `animal_photos.data_url`; no CSV | required |
| `_rev` | none | engine | model only; not in `animal_photos` table; no CSV | derived |
| `createdAt` | none | store | `animal_photos.created_at`; no CSV | required |
| `updatedAt` | none | store | `animal_photos.updated_at`; no CSV | required |

### E. Memo (4 rows: `species_profiles` `memo_text`/`memo_updated_at` at `sqliteSchema.ts:36-37` and `workspace_settings.extra_settings_json` `allSpeciesMemo*` at `sqliteRowMappers.ts:313-318`)

| Field | Keeper word (screen) | Owner | Where it lives | Required / optional / derived |
| --- | --- | --- | --- | --- |
| `SpeciesProfile.memoText` | `Rabbit Memo Pad` (`SpeciesMemoScreen.tsx:284`; `Save Memo` `:360`) | store | `species_profiles.memo_text`; model `settingsAndSpecies.ts:592`; mapper `:401`; JSON backup `speciesProfiles[]`; **no CSV column**; written by both Memo screen (`SpeciesMemoScreen.tsx:554`) and Edit Species modal (`SpeciesEditorModal.tsx:401`) | optional |
| `SpeciesProfile.memoUpdatedAt` | `Last saved <date>` (`SpeciesMemoScreen.tsx:641`) | store | `species_profiles.memo_updated_at`; model `:593`; mapper `:402`; JSON backup; **no CSV column** | optional (set on save, `useSpeciesProfileWrites.ts:134`) |
| `WorkspaceSettings.allSpeciesMemoText` | `All Species Memo Pad` (`SpeciesMemoScreen.tsx:284` with all-species scope, `:109`) | store | `workspace_settings.extra_settings_json` key `allSpeciesMemoText`; model `settingsAndSpecies.ts:311`; mapper `:314`; JSON backup `settings`; **no CSV column** | optional |
| `WorkspaceSettings.allSpeciesMemoUpdatedAt` | `Last saved <date>` (`SpeciesMemoScreen.tsx:641`) | store | `workspace_settings.extra_settings_json` key `allSpeciesMemoUpdatedAt`; model `:312`; mapper `:316-318`; JSON backup `settings`; **no CSV column** | optional |

### F. Settings row (45 fields on `workspace_settings`, of which 43 rows here and the 2 all-species memo fields in group E; table `sqliteSchema.ts:14-27`)

| Field | Keeper word (screen) | Owner | Where it lives | Required / optional / derived |
| --- | --- | --- | --- | --- |
| `id` | none (key, always `workspace_settings`) | store | `workspace_settings.id`; no CSV | required |
| `workspaceName` | `Farm / Rabbitry Name` (`IdentitySection.tsx:114`) | store | `workspace_settings.workspace_name`; no CSV | required |
| `breederName` | `Breeder Name (for Pedigrees)` (`IdentitySection.tsx:132`) | store | `workspace_settings.breeder_name`; no CSV | required |
| `preferredUnit` | `Default Weight Display Unit` (`SpeciesStandardsSection.tsx:185`) | store | `workspace_settings.preferred_unit`; no CSV | required (`lbs_oz` default) |
| `currencyCode` | `Report Currency` (`SpeciesStandardsSection.tsx:204`) | store | `workspace_settings.currency_code`; no CSV | optional (`USD` default) |
| `defaultSpecies` | `Default Primary Species` (`SpeciesStandardsSection.tsx:145`) | store | `workspace_settings.default_species`; no CSV | required |
| `pinnedLandingSpecies` | pinned species select (`SpeciesStandardsSection.tsx:137-144`) | store | `workspace_settings.pinned_landing_species`; no CSV | required (empty = none) |
| `defaultGenerations` | `Default Pedigree Depth` (`SpeciesStandardsSection.tsx:220`) | store | `workspace_settings.default_generations`; no CSV | required |
| `pedigreePreviewGenerations` | none (last preview depth, `settingsAndSpecies.ts:298`) | store | `extra_settings_json`; mapper `:242-252`; no CSV | optional |
| `themeMode` | `Display Mode` / `Warm Parchment Light` / `Original Woodland Dark` (`AppearanceSection.tsx:88-113`) | store | `workspace_settings.theme_mode`; no CSV | required |
| `customColors` | `Fine-Grained Color Controls` (`AppearanceSection.tsx:216`) | store | `workspace_settings.custom_colors_json`; no CSV | optional |
| `imageOptimizationPreset` | `Image Optimization Profile` (`StorageMemorySection.tsx:168`) | store | `workspace_settings.image_optimization_preset`; no CSV | optional (`balanced` default) |
| `showHomeSummaryGrid` | show summary grid toggle (`AppearanceSection.tsx:183`) | store | `extra_settings_json`; mapper `:273`; no CSV | optional |
| `workspaceNameOnboarded` | none | store | `extra_settings_json`; mapper `:277`; no CSV | optional |
| `setupCompletedAt` | none (Getting Started completion stamp) | store | `extra_settings_json`; mapper `:281`; no CSV | optional |
| `initialWorkspaceMode` | none (first-run path chosen) | store | `extra_settings_json`; mapper `:285-290`; no CSV | optional |
| `ignoredTaskIds` | none (dismissed task ids) | store | `extra_settings_json`; mapper `:291`; no CSV | optional |
| `dismissedTaskGroupKeys` | none (dismissed task groups) | store | `extra_settings_json`; mapper `:292-296`; no CSV | optional |
| `dismissedMemoAlertSignatures` | none (dismissed memo reminder signatures) | store | `extra_settings_json`; mapper `:297-301`; no CSV | optional |
| `speciesHubBlockOrder` | Hub block order (drag/order, `HomeSpeciesScreen`/Hub blocks) | store | `extra_settings_json`; mapper `:319-322`; no CSV | optional |
| `speciesHerdView` | Herd view toggle (`every breed together` / one breed) | store | `extra_settings_json`; mapper `:323`; no CSV | optional |
| `includePhotoOnPedigree` | `Include animal's primary photo on printed .HTM / PDF pedigrees` (`SpeciesStandardsSection.tsx:257`) | store | `extra_settings_json`; mapper `:324`; no CSV | optional |
| `breederLogoDataUrl` | `Farm Logo (Printed Pedigree Header)` (`IdentitySection.tsx:167`) | store | `extra_settings_json`; mapper `:325-329`; no CSV | optional |
| `breederEmail` | `Inquiry Email` (`IdentitySection.tsx:332`) | store | `extra_settings_json`; mapper `:330-334`; no CSV | optional |
| `breederPhone` | `Phone Number` (`IdentitySection.tsx:314`) | store | `extra_settings_json`; mapper `:335-339`; no CSV | optional |
| `breederAddress` | `Street Address` (`IdentitySection.tsx:241`) | store | `extra_settings_json`; mapper `:340-344`; no CSV | optional |
| `breederLocation` | `City / State / Region` (`IdentitySection.tsx:259`) | store | `extra_settings_json`; mapper `:345-349`; no CSV | optional |
| `breederZip` | `ZIP / Postal Code` (`IdentitySection.tsx:278`) | store | `extra_settings_json`; mapper `:350-353`; no CSV | optional |
| `breederCountry` | `Country` (`IdentitySection.tsx:295`) | store | `extra_settings_json`; mapper `:354-358`; no CSV | optional |
| `breederWebsite` | `Website / Public Link` (`IdentitySection.tsx:350`) | store | `extra_settings_json`; mapper `:359-363`; no CSV | optional |
| `showcaseTagline` | `Showcase Tagline / Pickup Terms` (`IdentitySection.tsx:369`) | store | `extra_settings_json`; mapper `:364-368`; no CSV | optional |
| `calendarSync` | `Calendar Integration & Task Alarms` section (`CalendarSection.tsx:123`): delivery mode `:154-192`, Google OAuth Client ID `:235`, auto-add `:616`, include breeding/manual tasks `:640-652`, time/alarm `:658-692`, title words `:746-766` | store | `extra_settings_json.calendarSync` (sub-keys `autoAddNewTasks`, `includeBreedingTasks`, `includeManualTasks`, `reminderTimeLocal`, `alarmEnabled`, `alarmMinutesBefore`, `alarmMinutesBeforeList`, `includeAnimalPrefix`, `includeAnimalName`, `deliveryMode`, `googleCalendarId`, `googleCalendarName`, `googleCalendarOAuthClientId`; `settingsAndSpecies.ts:30-46`); mapper `:370`; no CSV | optional |
| `calendarImport` | calendar `.ICS` import review controls (`CalendarSection.tsx`; model `:328`) | store | `extra_settings_json.calendarImport`; mapper `:371-374`; no CSV | optional |
| `weatherForecast` | opt-in weather drawer (`CalendarSection.tsx`; model `:329`) | store | `extra_settings_json.weatherForecast` (`enabled`, `locationLabel`, `latitude`, `longitude`, `temperatureUnit`, `promptAnswered`); mapper `:375`; no CSV | optional |
| `autoOffloadRetiredToOpfs` | `Auto-offload Sold & Deceased animals in this browser` (`StorageMemorySection.tsx:219`) | store | `extra_settings_json`; mapper `:385`; no CSV | optional |
| `feedTagPurgeWindowDays` | feed tag photo purge window select (Settings) | store | `extra_settings_json`; mapper `:386-389`; no CSV | optional (`60` default) |
| `enableJudgeNotebook` | judge notebook toggle (`SettingsOverviewPanel.tsx:265`) | store | `extra_settings_json`; mapper `:390`; no CSV | optional |
| `showShowBreederTerms` | `Show show-breeder terms (ARBA)` (`AppearanceSection.tsx:205`; model `:338`) | store | `extra_settings_json`; mapper `:392`; no CSV | optional (on unless false) |
| `lastBackupMeta` | backup banner / Settings last-backup status (`exportedAtIso`, `format`, `fileName`) | store | `extra_settings_json`; mapper `:393-397`; no CSV | optional |
| `lastRestoreMeta` | Settings last-restore status (`restoredAtIso`, `fileName`, `format`) | store | `extra_settings_json`; mapper `:398-402`; no CSV | optional |
| `backupReminderSnoozedUntilMs` | none (snooze timer) | store | `extra_settings_json`; mapper `:403-407`; no CSV | optional |
| `_rev` | none | engine | model only; not a `workspace_settings` column; no CSV | derived |
| `updatedAt` | none | store | `workspace_settings.updated_at`; no CSV | required |

### Screen-only state (owner: screen's own state, not saved, not counted above)

| Field | Keeper word (screen) | Where it lives | Why it is screen state |
| --- | --- | --- | --- |
| `includeArchivedParents` | `Include Archived (282)` (Sire/Dam filter, `AnimalEditorSections.tsx:944`) | `useAnimalEditorForm.ts:41` | UI filter for the parent pickers; saved animal stores only the chosen `sireId`/`damId` |
| `showLocusBuilder` | locus builder toggle (`useAnimalEditorForm.ts:45`) | `useAnimalEditorForm.ts:45` | editor panel open flag; edits `genotypeRaw` |
| `stagedPreset` / `stagedPresetChecks` | preset confirmation checks (`useAnimalEditorForm.ts:47-48`) | `useAnimalEditorForm.ts:47-48` | temporary genotype preset confirmation |
| `weightInput` / `weightUnit` | `Weight` / `Weight unit` (`AnimalEditorModal.tsx:1553-1560`) | `useAnimalEditorForm.ts:43`; `AnimalEditorModal.tsx:393` | typed text and chosen unit; saved as `weightGrams` (`:1018`) |
| `salePriceInput` / `purchaseCostInput` / `askingPriceInput` | money fields (`AnimalEditorSections.tsx:410,474,715`) | `useAnimalEditorForm.ts:62-64,69` | typed dollar strings; saved to the `*Cents` fields |
| `legsCount` (string) | `Show Legs Won` (`AnimalEditorModal.tsx:1589`) | `useAnimalEditorForm.ts:55` | typed string; saved to `legsCount` |
| `stagedPhotos` | `+ Choose photos` / `Staged N photos` (`AnimalEditorPhotoSection.tsx:69-93`) | `AnimalEditorModal.tsx:419` | photos chosen before save; saved to `animal_photos` |
| `captionDraft` / `activePhotoId` | caption editor (`AnimalPhotoGallery.tsx:689-698`) | `AnimalPhotoGallery.tsx:119-120` | gallery selection and typed caption before blur save |
| `draft` (memo editor) | `Rabbit Memo Pad` textarea (`SpeciesMemoScreen.tsx:554`) | `SpeciesMemoScreen.tsx:131-135` | typed memo before autosave; saved to `memoText` |
| `subunitOpen` | `Open All` Settings sections (`SettingsOverviewPanel.tsx`) | `settingsSyncTypes.tsx` | open/closed panel map |
| `editingTaskId` / `heldDoneTasks` | task form open state / `Completed` undo hold (`TasksScreen.tsx:145,184`) | `TasksScreen.tsx:145` | edit target and post-checkoff display hold |

### The seam: `Memo Pad` — same keeper word, two records, and the export disagrees

Quoted from the landed shape 23 page (`docs/agent/state/one-thing-two-names-2026-12-23.md`, pair 36):

> **Same name, two things:** an animal's private note field and the species-wide scratch pad both use Memo Pad.

Against the table above, this is easy to miss:

- The **animal** row `notes` (`herdRecords.ts:85`) is labelled `Memo Pad` in the edit form (`src/components/AnimalEditorModal.tsx:1771`) and shown as `Memo Pad:` on the animal profile (`src/components/herd/AnimalProfileView.tsx:1451`). It lives in `animals.notes` and leaves in the CSV export as the column **`Notes`** (`src/domain/csvExport.ts:145`, cells `:254`).
- The **memo** rows are a different record group: `SpeciesProfile.memoText` lives in `species_profiles.memo_text` (`src/storage/sqliteSchema.ts:37`, `settingsAndSpecies.ts:592`), is labelled `Rabbit Memo Pad` on the Memo screen (`src/components/SpeciesMemoScreen.tsx:284`), and is written by **two screens** — the Memo screen (`SpeciesMemoScreen.tsx:554`) and the Edit Species modal (`src/components/SpeciesEditorModal.tsx:401-402`). It has **no CSV column**; it leaves only in the JSON backup `speciesProfiles[]` (`src/domain/syncAndExports.ts:768-793`).
- `WorkspaceSettings.allSpeciesMemoText` is a third place (`settingsAndSpecies.ts:311`, `extra_settings_json`, `sqliteRowMappers.ts:314`) with the same screen name `All Species Memo Pad` (`SpeciesMemoScreen.tsx:284`).

**Why the table makes it visible:** three rows in two record groups share the words `Memo Pad`, and only the animal one appears in the CSV under a different word (`Notes`). A keeper who searches the export for the Memo page text will not find it in the CSV, and a keeper who expects `Notes` to be the Memo page finds the animal note. **Finding (not fixed):** the same keeper word names three different fields across two files, and the CSV export renames one of them to `Notes` with no screen word `Notes`; wording/export call for the owner. Files and lines: `AnimalEditorModal.tsx:1771`, `AnimalProfileView.tsx:1451`, `csvExport.ts:145`, `SpeciesMemoScreen.tsx:284`, `SpeciesEditorModal.tsx:401-402`, `sqliteSchema.ts:36-37`.

### Finding list (no fix worked)

1. **Memo Pad names three fields in two record groups; CSV calls the animal one `Notes`** — `AnimalEditorModal.tsx:1771`, `AnimalProfileView.tsx:1451`, `csvExport.ts:145`, `SpeciesMemoScreen.tsx:284`, `SpeciesEditorModal.tsx:401-402`, `sqliteSchema.ts:36-37`. Wording and export-naming call for the owner.
2. **`cullKind` has no CSV column** — stored (`herdRecords.ts:71`, `animals.cull_kind`) and shown in edit and record (`AnimalEditorSections.tsx:808-809`, `AnimalProfileView.tsx:609`), but the herd roster CSV writes `Culled`, `Cull_Date` and `Cull_Reason` only (`csvExport.ts:137-139`, cells `:264-266`); a soft/hard cull distinction is lost on CSV export. Owner call on whether the export should carry it.
3. **`importShowName` and `importShowAward` have no screen and no export column** — only in the model and backup restore (`herdRecords.ts:90-91`, `workspaceBackupParsing.ts:615-616`) and named in `humanAttentionRegister.ts:388`; they are absent from the `animals` table columns (`sqliteSchema.ts:58-108`) and from the mapper (`sqliteRowMappers.ts:458-566`). Kept text the keeper cannot see.

### End of the look

- **Fields and groups:** **167 rows across 6 record groups** (animal 58, breeding record 30, task 15, photo record 17, memo 4, settings row 43 listed plus 2 memo fields = 45 settings-row fields): **160 kept fields plus 7 export-only columns**, plus 11 screen-only state items listed separately.
- **Seam chosen:** `Memo Pad` — “Same name, two things: an animal's private note field and the species-wide scratch pad both use Memo Pad.” (`one-thing-two-names-2026-12-23.md`, pair 36), shown against `animals.notes` / CSV `Notes` and `species_profiles.memo_text` / `workspace_settings.allSpeciesMemoText`.
- **Read at base:** `ee0ef0596e5a421cff2f7596417932b24209eb33`; no app build was run for this row; no app code, keeper word, test, gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` changed.
- **Checks:** docs-only landing; see the `chats` wire entry for the gate results and wait.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** source-read data dictionary on fresh `origin/main` `ee0ef0596e5a421cff2f7596417932b24209eb33`; no build, no browser walk, no save/delete action. No source, test, gate, cap, ceiling, deploy file, keeper word, prompt, `AGENTS.md` or `AskKim/Pedigree` changed.
- **Homes:** all six record groups persist in SQLite (`src/storage/sqliteSchema.ts`), mirrored in IndexedDB database `pedigree_local_db`, object store `sqlite_files`, key `pedigree_master.sqlite` (`src/storage/sqliteIdbPersistence.ts:21-23`), and written whole into the JSON workspace backup (`exportWorkspaceBackupJson`, `src/domain/syncAndExports.ts:768-809`, sections `speciesProfiles`, `animals`, `animalPhotos`, `breedings`, `tasks`, and the header `settings`). CSV export columns are exact header strings from `src/domain/csvExport.ts` (`HERD_ROSTER_CSV_HEADERS:100-142`, `TASK_CSV_HEADERS:285`, `BREEDING_CSV_HEADERS:321`).
- **Counts:** 52 animal fields + 6 export-only animal columns; 30 breeding fields; 14 task fields + 1 export-only task column (`Status`); 17 photo fields; 4 memo fields (`species_profiles.memo_text`, `memo_updated_at`, `workspace_settings` `allSpeciesMemoText`, `allSpeciesMemoUpdatedAt`); 45 `workspace_settings` fields (43 listed in group F + the 2 all-species memo fields in group E). Unique kept fields 160; table rows 167.
- **Two-screens-write rows named:** `Animal.status` (Edit form vs reservation sale `useReservationSale.ts:121` / cull-delete `useAnimalsCrud.ts:459`); `SpeciesProfile.memoText` (Memo screen `SpeciesMemoScreen.tsx:554` vs Edit Species modal `SpeciesEditorModal.tsx:401-402`); `WorkspaceTask.completed` (TasksScreen `:665` vs Dashboard tray `SpeciesHubBlocks.tsx`); `Animal.cull*` written by edit form and the profile's Finish hard cull action (`AnimalProfileView.tsx:784-788`).
- **Fields with no screen:** `importShowName`, `importShowAward` (JSON backup and model only; no SQLite column, no CSV column); `_rev` model-only; `ignoredConflicts` (saved, no visible field); `startDateIso` (task form does not show it). Export-only columns are those marked `export file` in the animal and task tables.
- **Landing:** docs-only commit under `docs/agent/state/DATA-DICTIONARY-2026-12-23.md` with the three index rows and the `chats` wire entry; landed through the Merge Train; no app bundle changes in the landing commit.
