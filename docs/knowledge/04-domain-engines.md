## 04 — The livestock domain

`src/domain/` is the part that knows what a pedigree is. It is pure TypeScript: no DOM, no storage, no
React, no hooks. That purity is what makes the rules testable, portable to a native app, and safe to
run in a worker. It is also the layer that must never be bypassed by a screen doing maths inline.

### PART 1 — FOR HUMANS

**The record book.** An animal has a name, species, breed, sex, identifiers (tattoo/ear tag), parents,
a status (active, retired, sold, deceased, archived), weights, photos, coat genotype, ownership and
optionally a sale. Around that sit cages/pens, breedings, chores, care logs, shows, feed batches,
ledger entries, processing records, 4-H/FFA project books, wool harvests, mileage, journal entries and
the judge's notebook. Everything is scoped to one species.

**Breeding and inbreeding.** When you log a pairing the app works out the due date from that species'
gestation length, schedules the downstream chores (palpation, nest box, expected birth, weaning,
rebreed), and calculates the pair's inbreeding coefficient from the actual pedigree. The COI is the
real Wright's coefficient — shared ancestors are traced through both sides, not estimated from
"how close" the relationship looks — and the app refuses a pairing that would create a loop in the
family tree.

**Coat colour predictions.** For species with a defined locus set (rabbits have the full ARBA-style
`A, B, C, D, E, W, En, V, Du` set; other species have their own), you enter genotypes, the app infers
hidden recessives from parents and offspring, warns about impossible genotypes, and predicts the
possible colours of a litter with probabilities. This is labelled a prediction, not a guarantee,
because it is not signed off by a breed expert.

**What leaves the app.** Standard CSV, readable JSON backups, a raw SQLite database, formal, print-ready
`.HTM` pedigrees, printable PDF certificates, 4×2-inch thermal cage cards with QR codes, ICS calendar
files for breedings and chores, and report packs (rosters, inventory, financial summaries). None of it
needs a server.

### PART 2 — FOR AI / DEVELOPERS

**Models.** `src/domain/models.ts` (≈3,000 lines) is the canonical entity file. Key entities:
`WorkspaceSettings`, `SpeciesProfile`, `Animal`, `AnimalPhoto`, `CageLocation`, `BreedingRecord`,
`WorkspaceTask`, `CareLog`, `ShowEvent`, `FeedBatch`, `FeedAllocation`, `LedgerEntry`, `ProcessingLog`,
`YouthProjectBook`, `WoolHarvest`, `MileageLog`, `JournalEntry`, `JudgeClubContact`, `JudgeAssignment`,
`JudgeExpense`, and `WorkspaceSnapshot` which assembles them for persistence and export. Supporting
types cover `WeightUnit` (`lbs_oz`, `lbs`, `grams`, `kg`), `TemperatureUnit` (`F`/`C`),
`PedigreeGenerationDepth` (3–8), `MilestoneRelativeTo` (`AFTER_BRED` / `BEFORE_BIRTH` / `AFTER_BIRTH`),
`ShowAwardCode` (`BOB`, `BOS`, `BIS`, `GCH`, `BOV`, `BOSV`, `RIS`), genotype allele pairs, cleared
carrier proofs and per-species hub block ordering. `PREDEFINED_SPECIES_PRESETS` defines eleven species
(Rabbit, Goat, Sheep, Swine/Pig, Cattle, Guinea Pig, Chinchilla, Ferret, Alpaca, Dog, Cat) plus custom
species; each carries gestation, weaning and rebreeding offsets, milestone templates, breed overrides
and weight-unit defaults. `src/domain/models/` holds the pieces large enough to split out.

