/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { PrintPreviewModal } from './PrintPreviewModal';
 import {
  evaluateCageAssignmentCapacityWarning,
} from '../domain/alerts';
import {
  buildCageMaintenanceTaskDraft,
  type FacilityBoardFilter,
  type FacilityBoardModel,
  type FacilityPenCardModel,
  matchesFacilityBoardFilter,
} from '@askkim/cages/facilityBoard';
import {
  type Animal,
  type WorkspaceTask,
  type CageLocation,
  type FeedBatch,
  type SpeciesProfile,
  todayDateIso,
} from '../domain/models';
import { previewDownsize } from '../domain/downsizePreview';
import { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { FacilityPenCard } from './facility/FacilityPenCard';
import {
  FacilityPenBoardContent,
  FullScreenFacilityBoardShell,
} from './facility/FacilityPenBoardContent';
import type { PendingCageAssignConfirm } from './facility/FacilityPenAssignment';
import type { CageEditDraft } from './facility/FacilityPenEditDraft';

import type { FacilityPenBoardProps } from './FacilityPenBoardPluginProps';

export type { FacilityPenBoardProps } from './FacilityPenBoardPluginProps';

function parseOptionalPosNum(raw: string): number | undefined {
  const n = Number(raw.trim());
  if (!raw.trim() || !Number.isFinite(n) || n <= 0) return undefined;
  return Math.round(n * 100) / 100;
}

function parseOptionalPosInt(raw: string): number | undefined {
  const n = Number(raw.trim());
  if (!raw.trim() || !Number.isFinite(n) || n <= 0) return undefined;
  return Math.min(3650, Math.max(1, Math.round(n)));
}

export function FacilityPenBoard({
  speciesProfile,
  cages,
  animals,
  assignableAnimals,
  boardModel,
  highlightedCageId,
  onClearHighlightedCage,
  onOpenAnimal,
  onSaveCage,
  onDeleteCage,
  onAssignAnimalToCage,
  onSaveTask,
  onPrintCageCardsForAnimals,
  feedBatches = [],
  onOpenFeedLedger,
  fullScreen = false,
  onCloseFullScreen,
  feedEnabled,
  cageCardsEnabled,
  qrCodesEnabled,
  tasksEnabled,
}: FacilityPenBoardProps) {
  const [filter, setFilter] = useState<FacilityBoardFilter>('all');
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>('all');
  const [editingCageId, setEditingCageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CageEditDraft | null>(null);
  const [scheduleNextTaskOnMaint, setScheduleNextTaskOnMaint] = useState(true);
  const [pendingCageAssignConfirm, setPendingCageAssignConfirm] =
    useState<PendingCageAssignConfirm | null>(null);
  const [careSheetPreview, setCareSheetPreview] = useState<{
    title: string;
    filename: string;
    html: string;
  } | null>(null);

  const [moveMode, setMoveMode] = useState(false);
  const [downsizeOpen, setDownsizeOpen] = useState(false);
  const [downsizeSelected, setDownsizeSelected] = useState<Set<string>>(new Set());
  const downsizeToggleRef = useRef<HTMLButtonElement>(null);
  const [pickedAnimalId, setPickedAnimalId] = useState<string | null>(null);
  const [moveFeedback, setMoveFeedback] = useState<string>('');
  const [swapMode, setSwapMode] = useState(false);
  const [swapFirstPenLabel, setSwapFirstPenLabel] = useState<string | null>(null);

  const actionLock = useAsyncKeyedLock();
  const highlightScrolledRef = useRef<string | null>(null);

  const resetForSpeciesRef = useRef<() => void>(() => {});
  resetForSpeciesRef.current = () => {
    setFilter('all');
    setSelectedSectionKey('all');
    setEditingCageId(null);
    setEditDraft(null);
    setPendingCageAssignConfirm(null);
  };
  useEffect(() => {
    resetForSpeciesRef.current();
  }, [speciesProfile.name]);

  useEffect(() => {
    if (!highlightedCageId || highlightScrolledRef.current === highlightedCageId) return;
    const pen = boardModel.byCageId.get(highlightedCageId);
    if (!pen) return;
    highlightScrolledRef.current = highlightedCageId;
    setFilter('all');
    setSelectedSectionKey('all');
    const el = document.getElementById(`facility-pen-${highlightedCageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedCageId, boardModel.byCageId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (moveMode) {
          setMoveMode(false);
          setPickedAnimalId(null);
          setMoveFeedback('Move mode closed.');
        }
        if (swapMode) {
          setSwapMode(false);
          setSwapFirstPenLabel(null);
          setMoveFeedback('Swap mode closed.');
        }
        if (downsizeOpen) {
          setDownsizeOpen(false);
          downsizeToggleRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveMode, swapMode, downsizeOpen]);

  const visibleSections = useMemo(() => {
    return boardModel.sections
      .filter((sec) => selectedSectionKey === 'all' || sec.sectionKey === selectedSectionKey)
      .map((sec) => {
        const filteredPens = sec.pens.filter((pen) => matchesFacilityBoardFilter(pen, filter));
        return {
          ...sec,
          pens: filteredPens,
        };
      })
      .filter((sec) => sec.pens.length > 0);
  }, [boardModel.sections, selectedSectionKey, filter]);

  const allOccupiedAnimals = useMemo(() => {
    const seen = new Set<string>();
    const out: Animal[] = [];
    for (const sec of boardModel.sections) {
      for (const a of sec.occupantAnimals) {
        if (!seen.has(a.id)) {
          seen.add(a.id);
          out.push(a);
        }
      }
    }
    return out;
  }, [boardModel.sections]);

  const downsizePreviewResult = useMemo(() => {
    const derived = animals.map((a) => ({
      id: a.id,
      cageId: a.cageLocation,
      plannedSaleDownsize: downsizeSelected.has(a.id),
      salePrice: (a.askingPriceCents ?? 0) / 100,
    }));
    return previewDownsize({ animals: derived, feedLogs: [], asOfDate: todayDateIso() });
  }, [animals, downsizeSelected]);

  const savePenEditedCage = async (cage: CageLocation) => {
    if (!editDraft || !editDraft.label.trim()) return;
    await actionLock.runKeyLocked(`edit:${cage.id}`, async () => {
      const feedStockRemaining = parseOptionalPosNum(editDraft.feedStockRemaining);
      const feedLowThreshold = parseOptionalPosNum(editDraft.feedLowThreshold);
      const maintenanceIntervalDays = parseOptionalPosInt(editDraft.maintenanceIntervalDays);
      const draft = {
        id: cage.id,
        species: cage.species,
        label: editDraft.label.trim(),
        section: editDraft.section.trim(),
        capacity: Math.max(1, Math.round(Number(editDraft.capacity) || 1)),
        notes: editDraft.notes.trim(),
        unitType: editDraft.unitType || undefined,
        feedLotName: editDraft.feedLotName.trim() || undefined,
        feedStockRemaining,
        feedStockUnit: editDraft.feedLotName.trim() || feedStockRemaining
          ? editDraft.feedStockUnit.trim() || 'lbs'
          : undefined,
        feedLowThreshold,
        dailyRationNote: editDraft.dailyRationNote.trim() || undefined,
        maintenanceIntervalDays,
        maintenanceTaskLabel: editDraft.maintenanceTaskLabel.trim() || undefined,
        lastMaintenanceDateIso: editDraft.lastMaintenanceDateIso.trim() || undefined,
      };
      const saved =
        editDraft._baseRev == null
          ? await onSaveCage(draft)
          : await onSaveCage(draft, editDraft._baseRev);
      if (saved !== false) {
        setEditingCageId(null);
        setEditDraft(null);
        if (pendingCageAssignConfirm?.cageId === cage.id) {
          setPendingCageAssignConfirm(null);
        }
      }
    });
  };

  const handleQuickAssign = async (cage: CageLocation, animalId: string) => {
    if (!animalId || !onAssignAnimalToCage) return;
    const animal = assignableAnimals.find((a) => a.id === animalId);
    if (!animal) return;
    const warning = evaluateCageAssignmentCapacityWarning({
      targetCageLabel: cage.label,
      cages,
      animals,
      speciesName: speciesProfile.name,
      animalId: animal.id,
      animalName: animal.name,
      wasAlreadyOccupyingTargetCage: false,
      willOccupyAfterSave: true,
    });
    if (warning?.wouldExceed) {
      setPendingCageAssignConfirm({
        cageId: cage.id,
        cageLabel: cage.label,
        animalId: animal.id,
        animalName: animal.name,
        warning,
      });
      return;
    }
    setPendingCageAssignConfirm(null);
    await actionLock.runKeyLocked(`assign:${cage.id}`, async () => {
      await onAssignAnimalToCage(animal.id, cage.label);
    });
  };

  const confirmPenCageAssign = async () => {
    if (!pendingCageAssignConfirm || !onAssignAnimalToCage) return;
    const { cageId, cageLabel: targetLabel, animalId } = pendingCageAssignConfirm;
    await actionLock.runKeyLocked(`assign:${cageId}`, async () => {
      await onAssignAnimalToCage(animalId, targetLabel);
      setPendingCageAssignConfirm(null);
    });
  };

  const handleUnassign = async (cageId: string, animalId: string) => {
    if (!onAssignAnimalToCage) return;
    if (pendingCageAssignConfirm?.cageId === cageId) {
      setPendingCageAssignConfirm(null);
    }
    await actionLock.runKeyLocked(`unassign:${animalId}`, async () => {
      await onAssignAnimalToCage(animalId, '');
    });
  };

  const handlePickUpAnimal = (animalId: string, animalName: string) => {
    setPickedAnimalId(animalId);
    setMoveFeedback(`Picked up ${animalName}. Tap a destination pen to place.`);
  };

  const handlePlaceInPen = async (cage: CageLocation) => {
    if (!pickedAnimalId || !onAssignAnimalToCage) return;
    const animal = assignableAnimals.find((a) => a.id === pickedAnimalId);
    const name = animal?.name || pickedAnimalId;
    await handleQuickAssign(cage, pickedAnimalId);
    setPickedAnimalId(null);
    setMoveFeedback(`Placed ${name} in ${cage.label}.`);
  };

  const handleSwapPenSelect = async (cage: CageLocation) => {
    if (!onAssignAnimalToCage) return;
    if (!swapFirstPenLabel) {
      setSwapFirstPenLabel(cage.label);
      setMoveFeedback(`Selected ${cage.label}. Tap a second pen to swap.`);
      return;
    }
    if (swapFirstPenLabel === cage.label) {
      setMoveFeedback('Choose a different pen.');
      return;
    }
    const first = swapFirstPenLabel;
    const second = cage.label;
    const animalsInFirst = allOccupiedAnimals.filter(
      (a) => (a.cageLocation || '').trim().toLowerCase() === first.trim().toLowerCase()
    );
    const animalsInSecond = allOccupiedAnimals.filter(
      (a) => (a.cageLocation || '').trim().toLowerCase() === second.trim().toLowerCase()
    );
    for (const a of animalsInFirst) {
      await onAssignAnimalToCage(a.id, second);
    }
    for (const a of animalsInSecond) {
      await onAssignAnimalToCage(a.id, first);
    }
    setSwapFirstPenLabel(null);
    setSwapMode(false);
    setMoveFeedback(`Swapped ${first} and ${second}.`);
  };

  const handleLogMaintenanceDone = async (cage: CageLocation) => {
    const today = todayDateIso();
    await actionLock.runKeyLocked(`maint:${cage.id}`, async () => {
      const nextTask = scheduleNextTaskOnMaint
        ? buildCageMaintenanceTaskDraft(cage, today)
        : null;
      const hasOpenMaintenanceTask = Boolean(
        nextTask &&
          boardModel.byCageId
            .get(cage.id)
            ?.openLinkedTasks.some((task) => task.title === nextTask.title)
      );
      if (cage.lastMaintenanceDateIso === today && hasOpenMaintenanceTask) return;
      const saved = await onSaveCage({
        ...cage,
        lastMaintenanceDateIso: today,
      });
      if (saved !== false && nextTask && !hasOpenMaintenanceTask) {
        await onSaveTask(nextTask);
      }
    });
  };

  const handleAdjustFeedStock = async (cage: CageLocation, delta: number) => {
    await actionLock.runKeyLocked(`feed:${cage.id}`, async () => {
      const current = Number(cage.feedStockRemaining) || 0;
      const nextVal = Math.max(0, Math.round((current + delta) * 100) / 100);
      await onSaveCage({
        ...cage,
        feedStockRemaining: nextVal > 0 ? nextVal : undefined,
      });
    });
  };

  const handleRegisterUnregisteredCage = async (label: string, animalCount: number) => {
    await actionLock.runKeyLocked(`register:${label.toLowerCase()}`, async () => {
      await onSaveCage({
        species: speciesProfile.name,
        label,
        section: '',
        capacity: Math.max(1, animalCount),
        notes: '',
      });
    });
  };

  const renderPenCard = (pen: FacilityPenCardModel) => (
    <FacilityPenCard
      key={pen.cage.id}
      pen={pen}
      highlightedCageId={highlightedCageId}
      onClearHighlightedCage={onClearHighlightedCage}
      editingCageId={editingCageId}
      setEditingCageId={setEditingCageId}
      editDraft={editDraft}
      setEditDraft={setEditDraft}
      pendingCageAssignConfirm={pendingCageAssignConfirm}
      setPendingCageAssignConfirm={setPendingCageAssignConfirm}
      assignableAnimals={assignableAnimals}
      feedBatches={feedBatches}
      speciesProfile={speciesProfile}
      actionLock={actionLock}
      onOpenAnimal={onOpenAnimal}
      onPrintCageCardsForAnimals={onPrintCageCardsForAnimals}
      onDeleteCage={onDeleteCage}
      onAssignAnimalToCage={onAssignAnimalToCage}
      handleUnassign={handleUnassign}
      handleLogMaintenanceDone={handleLogMaintenanceDone}
      handleAdjustFeedStock={handleAdjustFeedStock}
      handleQuickAssign={handleQuickAssign}
      moveMode={moveMode}
      pickedAnimalId={pickedAnimalId}
      swapMode={swapMode}
      swapFirstPenLabel={swapFirstPenLabel}
      onPickUpAnimal={handlePickUpAnimal}
      onPlaceInPen={handlePlaceInPen}
      onSelectSwapPen={handleSwapPenSelect}
      confirmPenCageAssign={confirmPenCageAssign}
      savePenEditedCage={savePenEditedCage}
      feedEnabled={feedEnabled}
      cageCardsEnabled={cageCardsEnabled}
      qrCodesEnabled={qrCodesEnabled}
      tasksEnabled={tasksEnabled}
    />
  );

  const boardContent = (
    <FacilityPenBoardContent
      filter={filter}
      setFilter={setFilter}
      selectedSectionKey={selectedSectionKey}
      setSelectedSectionKey={setSelectedSectionKey}
      boardModel={boardModel}
      visibleSections={visibleSections}
      allOccupiedAnimals={allOccupiedAnimals}
      cageCardsEnabled={cageCardsEnabled}
      qrCodesEnabled={qrCodesEnabled}
      feedEnabled={feedEnabled}
      speciesProfile={speciesProfile}
      onPrintCageCardsForAnimals={onPrintCageCardsForAnimals}
      onOpenFeedLedger={onOpenFeedLedger}
      scheduleNextTaskOnMaint={scheduleNextTaskOnMaint}
      setScheduleNextTaskOnMaint={setScheduleNextTaskOnMaint}
      moveMode={moveMode}
      setMoveMode={setMoveMode}
      setPickedAnimalId={setPickedAnimalId}
      swapMode={swapMode}
      setSwapMode={setSwapMode}
      swapFirstPenLabel={swapFirstPenLabel}
      setSwapFirstPenLabel={setSwapFirstPenLabel}
      moveFeedback={moveFeedback}
      setMoveFeedback={setMoveFeedback}
      downsizeOpen={downsizeOpen}
      setDownsizeOpen={setDownsizeOpen}
      downsizeToggleRef={downsizeToggleRef}
      downsizePreviewResult={downsizePreviewResult}
      downsizeSelected={downsizeSelected}
      setDownsizeSelected={setDownsizeSelected}
      animals={animals}
      cages={cages}
      isKeyLocked={(key) => actionLock.isKeyLocked(key)}
      onRegisterUnregisteredCage={handleRegisterUnregisteredCage}
      onShowCareSheet={setCareSheetPreview}
      fullScreen={fullScreen}
      renderPenCard={renderPenCard}
    />
  );

  if (!fullScreen) {
    return (
      <>
        {boardContent}
        {careSheetPreview && (
          <PrintPreviewModal
            title={careSheetPreview.title}
            filename={careSheetPreview.filename}
            htmlContent={careSheetPreview.html}
            onClose={() => setCareSheetPreview(null)}
          />
        )}
      </>
    );
  }

  return (
    <>
    <FullScreenFacilityBoardShell
      title={`${speciesProfile.name} Facility Pen & Hutch-Row Board`}
      subtitle={`${boardModel.totals.totalPens} pens across ${boardModel.sections.length} section${
        boardModel.sections.length === 1 ? '' : 's'
      } · ${boardModel.totals.totalOccupants}/${boardModel.totals.totalCapacity} total occupancy`}
      onClose={onCloseFullScreen ?? (() => {})}
    >
      {boardContent}
    </FullScreenFacilityBoardShell>
    {careSheetPreview && (
      <PrintPreviewModal
        title={careSheetPreview.title}
        filename={careSheetPreview.filename}
        htmlContent={careSheetPreview.html}
        onClose={() => setCareSheetPreview(null)}
      />
    )}
    </>
  );
}
