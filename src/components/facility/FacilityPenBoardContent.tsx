/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Package, Plus, Printer, QrCode, X } from 'lucide-react';
import type { Dispatch, ReactNode, RefObject, SetStateAction } from 'react';
import type {
  FacilityBoardFilter,
  FacilityBoardModel,
  FacilityPenCardModel,
} from '@askkim/cages/facilityBoard';
import type { DownsizePreviewResult } from '../../domain/downsizePreview';
import {
  buildBarnSitterSheetHtml,
  type Animal,
  type CageLocation,
  type SpeciesProfile,
} from '../../domain/models';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';

interface FacilityPenBoardContentProps {
  filter: FacilityBoardFilter;
  setFilter: Dispatch<SetStateAction<FacilityBoardFilter>>;
  selectedSectionKey: string;
  setSelectedSectionKey: Dispatch<SetStateAction<string>>;
  boardModel: FacilityBoardModel;
  visibleSections: FacilityBoardModel['sections'];
  allOccupiedAnimals: Animal[];
  cageCardsEnabled: boolean;
  qrCodesEnabled: boolean;
  feedEnabled: boolean;
  speciesProfile: SpeciesProfile;
  onPrintCageCardsForAnimals: (
    animals: Animal[],
    titleContext: string,
    options?: { qr?: boolean }
  ) => void;
  onOpenFeedLedger?: () => void;
  scheduleNextTaskOnMaint: boolean;
  setScheduleNextTaskOnMaint: Dispatch<SetStateAction<boolean>>;
  moveMode: boolean;
  setMoveMode: Dispatch<SetStateAction<boolean>>;
  setPickedAnimalId: Dispatch<SetStateAction<string | null>>;
  swapMode: boolean;
  setSwapMode: Dispatch<SetStateAction<boolean>>;
  swapFirstPenLabel: string | null;
  setSwapFirstPenLabel: Dispatch<SetStateAction<string | null>>;
  moveFeedback: string;
  setMoveFeedback: Dispatch<SetStateAction<string>>;
  downsizeOpen: boolean;
  setDownsizeOpen: Dispatch<SetStateAction<boolean>>;
  downsizeToggleRef: RefObject<HTMLButtonElement | null>;
  downsizePreviewResult: DownsizePreviewResult;
  downsizeSelected: Set<string>;
  setDownsizeSelected: Dispatch<SetStateAction<Set<string>>>;
  animals: Animal[];
  cages: CageLocation[];
  isKeyLocked: (key: string) => boolean;
  onRegisterUnregisteredCage: (label: string, animalCount: number) => void | Promise<void>;
  onShowCareSheet: (preview: { title: string; filename: string; html: string }) => void;
  fullScreen: boolean;
  renderPenCard: (pen: FacilityPenCardModel) => ReactNode;
}

export function FacilityPenBoardContent({
  filter,
  setFilter,
  selectedSectionKey,
  setSelectedSectionKey,
  boardModel,
  visibleSections,
  allOccupiedAnimals,
  cageCardsEnabled,
  qrCodesEnabled,
  feedEnabled,
  speciesProfile,
  onPrintCageCardsForAnimals,
  onOpenFeedLedger,
  scheduleNextTaskOnMaint,
  setScheduleNextTaskOnMaint,
  moveMode,
  setMoveMode,
  setPickedAnimalId,
  swapMode,
  setSwapMode,
  swapFirstPenLabel,
  setSwapFirstPenLabel,
  moveFeedback,
  setMoveFeedback,
  downsizeOpen,
  setDownsizeOpen,
  downsizeToggleRef,
  downsizePreviewResult,
  downsizeSelected,
  setDownsizeSelected,
  animals,
  cages,
  isKeyLocked,
  onRegisterUnregisteredCage,
  onShowCareSheet,
  fullScreen,
  renderPenCard,
}: FacilityPenBoardContentProps) {
  return (
    <div className="space-y-3">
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
                onShowCareSheet({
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
                  disabled={isKeyLocked(`register:${u.labelKey}`)}
                  onClick={() => void onRegisterUnregisteredCage(u.label, u.animals.length)}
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
}

export function FullScreenFacilityBoardShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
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
