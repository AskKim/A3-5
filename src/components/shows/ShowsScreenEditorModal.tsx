/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The show editor modal (fields, results, withdrawal warning, footer).
 * PART 2 — FOR AI / DEVELOPERS: Extracted from `ShowsScreenModals.tsx` so each part stays small.
 */
import React from 'react';
import { DialogScrollBody, DialogShell } from '../DialogShell';
import { SpeciesShowEditorHeader } from '../speciesDashboard/SpeciesShowEditorHeader';
import { SpeciesShowWithdrawalWarning } from '../speciesDashboard/SpeciesShowWithdrawalWarning';
import { SpeciesShowResultsEditor } from '../speciesDashboard/SpeciesShowResultsEditor';
import { SpeciesShowFieldsGrid } from '../speciesDashboard/SpeciesShowFieldsGrid';
import { SpeciesShowFooter } from '../speciesDashboard/SpeciesShowFooter';
import type { ShowsScreenState } from './showsScreenState';

export function ShowsScreenEditorModal({ state }: { state: ShowsScreenState }) {
  const {
    baseId,
    showEditorOpen,
    showEditorDialogRef,
    closeShowEditor,
    showSubmitLock,
    editingShowId,
    showName,
    showLocation,
    showSanction,
    showDateIso,
    showDeadlineIso,
    showNotes,
    showAnimalIds,
    showResultsByAnimalId,
    showIncludeArchivedEntries,
    showPhotoBusyAnimalId,
    showPhotoError,
    showFormError,
    showDateError,
    showDateWithdrawalByAnimalId,
    pendingShowWithdrawalWarning,
    setShowName,
    setShowLocation,
    setShowSanction,
    setShowDateIso,
    setShowDeadlineIso,
    setShowNotes,
    setShowAnimalIds,
    setShowResultsByAnimalId,
    setShowIncludeArchivedEntries,
    setShowPhotoError,
    setShowDateError,
    setPendingShowWithdrawalWarning,
    submitShow,
    executeSaveShow,
    openShowDocumentPreview,
    updateAnimalShowResult,
    toggleAnimalShowAward,
    handleUploadELegFiles,
    activeAnimals,
    animals,
    speciesProfile,
    settings,
    herdById,
    legCountByAnimalId,
  } = state;

  if (!showEditorOpen) return null;

  return (
    <DialogShell
      dialogRef={showEditorDialogRef}
      ariaLabel={editingShowId ? 'Edit Show & Results' : 'Add Show & Results'}
      onBackdropDismiss={() => {
        if (!showSubmitLock.isSubmitting) closeShowEditor();
      }}
      className="aad-ov fixed inset-0 z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center kb-overlay overflow-y-auto scrollbar-themed"
    >
      <form
        onSubmit={submitShow}
        aria-describedby={showFormError ? `${baseId}-show-form-error` : undefined}
        className="aad-p aad-f bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-3xl kb-sheet-92 flex flex-col overflow-hidden shadow-xl"
      >
        <SpeciesShowEditorHeader
          editingShowId={editingShowId}
          speciesName={speciesProfile.name}
          isSubmitting={showSubmitLock.isSubmitting}
          onClose={closeShowEditor}
        />

        <DialogScrollBody className="aad-b p-5 text-base" contentClassName="space-y-4">
            {showFormError && (
              <p
                id={`${baseId}-show-form-error`}
                role="alert"
                className="text-base font-semibold text-[var(--workspace-danger)]"
              >
                {showFormError}
              </p>
            )}
            <SpeciesShowFieldsGrid
              baseId={baseId}
              showName={showName}
              showLocation={showLocation}
              setShowName={setShowName}
              setShowLocation={setShowLocation}
              showSanction={showSanction}
              setShowSanction={setShowSanction}
              showDateIso={showDateIso}
              setShowDateIso={(value) => {
                setShowDateIso(value);
                setShowDateError(null);
              }}
              showDateError={showDateError}
              showFormError={showFormError}
              showDeadlineIso={showDeadlineIso}
              setShowDeadlineIso={setShowDeadlineIso}
              showNotes={showNotes}
              setShowNotes={setShowNotes}
              showPhotoError={showPhotoError}
              showIncludeArchivedEntries={showIncludeArchivedEntries}
              setShowIncludeArchivedEntries={setShowIncludeArchivedEntries}
              showAnimalIds={showAnimalIds}
              setShowAnimalIds={setShowAnimalIds}
              showDateWithdrawalByAnimalId={showDateWithdrawalByAnimalId}
              setPendingShowWithdrawalWarning={setPendingShowWithdrawalWarning}
              animals={animals}
              activeAnimals={activeAnimals}
              speciesProfile={speciesProfile}
            />

            <SpeciesShowResultsEditor
              baseId={baseId}
              showName={showName}
              showPhotoBusyAnimalId={showPhotoBusyAnimalId}
              showAnimalIds={showAnimalIds}
              legCountByAnimalId={legCountByAnimalId}
              setShowAnimalIds={setShowAnimalIds}
              showResultsByAnimalId={showResultsByAnimalId}
              herdById={herdById}
              showDateWithdrawalByAnimalId={showDateWithdrawalByAnimalId}
              updateAnimalShowResult={updateAnimalShowResult}
              toggleAnimalShowAward={toggleAnimalShowAward}
              handleUploadELegFiles={handleUploadELegFiles}
              onOpenELegLightbox={state.setELegLightbox}
            />

            <SpeciesShowWithdrawalWarning
              warning={pendingShowWithdrawalWarning}
              isSubmitting={showSubmitLock.isSubmitting}
              onAdjustSelection={() => setPendingShowWithdrawalWarning(null)}
              onSaveAnyway={() => void executeSaveShow()}
            />
          </DialogScrollBody>

        <SpeciesShowFooter
          showAnimalIds={showAnimalIds}
          showSubmitLock={showSubmitLock}
          showPhotoBusyAnimalId={showPhotoBusyAnimalId}
          editingShowId={editingShowId}
          closeShowEditor={closeShowEditor}
          openShowDocumentPreview={openShowDocumentPreview}
          speciesProfile={speciesProfile}
          showName={showName}
          showLocation={showLocation}
          showSanction={showSanction}
          showDateIso={showDateIso}
          showDeadlineIso={showDeadlineIso}
          showNotes={showNotes}
          today={state.today}
          showResultsByAnimalId={showResultsByAnimalId}
        />
      </form>
    </DialogShell>
  );
}
