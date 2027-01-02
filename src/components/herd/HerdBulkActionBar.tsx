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
import { Suspense, useRef, useState } from 'react';
import type React from 'react';
import type { ComponentProps } from 'react';
import { Archive, ArchiveRestore, ArrowRightLeft, Columns2, Download, FileText, Printer, Store, Trash2, TrendingUp } from 'lucide-react';
import { AnimalSubsetExportPanel } from '../AnimalSubsetExportPanel';
import { SALE_SHEET_MAX_ANIMALS, SALE_SHEET_MIN_ANIMALS } from '../../domain/breederShowcase';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, AnimalPhoto, WeightUnit } from '../../domain/models';
import type { BulkHerdUpdateResult } from '../../domain/bulkHerdUpdates';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { BuyerShowcaseView, type BuyerShowcaseAnimal } from '../for-sale/BuyerShowcaseView';
import { SaveFailureNotice } from '../SaveFailureNotice';
import { useUndoToast } from '../../hooks/useUndoToast';
import { UndoToastBanner } from '../common/UndoToastBanner';
import type { ArchiveUndoRecord } from '../../hooks/workspaceStore/useAnimalsCrud';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';

const BulkAssignCageDialog = retryableLazyNamedRoute<
  ComponentProps<typeof import('./HerdBulkActionDialogs')['BulkAssignCageDialog']>
>(() => import('./HerdDeferredDialogs'), 'BulkAssignCageDialog', 'Assign Cage');
const BulkSetStatusDialog = retryableLazyNamedRoute<
  ComponentProps<typeof import('./HerdBulkActionDialogs')['BulkSetStatusDialog']>
>(() => import('./HerdDeferredDialogs'), 'BulkSetStatusDialog', 'Set Status');
const BulkLogGroupCareDialog = retryableLazyNamedRoute<
  ComponentProps<typeof import('./HerdBulkActionDialogs')['BulkLogGroupCareDialog']>
>(() => import('./HerdDeferredDialogs'), 'BulkLogGroupCareDialog', 'Log Group Care');

const SHARED_CLASS_1 = 'min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap';
const SALE_SHEET_BUTTON_CLASS = `${SHARED_CLASS_1} disabled:opacity-50 disabled:cursor-not-allowed`;
/** The booth stays usable on a tablet with a big tick set, and never on a whole-herd tick. */
const BUYER_SHOWCASE_MAX_ANIMALS = 20;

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
  /** The species animals the checked ids resolve against for the three bulk update dialogs. */
  animals?: readonly Animal[];
  /** The active weight unit shown in the Log Group Care dialog. */
  weightUnit?: WeightUnit;
  /** Stored photos offered by the Export Selected preview (opt-in, off by default). */
  animalPhotos?: readonly AnimalPhoto[];
  onCompareTwo?: (
    firstId: string,
    secondId: string,
    triggerEl?: HTMLButtonElement | null
  ) => void;
}

type AppliedAnimalResult = Extract<
  BulkHerdUpdateResult,
  { ok: true; action: 'assignCage' | 'setStatus' }
>;
type AppliedCareResult = Extract<
  BulkHerdUpdateResult,
  { ok: true; action: 'logGroupWeightOrCare' }
>;

interface BulkUndoItem {
  animalId: string;
  action: 'assignCage' | 'setStatus';
  original: Animal;
  hadForSale: boolean;
}

