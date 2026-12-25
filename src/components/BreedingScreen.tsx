/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding workspace: pick a sire and dam of the same species, see the possible coat colors, and log the pairing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Breeding Simulator, Coat Color Punnett Lab & Master Task List Logger (`Breeding`).
 *
 * Strictly filters Sire (`Male`) and Dam (`Female`) candidates to `activeData.speciesProfile.name`.
 * Logging a breeding automatically cascades downstream chores via the `Master Task List`.
 */

import { CalendarDays, TrendingUp } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { PrintPreviewModal } from './PrintPreviewModal';
import { buildBreedingCertificateFileName, generateBreedingCertificateHtml } from '../domain/alternativeCertificates';
import { BreedingCalendarModal } from './breeding/BreedingCalendarModal';
import { BreedingLabsPanels } from './breeding/BreedingLabsPanels';
import { BreedingLedgerSection } from './breeding/BreedingLedgerSection';
import { GeneticsBreakdownSection } from './breeding/GeneticsBreakdownSection';
import { LitterOutcomeModal } from './breeding/LitterOutcomeModal';
import { PairingLoggerSection } from './breeding/PairingLoggerSection';
import { SaveFailureNotice } from './SaveFailureNotice';
import { ModuleOwned } from './ModuleOwned';
import {
  getSandboxModuleOverrides,
  isModulePanelOn,
  subscribeSandboxModuleOverrides,
} from '../app/moduleHiderIds';
import { useBreedingBindings } from './breeding/useBreedingBindings';
import { KindlingCsvImportCard } from './breeding/KindlingCsvImportCard';
import type { BreedingScreenProps } from './breeding/useBreedingBindings';

