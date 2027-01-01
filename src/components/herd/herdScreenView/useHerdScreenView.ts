/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen view's state hook, assembling the derived data, handlers and panel state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes the herd hooks and returns `HerdScreenViewState` for the view sections.
 */
import { useMemo } from 'react';
import type * as React from 'react';
import type { ComponentProps } from 'react';
import { isAppRouteEnabled } from '../../../app/ModuleHider';
import { countThreeGenKnownSlots } from '../../../domain/pedigreeCalculator';
import { formatWeightInputValue, getWeightInputMeta, parseWeightInputToGrams } from '../../../domain/models/weightInput';
import { addDaysIso, getSpeciesIdentifierLabels, safeNonNegNumber, todayDateIso } from '../../../domain/models';
import type { Animal, CareLog, SpeciesHerdViewMode, SpeciesProfile, WorkspaceSettings, WorkspaceSnapshot } from '../../../domain/models';
import type { ActiveSpeciesData } from '../../../hooks/workspaceStore/storeFacades';
import type { HerdScreenStore } from '../../herdScreenStoreProps';
import type { ShowLegRecordResult } from '../HerdCareJournal';
import type { HerdOverlaysDeps } from '../HerdOverlays';
import type { AnimalProfileViewDeps } from '../animalProfile/types';
import type { HerdListCard } from '../HerdListCard';
import { NEW_BODY_CONDITION_SCALE, buildPetBirthCertificateFileName, generatePetBirthCertificateHtml, generateFormalPedigreeHtml, resolveBatchPrintAnimals, buildStockSheetPrintHtml, computeAnimalShowSummary, buildDefaultBreederContactLine } from '../herdScreenViewPrintImports';
import type { BreedState, CareLogForm, FilterState, HerdActions, HerdScreenExtras, Interaction, PrintState, ViewData } from './shared';

