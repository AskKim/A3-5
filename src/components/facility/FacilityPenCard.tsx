/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One pen card on the facility board: its label and capacity, the animals inside, its feed and maintenance strips, and the controls to edit, assign or print it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `FacilityPenBoard.tsx` as the board's `renderPenCard` body moved verbatim: the same article id,
 * class strings, accent-border rules, occupant chips, feed-stock strip, maintenance strip, open-task line and
 * children order. The board still owns the edit draft, the assignment confirmation and the board filter; every
 * binding the old closure read arrives here as a prop with the same name, and the card delegates the editor and
 * the assign menu to `FacilityPenEditDraft` and `FacilityPenAssignment`.
 */

import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Package,
  Printer,
  QrCode,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { partitionCageAssignmentCandidates } from '../../domain/alerts';
import { formatHousingUnitTypeLabel } from '@askkim/cages/facilityBoard';
import type { FacilityPenCardModel } from '@askkim/cages/facilityBoard';
import type { Animal, CageLocation, FeedBatch, SpeciesProfile } from '../../domain/models';
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { FacilityPenAssignment, PendingCageAssignConfirm } from './FacilityPenAssignment';
import {
  buildEditDraftFromCage,
  CageEditDraft,
  FacilityPenEditDraft,
} from './FacilityPenEditDraft';

interface FacilityPenCardProps {
  pen: FacilityPenCardModel;
  highlightedCageId?: string | null;
  onClearHighlightedCage?: () => void;
  editingCageId: string | null;
  setEditingCageId: Dispatch<SetStateAction<string | null>>;
  editDraft: CageEditDraft | null;
  setEditDraft: Dispatch<SetStateAction<CageEditDraft | null>>;
  pendingCageAssignConfirm: PendingCageAssignConfirm | null;
  setPendingCageAssignConfirm: Dispatch<SetStateAction<PendingCageAssignConfirm | null>>;
  assignableAnimals: Animal[];
  feedBatches: FeedBatch[];
  speciesProfile: SpeciesProfile;
  actionLock: ReturnType<typeof useAsyncKeyedLock>;
  onOpenAnimal: (animalId: string) => void;
  onPrintCageCardsForAnimals: (
    animals: Animal[],
    titleContext: string,
    options?: { qr?: boolean }
  ) => void;
  onDeleteCage: (id: string) => void;
  onAssignAnimalToCage?: (animalId: string, nextCageLabel: string) => Promise<boolean | void> | void;
  handleUnassign: (cageId: string, animalId: string) => Promise<void>;
  handleLogMaintenanceDone: (cage: CageLocation) => Promise<void>;
  handleAdjustFeedStock: (cage: CageLocation, delta: number) => Promise<void>;
  handleQuickAssign: (cage: CageLocation, animalId: string) => Promise<void>;
  moveMode?: boolean;
  pickedAnimalId?: string | null;
  swapMode?: boolean;
  swapFirstPenLabel?: string | null;
  onPickUpAnimal?: (animalId: string, animalName: string) => void;
  onPlaceInPen?: (cage: CageLocation) => Promise<void> | void;
  onSelectSwapPen?: (cage: CageLocation) => Promise<void> | void;
  confirmPenCageAssign: () => Promise<void>;
  savePenEditedCage: (cage: CageLocation) => Promise<void>;
  feedEnabled: boolean;
  cageCardsEnabled: boolean;
  qrCodesEnabled: boolean;
  tasksEnabled: boolean;
}

