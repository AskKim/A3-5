/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The selected animal's profile panel inside the herd screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Passes the profile state, handlers and wool panel from the herd screen view state to `AnimalProfileView`.
 */
import { AnimalProfileView } from '../AnimalProfileView';
import { WoolHarvestPanel } from './shared';

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdProfilePanel({ v }: { v: HerdScreenViewState }) {
const { setEditingAnimal, setShowAnimalModal, setShowColdStoreModal, setPreviewDoc, includeThermalCageCardQr, showLogForm, setShowLogForm, editingCareLogId, logType, setLogType, logTitle, setLogTitle, logDateIso, setLogDateIso, logWeightInput, setLogWeightInput, logWeightUnit, setLogWeightUnit, logNotes, setLogNotes, logMedicationName, setLogMedicationName, logDosage, setLogDosage, logAdministrationRoute, setLogAdministrationRoute, logWithdrawalDays, setLogWithdrawalDays, logBodyConditionScore, setLogBodyConditionScore, logFamachaScore, setLogFamachaScore, logFecalEggCount, setLogFecalEggCount, logUltrasoundResult, setLogUltrasoundResult, logUltrasoundFetalCount, setLogUltrasoundFetalCount, resetLogFields, speciesGeneticsSpec, activeAnimal, activeAnimalLogs, activeAnimalWithdrawal, activeAnimalShowSummary, activeAnimalWoolHarvests, setELegLightbox, visibleCareLogCount, setVisibleCareLogCount, careLogSubmitLock, inlineAnimalLock, weightPoints, offspring, alleleInference, activeAlleleProvenance, activeCarriers, activeLineageAnalysis, visibleCoiByAnimalId, onSaveAnimal, onToggleIncludePhotoOnPedigree, onDeleteCareLog, onIgnoreConflicts, onRestoreConflictAlert, allAnimals, effectiveWeightUnit, breedings, setMigrationModalState, settings, speciesProfile, herdById, conflictsByAnimalId, photosByAnimalId, primaryPhotoByAnimalId, speciesProfiles, store, onOpenPedigreeForAnimal, onStartBreedingForAnimal, onOpenHealthReference, weightMeta, idLabels, filteredIds, startEditCareLog, submitCareLog, recordHerdShowLeg, openFormalPedigreePreview, openBirthCertificatePreview, appBaseUrl } = v;
if (!activeAnimal) return null;
return (
<AnimalProfileView
deps={{
WoolHarvestPanel,
activeAlleleProvenance,
activeAnimal,
activeAnimalLogs,
activeAnimalShowSummary,
activeAnimalWithdrawal,
activeAnimalWoolHarvests,
activeCarriers,
activeLineageAnalysis,
allAnimals,
alleleInference,
appBaseUrl,
careLogSubmitLock,
effectiveWeightUnit,
idLabels,
includeThermalCageCardQr,
inlineAnimalLock,
logAdministrationRoute,
logBodyConditionScore,
logDateIso,
logDosage,
logFamachaScore,
logFecalEggCount,
logMedicationName,
logNotes,
editingCareLogId,
    onEditCareLog: startEditCareLog,
    onRecordShowLeg: recordHerdShowLeg,
logTitle,
logType,
logUltrasoundFetalCount,
logUltrasoundResult,
logWeightInput,
logWeightUnit,
logWithdrawalDays,
offspring,
onDeleteCareLog,
onIgnoreConflicts,
onOpenHealthReference,
onOpenPedigreeForAnimal,
onStartBreedingForAnimal,
onRestoreConflictAlert,
breedings,
onSaveAnimal,
onToggleIncludePhotoOnPedigree,
openBirthCertificatePreview,
openFormalPedigreePreview,
resetLogFields,
setELegLightbox,
setEditingAnimal,
setLogAdministrationRoute,
setLogBodyConditionScore,
setLogDateIso,
setLogDosage,
setLogFamachaScore,
setLogFecalEggCount,
setLogMedicationName,
setLogNotes,
setLogTitle,
setLogType,
setLogUltrasoundFetalCount,
setLogUltrasoundResult,
setLogWeightInput,
setLogWeightUnit,
setLogWithdrawalDays,
setMigrationModalState,
setPreviewDoc,
setShowAnimalModal,
setShowColdStoreModal,
setShowLogForm,
setVisibleCareLogCount,
settings,
showLogForm,
speciesGeneticsSpec,
speciesProfile,
herdById,
conflictsByAnimalId,
photosByAnimalId,
primaryPhotoByAnimalId,
speciesProfiles,
store,
submitCareLog,
visibleCareLogCount,
visibleCoiByAnimalId,
weightMeta,
weightPoints,
    orderedAnimalIds: filteredIds,
}}
/>
);
}