interface BulkConfirmation {
  message: string;
  undo?: BulkUndoItem[];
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
  animals = [],
  weightUnit = 'lbs_oz',
  animalPhotos = [],
  onCompareTwo,
}: HerdBulkActionBarProps) {
  const undoToast = useUndoToast(8000);
  const exportTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [showExportPreview, setShowExportPreview] = useState(false);
  const saleSheetTooMany = checkedIds.length > SALE_SHEET_MAX_ANIMALS;
  const saleSheetReady =
    checkedIds.length >= SALE_SHEET_MIN_ANIMALS && !saleSheetTooMany;
  const [activeDialog, setActiveDialog] = useState<'cage' | 'status' | 'care' | null>(null);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const showcaseAnimals: BuyerShowcaseAnimal[] = animals
    .filter((animal) => checkedIds.includes(animal.id))
    .map((animal) => {
      const photo = animalPhotos.find((candidate) => candidate.animalId === animal.id);
      return {
        id: animal.id,
        name: animal.name,
        tag: animal.tattoo || undefined,
        sex: animal.sex,
        species: animal.species,
        breed: animal.breed,
        variety: animal.variety,
        ageLabel: animal.birthDateIso || undefined,
        photoUrl: photo ? photo.thumbnailDataUrl || photo.dataUrl : undefined,
        askingPrice: animal.askingPriceCents
          ? `$${(animal.askingPriceCents / 100).toFixed(2)}`
          : undefined,
      };
    });
  const [confirmation, setConfirmation] = useState<BulkConfirmation | null>(null);

  const applyAnimalBulk = async (
    result: AppliedAnimalResult,
    describe: (count: number) => string
  ) => {
    const totalSelected = result.patches.length + result.skippedIds.length;
    const undoItems: BulkUndoItem[] = [];
    const failedNames: string[] = [];
    for (const patch of result.patches) {
      const animal = animals.find((entry) => entry.id === patch.animalId);
      if (!animal) {
        failedNames.push(patch.animalName);
        continue;
      }
      try {
        const saved = await store.saveAnimal({ ...animal, ...patch.changes });
        if (saved === null) failedNames.push(patch.animalName);
        else {
          undoItems.push({
            animalId: animal.id,
            action: result.action,
            original: animal,
            hadForSale: 'forSale' in patch.changes,
          });
        }
      } catch {
        // Counted and named in the confirmation below; one failed row never stops the batch.
        failedNames.push(patch.animalName);
      }
    }
    const updatedCount = undoItems.length;
    const notSaved = failedNames.length + result.skippedIds.length;
    if (updatedCount === 0) {
      setConfirmation({
        message: `Updated 0 of ${totalSelected} selected ${totalSelected === 1 ? 'animal' : 'animals'}. Nothing was saved.`,
      });
      return;
    }
    const message = `${describe(updatedCount)}${
      notSaved > 0 ? ` ${notSaved} of ${totalSelected} could not be saved.` : ''
    }`;
    setConfirmation({ message, undo: undoItems });
    if (notSaved === 0) {
      setCheckedIds([]);
      setConfirmBatchDelete(false);
    }
  };

  const applyAnimalUpdate = async (result: AppliedAnimalResult) => {
    const changes = result.patches[0]?.changes;
    let describe: (count: number) => string;
    if (result.action === 'assignCage') {
      const cageLocation = changes?.cageLocation ?? '';
      describe = (count) =>
        `Updated ${count} selected ${count === 1 ? 'animal' : 'animals'}: cage set to “${cageLocation}”.`;
    } else {
      const status = changes?.status ?? '';
      const saleNote =
        changes && 'forSale' in changes
          ? changes.forSale
            ? ', marked For Sale'
            : ', removed from For Sale'
          : '';
      describe = (count) =>
        `Updated ${count} selected ${count === 1 ? 'animal' : 'animals'}: status set to ${status}${saleNote}.`;
    }
    await applyAnimalBulk(result, describe);
    setActiveDialog(null);
  };

  // The herd store has no batch care writer, so each entry goes through the existing single-entry
  // care writer one animal at a time; failures are counted and named, never hidden.
  const applyCareUpdate = async (result: AppliedCareResult) => {
    const totalSelected = result.careLogs.length + result.skippedIds.length;
    const failedNames: string[] = [];
    let savedCount = 0;
    for (const entry of result.careLogs) {
      try {
        const saved = await store.addCareLog(entry.draft);
        if (saved === false) failedNames.push(entry.animalName);
        else savedCount += 1;
      } catch {
        // Counted and named in the confirmation below; the next animal still gets its entry.
        failedNames.push(entry.animalName);
      }
    }
    const notSaved = failedNames.length + result.skippedIds.length;
    if (savedCount === 0) {
      setConfirmation({
        message: `Logged 0 of ${totalSelected} selected ${totalSelected === 1 ? 'animal' : 'animals'}. Storage refused the save${failedNames.length > 0 ? `: ${failedNames.join(', ')}` : ''}.`,
      });
    } else if (notSaved === 0) {
      setConfirmation({
        message: `Logged group care for ${savedCount} selected ${savedCount === 1 ? 'animal' : 'animals'}: ${result.careLogs[0]?.draft.type ?? 'Care'} added to each care journal. Each entry can be edited or removed in the animal’s care journal.`,
      });
    } else {
      setConfirmation({
        message: `Logged group care for ${savedCount} of ${totalSelected} selected animals. ${notSaved} could not be saved — storage refused the save${failedNames.length > 0 ? `: ${failedNames.join(', ')}` : ''}.`,
      });
    }
    if (savedCount > 0 && notSaved === 0) {
      setCheckedIds([]);
      setConfirmBatchDelete(false);
    }
    setActiveDialog(null);
  };

  const handleUndo = async () => {
    const undoItems = confirmation?.undo;
    if (!undoItems || undoItems.length === 0) return;
    let restored = 0;
    for (const item of undoItems) {
      const current = animals.find((entry) => entry.id === item.animalId) ?? item.original;
      const inverse =
        item.action === 'assignCage'
          ? { cageLocation: item.original.cageLocation }
          : {
              status: item.original.status,
              ...(item.hadForSale ? { forSale: item.original.forSale } : {}),
            };
      try {
        const saved = await store.saveAnimal({ ...current, ...inverse });
        if (saved !== null) restored += 1;
      } catch {
        // The message below reports the restored count, so a failed undo stays visible.
        continue;
      }
    }
    setConfirmation({
      message: `Undid the bulk change on ${restored} of ${undoItems.length} selected ${undoItems.length === 1 ? 'animal' : 'animals'}.`,
    });
  };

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
            ref={exportTriggerRef}
            type="button"
            onClick={() => setShowExportPreview(true)}
            title="Preview and download a JSON subset of the selected animals plus their linked ancestors"
            className={SHARED_CLASS_1}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Selected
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

          {checkedIds.length === 2 && onCompareTwo && (
            <button
              type="button"
              onClick={(e) => onCompareTwo(checkedIds[0], checkedIds[1], e.currentTarget)}
              className={SHARED_CLASS_1}
            >
              <Columns2 className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Compare 2
            </button>
          )}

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

          {isModulePanelOn('for-sale') &&
            checkedIds.length > 0 &&
            checkedIds.length <= BUYER_SHOWCASE_MAX_ANIMALS && (
              <button
                type="button"
                onClick={() => setShowcaseOpen(true)}
                title={`Open a read-only booth for ${checkedIds.length} selected animals`}
                className={SHARED_CLASS_1}
              >
                <Store className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                Buyer Showcase
              </button>
            )}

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
                    const count = checkedIds.length;
                    void store.archiveAnimals(
                      checkedIds,
                      to,
                      (records: ArchiveUndoRecord[]) => {
                        if (records.length === 0) return;
                        const label = to
                          ? `Archived ${records.length} ${speciesProfile.name}${records.length === 1 ? '' : 's'}`
                          : `Restored ${records.length} ${speciesProfile.name}${records.length === 1 ? '' : 's'}`;
                        undoToast.showUndo(label, async () => {
                          const res = await store.restoreAnimalsForUndo(records);
                          if (!res.ok) {
                            throw new Error(
                              res.reason ||
                                `Could not undo change for ${count} ${speciesProfile.name}${count === 1 ? '' : 's'}.`
                            );
                          }
                        });
                      }
                    );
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
            onClick={() => setActiveDialog('cage')}
            className={SHARED_CLASS_1}
          >
            Assign Cage
          </button>

          <button
            type="button"
            onClick={() => setActiveDialog('status')}
            className={SHARED_CLASS_1}
          >
            Set Status
          </button>

          <button
            type="button"
            onClick={() => setActiveDialog('care')}
            className={SHARED_CLASS_1}
          >
            Log Group Care
          </button>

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

    {showExportPreview && checkedIds.length > 0 && (
      <AnimalSubsetExportPanel
        modal
        animals={animals}
        photos={animalPhotos}
        fixedSelectedIds={checkedIds}
        onClose={() => {
          setShowExportPreview(false);
          requestAnimationFrame(() => exportTriggerRef.current?.focus());
        }}
      />
    )}
    {activeDialog === 'cage' && checkedIds.length > 0 && (
      <InlineChunkBoundary label="the Assign Cage dialog">
        <Suspense fallback={null}>
          <BulkAssignCageDialog
            animals={animals}
            checkedIds={checkedIds}
            onApply={applyAnimalUpdate}
            onClose={() => setActiveDialog(null)}
          />
        </Suspense>
      </InlineChunkBoundary>
    )}
    {activeDialog === 'status' && checkedIds.length > 0 && (
      <InlineChunkBoundary label="the Set Status dialog">
        <Suspense fallback={null}>
          <BulkSetStatusDialog
            animals={animals}
            checkedIds={checkedIds}
            onApply={applyAnimalUpdate}
            onClose={() => setActiveDialog(null)}
          />
        </Suspense>
      </InlineChunkBoundary>
    )}
    {activeDialog === 'care' && checkedIds.length > 0 && (
      <InlineChunkBoundary label="the Log Group Care dialog">
        <Suspense fallback={null}>
          <BulkLogGroupCareDialog
            animals={animals}
            checkedIds={checkedIds}
            weightUnit={weightUnit}
            speciesName={speciesProfile.name}
            onApply={applyCareUpdate}
            onClose={() => setActiveDialog(null)}
          />
        </Suspense>
      </InlineChunkBoundary>
    )}

    {/* Outside the ticked-row guard: the selection clears after a bulk update, and the confirmation stays. */}
    {confirmation && (
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-[var(--workspace-ink)]"
        >
          {confirmation.message}
        </p>
        {confirmation.undo && confirmation.undo.length > 0 && (
          <button type="button" onClick={() => void handleUndo()} className={SHARED_CLASS_1}>
            Undo
          </button>
        )}
      </div>
    )}
    {showcaseOpen && (
      <BuyerShowcaseView animals={showcaseAnimals} onClose={() => setShowcaseOpen(false)} />
    )}
    <SaveFailureNotice scope="herd" />
    <UndoToastBanner
      action={undoToast.current}
      error={undoToast.error}
      onUndo={undoToast.triggerUndo}
      onDismiss={undoToast.dismiss}
      onDismissError={undoToast.dismissError}
    />
    </>
  );
}
