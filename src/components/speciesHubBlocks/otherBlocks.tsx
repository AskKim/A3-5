/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub breedings, cages, shows and feed blocks, moved out of `SpeciesHubBlocks` unchanged.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/SpeciesHubBlocks.tsx` (SWEEP-2026-12-27 R10(a)); SpeciesHubBlocks calls this renderer with the same values the inline map read. No hooks here. One renderer serves these four small blocks so their shared parameters are passed once.
 */

import { todayDateIso } from '../../domain/models';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { FacilityPenBoard } from '../FacilityPenBoard';
import { SpeciesBreedingsBlock } from '../speciesDashboard/SpeciesBreedingsBlock';
import { CagesNewCageForm } from '../speciesDashboard/CagesNewCageForm';
import { SpeciesCagesHeader } from '../speciesDashboard/SpeciesCagesHeader';
import { SpeciesCagesList } from '../speciesDashboard/SpeciesCagesList';
import { SpeciesFeedBlock } from '../speciesDashboard/SpeciesFeedBlock';
import { SaveFailureNotice } from '../SaveFailureNotice';
import type { SpeciesHubBlockId } from '../../domain/models';
import type { SpeciesHubBlockDeps, HubDragProps } from './shared';
import { SHARED_CLASS_2, SHARED_CLASS_6, SHARED_CLASS_7 } from './shared';

export function renderOtherBlock(
  deps: SpeciesHubBlockDeps,
  speciesProfile: SpeciesHubBlockDeps['speciesProfile'],
  onNavigate: SpeciesHubBlockDeps['onNavigate'],
  animals: SpeciesHubBlockDeps['animals'],
  breedings: SpeciesHubBlockDeps['breedings'],
  store: SpeciesHubBlockDeps['store'],
  cages: SpeciesHubBlockDeps['cages'],
  onOpenAnimal: SpeciesHubBlockDeps['onOpenAnimal'],
  feedBatches: SpeciesHubBlockDeps['feedBatches'],
  blockId: SpeciesHubBlockId,
  index: number,
  dragProps: HubDragProps,
  cardClass: string,
  renderReorderControls: () => React.ReactNode,
): React.ReactNode {
  const {
    activeGestations,
    breedingRecalcLock,
    onEditBreeding,
    stalePostBirthByBreedingId,
    setShowFullFacilityBoard,
    assignableAnimals,
    cageAssignLock,
    cageCapacity,
    setCageCapacity,
    cageDailyRationNote,
    setCageDailyRationNote,
    cageFeedLotName,
    setCageFeedLotName,
    cageFeedLowThreshold,
    setCageFeedLowThreshold,
    cageFeedStockRemaining,
    setCageFeedStockRemaining,
    cageFeedStockUnit,
    setCageFeedStockUnit,
    cageLabel,
    setCageLabel,
    cageMaintIntervalDays,
    setCageMaintIntervalDays,
    cageMaintLabel,
    setCageMaintLabel,
    cageSection,
    setCageSection,
    cagesOccupancySummary,
    cageSubmitLock,
    cageUnitType,
    setCageUnitType,
    cageViewMode,
    setCageViewMode,
    editingCageCapacity,
    setEditingCageCapacity,
    editingCageId,
    setEditingCageId,
    editingCageLabel,
    setEditingCageLabel,
    editingCageSection,
    setEditingCageSection,
    facilityBoardModel,
    confirmDashboardCageAssign,
    handlePrintCageCardsForAnimals,
    handleQuickAssignSelect,
    saveDashboardEditedCage,
    handleUnassignFromCage,
    highlightedCageId,
    pendingCageAssignConfirm,
    setPendingCageAssignConfirm,
    showCageAdvancedFields,
    setShowCageAdvancedFields,
    showNewCageForm,
    setShowNewCageForm,
    submitCage,
    onOpenShows,
    shows,
    feedSummary,
  } = deps;

  if (blockId === 'breedings') {
              return (
                <SpeciesBreedingsBlock
                  key={blockId}
                  blockKey={blockId}
                  dragProps={dragProps}
                  cardClass={cardClass}
                  index={index}
                  speciesProfile={speciesProfile}
                  animals={animals}
                  activeGestations={activeGestations}
                  hasAnyBreedings={breedings.length > 0}
                  stalePostBirthByBreedingId={stalePostBirthByBreedingId}
                  isRecalculating={(breedingId) => breedingRecalcLock.isKeyLocked(breedingId)}
                  onEditBreeding={onEditBreeding}
                  onRecalculatePostBirth={(breedingId) =>
                    void breedingRecalcLock.runKeyLocked(breedingId, () =>
                      store.recalculateBreedingPostBirthTasks(breedingId)
                    )
                  }
                  onOpenBreedingLab={() => onNavigate('breeding')}
                  reorderControls={renderReorderControls()}
                />
              );
  }

  if (blockId === 'cages') {
              if (!isAppRouteEnabled('cages')) return null;
              return (
                <section
                  id="species-cages-block"
                  key={blockId}
                  {...dragProps}
                  className={cardClass}
                >
                  <SpeciesCagesHeader
                    speciesProfile={speciesProfile}
                    cageCount={cages.length}
                    index={index}
                    overCapacityCount={cagesOccupancySummary.totalOverCapacityCount}
                    shouldShowOverCapacityAlert={cagesOccupancySummary.shouldShowOverCapacityAlert}
                    maintenanceDueOrOverdue={facilityBoardModel.totals.maintenanceDueOrOverdue}
                    lowFeedPens={facilityBoardModel.totals.lowFeedPens}
                    totalOccupants={facilityBoardModel.totals.totalOccupants}
                    viewMode={cageViewMode}
                    onChangeViewMode={setCageViewMode}
                    onExpandBoard={() => setShowFullFacilityBoard(true)}
                    onPrintQrCards={() => {
                      const allHoused = facilityBoardModel.sections.flatMap((s) =>
                        s.pens.flatMap((p) => p.occupancy.occupants)
                      );
                      handlePrintCageCardsForAnimals(allHoused, `${speciesProfile.name} Facility`);
                    }}
                    showNewCageForm={showNewCageForm}
                    onToggleNewCageForm={() => setShowNewCageForm((v) => !v)}
                    reorderControls={renderReorderControls()}
                    feedEnabled={isAppRouteEnabled('feed')}
                    qrCodesEnabled={isAppRouteEnabled('qr-codes')}
                  />

                  {showNewCageForm && (
                    <CagesNewCageForm
                      cageLabel={cageLabel}
                      cageCapacity={cageCapacity}
                      cageSection={cageSection}
                      cageUnitType={cageUnitType}
                      showCageAdvancedFields={showCageAdvancedFields}
                      cageFeedLotName={cageFeedLotName}
                      cageDailyRationNote={cageDailyRationNote}
                      cageFeedStockRemaining={cageFeedStockRemaining}
                      cageFeedStockUnit={cageFeedStockUnit}
                      cageFeedLowThreshold={cageFeedLowThreshold}
                      cageMaintLabel={cageMaintLabel}
                      cageMaintIntervalDays={cageMaintIntervalDays}
                      setCageLabel={setCageLabel}
                      setCageCapacity={setCageCapacity}
                      setCageSection={setCageSection}
                      setCageUnitType={setCageUnitType}
                      setCageFeedLotName={setCageFeedLotName}
                      setCageDailyRationNote={setCageDailyRationNote}
                      setCageFeedStockRemaining={setCageFeedStockRemaining}
                      setCageFeedStockUnit={setCageFeedStockUnit}
                      setCageFeedLowThreshold={setCageFeedLowThreshold}
                      setCageMaintLabel={setCageMaintLabel}
                      setCageMaintIntervalDays={setCageMaintIntervalDays}
                      onToggleAdvanced={() => setShowCageAdvancedFields((v) => !v)}
                      cageSubmitLock={cageSubmitLock}
                      onSubmit={submitCage}
                      onCancel={() => setShowNewCageForm(false)}
                      feedEnabled={isAppRouteEnabled('feed')}
                    />
                  )}

                  {cageViewMode === 'board' ? (
                    <FacilityPenBoard
                      speciesProfile={speciesProfile}
                      cages={cages}
                      animals={animals}
                      assignableAnimals={assignableAnimals}
                      boardModel={facilityBoardModel}
                      highlightedCageId={highlightedCageId}
                      onClearHighlightedCage={() => store.setHighlightedCageId(null)}
                      onOpenAnimal={onOpenAnimal}
                      onSaveCage={store.saveCage}
                      onDeleteCage={store.deleteCage}
                      onAssignAnimalToCage={store.assignAnimalToCage}
                      onSaveTask={store.saveTask}
                      onPrintCageCardsForAnimals={handlePrintCageCardsForAnimals}
                      feedBatches={feedBatches}
                      onOpenFeedLedger={() => onNavigate('feed')}
                      feedEnabled={isAppRouteEnabled('feed')}
                      cageCardsEnabled={isAppRouteEnabled('cage-cards')}
                      qrCodesEnabled={isAppRouteEnabled('qr-codes')}
                      tasksEnabled={isAppRouteEnabled('tasks')}
                    />
                  ) : (
                    <SpeciesCagesList
                      cages={cages}
                      cagesOccupancySummary={cagesOccupancySummary}
                      assignableAnimals={assignableAnimals}
                      editingCageId={editingCageId}
                      editingCageLabel={editingCageLabel}
                      editingCageSection={editingCageSection}
                      editingCageCapacity={editingCageCapacity}
                      setEditingCageId={setEditingCageId}
                      setEditingCageLabel={setEditingCageLabel}
                      setEditingCageSection={setEditingCageSection}
                      setEditingCageCapacity={setEditingCageCapacity}
                      pendingCageAssignConfirm={pendingCageAssignConfirm}
                      setPendingCageAssignConfirm={setPendingCageAssignConfirm}
                      cageAssignLock={cageAssignLock}
                      saveDashboardEditedCage={saveDashboardEditedCage}
                      handleQuickAssignSelect={handleQuickAssignSelect}
                      confirmDashboardCageAssign={confirmDashboardCageAssign}
                      handleUnassignFromCage={handleUnassignFromCage}
                      onOpenAnimal={onOpenAnimal}
                      store={store}
                    />
                  )}
                  <SaveFailureNotice scope="cages" />
                </section>
              );
  }

  if (blockId === 'shows') {
              // The hub card is show content: its counts, its heading and its door all belong to the
              // `shows` module. The module is hidden today (Kim, 2026-12-13), so the card leaves with
              // it rather than leaving a count of shows on an active screen with no home.
              if (!isAppRouteEnabled('shows')) return null;
              // The list, editor and document previews live on the Shows & Events screen so the block
              // stays light and the module can be switched off on its own.
              const upcomingShows = shows.filter(
                (s) => !s.eventDateIso || s.eventDateIso >= todayDateIso()
              ).length;
              return (
                <section key={blockId} {...dragProps} className={cardClass}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className={SHARED_CLASS_6}>
                          Shows &amp; Events
                        </h2>
                        <span className={SHARED_CLASS_2}>
                          #{index + 1}
                        </span>
                      </div>
                      <p className={SHARED_CLASS_7}>
                        {upcomingShows} upcoming · {shows.length} recorded for{' '}
                        {speciesProfile.name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 max-w-full">
                      {renderReorderControls()}
                    </div>
                  </div>
                  {onOpenShows && (
                    <button
                      type="button"
                      onClick={onOpenShows}
                      className="min-h-[38px] self-start px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
                    >
                      Open Shows &amp; Events
                    </button>
                  )}
                </section>
              );
  }

  if (blockId === 'feed') {
            // The hub card is feed content: its counts, its stock figures and its ledger door belong
            // to the `feed` module, so the card leaves with it when the module is hidden.
            if (!isAppRouteEnabled('feed')) return null;
            return (
              <section key={blockId} {...dragProps} className={cardClass}>
                <SpeciesFeedBlock
                  feedBatches={feedBatches}
                  feedSummary={feedSummary}
                  speciesName={speciesProfile.name}
                  index={index}
                  reorderControls={renderReorderControls()}
                  onNavigate={onNavigate}
                />
              </section>
            );
  }
  return null;
}