export function useHerdScreenView(
  [breedFilter, setBreedFilter, sexFilter, setSexFilter, ageFilter, setAgeFilter, breedMenuOpen, setBreedMenuOpen, breedMenuRef, breedMenuButtonRef,]: BreedState, [editingAnimal, setEditingAnimal, showAnimalModal, setShowAnimalModal, pendingAnimalDraft, showSampleBeforeAdd, setShowSampleBeforeAdd, beginAddAnimal, openPendingAnimalDraft, finishSampleAsk, showColdStoreModal, setShowColdStoreModal, showSpeciesSettings, setShowSpeciesSettings,]: Interaction,
  [pedigreeDocMode, setPedigreeDocMode, pedigreePrintOptions, setPedigreePrintOptions, previewDoc, setPreviewDoc, showcaseOptions, setShowcaseOptions, showcaseHydratedPhotos, , birthCertOptions, setBirthCertOptions, familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId, includeThermalCageCardQr, setIncludeThermalCageCardQr, pedigreeIncludePhotoOverride, setPedigreeIncludePhotoOverride, hydratedPedigreePhoto, setHydratedPedigreePhoto, batchPrintSubjects, setBatchPrintSubjects, batchPrintOptions, setBatchPrintOptions, batchHydratedPhotos, setBatchHydratedPhotos, batchPhotoHydrating, setBatchPhotoHydrating,]: PrintState,
  [showLogForm, setShowLogForm, editingCareLogId, setEditingCareLogId, editingCareLogBaseRevRef, logType, setLogType, logTitle, setLogTitle, logDateIso, setLogDateIso, logWeightInput, setLogWeightInput, logWeightUnit, setLogWeightUnit, logNotes, setLogNotes, logMedicationName, setLogMedicationName, logDosage, setLogDosage, logAdministrationRoute, setLogAdministrationRoute, logWithdrawalDays, setLogWithdrawalDays, logBodyConditionScore, setLogBodyConditionScore, logFamachaScore, setLogFamachaScore, logFecalEggCount, setLogFecalEggCount, logUltrasoundResult, setLogUltrasoundResult, logUltrasoundFetalCount, setLogUltrasoundFetalCount, resetLogFields, newCareLogId,]: CareLogForm,
  [withdrawalByAnimalId, hiddenFromActiveLabel, speciesGeneticsSpec, carrierSuggestions, filteredAnimals, breedScopedAnimals, herdBreeds, noBreedCount, breedGroupCount, breedChoiceLabel, ageCountByGroup, activeCount, cullCount, archivedOptionCount, maleCount, femaleCount, , , , forSaleCount, sampleCount, withdrawalCount, needsAttentionCount, needsFixCount, conflictsCount, missingPhotoCount, pendingPedigreeCount, activeAnimal, activeAnimalLogs, activeAnimalWithdrawal, activeAnimalShowSummary, woolModuleVisible, activeAnimalWoolHarvests, eLegLightbox, setELegLightbox, closeELegLightbox, eLegLightboxRef, editingAnimalCareLogs, visibleCareLogCount, setVisibleCareLogCount, careLogSubmitLock, inlineAnimalLock, weightPoints, offspring, alleleInference, activeAlleleProvenance, activeCarriers, herdVirtual, visibleAnimals, carrierAnalysisById, activeLineageAnalysis, visibleCoiByAnimalId, checkedIdSet, visibleCheckedIds, allShownChecked, toggleChecked, toggleSelectAllShown,]: ViewData,
  { onSaveAnimal, onDeleteAnimal, onDeleteAnimalsBatch, onMigrateAnimalsSpecies, onToggleIncludePhotoOnPedigree, onDeleteCareLog, onIgnoreConflicts, onRestoreConflictAlert, onUpdateSettings, }: HerdActions, allAnimals: Animal[], effectiveWeightUnit: AnimalProfileViewDeps['effectiveWeightUnit'], breedings: AnimalProfileViewDeps['breedings'], setMigrationModalState: HerdOverlaysDeps['setMigrationModalState'], settings: WorkspaceSettings, speciesProfile: ActiveSpeciesData['speciesProfile'], herdById: AnimalProfileViewDeps['herdById'], conflictsByAnimalId: AnimalProfileViewDeps['conflictsByAnimalId'], photosByAnimalId: AnimalProfileViewDeps['photosByAnimalId'],
  primaryPhotoByAnimalId: HerdOverlaysDeps['primaryPhotoByAnimalId'], speciesProfiles: SpeciesProfile[], store: HerdScreenStore, query: FilterState['query'], setQuery: FilterState['setQuery'], statusFilter: FilterState['statusFilter'], setStatusFilter: FilterState['setStatusFilter'], filterKey: FilterState['filterKey'], setFilterKey: FilterState['setFilterKey'], speciesSampleRecordCount: number, sortBy: FilterState['sortBy'], setSortBy: FilterState['setSortBy'], herdViewMode: SpeciesHerdViewMode, animals: Animal[], carrierFilterMode: FilterState['carrierFilterMode'], setCarrierFilterMode: FilterState['setCarrierFilterMode'], carrierTraitQuery: FilterState['carrierTraitQuery'],
  setCarrierTraitQuery: FilterState['setCarrierTraitQuery'], confirmBatchDelete: FilterState['confirmBatchDelete'], setConfirmBatchDelete: FilterState['setConfirmBatchDelete'], isSampleAnimal: ComponentProps<typeof HerdListCard>['isSampleAnimal'], cages: ActiveSpeciesData['cages'], shows: ActiveSpeciesData['shows'], careLogs: ActiveSpeciesData['careLogs'], woolHarvests: HerdOverlaysDeps['woolHarvests'], isConstrainedDevice: boolean, migrationModalState: HerdOverlaysDeps['migrationModalState'], setCheckedIds: FilterState['setCheckedIds'], snapshot: WorkspaceSnapshot, saleSheetOpen: boolean, setSaleSheetOpen: (open: boolean) => void, hasActiveHerdFilters: boolean, resetHerdFilters: () => void,
  { onOpenPedigreeForAnimal, onStartBreedingForAnimal, onOpenBench, onOpenELegs, onOpenHealthReference, onOpenImportExportHub, }: { onOpenPedigreeForAnimal: AnimalProfileViewDeps['onOpenPedigreeForAnimal']; onStartBreedingForAnimal?: AnimalProfileViewDeps['onStartBreedingForAnimal']; onOpenBench: () => void; onOpenELegs?: (() => void) | undefined; onOpenHealthReference?: AnimalProfileViewDeps['onOpenHealthReference']; onOpenImportExportHub?: HerdOverlaysDeps['onOpenImportExportHub']; }, herdExtras: HerdScreenExtras,
) {
const {
herdViewsScope, missingPhotoOnly, setMissingPhotoOnly, pendingPedigreeOnly,
setPendingPedigreeOnly, savedPresets, activePresetId, savedViewWarning,
saveCurrentAsPreset, applyPreset, deletePreset,
comparePair, setComparePair, compareTriggerRef, qrScannerOpen, setQrScannerOpen, qrTriggerRef,
} = herdExtras;
const qrCodesEnabled = isAppRouteEnabled('qr-codes');
const weightMeta = getWeightInputMeta(effectiveWeightUnit);
const idLabels = getSpeciesIdentifierLabels(speciesProfile.name);
// The species' identifier has one name in speech: the first term of its short label. "Ear Tattoo
// / ID" is the header a printed table needs; a search sentence says "Ear Tattoo" once.
const identifierSearchTerm = (idLabels.shortLabel.split('/')[0] ?? '').trim() || 'ID';
const filteredIds = useMemo(() => filteredAnimals.map((a) => a.id), [filteredAnimals]);
const pedigreeRouteEnabled = isAppRouteEnabled('pedigree');
const showPedigreeCompleteness = pedigreeRouteEnabled && settings.showShowBreederTerms !== false;
const pedigreeCompletenessCache = useMemo(
() => new Map<string, number>(),
[herdById, speciesProfile]
);
const pedigreeKnown3GenById = useMemo(() => {
if (!showPedigreeCompleteness) return undefined;
const map = new Map<string, number>();
for (const animal of visibleAnimals) {
let known = pedigreeCompletenessCache.get(animal.id);
if (known === undefined) {
known = countThreeGenKnownSlots(animal, herdById, speciesProfile).known;
pedigreeCompletenessCache.set(animal.id, known);
}
map.set(animal.id, known);
}
return map;
}, [showPedigreeCompleteness, visibleAnimals, herdById, speciesProfile, pedigreeCompletenessCache]);
const startEditCareLog = (log: CareLog) => {
setEditingCareLogId(log.id);
editingCareLogBaseRevRef.current = typeof log._rev === 'number' ? log._rev : null;
setLogType(log.type);
setLogDateIso(log.dateIso);
setLogTitle(log.title || '');
setLogWeightUnit(null);
setLogWeightInput(
log.weightGrams > 0 ? formatWeightInputValue(log.weightGrams, effectiveWeightUnit) : ''
);
setLogNotes(log.notes || '');
setLogMedicationName(log.medicationName || '');
setLogDosage(log.dosage || '');
setLogAdministrationRoute(log.administrationRoute || '');
setLogWithdrawalDays((log.withdrawalDays ?? 0) > 0 ? String(log.withdrawalDays) : '');
setLogBodyConditionScore((log.bodyConditionScore ?? 0) > 0 ? String(log.bodyConditionScore) : '');
setLogFamachaScore((log.famachaScore ?? 0) > 0 ? String(log.famachaScore) : '');
setLogFecalEggCount((log.fecalEggCount ?? 0) > 0 ? String(log.fecalEggCount) : '');
setLogUltrasoundResult(log.ultrasoundResult || '');
setLogUltrasoundFetalCount(
(log.ultrasoundFetalCount ?? 0) > 0 ? String(log.ultrasoundFetalCount) : ''
);
setShowLogForm(true);
};
const submitCareLog = async (e: React.FormEvent) => {
e.preventDefault();
if (!activeAnimal) return;
await careLogSubmitLock.runLocked(async () => {
const effectiveDate = logDateIso || todayDateIso();
const withdrawalDays =
logType === 'Health / Vet' ? safeNonNegNumber(logWithdrawalDays, true, 3650) : 0;
const withdrawalClearDateIso =
withdrawalDays > 0 ? addDaysIso(effectiveDate, withdrawalDays) : '';
const isHealthScore = logType === 'Health Score / BCS';
const isScan = logType === 'Ultrasound' || logType === 'Palpation';
const parsedWeight = parseWeightInputToGrams(logWeightInput, logWeightUnit);
const previousLog = editingCareLogId
? careLogs.find((log) => log.id === editingCareLogId)
: undefined;
const draft = {
species: speciesProfile.name,
animalId: activeAnimal.id,
dateIso: effectiveDate,
type: logType,
title: logTitle.trim() || logType,
weightGrams: Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0,
showLegEarned: previousLog?.showLegEarned ?? false,
medicationName: logType === 'Health / Vet' ? logMedicationName.trim() : '',
dosage: logType === 'Health / Vet' ? logDosage.trim() : '',
administrationRoute: logType === 'Health / Vet' ? logAdministrationRoute.trim() : '',
withdrawalDays,
withdrawalClearDateIso,
bodyConditionScore: isHealthScore ? safeNonNegNumber(logBodyConditionScore, false, 20) : 0,
bodyConditionScale: isHealthScore ? NEW_BODY_CONDITION_SCALE : undefined,
famachaScore: isHealthScore ? safeNonNegNumber(logFamachaScore, true, 5) : 0,
fecalEggCount: isHealthScore ? safeNonNegNumber(logFecalEggCount, true, 1_000_000) : 0,
ultrasoundResult: isScan ? logUltrasoundResult : '',
ultrasoundFetalCount: isScan ? safeNonNegNumber(logUltrasoundFetalCount, true, 100) : 0,
notes: logNotes.trim(),
};
const saved = editingCareLogId
? await store.updateCareLog(
{ ...draft, id: editingCareLogId },
editingCareLogBaseRevRef.current ?? undefined
)
: await store.addCareLog({ ...draft, id: newCareLogId });
if (saved !== false) {
resetLogFields();
setShowLogForm(false);
}
});
};
const recordHerdShowLeg = async (): Promise<ShowLegRecordResult> => {
if (!activeAnimal) {
return {ok: false,reason: 'No animal is open. The leg was not added.'};
}
if (!activeAnimal.breed.trim()) {
return {
ok: false,
reason: `${activeAnimal.name} has no breed recorded, so the leg was not added.`,
};
}
const dateIso = todayDateIso();
const saved = await store.addCareLog({
species: speciesProfile.name,
animalId: activeAnimal.id,
dateIso,
type: 'Show / Leg',
title: `Show leg — ${activeAnimal.name}`,
weightGrams: 0,
showLegEarned: true,
notes: '',
});
if (!saved) {
return {ok: false,reason: 'Storage refused the save. The leg was not added.'};
}
const pendingLog: CareLog = {
id: 'pending-show-leg',
species: speciesProfile.name,
animalId: activeAnimal.id,
dateIso,
type: 'Show / Leg',
title: `Show leg — ${activeAnimal.name}`,
weightGrams: 0,
showLegEarned: true,
notes: '',
createdAt: '',
updatedAt: '',
};
const legCount = computeAnimalShowSummary(activeAnimal, shows, [
...activeAnimalLogs,
pendingLog,
]).effectiveLegs;
return {ok: true,legCount};
};
const openFormalPedigreePreview = (subject: Animal) => {
const initialIncludePhoto = Boolean(settings.includePhotoOnPedigree);
setPedigreeIncludePhotoOverride(initialIncludePhoto);
const effectiveContactLine =
pedigreePrintOptions.breederContactLine || buildDefaultBreederContactLine(settings);
if (effectiveContactLine && !pedigreePrintOptions.breederContactLine) {
setPedigreePrintOptions((prev) => ({
...prev,
breederContactLine: effectiveContactLine,
}));
}
const primaryPhotoRecord = initialIncludePhoto
? primaryPhotoByAnimalId.get(subject.id)
: undefined;
const primaryPhoto = primaryPhotoRecord
? primaryPhotoRecord.dataUrl ||
(hydratedPedigreePhoto?.photoId === primaryPhotoRecord.id
? hydratedPedigreePhoto.dataUrl
: primaryPhotoRecord.thumbnailDataUrl)
: undefined;
setBatchPrintSubjects(null);
setBatchHydratedPhotos({});
setPedigreeDocMode('formal_certificate');
setPreviewDoc({
title: `Formal Pedigree (.HTM / PDF) — ${subject.name}`,
filename: `pedigree-${subject.tattoo || subject.id}.htm`,
isPedigree: true,
pedigreeSubject: subject,
html: generateFormalPedigreeHtml(
subject,
allAnimals,
speciesProfiles,
settings,
settings.defaultGenerations,
primaryPhoto,
{
...pedigreePrintOptions,
breederContactLine: effectiveContactLine,
shows,
careLogs,
woolHarvests: woolModuleVisible ? woolHarvests : [],
woolModuleVisible,
ancestorPhotosByAnimalId:
pedigreePrintOptions.layoutPreset === 'family_portrait'
? familyPortraitPhotosByAnimalId
: undefined,
}
),
});
};
const openBirthCertificatePreview = (subject: Animal) => {
setBatchPrintSubjects(null);
setBatchHydratedPhotos({});
setBirthCertOptions((prev) => ({
...prev,
companionFamilyName: subject.buyerName || prev.companionFamilyName || '',
}));
const primaryRec = primaryPhotoByAnimalId.get(subject.id);
const photoUrl =
primaryRec && birthCertOptions.includePrimaryPhoto
? primaryRec.dataUrl || primaryRec.thumbnailDataUrl
: undefined;
setPreviewDoc({
title: `Pet Birth Certificate — ${subject.name}`,
filename: buildPetBirthCertificateFileName(subject),
birthCertSubject: subject,
html: generatePetBirthCertificateHtml(subject, allAnimals, speciesProfiles, settings, {
primaryPhotoDataUrl: photoUrl,
companionFamilyName: subject.buyerName || birthCertOptions.companionFamilyName,
keepsakeMessage: birthCertOptions.keepsakeMessage,
}),
});
};
const openBatchPrintPreview = () => {
const resolved = resolveBatchPrintAnimals(
visibleCheckedIds,
filteredAnimals,
animals,
speciesProfile.name
);
if (resolved.length === 0) return;
setPreviewDoc(null);
setHydratedPedigreePhoto(null);
setBatchHydratedPhotos({});
setBatchPrintSubjects(resolved);
};
/** The tick sheet rides the herd's own selection and the shared print preview: no picker, no state. */
const openStockSheetPreview = () => {
const resolved = resolveBatchPrintAnimals(
visibleCheckedIds,
filteredAnimals,
animals,
speciesProfile.name
);
if (resolved.length === 0) return;
const sheet = buildStockSheetPrintHtml({
animals: resolved,
speciesName: speciesProfile.name,
workspaceName: settings.workspaceName,
naming: settings.calendarImport?.identifierField,
});
setBatchPrintSubjects(null);
setPreviewDoc({ title: sheet.title, filename: sheet.filename, html: sheet.html });
};
/** Sale-ready showcase sheet: an offline .html page for 2 to 8 ticked animals. */
const openSaleSheetPreview = () => {
if (visibleCheckedIds.length < 2 || visibleCheckedIds.length > 8) return;
setSaleSheetOpen(true);
};
const appBaseUrl =
typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
return {breedFilter,setBreedFilter,sexFilter,setSexFilter,ageFilter,setAgeFilter,breedMenuOpen,setBreedMenuOpen,breedMenuRef,breedMenuButtonRef,editingAnimal,setEditingAnimal,showAnimalModal,setShowAnimalModal,pendingAnimalDraft,showSampleBeforeAdd,setShowSampleBeforeAdd,beginAddAnimal,openPendingAnimalDraft,finishSampleAsk,showColdStoreModal,setShowColdStoreModal,showSpeciesSettings,setShowSpeciesSettings,pedigreeDocMode,setPedigreeDocMode,pedigreePrintOptions,setPedigreePrintOptions,previewDoc,setPreviewDoc,showcaseOptions,setShowcaseOptions,showcaseHydratedPhotos,birthCertOptions,setBirthCertOptions,familyPortraitPhotosByAnimalId,setFamilyPortraitPhotosByAnimalId,includeThermalCageCardQr,setIncludeThermalCageCardQr,pedigreeIncludePhotoOverride,setPedigreeIncludePhotoOverride,hydratedPedigreePhoto,setHydratedPedigreePhoto,batchPrintSubjects,setBatchPrintSubjects,batchPrintOptions,setBatchPrintOptions,batchHydratedPhotos,setBatchHydratedPhotos,batchPhotoHydrating,setBatchPhotoHydrating,showLogForm,setShowLogForm,editingCareLogId,logType,setLogType,logTitle,setLogTitle,logDateIso,setLogDateIso,logWeightInput,setLogWeightInput,logWeightUnit,setLogWeightUnit,logNotes,setLogNotes,logMedicationName,setLogMedicationName,logDosage,setLogDosage,logAdministrationRoute,setLogAdministrationRoute,logWithdrawalDays,setLogWithdrawalDays,logBodyConditionScore,setLogBodyConditionScore,logFamachaScore,setLogFamachaScore,logFecalEggCount,setLogFecalEggCount,logUltrasoundResult,setLogUltrasoundResult,logUltrasoundFetalCount,setLogUltrasoundFetalCount,resetLogFields,withdrawalByAnimalId,hiddenFromActiveLabel,speciesGeneticsSpec,carrierSuggestions,filteredAnimals,breedScopedAnimals,herdBreeds,noBreedCount,breedGroupCount,breedChoiceLabel,ageCountByGroup,activeCount,cullCount,archivedOptionCount,maleCount,femaleCount,forSaleCount,sampleCount,withdrawalCount,needsAttentionCount,needsFixCount,conflictsCount,missingPhotoCount,pendingPedigreeCount,activeAnimal,activeAnimalLogs,activeAnimalWithdrawal,activeAnimalShowSummary,activeAnimalWoolHarvests,eLegLightbox,setELegLightbox,closeELegLightbox,eLegLightboxRef,editingAnimalCareLogs,visibleCareLogCount,setVisibleCareLogCount,careLogSubmitLock,inlineAnimalLock,weightPoints,offspring,alleleInference,activeAlleleProvenance,activeCarriers,herdVirtual,visibleAnimals,carrierAnalysisById,activeLineageAnalysis,visibleCoiByAnimalId,checkedIdSet,visibleCheckedIds,allShownChecked,toggleChecked,toggleSelectAllShown,onSaveAnimal,onDeleteAnimal,onDeleteAnimalsBatch,onMigrateAnimalsSpecies,onToggleIncludePhotoOnPedigree,onDeleteCareLog,onIgnoreConflicts,onRestoreConflictAlert,onUpdateSettings,allAnimals,effectiveWeightUnit,breedings,setMigrationModalState,settings,speciesProfile,herdById,conflictsByAnimalId,photosByAnimalId,primaryPhotoByAnimalId,speciesProfiles,store,query,setQuery,statusFilter,setStatusFilter,filterKey,setFilterKey,speciesSampleRecordCount,sortBy,setSortBy,herdViewMode,animals,carrierFilterMode,setCarrierFilterMode,carrierTraitQuery,setCarrierTraitQuery,confirmBatchDelete,setConfirmBatchDelete,isSampleAnimal,cages,shows,careLogs,woolHarvests,isConstrainedDevice,migrationModalState,setCheckedIds,snapshot,saleSheetOpen,setSaleSheetOpen,hasActiveHerdFilters,resetHerdFilters,onOpenPedigreeForAnimal,onStartBreedingForAnimal,onOpenBench,onOpenELegs,onOpenHealthReference,onOpenImportExportHub,herdViewsScope,missingPhotoOnly,setMissingPhotoOnly,pendingPedigreeOnly,setPendingPedigreeOnly,savedPresets,activePresetId,savedViewWarning,saveCurrentAsPreset,applyPreset,deletePreset,comparePair,setComparePair,compareTriggerRef,qrScannerOpen,setQrScannerOpen,qrTriggerRef,qrCodesEnabled,weightMeta,idLabels,identifierSearchTerm,filteredIds,pedigreeKnown3GenById,startEditCareLog,submitCareLog,recordHerdShowLeg,openFormalPedigreePreview,openBirthCertificatePreview,openBatchPrintPreview,openStockSheetPreview,openSaleSheetPreview,appBaseUrl};
}

export type HerdScreenViewState = ReturnType<typeof useHerdScreenView>;
