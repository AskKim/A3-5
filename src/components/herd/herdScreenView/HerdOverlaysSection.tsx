/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's overlays: animal editor, cold store, print preview, sale sheet, compare and QR scanner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Passes the overlay state and handlers from the herd screen view state to `HerdOverlays`.
 */
import { todayDateIso } from '../../../domain/models';
import { HerdOverlays } from '../HerdOverlays';
import { buildBreederShowcaseFileName, buildShareablePedigreeCardFileName, generateBreederShowcaseHtml, generateFormalPedigreeHtml, generatePetBirthCertificateHtml, generateShareablePedigreeCardHtml, generateThermalCageCardHtml } from '../herdScreenViewPrintImports';
import { CompareTwoAnimalsModal, HerdSaleSheetModal, QrCardScannerModal } from './shared';

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdOverlaysSection({ v }: { v: HerdScreenViewState }) {
const { editingAnimal, showAnimalModal, setShowAnimalModal, showSampleBeforeAdd, setShowSampleBeforeAdd, finishSampleAsk, showColdStoreModal, setShowColdStoreModal, showSpeciesSettings, setShowSpeciesSettings, pedigreeDocMode, setPedigreeDocMode, pedigreePrintOptions, setPedigreePrintOptions, previewDoc, setPreviewDoc, showcaseOptions, setShowcaseOptions, showcaseHydratedPhotos, birthCertOptions, setBirthCertOptions, familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId, includeThermalCageCardQr, setIncludeThermalCageCardQr, pedigreeIncludePhotoOverride, setPedigreeIncludePhotoOverride, hydratedPedigreePhoto, setHydratedPedigreePhoto, batchPrintSubjects, setBatchPrintSubjects, batchPrintOptions, setBatchPrintOptions, batchHydratedPhotos, setBatchHydratedPhotos, batchPhotoHydrating, setBatchPhotoHydrating, eLegLightbox, closeELegLightbox, eLegLightboxRef, editingAnimalCareLogs, visibleCheckedIds, onSaveAnimal, onDeleteAnimal, onMigrateAnimalsSpecies, onUpdateSettings, allAnimals, effectiveWeightUnit, setMigrationModalState, settings, speciesProfile, herdById, photosByAnimalId, primaryPhotoByAnimalId, speciesProfiles, store, speciesSampleRecordCount, animals, cages, shows, careLogs, woolHarvests, isConstrainedDevice, migrationModalState, setCheckedIds, snapshot, saleSheetOpen, setSaleSheetOpen, onOpenImportExportHub, comparePair, setComparePair, compareTriggerRef, qrScannerOpen, setQrScannerOpen, qrTriggerRef, qrCodesEnabled, appBaseUrl } = v;
return (<>
<HerdOverlays
deps={{
      allAnimals,
      animals,
      cages,
      shows,
      careLogs,
      woolHarvests,
      speciesProfile,
      primaryPhotoByAnimalId,
      isConstrainedDevice,
      appBaseUrl,
      batchHydratedPhotos,
      batchPhotoHydrating,
      batchPrintOptions,
      batchPrintSubjects,
      birthCertOptions,
      buildBreederShowcaseFileName,
      buildShareablePedigreeCardFileName,
      closeELegLightbox,
      eLegLightbox,
      eLegLightboxRef,
      editingAnimal,
      editingAnimalCareLogs,
      effectiveWeightUnit,
      familyPortraitPhotosByAnimalId,
      finishSampleAsk,
      generateBreederShowcaseHtml,
      generateFormalPedigreeHtml,
      generatePetBirthCertificateHtml,
      generateShareablePedigreeCardHtml,
      generateThermalCageCardHtml,
      hydratedPedigreePhoto,
      includeThermalCageCardQr,
      migrationModalState,
      onDeleteAnimal,
      onDismissSampleBeforeAdd: () => setShowSampleBeforeAdd(false),
      onMigrateAnimalsSpecies,
      onOpenImportExportHub,
      onSaveAnimal,
      onUpdateSettings,
      pedigreeDocMode,
      pedigreeIncludePhotoOverride,
      pedigreePrintOptions,
      previewDoc,
      setBatchHydratedPhotos,
      setBatchPhotoHydrating,
      setBatchPrintOptions,
      setBatchPrintSubjects,
      setBirthCertOptions,
      setCheckedIds,
      setFamilyPortraitPhotosByAnimalId,
      setHydratedPedigreePhoto,
      setIncludeThermalCageCardQr,
      setMigrationModalState,
      setPedigreeDocMode,
      setPedigreeIncludePhotoOverride,
      setPedigreePrintOptions,
      setPreviewDoc,
      setShowAnimalModal,
      setShowColdStoreModal,
      setShowcaseOptions,
      settings,
      showAnimalModal,
      showColdStoreModal,
      showSampleBeforeAdd,
      showSpeciesSettings,
      setShowSpeciesSettings,
      showcaseHydratedPhotos,
      showcaseOptions,
      snapshot,
      speciesProfiles,
      speciesSampleRecordCount,
      store,
}}
/>

{comparePair && (
<CompareTwoAnimalsModal
    open
onClose={() => {
      setComparePair(null);
      queueMicrotask(() => compareTriggerRef.current?.focus());
}}
animalA={herdById.get(comparePair[0]) ?? null}
animalB={herdById.get(comparePair[1]) ?? null}
herdById={herdById}
photosByAnimalId={photosByAnimalId}
primaryPhotoByAnimalId={primaryPhotoByAnimalId}
effectiveWeightUnit={effectiveWeightUnit}
todayIso={todayDateIso()}
speciesProfile={speciesProfile}
/>
)}

{qrCodesEnabled && qrScannerOpen && (
<QrCardScannerModal
open={qrScannerOpen}
onClose={() => {
      setQrScannerOpen(false);
      queueMicrotask(() => qrTriggerRef.current?.focus());
}}
animals={animals}
cages={cages}
onSelectAnimal={(animalId) => store.setSelectedAnimalId(animalId)}
/>
)}

{saleSheetOpen && (
<HerdSaleSheetModal
snapshot={snapshot}
selectedIds={visibleCheckedIds}
onClose={() => setSaleSheetOpen(false)}
/>
)}
</>);
}
