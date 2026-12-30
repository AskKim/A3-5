/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fast entry screen for working down a row of cages: step through animals in order and log chores without leaving the screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * "Bench" Fast Sequential Batch Entry Screen (`src/components/BenchScreen.tsx`).
 *
 * Owns the `useBenchScreen` hook call and composes the Bench parts; state lives in the hook.
 */

import { lazyNamedRoute } from '@utils/lazyRoute';
import { ComponentProps } from 'react';
import { UndoToastBanner } from './common/UndoToastBanner';
import { BenchQuickAddModal } from './bench/BenchQuickAddModal';
import { renderBenchHeaderSection } from './bench/BenchHeaderSection';
import { renderBenchEmptyQueue } from './bench/BenchEmptyQueue';
import { renderBenchEntryCard } from './bench/BenchEntryCard';
import { renderBenchQueueList } from './bench/BenchQueueList';
import { BenchTableMode } from './bench/BenchTableMode';
import { BENCH_SECTION_ALL } from '../domain/bench';
import { clearBenchSession, saveBenchSession } from '../domain/benchSession';
import { useBenchScreen } from './bench/useBenchScreen';
import type { BenchScreenProps } from './bench/shared';

export type { BenchScreenProps } from './bench/shared';

const QrCardScannerModal = lazyNamedRoute<
  ComponentProps<typeof import('./common/QrCardScannerModal')['QrCardScannerModal']>
>(() => import('./common/QrCardScannerModal'), 'QrCardScannerModal', 'QR Card Scanner');

export function BenchScreen(props: BenchScreenProps) {
  const h = useBenchScreen(props);
  const {
    speciesProfile,
    animals,
    breedings,
    cages,
    careLogs,
    qrCodesEnabled,
    qrScannerOpen,
    setQrScannerOpen,
    qrTriggerRef,
    undoToast,
    cagesEnabled,
    baseId,
    weightInputRef,
    submitLock,
    actionNotice,
    defaultWeightUnit,
    weightUnit,
    setWeightUnit,
    weightMeta,
    idLabels,
    sectionFilter,
    setSectionFilter,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    herdViewMode,
    benchBreeds,
    scopeRows,
    breedFilter,
    setBreedFilter,
    focusMode,
    setFocusMode,
    autoAdvance,
    setAutoAdvance,
    entryDateIso,
    setEntryDateIso,
    activeAnimalId,
    setActiveAnimalId,
    todayKey,
    loggedSessionMap,
    setLoggedSessionMap,
    pendingPriorDaySession,
    setPendingPriorDaySession,
    lastEntryTemplate,
    confirmClearSession,
    setConfirmClearSession,
    cancelClearSessionRef,
    repeatAnnouncement,
    setRepeatAnnouncement,
    weightInput,
    setWeightInput,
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
    notesInput,
    setNotesInput,
    confirmOverCapacity,
    setConfirmOverCapacity,
    quickAddOpen,
    setQuickAddOpen,
    viewMode,
    changeViewMode,
    tableDrafts,
    setTableDrafts,
    tableStatus,
    setTableStatus,
    activeCardRef,
    queueSectionRef,
    entryRevealNonce,
    sections,
    sortedCages,
    cagesOccupancy,
    todayIso,
    withdrawalByAnimalId,
    queue,
    unassignedCount,
    hasCagesInUse,
    tableRows,
    tableEvaluation,
    currentIndex,
    activeRow,
    activeAnimal,
    parsedWeightGrams,
    weightError,
    effectiveBcs,
    cageChanged,
    cageCapacityWarning,
    hasDraftChanges,
    needsCapacityConfirm,
    loggedInQueueCount,
    progressPercent,
    activeWeightDelta,
    currentInputsBlank,
    activeWithdrawal,
    activeAgeBadge,
    activeThumb,
    handleSelectIndex,
    handleSkipNext,
    handleStepPrev,
    commitBenchEntry,
    handleTableDraftChange,
    handleSaveTable,
    showWeightBlock,
    showBcsBlock,
    showTrimBlock,
    showCageBlock,
    benchFiltersActive,
  } = h;

  return (
    <div className="space-y-5">
      {/* Header & Session Progress */}
      {renderBenchHeaderSection([
        speciesProfile,
        props.onBackToHub,
        props.onQuickAddAnimal,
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

      {/* Cards / Table view toggle (WO-82) */}
      {queue.length > 0 && (
        <div className="flex items-center gap-2" role="group" aria-label="Bench view">
          <button
            type="button"
            aria-pressed={viewMode === 'cards'}
            onClick={() => changeViewMode('cards')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border ${
              viewMode === 'cards'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            Cards
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => changeViewMode('table')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border ${
              viewMode === 'table'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            Table
          </button>
        </div>
      )}

      {/* Empty Queue State */}
      {!activeRow || !activeAnimal ? (
        renderBenchEmptyQueue([
          speciesProfile,
          benchFiltersActive,
          cagesEnabled,
          props.onQuickAddAnimal,
          setQuickAddOpen,
          setSectionFilter,
          setStatusFilter,
          setSearchQuery,
          setBreedFilter,
        ])
      ) : (
        /* Active Cage-Side Bench Card */
        viewMode === 'table' ? (
          <BenchTableMode
            rows={tableRows}
            drafts={tableDrafts}
            weightUnit={weightUnit}
            evaluation={tableEvaluation}
            saving={submitLock.isSubmitting}
            statusMessage={tableStatus}
            onDraftChange={handleTableDraftChange}
            onSave={() => void handleSaveTable()}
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
            props.onOpenAnimal,
            props.onOpenPedigree,
            props.onArchiveAnimal,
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

      {/* Clickable Walkthrough Queue */}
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
      {props.onQuickAddAnimal && (
        <BenchQuickAddModal
          open={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          speciesProfile={speciesProfile}
          animals={animals}
          breedings={breedings}
          cages={cagesEnabled ? sortedCages : []}
          weightUnit={weightUnit}
          onSaveAnimal={props.onQuickAddAnimal}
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
          onSelectAnimal={(animalId) => props.onOpenAnimal(animalId)}
        />
      )}
    </div>
  );
}