**Pedigree mathematics — `pedigreeCalculator.ts`.** `calculateAnimalCoi` / `calculatePairingCoi` use an
exact, memoised coancestry recursion (Wright's coefficient) over the real pedigree, decomposing shared
ancestor path contributions down to depth 8 rather than using a relationship heuristic.
`wouldCreateCycle` is checked before a parent link is written, so a loop cannot enter the data.
`buildPedigreeSlots` builds the 3–8 generation slot tree, `getPedigreeCompletenessSummary` reports how
much of it is known, and `buildPedigreeBranchViewport` / `getGen3BranchIndex` provide the lazy Gen-4+
branch view so a deep tree does not have to materialise every ancestor at once (the mobile memory rule
in `AskKim/buffy` `ARCHITECTURE_GUIDE.md`). `createSpeciesCoiEvaluator` memoises per species/herd, and
`describeCoiRisk` turns a percentage into the plain-language risk band shown in the UI.

**Genetics — `geneticsEngine.ts`.** `SpeciesGeneticsSpec` declares loci, alleles, inheritance and
phenotype rules per species; `getGeneticsSpecForSpecies` returns `null` for a species without one (the
UI then shows `ColorGeneticsNotice` and exports carry a notice rather than a false claim).
`parseGenotypeString` / `formatGenotypeArray` / `setLocusInGenotypeString` are the canonical genotype
codec; `buildPresetGenotypeWithConfirmations` applies a variety preset only with user confirmations.
`inferHiddenAlleles` derives hidden recessives from sire, dam and offspring; `analyzeAlleleProvenance`
annotates every allele with where it came from (sire, dam, offspring, manual, unknown);
`simulatePairingGenetics` produces the Punnett distribution and `PredictedPhenotypeRow[]`, and
`evaluateSingleGenotypeSandbox` / `buildSandboxHypotheticalAnimal` back the what-if Coat Explorer.
`BreedingGeneticAlert` carries conflicts (impossible parent/offspring combinations, lethal combinations)
to the UI. Everything here is marked under-development pending domain-expert sign-off where the species
spec is incomplete — never present a prediction as certainty.

**Calendar and chores — `breedingCalendar.ts`, `taskMaster.ts`, `milestones.ts`, `scheduler.ts`.**
A breeding record stores the breeding date, expected birth, actual birth, outcome counts and status.
`taskMaster.ts` cascades the species milestone templates into `WorkspaceTask` rows relative to the
breeding or birth date, applies per-breed schedule overrides, and recalculates post-birth tasks when
the actual date or litter size differs. `scheduler.ts` feeds the Gantt board and the device
reconciliation view; `breedingCalendar.ts` builds the month calendar (moon phases, holidays, optional
weather strip); `calendarExport.ts` produces the ICS events and Google/Outlook template links.

**Analytics.** `growthAnalytics.ts` (rate of gain, comparative weight charts, litter survival curves),
`pedigreeAnalytics.ts` / `pedigreeAnalysis.ts` (founder contribution, heritability readouts, ancestor
concentration), `pairingMatrix.ts` (one animal against several partners), `alerts.ts` (due/overdue
chores, arriving babies, medication withdrawals), `dataHealthCheck.ts` (orphan links, duplicate
identifiers, missing parents, inconsistent dates) and `animalConflicts.ts` (duplicate tattoo,
parent-sex mismatch). `bench.ts` is the fast sequential entry engine.

**Shows — `showResults.ts`, `showDocuments.ts`, `alternativeCertificates.ts`.** Normalises per-animal
`ShowAnimalResult`s, computes Grand Championship progress across legs and multiple judges,
reconciles `Animal.legsCount` as a delta rather than an overwrite, sanitises E-Leg certificate photos
(no script survives), and feeds the honour summaries used by pedigrees, reports and the binder.
`binder.ts` / `binderSections.ts` assemble the printable show binder.

**Pedigree sheets — one landscape page at 3 generations.** `syncExportBuilders.ts`
(`generateFormalPedigreeHtml`) draws the printable sheet; `pdfExporter.ts` draws the direct PDF, which
is one page at 3-6 generations by construction. The sheet now fits 3 generations on a Letter
landscape page: `sheetFit` tightens paddings, margins and type below 7 generations while keeping every
fact, and the print block lets table cells break so a 4- or 6-generation chart takes 2-3 pages
instead of 4-5. Do not re-add `break-inside: avoid` to a row-spanning cell: that one rule made the
whole chart an unbreakable box.

**Other record families.** `feedInventory.ts` + `feedManufacturerDirectory.ts` (stock, lots, expiry,
biosecurity purge window, recall lookup), `economicsLedger.ts` (income/expense, category totals, 4-H
book figures), `clientCrm.ts` (contacts, waitlists, reservations, deposit reminders), `journal.ts`,
`judgeNotebook.ts`, `mileageTaxLog.ts` (IRS-ready report), `woolFiber.ts` (IAGARB scorecard),
`speciesMigration.ts` (move animals and linked records between species), `speciesMemo.ts`,
`shareTargetInbox.ts` / `shareTargetIntake.ts` (files handed in by the OS share sheet),
`supportBundle.ts` (one diagnostic archive), `snapshotChecksum.ts`, `backupStatus.ts`, `photoMaintenance.ts`.

**Support modules that are easy to miss.** `carrierGenetics.ts` (suspected/confirmed carrier traits and
clearance proofs), `inputSanitization.ts` (text limits and escaping before a value reaches storage),
`formatTags.ts` (identifier labels and formatting), `namingPolicy.ts` (species name-prefix rules),
`facilityBoard.ts` (pen-board rows and occupancy grouping), `batchPrint.ts` (batch herd/cage-card print
jobs), `pedigreePrintStyles.ts` (print CSS), `shareablePedigreeCard.ts` (standalone HTML pedigree card),
`breederShowcase.ts` (zero-server for-sale showcase catalogue), `healthReference.ts` (health-wiki links,
vet-docs folder metadata and the external-backup reminder), `imageOptimizationSpec.ts` (photo quality
presets), `importedAnimalCompleteness.ts` (what an imported record still lacks),
`workspaceBackupParsing.ts` (backup file parse/validate before staging), `backupArchive.ts` (the one
photo selection/folder/placement used by both ZIP builders, IMP-546), `p2pSyncProtocol.ts` (LAN wire
messages) and `planClaims.ts` (claim files and holds), `humanAttentionRegister.ts` (the owner checklist rows behind the Admin page),
`suggestionsBacklog.ts` (the owner's idea backlog), `sampleData.ts` (the sample herd builder),
`promptsCatalog.ts` (which prompt pages exist and the manifest the app reads),
`releaseCopyAudit.ts` (the rule that rendered copy never tells a reader to push a tag), `routePaths.ts`
(route ↔ path mapping and the `?route=` alias), `developmentGuardrails.ts` (what the developer console
may do outside a development build) and `themePalette.ts` (per-species colour tokens).

**Import and export registries.** `src/domain/importers/registry.ts` registers `PLATFORM_IMPORTERS`
(HerdBoss two-file export and a spreadsheet/JSON importer) through
`@engine/primitives/genericRegistries`; `csvColumnMapper.ts` and `csvStarterTemplate.ts` drive the
interactive column mapper; `conflictResolver.ts` stages conflicts; `pdfScanExtractor.ts` and
`pedigreeOcrParser.ts` turn a scanned PDF/photo into an editable 15-slot three-generation draft.
`src/domain/exporters/registry.ts` is the writer side behind the Import/Export hub, and
`reportGenerators/` + `reportCatalog.ts` build the report packs. `pdf/` holds a dependency-free PDF
writer (document assembly and byte primitives), and `pdfExporter.ts` binds it to pedigree and cage-card
jobs. Every format family also has an id in `src/app/moduleHiderIds.ts`, so hiding a format removes its
panel and its payload, not just a button.

**The decision ledger — `docs/decisions/decisions.json`.** This is the project's memory of settled
choices: one row per cross-cutting decision with its `decidedOn`, the decision and why, a `level` of
`soft`, `rule` or `gated`, and, on a gated row, the `where` path, the npm `gate` and any `invariants`
(required substrings that must stay, forbidden substrings that must not come back). It is build-excluded
JSON under `docs/`, so nothing in `src/` imports it or ships it; `tsx` is its only reader. Edit a row by
hand, never generate it, and `npm run verify:decisions` validates the schema, ids, dates, `supersededBy`
targets, `where` paths, gate names and the on-disk invariants of every active gated row. Prompt guardrails are
`gated` rows in that same ledger, and routine prompt edit history lives in git. The prose ADRs beside the ledger (`docs/decisions/000N-*.md`)
record the long-form reasoning for the decisions that needed it.

**Domain invariants.**

- Pure: no `window`, `document`, `indexedDB`, storage import, React import, or Node built-in.
- No species leakage: every record carries `species`; selectors filter with `isSameSpecies`.
- Dates are `YYYY-MM-DD` strings for pure calendar values; offsets use `Date.UTC`.
- A domain calculation that a screen needs must live here with a test; the component renders it.
- A prediction (especially genetics) is labelled as one, including in exports.
- A user-visible rule change gets a registry entry with the invariant that protects it.
- Fostering & outcross (`BARN_UX_SPEC.md`): separate `geneticDamId` (pedigree lineage) from foster/nursing assignment so 1-to-1 fosters extend to multi-doe splits without schema breakage; leave mixed-breed/outcross labels open so they do not conflict with 3-generation breeding-up rules.
- Real-Breeder Data Rule (`SPECIES_AND_SHARING_SPEC.md`): never invent schemas or workflows for unchampioned species (next after rabbits: Goats, Cavies) or specialized modules (Wool, Commercial Production) without real breeder sample records.
- Sharing, QR & carrier printing (`SPECIES_AND_SHARING_SPEC.md`): support (1) importable 3-generation ARBA-class pedigree QR (prioritizing carrier/genetic-risk flags ahead of 4th-generation expansion), (2) view-only cage-card QR (never triggers import; optional breeder-prefix summary), and (3) full single-animal export with an `includePhotos` toggle. Store carrier/genetic-defect flags on the record, but never force them onto printed/registration pedigrees.
- Alpha Preview Import (`ALPHA_TO_BETA_SPEC.md`): when the post-V3, pre-V4 Everbreed/Hutch and Evans core-only import paths are built, each must show a non-dismissable-by-accident notice that only core fields are imported and unmapped fields are not yet retained until Beta. Neither import ships today: the hidden Evans `.HTM` chart reader was removed on 2026-12-15, a `.XPEDX` reader and exporter remain post-V3 work, and no real Evans file has been run through a reader.
