/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The dashboard's actions — save a chore, save or edit a cage, assign an animal, reorder the hub blocks and build the cage-card print preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved unchanged out of `src/components/SpeciesDashboardScreen.tsx`: the async submit handlers,
 * cage assignment handlers, hub block drag handler and cage-card preview memos, with the same
 * guards, locks and dependencies.
 */

import React, { useMemo } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { SLUG_NON_ALNUM_PATTERN } from '../../domain/inputSanitization';
import { evaluateCageAssignmentCapacityWarning } from '../../domain/alerts';
import {
  buildBatchPrintFileName,
  buildDefaultBatchPrintOptions,
  generateBatchPrintHtml,
} from '../../domain/batchPrint';
import { isTaskOpen, type Animal, type CageLocation, type SpeciesHubBlockId } from '../../domain/models';
import { generateThermalCageCardHtml } from '../../domain/syncAndExports';
import type { SpeciesDashboardFormState } from './useSpeciesDashboardFormState';
import type { SpeciesDashboardState } from './useSpeciesDashboardState';

export function useSpeciesDashboardHandlers(
  state: SpeciesDashboardState,
  form: SpeciesDashboardFormState
) {
  const {
    settings,
    snapshot,
    animals,
    cages,
    tasks,
    herdById,
    assignableAnimals,
    speciesProfile,
    store,
    today,
    taskSubmitLock,
    cageSubmitLock,
    cageAssignLock,
    baseUrl: appBaseUrl,
    calendarImportSettings,
    orderedBlockIds,
    draggedBlockId,
    setDraggedBlockId,
    setDragOverBlockId,
    reorderBlocks: onReorderHubBlocks,
  } = state;
  const {
    taskFilter,
    taskTitle,
    setTaskTitle,
    taskAnimalId,
    taskCategory,
    taskPriority,
    taskDueIso,
    setTaskAnimalId,
    setTaskDueIso,
    setShowNewTaskForm,
    cageLabel,
    setCageLabel,
    cageSection,
    cageCapacity,
    cageUnitType,
    setCageUnitType,
    cageFeedLotName,
    setCageFeedLotName,
    cageFeedStockRemaining,
    setCageFeedStockRemaining,
    cageFeedStockUnit,
    cageFeedLowThreshold,
    setCageFeedLowThreshold,
    cageDailyRationNote,
    setCageDailyRationNote,
    cageMaintLabel,
    setCageMaintLabel,
    cageMaintIntervalDays,
    setCageMaintIntervalDays,
    setShowCageAdvancedFields,
    setShowNewCageForm,
    editingCageLabel,
    editingCageSection,
    editingCageCapacity,
    setEditingCageId,
    pendingCageAssignConfirm,
    setPendingCageAssignConfirm,
    cageCardPrintState,
    setCageCardPrintState,
    includeSingleCardQr,
    setIncludeSingleCardQr,
    cageBatchPrintOptions,
    setCageBatchPrintOptions,
  } = form;

  const handleDropOnBlock = (targetId: SpeciesHubBlockId) => {
    if (!draggedBlockId || draggedBlockId === targetId) {
      setDraggedBlockId(null);
      setDragOverBlockId(null);
      return;
    }
    const fromIdx = orderedBlockIds.indexOf(draggedBlockId);
    const toIdx = orderedBlockIds.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const nextIds = [...orderedBlockIds];
      const [moved] = nextIds.splice(fromIdx, 1);
      nextIds.splice(toIdx, 0, moved);
      onReorderHubBlocks(nextIds);
    }
    setDraggedBlockId(null);
    setDragOverBlockId(null);
  };

  const handlePrintCageCardsForAnimals = (
    targetAnimals: Animal[],
    titleContext: string,
    options: { qr?: boolean } = {}
  ) => {
    if (targetAnimals.length === 0) return;
    // A plain card is a `cage-cards` print; only the QR variant needs the QR module. The caller's
    // request wins over the default, but a hidden QR module always prints without codes.
    const withQr = (options.qr ?? true) && isAppRouteEnabled('qr-codes');
    setIncludeSingleCardQr(withQr);
    setCageBatchPrintOptions({
      ...buildDefaultBatchPrintOptions(settings),
      // The QR sheet is its own layout, so the picker never has to fall back to a cage-cards layout
      // that `cage-cards` would hide.
      layout: withQr ? 'qr_cards' : 'cage_cards',
      includeQrCodes: withQr,
    });
    setCageCardPrintState({ animals: targetAnimals, titleContext, withQr });
  };

  const photoDataUrlByAnimalId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const photo of snapshot.animalPhotos) {
      const url = photo.thumbnailDataUrl || photo.dataUrl || '';
      if (!url) continue;
      if (photo.isPrimary || !map[photo.animalId]) {
        map[photo.animalId] = url;
      }
    }
    return map;
  }, [snapshot.animalPhotos]);

  const cageCardPreviewDoc = useMemo(() => {
    if (!cageCardPrintState || cageCardPrintState.animals.length === 0) return null;
    if (cageCardPrintState.animals.length === 1) {
      const single = cageCardPrintState.animals[0];
      const safeName = (single.tattoo || single.name || 'animal')
        .toLowerCase()
        .replace(SLUG_NON_ALNUM_PATTERN, '-');
      return {
        mode: 'single' as const,
        withQr: cageCardPrintState.withQr,
        title: `${cageCardPrintState.withQr ? 'QR Cage Card' : 'Cage Card'} — ${single.name}`,
        filename: `${safeName}-${cageCardPrintState.withQr ? 'qr-' : ''}cage-card.html`,
        html: generateThermalCageCardHtml(
          single,
          animals,
          snapshot.speciesProfiles,
          settings,
          {
            includeQrCode: includeSingleCardQr,
            appBaseUrl,
          }
        ),
      };
    }
    return {
      mode: 'batch' as const,
      withQr: cageCardPrintState.withQr,
      title: `${cageCardPrintState.withQr ? 'QR Cage Cards' : 'Cage Cards'} — ${cageCardPrintState.titleContext} (${cageCardPrintState.animals.length})`,
      filename: buildBatchPrintFileName(
        settings.workspaceName,
        speciesProfile.name,
        cageBatchPrintOptions.layout,
        cageCardPrintState.animals.length
      ),
      html: generateBatchPrintHtml({
        subjects: cageCardPrintState.animals,
        allAnimals: animals,
        speciesProfiles: snapshot.speciesProfiles,
        settings,
        speciesName: speciesProfile.name,
        options: cageBatchPrintOptions,
        photoDataUrlByAnimalId,
        appBaseUrl,
      }),
    };
  }, [
    cageCardPrintState,
    calendarImportSettings,
    speciesProfile,
    settings,
    includeSingleCardQr,
    appBaseUrl,
    cageBatchPrintOptions,
    animals,
    snapshot.speciesProfiles,
    photoDataUrlByAnimalId,
  ]);

  const visibleTasks = tasks.filter((t) => (taskFilter === 'open' ? isTaskOpen(t) : !isTaskOpen(t)));

  const submitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await taskSubmitLock.runLocked(async () => {
      const linked = taskAnimalId ? herdById.get(taskAnimalId) : undefined;
      const saved = await store.saveTask({
        species: speciesProfile.name,
        title: taskTitle.trim(),
        category: taskCategory,
        priority: taskPriority,
        dueDateIso: taskDueIso,
        linkedAnimalId: linked?.id || '',
        linkedAnimalName: linked?.name || '',
        linkedBreedingId: '',
        completed: false,
      });
      if (saved !== false) {
        setTaskTitle('');
        setTaskAnimalId('');
        setTaskDueIso(today);
        setShowNewTaskForm(false);
      }
    });
  };

  const submitCage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cageLabel.trim()) return;
    await cageSubmitLock.runLocked(async () => {
      const parsedStock = Number(cageFeedStockRemaining.trim());
      const parsedLow = Number(cageFeedLowThreshold.trim());
      const parsedInterval = Number(cageMaintIntervalDays.trim());
      const saved = await store.saveCage({
        species: speciesProfile.name,
        label: cageLabel.trim(),
        section: cageSection.trim(),
        capacity: Math.max(1, Math.round(Number(cageCapacity) || 1)),
        notes: '',
        unitType: cageUnitType || undefined,
        feedLotName: cageFeedLotName.trim() || undefined,
        feedStockRemaining:
          cageFeedStockRemaining.trim() && Number.isFinite(parsedStock) && parsedStock > 0
            ? Math.round(parsedStock * 100) / 100
            : undefined,
        feedStockUnit: cageFeedLotName.trim() ? cageFeedStockUnit.trim() || 'lbs' : undefined,
        feedLowThreshold:
          cageFeedLowThreshold.trim() && Number.isFinite(parsedLow) && parsedLow > 0
            ? Math.round(parsedLow * 100) / 100
            : undefined,
        dailyRationNote: cageDailyRationNote.trim() || undefined,
        maintenanceTaskLabel: cageMaintLabel.trim() || undefined,
        maintenanceIntervalDays:
          cageMaintIntervalDays.trim() && Number.isFinite(parsedInterval) && parsedInterval > 0
            ? Math.min(365, Math.round(parsedInterval))
            : undefined,
      });
      if (saved !== false) {
        setCageLabel('');
        setCageUnitType('');
        setCageFeedLotName('');
        setCageFeedStockRemaining('');
        setCageFeedLowThreshold('');
        setCageDailyRationNote('');
        setCageMaintLabel('');
        setCageMaintIntervalDays('');
        setShowCageAdvancedFields(false);
        setShowNewCageForm(false);
      }
    });
  };

  const handleSaveEditedCage = async (cage: CageLocation) => {
    const cleanLabel = editingCageLabel.trim();
    if (!cleanLabel) return;
    await cageAssignLock.runKeyLocked(`edit:${cage.id}`, async () => {
      const saved = await store.saveCage({
        id: cage.id,
        species: cage.species,
        label: cleanLabel,
        section: editingCageSection.trim(),
        capacity: Math.max(1, Math.round(Number(editingCageCapacity) || 1)),
        notes: cage.notes || '',
        unitType: cage.unitType,
        feedLotName: cage.feedLotName,
        feedStockRemaining: cage.feedStockRemaining,
        feedStockUnit: cage.feedStockUnit,
        dailyRationNote: cage.dailyRationNote,
        feedLowThreshold: cage.feedLowThreshold,
        maintenanceIntervalDays: cage.maintenanceIntervalDays,
        maintenanceTaskLabel: cage.maintenanceTaskLabel,
        lastMaintenanceDateIso: cage.lastMaintenanceDateIso,
      });
      if (saved !== false) {
        setEditingCageId(null);
        if (pendingCageAssignConfirm?.cageId === cage.id) {
          setPendingCageAssignConfirm(null);
        }
      }
    });
  };

  const handleQuickAssignSelect = async (cage: CageLocation, animalId: string) => {
    if (!animalId) return;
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
    await cageAssignLock.runKeyLocked(cage.id, async () => {
      await store.assignAnimalToCage(animal.id, cage.label);
    });
  };

  const handleConfirmOverCapacityAssign = async () => {
    if (!pendingCageAssignConfirm) return;
    const { cageId, cageLabel: targetLabel, animalId } = pendingCageAssignConfirm;
    await cageAssignLock.runKeyLocked(cageId, async () => {
      await store.assignAnimalToCage(animalId, targetLabel);
      setPendingCageAssignConfirm(null);
    });
  };

  const handleUnassignFromCage = async (cageId: string, animalId: string) => {
    if (pendingCageAssignConfirm?.cageId === cageId) {
      setPendingCageAssignConfirm(null);
    }
    await cageAssignLock.runKeyLocked(`unassign:${animalId}`, async () => {
      await store.assignAnimalToCage(animalId, '');
    });
  };

  return {
    handleDropOnBlock,
    handlePrintCageCardsForAnimals,
    cageCardPreviewDoc,
    visibleTasks,
    submitTask,
    submitCage,
    handleSaveEditedCage,
    handleQuickAssignSelect,
    handleConfirmOverCapacityAssign,
    handleUnassignFromCage,
  };
}

export type SpeciesDashboardHandlers = ReturnType<typeof useSpeciesDashboardHandlers>;
