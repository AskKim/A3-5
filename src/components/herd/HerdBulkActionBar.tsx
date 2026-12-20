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
import { Archive, ArchiveRestore, ArrowRightLeft, Printer, Trash2, TrendingUp } from 'lucide-react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { SaveFailureNotice } from '../SaveFailureNotice';

export interface HerdBulkActionBarProps {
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
  onDeleteAnimalsBatch,
  setMigrationModalState,
}: HerdBulkActionBarProps) {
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
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Batch Print ({checkedIds.length})
          </button>

          <button
            type="button"
            onClick={openStockSheetPreview}
            title="Print a tick sheet: one portrait page, a tick box and one line for each of up to 12 selected animals"
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Tick Sheet (up to 12)
          </button>

          {isAppRouteEnabled('growth') && store.openGrowthCompareForAnimals && (
            <button
              type="button"
              onClick={() => store.openGrowthCompareForAnimals(checkedIds)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <TrendingUp className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Compare Rate of Gain ({checkedIds.length})
            </button>
          )}

          {statusFilter !== 'Archived' && (
            <button
              type="button"
              onClick={() => {
                store.archiveAnimals(checkedIds, true);
                setCheckedIds([]);
                // Archiving instead of deleting must drop the delete arm, or the next selection opens
                // with a red "Confirm Delete" waiting for a single click.
                setConfirmBatchDelete(false);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
              Move to Archived
            </button>
          )}

          {statusFilter !== 'Active' && statusFilter !== 'Cull' && (
            <button
              type="button"
              onClick={() => {
                store.archiveAnimals(checkedIds, false);
                setCheckedIds([]);
                setConfirmBatchDelete(false);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
              Restore to Active
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setMigrationModalState({ mode: 'multi-select', animalIds: checkedIds })
            }
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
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
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold whitespace-nowrap"
              >
                Confirm Delete ({checkedIds.length})
              </button>
              <button
                type="button"
                onClick={() => setConfirmBatchDelete(false)}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmBatchDelete(true)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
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
            className="min-h-[36px] px-2.5 py-1.5 text-xs underline text-[var(--workspace-muted)]"
          >
            Clear
          </button>
        </div>
      </div>
      {confirmBatchDelete && (
        <p
          role="alert"
          className="text-xs text-[var(--workspace-danger)] bg-[var(--workspace-surface)] border border-[var(--workspace-danger)]/40 rounded-xl px-3 py-2"
        >
          Deleting moves selected animals to Archived and clears their photos, weights, care logs, notes, and cage. Pedigree and breeding links keep a marker. Backups live in Hub → System Backup.
        </p>
      )}
    </div>
  )}

    {/* Outside the ticked-row guard: a failed archive clears the selection, and the line must stay. */}
    <SaveFailureNotice scope="herd" />
    </>
  );
}