export function BreedingScreen(props: BreedingScreenProps) {
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  // The logger gives up its right-hand columns only while the genetics card below is actually
  // mounted beside it, so the span reads the same switch `ModuleOwned` reads — and re-reads it when
  // a browser sandbox override flips the module.
  useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    getSandboxModuleOverrides,
    getSandboxModuleOverrides
  );
  const geneticsPanelOn = isModulePanelOn('genetics');
  const {
    activeData,
    addWeanedKitsToHerd,
    animals,
    archivedCount,
    autoCascade,
    baseId,
    bredDateIso,
    breedingCertPreview,
    breedingDraftRestored,
    breedingSubmitLock,
    breedingVirtual,
    breedings,
    canSubmitBreeding,
    cancelEditPairing,
    closeOutcomeModal,
    coiAnalysis,
    damId,
    damProvenance,
    editingPairing,
    editingRecord,
    effectiveWeightUnit,
    females,
    filteredBreedings,
    geneticsPreview,
    handleLoadPairingFromMatrix,
    handleLogSubmit,
    hasLitterTattooConflict,
    herdById,
    idLabels,
    includeArchivedParents,
    kindlingKitsResultByBreedingId,
    ledgerQuery,
    ledgerStatusFilter,
    litterTattooConflicts,
    loggerSectionRef,
    males,
    notes,
    onDeleteBreeding,
    onSaveImportedBreedings,
    onLogBreeding,
    onRecalculatePostBirthTasks,
    onUpdateOutcome,
    onUpdateSettings,
    openOutcomeModal,
    outBirthIso,
    outConflictError,
    outExistingLitterKitCount,
    outFostered,
    outKitCount,
    outKitInheritance,
    outLive,
    outMilestones,
    outNotes,
    outOffspringDrafts,
    outOverrideInput,
    outAddKitsToHerd,
    setAddKitsToHerd,
    outRegisterCount,
    outShiftPostBirthTasks,
    outStatus,
    outStillborn,
    outUltrasoundDateIso,
    outUltrasoundFetalCount,
    outUltrasoundProjectedDueIso,
    outUltrasoundResult,
    outWeaned,
    outWeanedDateIso,
    outcomeDialogRef,
    outcomeMissedCleanupCount,
    outcomeStalePostBirth,
    outcomeSubmitLock,
    pairingCarrierRisks,
    pendingDeleteBreedingId,
    previewTasks,
    quickDamName,
    quickSireName,
    recalcTasksLock,
    resolvedCurrency,
    resolvedSchedule,
    selectedDam,
    selectedSire,
    serviceFeeDirection,
    serviceFeeInput,
    setAutoCascade,
    setBredDateIso,
    setBreedingCertPreview,
    setDamId,
    setIncludeArchivedParents,
    setLedgerQuery,
    setLedgerStatusFilter,
    setNotes,
    setOutBirthIso,
    setOutConflictError,
    setOutFostered,
    setOutLive,
    setOutMilestones,
    setOutNotes,
    setOutOffspringDrafts,
    setOutOverrideInput,
    setOutShiftPostBirthTasks,
    setOutStatus,
    setOutStillborn,
    setOutUltrasoundDateIso,
    setOutUltrasoundFetalCount,
    setOutUltrasoundProjectedDueIso,
    setOutUltrasoundResult,
    setOutWeaned,
    setOutWeanedDateIso,
    setPendingDeleteBreedingId,
    setQuickAddDam,
    setQuickAddSire,
    setQuickDamName,
    setQuickSireName,
    setServiceFeeDirection,
    setServiceFeeInput,
    setSireId,
    setStatus,
    settings,
    shows,
    sireId,
    sireProvenance,
    speciesProfile,
    stalePostBirthByBreedingId,
    status,
    submitOutcome,
    syncOffspringDraftCount,
    tasks,
    usingQuickDam,
    usingQuickSire,
    weanedKitBusyId,
    weanedKitsResultByBreedingId,
    weightInputMeta,
    windowedBreedings,
    archivedSireSelection,
    archivedDamSelection,
  } = useBreedingBindings(props);

  // One certificate document for the preview and the `.PDF` download, so the button cannot print a
  // document the screen is not showing. The workspace name stays empty here: the domain resolver
  // falls back to the breeder name, then to the project name.
  const buildCertificateHtml = (preview: {
    breeding: Parameters<typeof generateBreedingCertificateHtml>[0];
    customNotes: string;
  }): string =>
    generateBreedingCertificateHtml(
      preview.breeding,
      herdById.get(preview.breeding.sireId),
      herdById.get(preview.breeding.damId),
      speciesProfile,
      settings ?? {
        id: 'default',
        workspaceName: '',
        breederName: '',
        preferredUnit: 'lbs_oz',
        defaultSpecies: speciesProfile.name,
        pinnedLandingSpecies: '',
        defaultGenerations: 5,
        themeMode: 'light',
        updatedAt: '',
      },
      { serviceNotes: preview.customNotes }
    );

  return (
    <div className="space-y-6">
      {onSaveImportedBreedings && (
        <KindlingCsvImportCard animals={animals} breedings={breedings} onSave={onSaveImportedBreedings} />
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <PairingLoggerSection
        animals={animals}
        archivedCount={archivedCount}
        archivedDamSelection={archivedDamSelection}
        archivedSireSelection={archivedSireSelection}
        autoCascade={autoCascade}
        baseId={baseId}
        bredDateIso={bredDateIso}
        breedingDraftRestored={breedingDraftRestored}
        breedingSubmitLock={breedingSubmitLock}
        canSubmitBreeding={canSubmitBreeding}
        cancelEditPairing={cancelEditPairing}
        damId={damId}
        editingPairing={editingPairing}
        females={females}
        geneticsPanelOn={geneticsPanelOn}
        handleLogSubmit={handleLogSubmit}
        includeArchivedParents={includeArchivedParents}
        loggerSectionRef={loggerSectionRef}
        males={males}
        notes={notes}
        previewTasks={previewTasks}
        quickDamName={quickDamName}
        quickSireName={quickSireName}
        resolvedCurrency={resolvedCurrency}
        resolvedSchedule={resolvedSchedule}
        serviceFeeDirection={serviceFeeDirection}
        serviceFeeInput={serviceFeeInput}
        setAutoCascade={setAutoCascade}
        setBredDateIso={setBredDateIso}
        setDamId={setDamId}
        setIncludeArchivedParents={setIncludeArchivedParents}
        setNotes={setNotes}
        setQuickAddDam={setQuickAddDam}
        setQuickAddSire={setQuickAddSire}
        setQuickDamName={setQuickDamName}
        setQuickSireName={setQuickSireName}
        setServiceFeeDirection={setServiceFeeDirection}
        setServiceFeeInput={setServiceFeeInput}
        setSireId={setSireId}
        setStatus={setStatus}
        sireId={sireId}
        speciesProfile={speciesProfile}
        status={status}
        tasks={tasks}
        usingQuickDam={usingQuickDam}
        usingQuickSire={usingQuickSire}
      />
      <ModuleOwned moduleId="genetics" label="Wright COI & Punnett Breakdown">
        <GeneticsBreakdownSection
          coiAnalysis={coiAnalysis}
          damProvenance={damProvenance}
          geneticsPreview={geneticsPreview}
          pairingCarrierRisks={pairingCarrierRisks}
          selectedDam={selectedDam}
          selectedSire={selectedSire}
          sireProvenance={sireProvenance}
          speciesProfile={speciesProfile}
          usingQuickDam={usingQuickDam}
          usingQuickSire={usingQuickSire}
        />
      </ModuleOwned>
      </div>
      <SaveFailureNotice scope="breeding" />
      <div className="flex flex-wrap items-center gap-2.5">
        {props.onOpenGrowthLab && (
          <ModuleOwned moduleId="growth" label="Growth & Survival Lab">
            <button
              type="button"
              onClick={props.onOpenGrowthLab}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] transition-colors"
            >
              <TrendingUp className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>Growth &amp; Survival Lab</span>
            </button>
          </ModuleOwned>
        )}
        <button
          type="button"
          onClick={() => setCalendarModalOpen(true)}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] transition-colors"
        >
          <CalendarDays className="w-4 h-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
          <span>Breeding Calendar</span>
        </button>
      </div>
      <BreedingLabsPanels
        activeData={activeData}
        animals={animals}
        breedings={breedings}
        effectiveWeightUnit={effectiveWeightUnit}
        females={females}
        handleLoadPairingFromMatrix={handleLoadPairingFromMatrix}
        herdById={herdById}
        males={males}
        selectedDam={selectedDam}
        selectedSire={selectedSire}
        speciesProfile={speciesProfile}
      />
      <BreedingCalendarModal
        isOpen={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        speciesProfile={speciesProfile}
        breedings={breedings}
        tasks={tasks}
        shows={shows}
        animals={animals}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
      />
      <BreedingLedgerSection
        addWeanedKitsToHerd={addWeanedKitsToHerd}
        animals={animals}
        bredDateIso={bredDateIso}
        breedingVirtual={breedingVirtual}
        breedings={breedings}
        filteredBreedings={filteredBreedings}
        kindlingKitsResultByBreedingId={kindlingKitsResultByBreedingId}
        ledgerQuery={ledgerQuery}
        ledgerStatusFilter={ledgerStatusFilter}
        notes={notes}
        onDeleteBreeding={onDeleteBreeding}
        onGoToHerd={props.onGoToHerd}
        onRecalculatePostBirthTasks={onRecalculatePostBirthTasks}
        openOutcomeModal={openOutcomeModal}
        pendingDeleteBreedingId={pendingDeleteBreedingId}
        recalcTasksLock={recalcTasksLock}
        resolvedCurrency={resolvedCurrency}
        serviceFeeDirection={serviceFeeDirection}
        setBreedingCertPreview={setBreedingCertPreview}
        setLedgerQuery={setLedgerQuery}
        setLedgerStatusFilter={setLedgerStatusFilter}
        setPendingDeleteBreedingId={setPendingDeleteBreedingId}
        speciesProfile={speciesProfile}
        stalePostBirthByBreedingId={stalePostBirthByBreedingId}
        status={status}
        weanedKitBusyId={weanedKitBusyId}
        weanedKitsResultByBreedingId={weanedKitsResultByBreedingId}
        windowedBreedings={windowedBreedings}
      />
      <LitterOutcomeModal
        animals={animals}
        baseId={baseId}
        closeOutcomeModal={closeOutcomeModal}
        editingRecord={editingRecord}
        effectiveWeightUnit={effectiveWeightUnit}
        hasLitterTattooConflict={hasLitterTattooConflict}
        idLabels={idLabels}
        litterTattooConflicts={litterTattooConflicts}
        notes={notes}
        onGoToHerd={props.onGoToHerd}
        outBirthIso={outBirthIso}
        outConflictError={outConflictError}
        outExistingLitterKitCount={outExistingLitterKitCount}
        outFostered={outFostered}
        outKitCount={outKitCount}
        outKitInheritance={outKitInheritance}
        outLive={outLive}
        outMilestones={outMilestones}
        outNotes={outNotes}
        outOffspringDrafts={outOffspringDrafts}
        outOverrideInput={outOverrideInput}
        outAddKitsToHerd={outAddKitsToHerd}
        setAddKitsToHerd={setAddKitsToHerd}
        outRegisterCount={outRegisterCount}
        outShiftPostBirthTasks={outShiftPostBirthTasks}
        outStatus={outStatus}
        outStillborn={outStillborn}
        outUltrasoundDateIso={outUltrasoundDateIso}
        outUltrasoundFetalCount={outUltrasoundFetalCount}
        outUltrasoundProjectedDueIso={outUltrasoundProjectedDueIso}
        outUltrasoundResult={outUltrasoundResult}
        outWeaned={outWeaned}
        outWeanedDateIso={outWeanedDateIso}
        outcomeDialogRef={outcomeDialogRef}
        outcomeMissedCleanupCount={outcomeMissedCleanupCount}
        outcomeStalePostBirth={outcomeStalePostBirth}
        outcomeSubmitLock={outcomeSubmitLock}
        setBreedingCertPreview={setBreedingCertPreview}
        setOutBirthIso={setOutBirthIso}
        setOutConflictError={setOutConflictError}
        setOutFostered={setOutFostered}
        setOutLive={setOutLive}
        setOutMilestones={setOutMilestones}
        setOutNotes={setOutNotes}
        setOutOffspringDrafts={setOutOffspringDrafts}
        setOutOverrideInput={setOutOverrideInput}
        setOutShiftPostBirthTasks={setOutShiftPostBirthTasks}
        setOutStatus={setOutStatus}
        setOutStillborn={setOutStillborn}
        setOutUltrasoundDateIso={setOutUltrasoundDateIso}
        setOutUltrasoundFetalCount={setOutUltrasoundFetalCount}
        setOutUltrasoundProjectedDueIso={setOutUltrasoundProjectedDueIso}
        setOutUltrasoundResult={setOutUltrasoundResult}
        setOutWeaned={setOutWeaned}
        setOutWeanedDateIso={setOutWeanedDateIso}
        speciesProfile={speciesProfile}
        status={status}
        submitOutcome={submitOutcome}
        syncOffspringDraftCount={syncOffspringDraftCount}
        weightInputMeta={weightInputMeta}
      />
      {breedingCertPreview && (
        <PrintPreviewModal
          title={`Breeding Certificate — ${breedingCertPreview.breeding.damName} × ${breedingCertPreview.breeding.sireName}`}
          filename={buildBreedingCertificateFileName(breedingCertPreview.breeding)}
          htmlContent={buildCertificateHtml(breedingCertPreview)}
          onDownloadPdf={async () => {
            const current = breedingCertPreview;
            if (!current) return;
            const { buildAndDownloadCertificatePdf } = await import('../app/pedigreePdfActions');
            await buildAndDownloadCertificatePdf({
              breeding: current.breeding,
              sire: herdById.get(current.breeding.sireId),
              dam: herdById.get(current.breeding.damId),
              speciesProfile,
              settings: settings ?? {
                id: 'default',
                workspaceName: '',
                breederName: '',
                preferredUnit: 'lbs_oz',
                defaultSpecies: speciesProfile.name,
                pinnedLandingSpecies: '',
                defaultGenerations: 5,
                themeMode: 'light',
                updatedAt: '',
              },
              options: { serviceNotes: current.customNotes },
              pdfFilename: buildBreedingCertificateFileName(current.breeding).replace(
                /\.html?$/i,
                '.pdf'
              ),
            });
          }}
          extraToolbarContent={
            <div className="flex flex-wrap items-center gap-2 max-[24rem]:-mx-3 max-[24rem]:flex-col max-[24rem]:items-stretch">
              <span className="max-[24rem]:ml-3 text-[11px] font-medium text-[var(--workspace-muted)]">
                Certificate Note:
              </span>
              <input
                type="text"
                value={breedingCertPreview.customNotes}
                onChange={(e) =>
                  setBreedingCertPreview((prev) =>
                    prev ? { ...prev, customNotes: e.target.value } : null
                  )
                }
                placeholder="Optional stud service / pedigree note for recipient..."
                aria-label="Optional breeding certificate note"
                className="flex-1 min-w-[200px] max-[24rem]:w-full min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
              />
            </div>
          }
          onClose={() => setBreedingCertPreview(null)}
        />
      )}
    </div>
  );
}