export function FacilityPenCard({
  pen,
  highlightedCageId,
  onClearHighlightedCage,
  editingCageId,
  setEditingCageId,
  editDraft,
  setEditDraft,
  pendingCageAssignConfirm,
  setPendingCageAssignConfirm,
  assignableAnimals,
  feedBatches,
  speciesProfile,
  actionLock,
  onOpenAnimal,
  onPrintCageCardsForAnimals,
  onDeleteCage,
  onAssignAnimalToCage,
  handleUnassign,
  handleLogMaintenanceDone,
  handleAdjustFeedStock,
  handleQuickAssign,
  moveMode,
  pickedAnimalId,
  swapMode,
  swapFirstPenLabel,
  onPickUpAnimal,
  onPlaceInPen,
  onSelectSwapPen,
  confirmPenCageAssign,
  savePenEditedCage,
  feedEnabled,
  cageCardsEnabled,
  qrCodesEnabled,
  tasksEnabled,
}: FacilityPenCardProps) {
    const { cage, occupancy, maintenance, feed, unitType, openLinkedTasks } = pen;
    const isHighlighted = highlightedCageId === cage.id;
    const isEditing = editingCageId === cage.id && editDraft !== null;
    const { candidateAnimals, unassignedCandidates, otherCageCandidates } =
      partitionCageAssignmentCandidates(assignableAnimals, cage.label);
    const pendingConfirm =
      pendingCageAssignConfirm?.cageId === cage.id ? pendingCageAssignConfirm : null;

    const accentBorder = occupancy.isOverCapacity
      ? 'border-l-[var(--workspace-danger)]'
      : occupancy.isAtCapacity
        ? 'border-l-[var(--workspace-terracotta)]'
        : occupancy.occupantCount > 0
          ? 'border-l-[var(--workspace-sage)]'
          : 'border-l-[var(--workspace-border)]';

    return (
      <article
        key={cage.id}
        id={`facility-pen-${cage.id}`}
        className={`rounded-xl border border-l-4 ${accentBorder} ${
          isHighlighted
            ? 'border-[var(--workspace-sage)] ring-2 ring-[var(--workspace-sage)]/40 bg-[var(--workspace-sage-tint)]/35'
            : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
        } p-3 space-y-2 text-xs transition-colors`}
      >
        {/* Top Row: Pen label, unit type, capacity, actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono font-semibold text-sm text-[var(--workspace-ink)]">
                {cage.label.trim()}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[10px] font-medium text-[var(--workspace-muted)]">
                {formatHousingUnitTypeLabel(unitType)}
              </span>
              <span
                className={`font-mono tabular-nums inline-flex items-center gap-1 ${
                  occupancy.isOverCapacity
                    ? 'font-semibold text-[var(--workspace-danger)]'
                    : occupancy.isAtCapacity
                      ? 'font-semibold text-[var(--workspace-terracotta)]'
                      : 'text-[var(--workspace-muted)]'
                }`}
              >
                {occupancy.isOverCapacity && (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                {occupancy.ratioLabel}
              </span>
            </div>

            {isHighlighted && onClearHighlightedCage && (
              <div className="flex items-center gap-2 text-[11px] text-[var(--workspace-sage)] font-medium">
                <span>Opened via scanned pen link</span>
                <button
                  type="button"
                  onClick={onClearHighlightedCage}
                  className="underline hover:opacity-80"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {occupancy.occupants.length > 0 && cageCardsEnabled && (
              <button
                type="button"
                onClick={() =>
                  onPrintCageCardsForAnimals(
                    occupancy.occupants,
                    cage.label,
                    { qr: false }
                  )
                }
                aria-label={`Print cage cards for ${cage.label}`}
                title={`Print cage card${occupancy.occupants.length === 1 ? '' : 's'} for ${cage.label}`}
                className="min-h-[32px] min-w-[32px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {occupancy.occupants.length > 0 && qrCodesEnabled && (
              <button
                type="button"
                onClick={() =>
                  onPrintCageCardsForAnimals(
                    occupancy.occupants,
                    cage.label
                  )
                }
                aria-label={`Print QR cage cards for ${cage.label}`}
                title={`Print QR cage card${occupancy.occupants.length === 1 ? '' : 's'} for ${cage.label}`}
                className="min-h-[32px] min-w-[32px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isEditing) {
                  setEditingCageId(null);
                  setEditDraft(null);
                } else {
                  setEditingCageId(cage.id);
                  setEditDraft(buildEditDraftFromCage(cage));
                }
              }}
              aria-label={`Edit ${cage.label} pen details`}
              title={feedEnabled ? 'Edit pen, feedlot & maintenance' : 'Edit pen & maintenance'}
              className="min-h-[32px] min-w-[32px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (editingCageId === cage.id) {
                  setEditingCageId(null);
                  setEditDraft(null);
                }
                if (pendingCageAssignConfirm?.cageId === cage.id) {
                  setPendingCageAssignConfirm(null);
                }
                onDeleteCage(cage.id);
              }}
              aria-label={`Remove location ${cage.label}`}
              title={`Remove ${cage.label}`}
              className="min-h-[32px] min-w-[32px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Occupant chips */}
        {occupancy.occupants.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {occupancy.occupants.map((occ) => {
              const unassignBusy = actionLock.isKeyLocked(`unassign:${occ.id}`);
              return (
                <span
                  key={occ.id}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 py-0.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (moveMode && onPickUpAnimal) {
                        onPickUpAnimal(occ.id, occ.name);
                      } else {
                        onOpenAnimal(occ.id);
                      }
                    }}
                    className={`font-medium text-left ${
                      moveMode
                        ? 'hover:text-[var(--workspace-sage)] underline'
                        : 'hover:text-[var(--workspace-sage)] hover:underline'
                    } ${pickedAnimalId === occ.id ? 'text-[var(--workspace-sage)] font-semibold' : ''}`}
                  >
                    {occ.name}
                    {occ.tattoo ? (
                      <span className="font-mono text-[10.5px] text-[var(--workspace-muted)] ml-1">
                        ({occ.tattoo})
                      </span>
                    ) : null}
                  </button>
                  {onAssignAnimalToCage && (
                    <button
                      type="button"
                      disabled={unassignBusy}
                      onClick={() => void handleUnassign(cage.id, occ.id)}
                      aria-label={`Remove ${occ.name} from ${cage.label}`}
                      title={`Remove ${occ.name} from ${cage.label}`}
                      className="min-h-[24px] min-w-[24px] rounded text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center disabled:opacity-45"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        ) : (
          <div className="text-[11px] text-[var(--workspace-muted)] italic">Open / Unassigned</div>
        )}

        {/* Move / swap mode actions */}
        {(moveMode || swapMode) && (
          <div className="flex flex-wrap items-center gap-2">
            {moveMode && pickedAnimalId && onPlaceInPen && (
              <button
                type="button"
                onClick={() => void onPlaceInPen(cage)}
                className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1.5"
              >
                Place here
              </button>
            )}
            {swapMode && onSelectSwapPen && (
              <button
                type="button"
                onClick={() => void onSelectSwapPen(cage)}
                className={`min-h-11 px-3 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 ${
                  swapFirstPenLabel === cage.label
                    ? 'bg-[var(--workspace-sage)] border-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                {swapFirstPenLabel === cage.label ? 'Selected' : 'Select this pen'}
              </button>
            )}
          </div>
        )}

        {/* Feedlot Inventory Link */}
        {feedEnabled && feed.hasFeedLink && (
          <div
            className={`rounded-lg border px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] ${
              feed.isLowStock
                ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/60'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)]'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 font-medium text-[var(--workspace-ink)]">
                <Package className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                <span className="truncate">{feed.feedLotName || 'Linked Feed'}</span>
                {feed.isLowStock && (
                  <span className="font-semibold text-[var(--workspace-danger)] shrink-0">
                    {feed.isDepleted ? 'Out of stock' : 'Low Stock'}
                  </span>
                )}
              </div>
              <div className="text-[10.5px] text-[var(--workspace-muted)] flex flex-wrap gap-x-2">
                {(feed.stockRemaining > 0 || feed.lowThreshold > 0) && (
                  <span className="font-mono tabular-nums">{feed.stockSummaryLabel}</span>
                )}
                {feed.dailyRationNote && <span>Ration: {feed.dailyRationNote}</span>}
              </div>
            </div>
            {(feed.stockRemaining > 0 || feed.lowThreshold > 0) && (
              <div className="inline-flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={actionLock.isKeyLocked(`feed:${cage.id}`) || feed.stockRemaining <= 0}
                  onClick={() => void handleAdjustFeedStock(cage, -1)}
                  aria-label={`Decrease feed stock for ${cage.label}`}
                  className="min-h-[26px] min-w-[26px] rounded border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] font-mono font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-40"
                >
                  −1
                </button>
                <button
                  type="button"
                  disabled={actionLock.isKeyLocked(`feed:${cage.id}`)}
                  onClick={() => void handleAdjustFeedStock(cage, 1)}
                  aria-label={`Increase feed stock for ${cage.label}`}
                  className="min-h-[26px] min-w-[26px] rounded border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] font-mono font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-40"
                >
                  +1
                </button>
              </div>
            )}
          </div>
        )}

        {/* Recurring Maintenance Schedule */}
        {maintenance.hasSchedule && (
          <div
            className={`rounded-lg border px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] ${
              maintenance.state === 'overdue'
                ? 'border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)]/75'
                : maintenance.state === 'due_today' || maintenance.state === 'unlogged'
                  ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/45'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)]'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 font-medium text-[var(--workspace-ink)]">
                <Wrench className="w-3.5 h-3.5 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
                <span className="truncate">{maintenance.taskLabel}</span>
              </div>
              <div
                className={`text-[10.5px] font-mono tabular-nums ${
                  maintenance.state === 'overdue'
                    ? 'text-[var(--workspace-danger)] font-semibold'
                    : maintenance.needsAttention
                      ? 'text-[var(--workspace-terracotta)] font-semibold'
                      : 'text-[var(--workspace-muted)]'
                }`}
              >
                {maintenance.statusText}
              </div>
            </div>
            <button
              type="button"
              disabled={actionLock.isKeyLocked(`maint:${cage.id}`)}
              onClick={() => void handleLogMaintenanceDone(cage)}
              className="min-h-[28px] px-2.5 py-1 rounded-md bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1 hover:opacity-95 disabled:opacity-55 shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Log Done
            </button>
          </div>
        )}

        {/* Open Linked Tasks Summary */}
        {tasksEnabled && openLinkedTasks.length > 0 && (
          <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="font-mono font-semibold text-[var(--workspace-ink)] whitespace-nowrap">
              {openLinkedTasks.length} open task{openLinkedTasks.length === 1 ? '' : 's'}:
            </span>
            <span className="min-w-0 break-words">{openLinkedTasks[0].title}</span>
          </div>
        )}

        {isEditing && editDraft && (
          <FacilityPenEditDraft
            cage={cage}
            editDraft={editDraft}
            setEditDraft={setEditDraft}
            setEditingCageId={setEditingCageId}
            feedBatches={feedBatches}
            actionLock={actionLock}
            savePenEditedCage={savePenEditedCage}
            feedEnabled={feedEnabled}
          />
        )}

        {/* Quick Occupant Assignment Dropdown + IMP-028 Soft Over-Capacity Confirmation */}
        <FacilityPenAssignment
          cage={cage}
          speciesProfile={speciesProfile}
          onAssignAnimalToCage={onAssignAnimalToCage}
          candidateAnimals={candidateAnimals}
          unassignedCandidates={unassignedCandidates}
          otherCageCandidates={otherCageCandidates}
          actionLock={actionLock}
          handleQuickAssign={handleQuickAssign}
          pendingConfirm={pendingConfirm}
          confirmPenCageAssign={confirmPenCageAssign}
          setPendingCageAssignConfirm={setPendingCageAssignConfirm}
        />
      </article>
    );
}
