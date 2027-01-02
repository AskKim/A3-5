/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fast entry screen for working down a row of cages: step through animals in order and log chores without leaving the screen.
 * PART 2 — FOR AI / DEVELOPERS: Bench screen host (`src/components/BenchScreen.tsx`); table mode lives in `./bench/BenchTableMode`.
 */

import { type ComponentProps, useState } from 'react';
import { mergeDictatedText } from '../domain/voiceDictationSupport';
import { useVoiceDictation } from '../hooks/useVoiceDictation';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { saveBenchSession, clearBenchSession } from '../domain/benchSession';
import { BENCH_SECTION_ALL } from '../domain/bench';
import { UndoToastBanner } from './common/UndoToastBanner';
import { BenchQuickAddModal } from './bench/BenchQuickAddModal';
import { BarnTemperatureLogPanel } from './bench/BarnTemperatureLogPanel';
import { renderBenchHeaderSection } from './bench/BenchHeaderSection';
import { renderBenchEmptyQueue } from './bench/BenchEmptyQueue';
import { renderBenchEntryCard } from './bench/BenchEntryCard';
import { renderBenchQueueList } from './bench/BenchQueueList';
import {
  BenchTableMode,
  BenchViewModeToggle,
  type BenchTableWeightInputProps,
} from './bench/BenchTableMode';
import type { BenchScreenProps } from './bench/benchScreenTypes';
import { useBenchScreenState } from './bench/useBenchScreenState';
import { useBenchScreenHandlers } from './bench/useBenchScreenHandlers';

const QrCardScannerModal = lazyNamedRoute<
  ComponentProps<typeof import('./common/QrCardScannerModal')['QrCardScannerModal']>
>(() => import('./common/QrCardScannerModal'), 'QrCardScannerModal', 'QR Card Scanner');

function BenchTableWeightInput({
  row,
  draft,
  unit,
  weightError,
  placeholder,
  className,
  onDraftChange,
  inputRef,
  onEnter,
}: BenchTableWeightInputProps) {
  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={unit === 'lbs_oz_hash' ? 'text' : 'decimal'}
      value={draft.weightInput}
      aria-label={`New weight for ${row.name}`}
      aria-invalid={weightError ? true : undefined}
      placeholder={placeholder}
      onChange={(e) => onDraftChange(row.animalId, 'weightInput', e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onEnter();
        }
      }}
      className={className}
    />
  );
}

