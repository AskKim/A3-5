/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A board of your physical cages, hutches and pastures, grouped by workspace row, showing what is in each one and how full it is.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Visual Hutch-by-Hutch / Cage Row & Pasture Board (`src/components/FacilityPenBoard.tsx`).
 *
 * Groups physical pens by facility section/row, displays live capacity warnings (`IMP-028`),
 * links pens to feedlot inventories with quick stock adjustments, tracks recurring maintenance
 * schedules with 1-click completion + Master Task List scheduling, and launches QR-coded
 * cage card printing (`IMP-035` / `IMP-036`) for single pens or entire workspace rows.
 */

import { Package, Plus, Printer, QrCode, X } from 'lucide-react';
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
  buildBarnSitterSheetHtml,
} from '../domain/models';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { previewDownsize } from '../domain/downsizePreview';
import { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { DialogShell } from './DialogShell';
import { FacilityPenCard } from './facility/FacilityPenCard';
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

  // Move mode (tap to pick up, tap to place) + swap-two-pens helper state.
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
    // Move first->second
    for (const a of animalsInFirst) {
      await onAssignAnimalToCage(a.id, second);
    }
    // Move second->first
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
    <div className="space-y-3">
      {/* Compact KPI / Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div
          role="group"
          aria-label="Filter pens on Facility Board"
          className="flex flex-wrap items-center gap-1"
        >
          {(
            [
              { id: 'all', label: 'All', count: boardModel.totals.totalPens, warn: false },
              {
                id: 'over_capacity',
                label: 'Over Cap',
                count: boardModel.totals.overCapacityPens,
                warn: boardModel.totals.overCapacityPens > 0,
              },
              {
                id: 'maintenance_due',
                label: 'Maint Due',
                count: boardModel.totals.maintenanceDueOrOverdue,
                warn: boardModel.totals.maintenanceDueOrOverdue > 0,
              },
              {
                id: 'low_feed',
                label: 'Low Feed',
                count: boardModel.totals.lowFeedPens,
                warn: boardModel.totals.lowFeedPens > 0,
              },
              { id: 'open', label: 'Open Spots', count: boardModel.totals.emptyPens, warn: false },
            ] as const
          )
            .filter((item) => feedEnabled || item.id !== 'low_feed')
            .map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  active
                    ? 'bg-[var(--workspace-sage)] border-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                    : item.warn
                      ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/55 text-[var(--workspace-ink)]'
                      : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono tabular-nums opacity-85">({item.count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {boardModel.sections.length > 1 && (
            <select
              aria-label="Filter by facility section"
              value={selectedSectionKey}
              onChange={(e) => setSelectedSectionKey(e.target.value)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
            >
              <option value="all">All Sections ({boardModel.sections.length})</option>
              {boardModel.sections.map((sec) => (
                <option key={sec.sectionKey} value={sec.sectionKey}>
                  {sec.sectionName} ({sec.totalPens})
                </option>
              ))}
            </select>
          )}

          {allOccupiedAnimals.length > 0 && cageCardsEnabled && (
            <button
              type="button"
              onClick={() =>
                onPrintCageCardsForAnimals(
                  allOccupiedAnimals,
                  `${speciesProfile.name} Facility`,
                  { qr: false }
                )
              }
              title="Print plain cage cards for every housed animal"
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Print All Cage Cards
            </button>
          )}

          {allOccupiedAnimals.length > 0 && qrCodesEnabled && (
            <button
              type="button"
              onClick={() =>
                onPrintCageCardsForAnimals(
                  allOccupiedAnimals,
                  `${speciesProfile.name} Facility`
                )
              }
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Print All QR Cards
            </button>
          )}

          {allOccupiedAnimals.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const doc = buildBarnSitterSheetHtml({
                  animals: allOccupiedAnimals,
                  cages,
                  speciesName: speciesProfile.name,
                });
                setCareSheetPreview({
                  title: doc.title,
                  filename: doc.filename,
                  html: doc.html,
                });
              }}
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Print Care Sheet
            </button>
          )}
        </div>
      </div>

      {/* Auto-schedule next reminder toggle when any pen has recurring maintenance */}
      {boardModel.allPens.some((p) => p.maintenance.hasSchedule) && (
        <label className="inline-flex items-center gap-2 text-[11px] text-[var(--workspace-muted)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={scheduleNextTaskOnMaint}
            onChange={(e) => setScheduleNextTaskOnMaint(e.target.checked)}
            className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
          />
          <span>
            When logging maintenance done, automatically schedule the next reminder in Master Task List
          </span>
        </label>
      )}

      {/* Feedlot Inventory Rollup Strip */}
      {feedEnabled && boardModel.feedLots.length > 0 && (
        <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-2.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[var(--workspace-ink)]">
            <div className="flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>Linked Feedlot Inventories ({boardModel.feedLots.length})</span>
            </div>
            {onOpenFeedLedger && (
              <button
                type="button"
                onClick={onOpenFeedLedger}
                className="text-[11px] font-semibold text-[var(--workspace-sage)] hover:underline"
              >
                Open Feed Ledger
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {boardModel.feedLots.map((lot) => (
              <div
                key={lot.lotKey}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] space-y-0.5 ${
                  lot.hasLowStock
                    ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/55'
                    : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)]'
                }`}
              >
                <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                  <span>{lot.feedLotName}</span>
                  {lot.hasLowStock && (
                    <span className="text-[10px] font-mono text-[var(--workspace-danger)]">
                      LOW ({lot.lowStockPenCount})
                    </span>
                  )}
                </div>
                <div className="text-[10.5px] font-mono tabular-nums text-[var(--workspace-muted)]">
                  {lot.penCount} pen{lot.penCount === 1 ? '' : 's'} · {lot.animalCount} head
                  {lot.totalStockRemaining > 0
                    ? ` · ${lot.totalStockRemaining} ${lot.stockUnit}`
                    : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Move mode + swap-two-pens helper toolbar */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          aria-pressed={moveMode}
          onClick={() => {
            setMoveMode((v) => !v);
            setPickedAnimalId(null);
            setSwapMode(false);
            setSwapFirstPenLabel(null);
            setMoveFeedback(moveMode ? 'Move mode closed.' : 'Move mode: tap an animal to pick it up.');
          }}
          className={`min-h-11 px-3 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1.5 ${
            moveMode
              ? 'bg-[var(--workspace-sage)] border-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
              : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
          }`}
        >
          {moveMode ? 'Exit Move Mode' : 'Move Mode'}
        </button>
        <button
          type="button"
          aria-pressed={swapMode}
          onClick={() => {
            setSwapMode((v) => !v);
            setSwapFirstPenLabel(null);
            setMoveMode(false);
            setPickedAnimalId(null);
            setMoveFeedback(swapMode ? 'Swap mode closed.' : 'Swap mode: tap two pens to swap their occupants.');
          }}
          className={`min-h-11 px-3 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1.5 ${
            swapMode
              ? 'bg-[var(--workspace-sage)] border-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
              : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
          }`}
        >
          {swapMode ? 'Exit Swap Mode' : 'Swap Two Pens'}
        </button>
        <div
          role="status"
          aria-live="polite"
          className="text-[11px] text-[var(--workspace-muted)] min-h-[1.25rem]"
        >
          {moveFeedback}
        </div>
      </div>

      {/* What if I sell or downsize? panel */}
      <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2">
        <button
          type="button"
          ref={downsizeToggleRef}
          onClick={() => setDownsizeOpen((v) => !v)}
          aria-expanded={downsizeOpen}
          className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          {downsizeOpen ? 'Hide' : 'What if I sell or downsize?'}
        </button>
        {downsizeOpen && (
          <div className="space-y-2">
            <div
              role="status"
              aria-live="polite"
              className="text-xs text-[var(--workspace-ink)] min-h-[1.25rem]"
            >
              Cages freed: {downsizePreviewResult.cagesFreed} · Feed saved per month:{' '}
              {downsizePreviewResult.feedSavedPerMonth} · Projected sale value:{' '}
              {downsizePreviewResult.projectedSaleValue}
            </div>
            <ul className="space-y-1 max-h-48 overflow-y-auto">
              {animals.map((a) => (
                <li key={a.id}>
                  <label
                    htmlFor={`downsize-${a.id}`}
                    className="flex items-center gap-2 min-h-11 text-xs cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--workspace-sage)]"
                  >
                    <input
                      type="checkbox"
                      id={`downsize-${a.id}`}
                      checked={downsizeSelected.has(a.id)}
                      onChange={(e) => {
                        setDownsizeSelected((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(a.id);
                          else next.delete(a.id);
                          return next;
                        });
                      }}
                      className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                    />
                    <span className="truncate">{a.name || a.id}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Unregistered Housing Labels & Unassigned Stock Bar */}
      {(boardModel.unregisteredCages.length > 0 || boardModel.totals.unassignedCount > 0) && (
        <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 space-y-1.5 text-[11px]">
          {boardModel.unregisteredCages.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--workspace-ink)]">
                Unregistered pen labels on animals:
              </span>
              {boardModel.unregisteredCages.map((u) => (
                <button
                  key={u.labelKey}
                  type="button"
                  disabled={actionLock.isKeyLocked(`register:${u.labelKey}`)}
                  onClick={() => void handleRegisterUnregisteredCage(u.label, u.animals.length)}
                  className="min-h-[26px] px-2 py-0.5 rounded-md border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] font-medium inline-flex items-center gap-1 hover:opacity-90 disabled:opacity-50"
                >
                  <Plus className="w-3 h-3" aria-hidden="true" />
                  <span className="font-mono">{u.label}</span>
                  <span className="text-[var(--workspace-muted)]">({u.animals.length})</span>
                </button>
              ))}
            </div>
          )}
          {boardModel.totals.unassignedCount > 0 && (
            <div className="text-[var(--workspace-muted)]">
              <span className="font-mono font-semibold text-[var(--workspace-ink)]">
                {boardModel.totals.unassignedCount}
              </span>{' '}
              active {speciesProfile.name.toLowerCase()} record
              {boardModel.totals.unassignedCount === 1 ? ' has' : 's have'} no cage/pen assigned yet
              — use any pen&apos;s <strong className="text-[var(--workspace-ink)]">+ Assign</strong> menu
              below.
            </div>
          )}
        </div>
      )}

      {/* Visual Section-Grouped Hutch / Pen Board */}
      {boardModel.totals.totalPens === 0 ? (
        <p className="text-sm text-[var(--workspace-muted)]">
          No cages, hutches, or pastures added yet. Use <strong>Add Location</strong> to start your
          visual facility board.
        </p>
      ) : visibleSections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-4 text-center text-xs text-[var(--workspace-muted)] space-y-1">
          <div>No pens match the active board filter.</div>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSelectedSectionKey('all');
            }}
            className="text-[var(--workspace-sage)] font-semibold underline"
          >
            Reset board filters
          </button>
        </div>
      ) : (
        <div
          className={`space-y-4 ${
            fullScreen ? '' : 'max-h-[34rem] overflow-y-auto pr-1 scrollbar-themed'
          }`}
        >
          {visibleSections.map((sec) => (
            <section
              key={sec.sectionKey}
              aria-label={`Facility section ${sec.sectionName}`}
              className="space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[var(--workspace-border)]">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-ink)]">
                    {sec.sectionName}
                  </h3>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                    {sec.occupiedPens}/{sec.totalPens} occupied · {sec.totalOccupants}/
                    {sec.totalCapacity} head
                  </span>
                  {sec.overCapacityCount > 0 && (
                    <span className="text-[11px] font-semibold text-[var(--workspace-danger)]">
                      · {sec.overCapacityCount} over cap
                    </span>
                  )}
                  {sec.maintenanceAttentionCount > 0 && (
                    <span className="text-[11px] font-semibold text-[var(--workspace-terracotta)]">
                      · {sec.maintenanceAttentionCount} maint due
                    </span>
                  )}
                </div>
                {sec.occupantAnimals.length > 0 && cageCardsEnabled && (
                  <button
                    type="button"
                    onClick={() =>
                      onPrintCageCardsForAnimals(
                        sec.occupantAnimals,
                        sec.sectionName,
                        { qr: false }
                      )
                    }
                    title={`Print plain cage cards for ${sec.sectionName}`}
                    className="min-h-[28px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Printer className="w-3 h-3 text-[var(--workspace-sage)]" aria-hidden="true" />
                    Print Row Cards ({sec.occupantAnimals.length})
                  </button>
                )}
                {sec.occupantAnimals.length > 0 && qrCodesEnabled && (
                  <button
                    type="button"
                    onClick={() =>
                      onPrintCageCardsForAnimals(
                        sec.occupantAnimals,
                        sec.sectionName
                      )
                    }
                    className="min-h-[28px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <QrCode className="w-3 h-3 text-[var(--workspace-sage)]" aria-hidden="true" />
                    Print Row QR Cards ({sec.occupantAnimals.length})
                  </button>
                )}
              </div>

              <div
                className={
                  fullScreen
                    ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3'
                    : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
                }
              >
                {sec.pens.map(renderPenCard)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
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

function FullScreenFacilityBoardShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useAccessibleDialog({ isOpen: true, onClose });
  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabel={title}
      onBackdropDismiss={onClose}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-6xl kb-h-92 max-h-full flex flex-col overflow-hidden shadow-2xl">
        <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--workspace-border)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold truncate">{title}</h2>
            <p className="text-xs text-[var(--workspace-muted)] font-mono tabular-nums mt-0.5">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close full-screen facility board"
            className="min-h-[38px] min-w-[38px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
      </div>
    </DialogShell>
  );
}
