SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster C (typed prop plumbing, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-c.yaml`, id `PREFLIGHT-WARTS-R11-C-PROP-PLUMBING`, child of the warts plan row R11. Base: `AskKim/A3-5` `main` `7e3a79d67`.

## PART 1 — FOR HUMANS

### Change

Three duplicated 8-line prop-plumbing windows became one typed deps object per pair. The caller now passes one object and the receiver reads that object. Every prop name and every value stays the same, and every screen renders the same thing. Each pair has no matching 8-line window between its two files (measured 0 / 0 / 0 with the same stripped-line window check).

| Pair | Caller / producer | Receiver | Object type | Fields |
| --- | --- | --- | --- | --- |
| 1 | `src/components/BreedingScreen.tsx` | `src/components/breeding/useBreedingBindings.tsx` | `BreedingScreenDeps` (alias `BreedingBindings`) | 139 |
| 2 | `src/components/HerdScreen.tsx` line 1747 | `src/components/herd/HerdOverlays.tsx` | `HerdOverlaysDeps` (alias `HerdOverlaysProps`) | 72 |
| 3 | `src/components/HerdScreen.tsx` line 1255 | `src/components/herd/AnimalProfileView.tsx` | `AnimalProfileViewDeps` (alias `AnimalProfileViewProps`) | 86 |

Pair 1: `BreedingScreen` keeps the hook result in one `const bindings: BreedingScreenDeps = useBreedingBindings(props)` and reads fields from `bindings` (a short local alias subset of the most-used fields keeps the bundle size down); the old 135-name destructuring list is gone. The hook already returns the full 139-field object, so no field was added or dropped.

Pair 2: `HerdScreen` passes `<HerdOverlays deps={{ ... }} />` with the same 72 field names and values it passed before; `HerdOverlays` takes `{ deps }: { deps: HerdOverlaysDeps }` and reads `deps`.

Pair 3: `HerdScreen` passes `<AnimalProfileView deps={{ ... }} />` with the same 86 field names and values it passed before; `AnimalProfileView` takes `{ deps }: { deps: AnimalProfileViewDeps }` and reads `deps`. The old optional defaults stay: `editingCareLogId = null` and `breedings = []`.

### Object fields

`BreedingScreenDeps` (139): activeData, addWeanedKitsToHerd, animals, archivedCount, autoCascade, baseId, bredDateIso, breedingCertPreview, breedingDraftRestored, breedingSubmitLock, breedingVirtual, breedings, canSubmitBreeding, closeOutcomeModal, coiAnalysis, damId, damProvenance, cancelEditPairing, editingPairing, editingRecord, effectiveWeightUnit, females, filteredBreedings, geneticsPreview, handleLoadPairingFromMatrix, handleLogSubmit, hasLitterTattooConflict, herdById, idLabels, includeArchivedParents, kindlingKitsResultByBreedingId, ledgerQuery, ledgerStatusFilter, litterTattooConflicts, loggerSectionRef, males, notes, onConsumePreselectedGrowthAnimalIds, onDeleteBreeding, onGoToHerd, onLogBreeding, onRecalculatePostBirthTasks, onSaveImportedBreedings, onSaveTargetWeightCurve, onUpdateOutcome, onUpdateSettings, openOutcomeModal, outKitCount, outAddKitsToHerd, setAddKitsToHerd, outBirthIso, outExistingLitterKitCount, outKitInheritance, outConflictError, outFostered, outLive, outMilestones, outNotes, outOffspringDrafts, outOverrideInput, outRegisterCount, outShiftPostBirthTasks, outStatus, outStillborn, outUltrasoundDateIso, outUltrasoundFetalCount, outUltrasoundProjectedDueIso, outUltrasoundResult, outWeaned, outWeanedDateIso, outcomeDialogRef, outcomeMissedCleanupCount, outcomeStalePostBirth, outcomeSubmitLock, pairingCarrierRisks, pendingDeleteBreedingId, preselectedGrowthAnimalIds, previewTasks, quickDamName, quickSireName, recalcTasksLock, resolvedCurrency, resolvedSchedule, selectedDam, selectedSire, serviceFeeDirection, serviceFeeInput, setAutoCascade, setBredDateIso, setBreedingCertPreview, setDamId, setIncludeArchivedParents, setLedgerQuery, setLedgerStatusFilter, setNotes, setOutBirthIso, setOutConflictError, setOutFostered, setOutLive, setOutMilestones, setOutNotes, setOutOffspringDrafts, setOutOverrideInput, setOutShiftPostBirthTasks, setOutStatus, setOutStillborn, setOutUltrasoundDateIso, setOutUltrasoundFetalCount, setOutUltrasoundProjectedDueIso, setOutUltrasoundResult, setOutWeaned, setOutWeanedDateIso, setPendingDeleteBreedingId, setQuickAddDam, setQuickAddSire, setQuickDamName, setQuickSireName, setServiceFeeDirection, setServiceFeeInput, setSireId, setStatus, settings, shows, sireId, archivedSireSelection, archivedDamSelection, sireProvenance, speciesProfile, stalePostBirthByBreedingId, status, submitOutcome, syncOffspringDraftCount, tasks, usingQuickDam, usingQuickSire, weanedKitBusyId, weanedKitsResultByBreedingId, weightInputMeta, windowedBreedings.

`HerdOverlaysDeps` (72): allAnimals, animals, cages, shows, careLogs, woolHarvests, speciesProfile, primaryPhotoByAnimalId, isConstrainedDevice, appBaseUrl, batchHydratedPhotos, batchPhotoHydrating, batchPrintOptions, batchPrintSubjects, birthCertOptions, buildBreederShowcaseFileName, buildShareablePedigreeCardFileName, closeELegLightbox, eLegLightbox, eLegLightboxRef, editingAnimal, editingAnimalCareLogs, effectiveWeightUnit, familyPortraitPhotosByAnimalId, finishSampleAsk, generateBreederShowcaseHtml, generateFormalPedigreeHtml, generatePetBirthCertificateHtml, generateShareablePedigreeCardHtml, generateThermalCageCardHtml, hydratedPedigreePhoto, includeThermalCageCardQr, migrationModalState, onDeleteAnimal, onDismissSampleBeforeAdd, onMigrateAnimalsSpecies, onOpenImportExportHub, onSaveAnimal, onUpdateSettings, pedigreeDocMode, pedigreeIncludePhotoOverride, pedigreePrintOptions, previewDoc, setBatchHydratedPhotos, setBatchPhotoHydrating, setBatchPrintOptions, setBatchPrintSubjects, setBirthCertOptions, setCheckedIds, setFamilyPortraitPhotosByAnimalId, setHydratedPedigreePhoto, setIncludeThermalCageCardQr, setMigrationModalState, setPedigreeDocMode, setPedigreeIncludePhotoOverride, setPedigreePrintOptions, setPreviewDoc, setShowAnimalModal, setShowColdStoreModal, setShowcaseOptions, settings, showAnimalModal, showColdStoreModal, showSampleBeforeAdd, showSpeciesSettings, setShowSpeciesSettings, showcaseHydratedPhotos, showcaseOptions, snapshot, speciesProfiles, speciesSampleRecordCount, store.

`AnimalProfileViewDeps` (86): WoolHarvestPanel, activeAlleleProvenance, activeAnimal, activeAnimalLogs, activeAnimalShowSummary, activeAnimalWithdrawal, activeAnimalWoolHarvests, activeCarriers, activeLineageAnalysis, allAnimals, alleleInference, appBaseUrl, careLogSubmitLock, effectiveWeightUnit, idLabels, includeThermalCageCardQr, inlineAnimalLock, logAdministrationRoute, logBodyConditionScore, logDateIso, logDosage, logFamachaScore, logFecalEggCount, logMedicationName, logNotes, editingCareLogId, onEditCareLog, onRecordShowLeg, logTitle, logType, logUltrasoundFetalCount, logUltrasoundResult, logWeightInput, logWeightUnit, logWithdrawalDays, offspring, onDeleteCareLog, onIgnoreConflicts, onOpenHealthReference, onOpenPedigreeForAnimal, onStartBreedingForAnimal, breedings, onRestoreConflictAlert, onSaveAnimal, onToggleIncludePhotoOnPedigree, openBirthCertificatePreview, openFormalPedigreePreview, resetLogFields, setELegLightbox, setEditingAnimal, setLogAdministrationRoute, setLogBodyConditionScore, setLogDateIso, setLogDosage, setLogFamachaScore, setLogFecalEggCount, setLogMedicationName, setLogNotes, setLogTitle, setLogType, setLogUltrasoundFetalCount, setLogUltrasoundResult, setLogWeightInput, setLogWeightUnit, setLogWithdrawalDays, setMigrationModalState, setPreviewDoc, setShowAnimalModal, setShowColdStoreModal, setShowLogForm, setVisibleCareLogCount, settings, showLogForm, speciesGeneticsSpec, speciesProfile, herdById, conflictsByAnimalId, photosByAnimalId, primaryPhotoByAnimalId, speciesProfiles, store, submitCareLog, visibleCareLogCount, visibleCoiByAnimalId, weightMeta, weightPoints.

### Checks

- `npx tsc --noEmit` — PASS.
- Unit tests for the touched files (16 files, 324 tests) — PASS.
- `npm run verify:test-baseline` — PASS (7414 tests, none failed).
- `npm run verify:gates` — PASS.
- `npm run build` — PASS; measured keeper precache 121 entries / 4682.75 KiB.
- `npm run verify:chunks` — PASS; measured 107 chunks, 575 static edges, largest code chunk 367 KiB, precache 121 entries / 4685 KiB of 4686 KiB, boot 18 chunks / 1216 KiB.

## PART 2 — FOR AI / DEVELOPERS

- `BreedingScreenDeps` is `ReturnType<typeof useBreedingBindings>`, with `BreedingBindings` kept as an alias for existing panel `Pick<BreedingBindings, …>` types; `BreedingScreen` reads one `bindings` object instead of destructuring the long list, with a 22-field hot local alias subset for entry size.
- `HerdOverlaysDeps` replaces the old `HerdOverlaysProps` interface body; `HerdOverlaysProps` remains as an alias so existing test helpers keep typing the deps object. The component receives `{ deps }`; hot fields are bound locally inside the receiver to stay under the bundle budget, and the call site passes the same 72 fields inside `deps={{ … }}`.
- `AnimalProfileViewDeps` replaces the old `AnimalProfileViewProps` interface body; `AnimalProfileViewProps` remains as an alias. The component receives `{ deps }`; `editingCareLogId = null` and `breedings = []` defaults and `alleleInference` narrowing are preserved, and hot fields are bound locally to stay under the bundle budget.
- No field was added or dropped: every old destructured/prop name is present in its object type and every value at the call site is the same expression.
- No new dependency, no new script, no `as any`, no `@ts-ignore`, no prompt/AGENTS/deploy/budget/gate/cap/ceiling/boot/engine change.
