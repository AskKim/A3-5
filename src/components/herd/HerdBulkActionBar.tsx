/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The bar that appears when herd rows are ticked — archive, restore, growth
 * compare, batch print and the two-step delete.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `HerdScreen.tsx` on 2026-12-02 (IMP-559). The screen owns the
 * ticked-id set, the confirm flag and the batch handlers; this module renders the same element tree
 * and keeps the same guards, so nothing about the flow moved.
 */
import type React from 'react';
import { Archive, ArchiveRestore, ArrowRightLeft, FileText, Printer, Trash2, TrendingUp } from 'lucide-react';
import { SALE_SHEET_MAX_ANIMALS, SALE_SHEET_MIN_ANIMALS } from '../../domain/saleSheetExport';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { SaveFailureNotice } from '../SaveFailureNotice';

const SHARED_CLASS_1 = 'min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap';
const SALE_SHEET_BUTTON_CLASS = `${SHARED_CLASS_1} disabled:opacity-50 disabled:cursor-not-allowed`;

interface HerdBulkActionBarProps {
  checkedIds: string[];
  setCheckedIds: React.Dispatch<React.SetStateAction<string[]>>;
  confirmBatchDelete: boolean;
  setConfirmBatchDelete: React.Dispatch<React.SetStateAction<boolean>>;
  statusFilter?: 'Active' | 'Cull' | 'Archived';
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  store: HerdScreenStore;
  openBatchPrintPreview: () => void;
  /** The tick sheet: one portrait page, one line per animal, twelve to a sheet. */
  openStockSheetPreview: () => void;
  /** The sale-ready showcase page: one offline .html sheet for 2 to 8 selected animals. */
  openSaleSheetPreview: () => void;
  onDeleteAnimalsBatch: (animalIds: string[]) => void;
  setMigrationModalState: React.Dispatch<
    React.SetStateAction<{ mode: 'single' | 'multi-select'; animalIds: string[] } | null>
  >;
}

export function HerdBulkActionBar({
  checkedIds,
  setCheckedIds,
  confirmBatchDelete,
  setConfirmBatchDelete,
  statusFilter,
  speciesProfile,
  store,
  openBatchPrintPreview,
  openStockSheetPreview,
  openSaleSheetPreview,
  onDeleteAnimalsBatch,
  setMigrationModalState,
}: HerdBulkActionBarProps) {
  const saleSheetTooMany = checkedIds.length > SALE_SHEET_MAX_ANIMALS;
  const saleSheetReady =
    checkedIds.length >= SALE_SHEET_MIN_ANIMALS && !saleSheetTooMany;
  return (
    <>
  {checkedIds.length > 0 && (
    <div className="max-sm:order-3 bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl px-4 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold font-mono tabular-nums">
          {checkedIds.length} {speciesProfile.name}
          {checkedIds.length === 1 ? '' : 's'} selected
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openBatchPrintPreview}
            title={`Print ${isAppRouteEnabled('cage-cards') ? 'cage cards, ' : ''}4-up mini pedigree sheets, 4×6 photo cards, or stacked pedigrees in one pass`}
            className="min-h-11 px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Batch Print ({checkedIds.length})
          </button>

          <button
            type="button"
            onClick={openStockSheetPreview}
            title="Print a tick sheet: one portrait page, a tick box and one line for each of up to 12 selected animals"
            className={SHARED_CLASS_1}
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Tick Sheet (up to 12)
          </button>

          <button
            type="button"
            onClick={openSaleSheetPreview}
            disabled={!saleSheetReady}
            aria-describedby={saleSheetTooMany ? 'sale-sheet-limit-hint' : undefined}
            title={
              saleSheetTooMany
                ? `Sale Sheet fits ${SALE_SHEET_MIN_ANIMALS} to ${SALE_SHEET_MAX_ANIMALS} animals`
                : `Build one offline .html sale sheet for ${SALE_SHEET_MIN_ANIMALS} to ${SALE_SHEET_MAX_ANIMALS} selected animals`
            }
            className={SALE_SHEET_BUTTON_CLASS}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            Sale Sheet
          </button>

          {isAppRouteEnabled('growth') && store.openGrowthCompareForAnimals && (
            <button
              type="button"
              onClick={() => store.openGrowthCompareForAnimals(checkedIds)}
              className={SHARED_CLASS_1}
            >
              <TrendingUp className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Compare Rate of Gain ({checkedIds.length})
            </button>
          )}

          {([
            [statusFilter !== 'Archived', true, Archive, 'Move to Archived'],
            [statusFilter !== 'Active' && statusFilter !== 'Cull', false, ArchiveRestore, 'Restore to Active'],
          ] as const).map(
            ([show, to, Icon, text]) =>
              show && (
                <button
                  key={text}
                  type="button"
                  onClick={() => {
                    store.archiveAnimals(checkedIds, to);
                    setCheckedIds([]);
                    setConfirmBatchDelete(false);
                  }}
                  className={SHARED_CLASS_1}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {text}
                </button>
              )
          )}

          <button
            type="button"
            onClick={() =>
              setMigrationModalState({ mode: 'multi-select', animalIds: checkedIds })
            }
            className={SHARED_CLASS_1}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Move to Species
          </button>

          {confirmBatchDelete ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onDeleteAnimalsBatch(checkedIds);
                  setCheckedIds([]);
                  setConfirmBatchDelete(false);
                }}
                className="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold whitespace-nowrap"
              >
                Confirm Delete ({checkedIds.length})
              </button>
              <button
                type="button"
                onClick={() => setConfirmBatchDelete(false)}
                className="min-h-11 px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmBatchDelete(true)}
              className="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete Selected
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setCheckedIds([]);
              setConfirmBatchDelete(false);
            }}
            className="min-h-11 px-2.5 py-1.5 text-xs underline text-[var(--workspace-muted)]"
          >
            Clear
          </button>
        </div>
      </div>
      {saleSheetTooMany && (
        <p
          id="sale-sheet-limit-hint"
          className="text-xs text-[var(--workspace-muted)]"
        >
          Sale Sheet fits {SALE_SHEET_MIN_ANIMALS} to {SALE_SHEET_MAX_ANIMALS} animals. Select{' '}
          {SALE_SHEET_MAX_ANIMALS} or fewer to prepare one.
        </p>
      )}
      {confirmBatchDelete && (
        <p
          role="alert"
          className="text-xs text-[var(--workspace-danger)] bg-[var(--workspace-surface)] border border-[var(--workspace-danger)]/40 rounded-xl px-3 py-2"
        >
          Delete archives these animals and clears photos, weights, care logs, notes and cage. Backups: Hub → System Backup.
        </p>
      )}
    </div>
  )}

    {/* Outside the ticked-row guard: a failed archive clears the selection, and the line must stay. */}
    <SaveFailureNotice scope="herd" />
    </>
  );
}
