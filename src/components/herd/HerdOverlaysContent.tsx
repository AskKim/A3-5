/**
 * PART 1 — FOR HUMANS: Herd page overlays: sample-data question, animal editor, cold store, print preview, species
 * PART 2 — FOR AI / DEVELOPERS: Herd page overlays: sample-data question, animal editor, cold store, print preview, species
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Herd page overlays: sample-data question, animal editor, cold store, print preview, species
 * settings and migration, batch print preview and the E-Leg certificate lightbox.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { cleanWorkspacePersonName } from '../../domain/models';
import { useTodayDateIso } from '../../hooks/useTodayDateIso';
import { HerdBatchPrintPreview } from './HerdBatchPrintPreview';
import { HerdLegLightbox } from './HerdLegLightbox';
import { HerdModalSuspenseBoundary } from './HerdModalSuspenseBoundary';
import { HerdPrintPreviewOverlay } from './HerdPrintPreviewOverlay';
import type { HerdOverlaysDeps } from './HerdOverlaysTypes';
import { useEffect, useRef } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';

const AnimalEditorModal = lazyNamedRoute<ComponentProps<typeof import('../AnimalEditorModal')['AnimalEditorModal']>>(() => import('../AnimalEditorModal'), 'AnimalEditorModal', 'Animal Editor');
const ColdStoreModal = lazyNamedRoute<ComponentProps<typeof import('../ColdStoreModal')['ColdStoreModal']>>(() => import('../ColdStoreModal'), 'ColdStoreModal', 'Offloaded animals');
const SpeciesMigrationModal = lazyNamedRoute<ComponentProps<typeof import('../SpeciesMigrationModal')['SpeciesMigrationModal']>>(() => import('../SpeciesMigrationModal'), 'SpeciesMigrationModal', 'Species Migration');
const SpeciesEditorModal = lazyNamedRoute<ComponentProps<typeof import('../SpeciesEditorModal')['SpeciesEditorModal']>>(() => import('../SpeciesEditorModal'), 'SpeciesEditorModal', 'Species Settings');

export type { PreviewDocument, HerdOverlaysDeps, HerdOverlaysProps } from './HerdOverlaysTypes';

export function HerdOverlaysContent({ deps }: { deps: HerdOverlaysDeps }) {
  useTodayDateIso();
  const {
    settings,
    speciesProfiles,
    speciesProfile,
    store,
    setShowAnimalModal,
    speciesSampleRecordCount,
    onUpdateSettings,
    allAnimals,
    appBaseUrl,
    setShowSpeciesSettings,
    migrationModalState,
    batchPrintSubjects,
    snapshot,
    setMigrationModalState,
    primaryPhotoByAnimalId,
  } = deps;
  const { setShowColdStoreModal, onOpenImportExportHub, showSampleBeforeAdd, showColdStoreModal, finishSampleAsk, animals, eLegLightbox } = deps;
  // The sample question is a real dialog, so it takes the same trap, `inert` background, scroll lock
  // and focus restore as the Add Rabbit editor behind it. Escape closes the question and returns
  // focus to Add Rabbit, leaving the sample records in place. The hook returns early while closed.
  // Safe first focus: a stray Enter must keep both, never remove the sample herd.
  const keepBothRef = useRef<HTMLButtonElement | null>(null);
  const sampleBeforeAddDialogRef = useAccessibleDialog({
    isOpen: showSampleBeforeAdd,
    onClose: deps.onDismissSampleBeforeAdd,
    initialFocusRef: keepBothRef,
  });
  const pendingRecoveryPopRef = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      if (pendingRecoveryPopRef.current && typeof window !== 'undefined') {
        window.removeEventListener('popstate', pendingRecoveryPopRef.current);
      }
    },
    []
  );
  // When the animal editor's opener is gone (deleted row or a row that left the filter), the dialog
  // hook has nothing connected to restore, so land on the herd list heading instead of <body>.
  const closeAnimalEditor = (savedAnimalId?: string) => {
    setShowAnimalModal(false);
    if (savedAnimalId) {
      // After a save, land on the saved animal's row in the herd list. Wait two frames so the
      // dialog's own focus restore runs first and the new row is on screen. If a filter hides
      // that row, fall back to the herd list heading instead of <body>.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const row = Array.from(
            document.querySelectorAll<HTMLElement>('[data-animal-open-id]')
          ).find((el) => el.dataset.animalOpenId === savedAnimalId);
          if (row) {
            row.focus();
            return;
          }
          document.getElementById('hl')?.focus();
        });
      });
      return;
    }
    queueMicrotask(() => {
      document.getElementById('hl')?.focus();
    });
  };
  const openRecoveryBackups = () => {
    if (!onOpenImportExportHub) return;
    const openHub = () => onOpenImportExportHub('backup');
    const historyState =
      typeof window !== 'undefined'
        ? (window.history.state as { pedigreeModal?: boolean } | null)
        : null;
    if (historyState?.pedigreeModal) {
      // Wait for the editor's modal history entry to pop before pushing the Recovery entry.
      if (pendingRecoveryPopRef.current) return;
      const finishAfterModalBack = () => {
        pendingRecoveryPopRef.current = null;
        openHub();
      };
      pendingRecoveryPopRef.current = finishAfterModalBack;
      window.addEventListener('popstate', finishAfterModalBack, { once: true });
      setShowAnimalModal(false);
      return;
    }
    setShowAnimalModal(false);
    openHub();
  };
  const closeSpeciesSettings = () => setShowSpeciesSettings(false);
  const closeColdStore = () => setShowColdStoreModal(false);
  const closeMigration = () => setMigrationModalState(null);
  const sampleRecordCountLabel = speciesSampleRecordCount.toLocaleString();
  const sampleRecordNoun = speciesSampleRecordCount === 1 ? 'record' : 'records';
  const sampleSpeciesName = speciesProfile.name.toLowerCase();
  return (
    <>
{showSampleBeforeAdd && (
  <div className="fixed inset-0 kb-overlay z-(--z-modal) flex items-center justify-center bg-black/50">
    <DialogShell
      dialogRef={sampleBeforeAddDialogRef}
      ariaLabelledBy="sample-before-add-title"
      className="w-full max-w-md rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-5 space-y-3"
    >
      <h2 id="sample-before-add-title" className="font-display text-lg font-semibold">
        Sample {sampleSpeciesName} data is still here
      </h2>
      <p className="text-xs text-[var(--workspace-muted)]">
        This species holds {sampleRecordCountLabel} sample{' '}
        {sampleRecordNoun}. Remove them before you add your
        own {sampleSpeciesName}, or keep both? Only records that came with the
        sample herd are removed — your own are never touched.
      </p>
      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={() => void finishSampleAsk(true)}
          className="min-h-[44px] rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
        >
          Remove {sampleRecordCountLabel} sample{' '}
          {sampleRecordNoun}, then add
        </button>
        <button
          ref={keepBothRef}
          type="button"
          onClick={() => void finishSampleAsk(false)}
          className="min-h-[44px] rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
        >
          Keep both
        </button>
      </div>
    </DialogShell>
  </div>
)}

{deps.showAnimalModal && (
  <HerdModalSuspenseBoundary
    routeKey="herd-animal-editor"
    label="Animal Editor"
    onClose={closeAnimalEditor}
  >
    <AnimalEditorModal
      initialAnimal={deps.editingAnimal}
      workspaceRestoreAtIso={settings.lastRestoreMeta?.restoredAtIso}
      speciesProfile={speciesProfile}
      speciesAnimals={animals}
      speciesCages={deps.cages}
      animalCareLogs={deps.editingAnimalCareLogs}
      animalShows={deps.shows}
      preferredUnit={deps.effectiveWeightUnit}
      currencyCode={settings.currencyCode}
      optimizationPresetId={settings.imageOptimizationPreset}
      defaultBreederName={settings.breederName}
      defaultOwnerName={cleanWorkspacePersonName(settings.workspaceName)}
      opfsSupported={Boolean(store.opfsSupported)}
      autoOffloadRetiredToOpfs={Boolean(settings.autoOffloadRetiredToOpfs)}
      onSave={deps.onSaveAnimal}
      onOffloadRetiredAnimal={
        store.offloadAnimalsToColdStore
          ? async (animalId) => {
              await store.offloadAnimalsToColdStore([animalId]);
            }
          : undefined
      }
      onSetAutoOffloadRetired={
        onUpdateSettings
          ? (enabled) => onUpdateSettings({ autoOffloadRetiredToOpfs: enabled }, { silent: true })
          : undefined
      }
      onDelete={deps.onDeleteAnimal}
      deleteSnapshot={() => snapshot}
      quickAddSnapshot={snapshot}
      onQuickAddRefresh={() => store.resetDatabaseConnection()}
      onArchive={async (animal) => {
        closeAnimalEditor();
        await store.archiveAnimals([animal.id], true);
      }}
      onRememberWeightUnit={
        store.saveSpeciesProfile
          ? async (unit) => {
              const saveSpeciesProfile = store.saveSpeciesProfile;
              if (saveSpeciesProfile) {
                await saveSpeciesProfile({ ...speciesProfile, preferredUnit: unit });
              }
            }
          : undefined
      }
      onOpenSpeciesSettings={() => {
        setShowAnimalModal(false);
        setShowSpeciesSettings(true);
      }}
      onOpenRecoveryBackups={onOpenImportExportHub ? openRecoveryBackups : undefined}
      onOpenExistingAnimal={(animalId) => {
        setShowAnimalModal(false);
        store.setSelectedAnimalId(animalId);
      }}
      onClose={closeAnimalEditor}
    />
  </HerdModalSuspenseBoundary>
)}

{deps.showSpeciesSettings && (
  <HerdModalSuspenseBoundary
    routeKey="herd-species-settings"
    label="Species Settings"
    onClose={closeSpeciesSettings}
  >
    <SpeciesEditorModal
      initialProfile={speciesProfile}
      existingNames={speciesProfiles.map((profile) => profile.name)}
      recordCount={animals.length}
      speciesAnimals={animals}
      onSave={store.saveSpeciesProfile}
      onClose={closeSpeciesSettings}
    />
  </HerdModalSuspenseBoundary>
)}

{showColdStoreModal && (
  <HerdModalSuspenseBoundary
    routeKey="herd-archived-herds"
    label="Offloaded animals"
    onClose={closeColdStore}
  >
    <ColdStoreModal
      isOpen={showColdStoreModal}
      opfsSupported={Boolean(store.opfsSupported)}
      coldBundles={store.coldStoreBundles ?? []}
      autoOffloadEnabled={Boolean(settings.autoOffloadRetiredToOpfs)}
      onToggleAutoOffload={(enabled) =>
        onUpdateSettings?.({ autoOffloadRetiredToOpfs: enabled }, { silent: true })
      }
      onRestoreArchive={async (coldKey, opts) => {
        if (store.restoreColdStoreBundle) {
          await store.restoreColdStoreBundle(coldKey, opts);
        }
      }}
      onDownloadArchive={async (coldKey) => {
        if (store.downloadColdStoreBundle) {
          await store.downloadColdStoreBundle(coldKey);
        }
      }}
      onDeleteArchive={async (coldKey) => {
        if (store.deleteColdStoreBundle) {
          await store.deleteColdStoreBundle(coldKey);
        }
      }}
      onPeekArchive={async (coldKey) => {
        const { loadOpfsColdBundle } = await import('../../app/ports/opfsStorage');
        const loaded = await loadOpfsColdBundle(coldKey, settings);
        return loaded?.unpacked ?? null;
      }}
      onClose={closeColdStore}
    />
  </HerdModalSuspenseBoundary>
)}

{migrationModalState && (
  <HerdModalSuspenseBoundary
    routeKey="herd-species-migration"
    label="Species Migration"
    onClose={closeMigration}
  >
    <SpeciesMigrationModal
      snapshot={snapshot}
      sourceSpecies={speciesProfile.name}
      directAnimalIds={migrationModalState.animalIds}
      mode={migrationModalState.mode}
      onConfirmMigrate={async (ids, target, options) => {
        await deps.onMigrateAnimalsSpecies(ids, target, options);
        deps.setCheckedIds([]);
      }}
      onClose={closeMigration}
    />
  </HerdModalSuspenseBoundary>
)}

<HerdPrintPreviewOverlay deps={deps} />

{batchPrintSubjects && batchPrintSubjects.length > 0 && (
  <HerdBatchPrintPreview
    batchPrintSubjects={batchPrintSubjects}
    batchPrintOptions={deps.batchPrintOptions}
    setBatchPrintOptions={deps.setBatchPrintOptions}
    batchHydratedPhotos={deps.batchHydratedPhotos}
    batchPhotoHydrating={deps.batchPhotoHydrating}
    primaryPhotoByAnimalId={primaryPhotoByAnimalId}
    allAnimals={allAnimals}
    speciesProfiles={speciesProfiles}
    settings={settings}
    speciesProfile={speciesProfile}
    appBaseUrl={appBaseUrl}
    onClose={() => {
      deps.setBatchPrintSubjects(null);
      deps.setBatchHydratedPhotos({});
      deps.setBatchPhotoHydrating(false);
    }}
  />
)}

{eLegLightbox && (
  <HerdLegLightbox
    lightbox={eLegLightbox}
    onClose={deps.closeELegLightbox}
    dialogRef={deps.eLegLightboxRef}
  />
)}
    </>
  );
}