export function BenchScreen(props: BenchScreenProps) {
  const s = useBenchScreenState(props);
  const h = useBenchScreenHandlers(s, props);
  const {
    supported: dictationSupported,
    dictating,
    preview: dictationPreview,
    setPreview: setDictationPreview,
    status: dictationStatus,
    start: startDictation,
    stop: stopDictation,
  } = useVoiceDictation();

  const d: any = { ...s, ...h };
  const speciesProfile=d.speciesProfile, animals=d.animals, breedings=d.breedings, cages=d.cages, careLogs=d.careLogs, primaryPhotoByAnimalId=d.primaryPhotoByAnimalId;
  const qrCodesEnabled=d.qrCodesEnabled, qrScannerOpen=d.qrScannerOpen, setQrScannerOpen=d.setQrScannerOpen, qrTriggerRef=d.qrTriggerRef, undoToast=d.undoToast;
  const activeSpeciesNameRef=d.activeSpeciesNameRef, cagesEnabled=d.cagesEnabled, baseId=d.baseId, weightInputRef=d.weightInputRef, submitLock=d.submitLock, actionNotice=d.actionNotice;
  const defaultWeightUnit=d.defaultWeightUnit, weightUnit=d.weightUnit, setWeightUnit=d.setWeightUnit, weightMeta=d.weightMeta, idLabels=d.idLabels;
  const sectionFilter=d.sectionFilter, setSectionFilter=d.setSectionFilter, statusFilter=d.statusFilter, setStatusFilter=d.setStatusFilter, searchQuery=d.searchQuery, setSearchQuery=d.setSearchQuery;
  const herdViewMode=d.herdViewMode, breedFilter=d.breedFilter, setBreedFilter=d.setBreedFilter, focusMode=d.focusMode, setFocusMode=d.setFocusMode, autoAdvance=d.autoAdvance, setAutoAdvance=d.setAutoAdvance;
  const entryDateIso=d.entryDateIso, setEntryDateIso=d.setEntryDateIso, activeAnimalId=d.activeAnimalId, setActiveAnimalId=d.setActiveAnimalId, todayKey=d.todayKey, initialBenchSession=d.initialBenchSession;
  const loggedSessionMap=d.loggedSessionMap, setLoggedSessionMap=d.setLoggedSessionMap, pendingPriorDaySession=d.pendingPriorDaySession, setPendingPriorDaySession=d.setPendingPriorDaySession;
  const lastEntryTemplate=d.lastEntryTemplate, setLastEntryTemplate=d.setLastEntryTemplate, confirmClearSession=d.confirmClearSession, setConfirmClearSession=d.setConfirmClearSession;
  const cancelClearSessionRef=d.cancelClearSessionRef, repeatAnnouncement=d.repeatAnnouncement, setRepeatAnnouncement=d.setRepeatAnnouncement;
  const weightInput=d.weightInput, setWeightInput=d.setWeightInput, selectedBcs=d.selectedBcs, setSelectedBcs=d.setSelectedBcs, customBcsInput=d.customBcsInput, setCustomBcsInput=d.setCustomBcsInput;
  const nailTrimDone=d.nailTrimDone, setNailTrimDone=d.setNailTrimDone, targetCageLocation=d.targetCageLocation, setTargetCageLocation=d.setTargetCageLocation, customCageMode=d.customCageMode, setCustomCageMode=d.setCustomCageMode;
  const notesInput=d.notesInput, setNotesInput=d.setNotesInput, confirmOverCapacity=d.confirmOverCapacity, setConfirmOverCapacity=d.setConfirmOverCapacity, quickAddOpen=d.quickAddOpen, setQuickAddOpen=d.setQuickAddOpen;
  const viewMode=d.viewMode, changeViewMode=d.changeViewMode, activeCardRef=d.activeCardRef, queueSectionRef=d.queueSectionRef, entryRevealNonce=d.entryRevealNonce, setEntryRevealNonce=d.setEntryRevealNonce;
  const sections=d.sections, sortedCages=d.sortedCages, cagesOccupancy=d.cagesOccupancy, todayIso=d.todayIso, withdrawalByAnimalId=d.withdrawalByAnimalId, scopeRows=d.scopeRows, queue=d.queue, benchBreeds=d.benchBreeds;
  const unassignedCount=d.unassignedCount, hasCagesInUse=d.hasCagesInUse, table=d.table, currentIndex=d.currentIndex, activeRow=d.activeRow, activeAnimal=d.activeAnimal;
  const parsedWeightGrams=d.parsedWeightGrams, weightError=d.weightError, effectiveBcs=d.effectiveBcs, cageChanged=d.cageChanged, cageCapacityWarning=d.cageCapacityWarning, hasDraftChanges=d.hasDraftChanges;
  const needsCapacityConfirm=d.needsCapacityConfirm, loggedInQueueCount=d.loggedInQueueCount, progressPercent=d.progressPercent, activeWeightDelta=d.activeWeightDelta, currentInputsBlank=d.currentInputsBlank;
  const activeWithdrawal=d.activeWithdrawal, activeAgeBadge=d.activeAgeBadge, activeThumb=d.activeThumb;
  const showWeightBlock=d.showWeightBlock, showBcsBlock=d.showBcsBlock, showTrimBlock=d.showTrimBlock, showCageBlock=d.showCageBlock, benchFiltersActive=d.benchFiltersActive;
  const handleSelectIndex=d.handleSelectIndex, handleSkipNext=d.handleSkipNext, handleStepPrev=d.handleStepPrev, commitBenchEntry=d.commitBenchEntry;

  const { onBackToHub, onQuickAddAnimal, onOpenAnimal, onOpenPedigree, onArchiveAnimal, onCommitEntry, onRevertEntry, settings, activeData, onSaveBarnTemperatureLogs, onSaveBarnTemperatureThresholds, onCommitEntry: _oc } = props;

  const insertDictation = () => {
    setNotesInput((prev: string) => mergeDictatedText(prev, dictationPreview));
  };

  return (
    <div className="space-y-5">
      {renderBenchHeaderSection([
        speciesProfile,
        onBackToHub,
        onQuickAddAnimal,
        setQuickAddOpen,
        queue,
        benchFiltersActive,
        baseId,
        activeRow,
        entryDateIso,
        setEntryDateIso,
        loggedSessionMap,
        setLoggedSessionMap,
        actionNotice,
        hasCagesInUse,
        sectionFilter,
        setSectionFilter,
        sections,
        statusFilter,
        setStatusFilter,
        searchQuery,
        setSearchQuery,
        idLabels,
        herdViewMode,
        benchBreeds,
        scopeRows,
        breedFilter,
        setBreedFilter,
        setActiveAnimalId,
        cagesEnabled,
        focusMode,
        setFocusMode,
        unassignedCount,
        autoAdvance,
        setAutoAdvance,
        loggedInQueueCount,
        progressPercent,
        qrCodesEnabled,
        qrScannerOpen,
        setQrScannerOpen,
        qrTriggerRef,
        confirmClearSession,
        setConfirmClearSession,
        cancelClearSessionRef,
        pendingPriorDaySession,
        setPendingPriorDaySession,
        lastEntryTemplate,
        undoToast,
        saveBenchSession,
        clearBenchSession,
      ])}

      {queue.length > 0 && <BenchViewModeToggle viewMode={viewMode} onChange={changeViewMode} />}

      {!activeRow || !activeAnimal ? (
        renderBenchEmptyQueue([
          speciesProfile,
          benchFiltersActive,
          cagesEnabled,
          onQuickAddAnimal,
          setQuickAddOpen,
          setSectionFilter,
          setStatusFilter,
          setSearchQuery,
          setBreedFilter,
        ])
      ) : (
        viewMode === 'table' ? (
          <BenchTableMode
            rows={table.rows}
            drafts={table.drafts}
            weightUnit={weightUnit}
            evaluation={table.evaluation}
            saving={submitLock.isSubmitting}
            statusMessage={table.statusMessage}
            onDraftChange={table.onDraftChange}
            onSave={table.onSave}
            WeightInput={BenchTableWeightInput}
          />
        ) : (
        renderBenchEntryCard([
          activeCardRef,
          queueSectionRef,
          activeAnimal,
          activeRow,
          currentIndex,
          queue,
          hasCagesInUse,
          loggedSessionMap,
          activeThumb,
          activeWithdrawal,
          speciesProfile,
          baseId,
          focusMode,
          setFocusMode,
          cagesEnabled,
          autoAdvance,
          notesInput,
          setNotesInput,
          hasDraftChanges,
          needsCapacityConfirm,
          submitLock,
          actionNotice,
          onOpenAnimal,
          onOpenPedigree,
          onArchiveAnimal,
          setActiveAnimalId,
          handleStepPrev,
          handleSkipNext,
          commitBenchEntry,
          weightInputRef,
          weightUnit,
          setWeightUnit,
          weightInput,
          setWeightInput,
          weightMeta,
          weightError,
          parsedWeightGrams,
          showWeightBlock,
          showBcsBlock,
          showTrimBlock,
          showCageBlock,
          selectedBcs,
          setSelectedBcs,
          customBcsInput,
          setCustomBcsInput,
          nailTrimDone,
          setNailTrimDone,
          targetCageLocation,
          setTargetCageLocation,
          customCageMode,
          setCustomCageMode,
          sortedCages,
          cagesOccupancy,
          cageCapacityWarning,
          confirmOverCapacity,
          setConfirmOverCapacity,
          activeAgeBadge,
          activeWeightDelta,
          lastEntryTemplate,
          currentInputsBlank,
          repeatAnnouncement,
          setRepeatAnnouncement,
        ])
        )
      )}

      {queue.length > 0 && (
        renderBenchQueueList([
          queue,
          queueSectionRef,
          hasCagesInUse,
          activeAnimal,
          loggedSessionMap,
          handleSelectIndex,
          speciesProfile,
          weightUnit,
        ])
      )}
      {onQuickAddAnimal && (
        <BenchQuickAddModal
          open={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          speciesProfile={speciesProfile}
          animals={animals}
          breedings={breedings}
          cages={cagesEnabled ? sortedCages : []}
          weightUnit={weightUnit}
          onSaveAnimal={onQuickAddAnimal}
          onCreated={(newId) => {
            setSectionFilter(BENCH_SECTION_ALL);
            setStatusFilter('housing');
            setSearchQuery('');
            setActiveAnimalId(newId);
          }}
          onOpenExistingAnimal={(animalId) => {
            setQuickAddOpen(false);
            setActiveAnimalId(animalId);
          }}
        />
      )}
      {dictationSupported && (
        <div className="space-y-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--workspace-muted)]">Dictate a barn note</span>
            <button
              type="button"
              onClick={dictating ? stopDictation : startDictation}
              className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold"
            >
              {dictating ? 'Stop dictation' : 'Dictate'}
            </button>
            <button
              type="button"
              onClick={insertDictation}
              disabled={!dictationPreview.trim()}
              className="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50"
            >
              Use dictated text
            </button>
          </div>
          <label htmlFor="bench-dictation-preview" className="block text-xs font-medium text-[var(--workspace-muted)]">
            Dictated preview (review and edit before saving)
          </label>
          <textarea
            id="bench-dictation-preview"
            value={dictationPreview}
            onChange={(e) => setDictationPreview(e.target.value)}
            rows={3}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
          />
          <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
            {dictationStatus}
          </p>
        </div>
      )}
      {onSaveBarnTemperatureLogs && onSaveBarnTemperatureThresholds && (
        <BarnTemperatureLogPanel
          logs={settings.barnTemperatureLogs ?? []}
          thresholds={settings.barnTemperatureAlertThresholds}
          todayIso={todayIso}
          onSaveLogs={onSaveBarnTemperatureLogs}
          onSaveThresholds={onSaveBarnTemperatureThresholds}
        />
      )}
      <UndoToastBanner
        action={undoToast.current}
        error={undoToast.error}
        onUndo={undoToast.triggerUndo}
        onDismiss={undoToast.dismiss}
        onDismissError={undoToast.dismissError}
      />
      {qrCodesEnabled && qrScannerOpen && (
        <QrCardScannerModal
          open={qrScannerOpen}
          onClose={() => {
            setQrScannerOpen(false);
            queueMicrotask(() => qrTriggerRef.current?.focus());
          }}
          animals={animals}
          cages={cagesEnabled ? cages : []}
          onSelectAnimal={(animalId) => onOpenAnimal(animalId)}
        />
      )}
    </div>
  );
}
