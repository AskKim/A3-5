/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The values and handlers behind the economics overlay modals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Per-render derivations and state handlers shared by the split modal parts under
 * `src/components/economics/economicsModals/`. No React state or effects live here.
 */
import { sanitizeSafeRasterImageDataUrl } from '@askkim/pedigree-host/domain/inputSanitization';
import { LEDGER_CATEGORY_OPTIONS } from '@askkim/pedigree-host/domain/models';
import type { LedgerCategory } from '@askkim/pedigree-host/domain/models';
import {
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '@askkim/pedigree-host/domain/models/weightInput';
import { formatYouthBooksLabel } from '../EconomicsHeaderBar';
import type {
  LedgerFormDraft,
  ProcessingFormDraft,
  YouthProjectFormDraft,
} from '../ledgerDrafts';
import type { EconomicsModalsProps } from './shared';

export function useEconomicsModals(props: EconomicsModalsProps) {
  const {
    hydratedLightboxReceipt,
    ledgerDraft,
    lightboxEntry,
    procDraft,
    setLedgerDraft,
    setLedgerModalOpen,
    setLightboxEntry,
    setProcDraft,
    setProcModalOpen,
    setProjectDraft,
    setProjectModalOpen,
    setReportPreview,
    weightUnit,
    youthProjectBooks,
    youth4hBooksEnabled,
    youthFfaBooksEnabled,
  } = props;
  const youthBooksLabel = formatYouthBooksLabel(youth4hBooksEnabled, youthFfaBooksEnabled);
  const visibleYouthBooks = youthProjectBooks.filter((book) =>
    book.organization === '4-H' ? youth4hBooksEnabled : youthFfaBooksEnabled
  );
  const projectOrgFieldLabel =
    youth4hBooksEnabled && youthFfaBooksEnabled
      ? 'Club / FFA Chapter'
      : youthFfaBooksEnabled
        ? 'FFA Chapter'
        : 'Club / Chapter';
  const liveWeightUnit = procDraft.liveWeightUnit ?? weightUnit;
  const dressedWeightUnit = procDraft.dressedWeightUnit ?? weightUnit;
  const liveWeightMeta = getWeightInputMeta(liveWeightUnit);
  const dressedWeightMeta = getWeightInputMeta(dressedWeightUnit);
  const liveWeightError = getWeightInputError(procDraft.liveWeightInput, liveWeightUnit);
  const dressedWeightError = getWeightInputError(procDraft.dressedWeightInput, dressedWeightUnit);
  const liveWeightGrams = parseWeightInputToGrams(procDraft.liveWeightInput, liveWeightUnit);
  const dressedWeightGrams = parseWeightInputToGrams(
    procDraft.dressedWeightInput,
    dressedWeightUnit
  );
  const dressedExceedsLive = liveWeightGrams > 0 && dressedWeightGrams > liveWeightGrams;
  const ledgerReceiptPreview = sanitizeSafeRasterImageDataUrl(
    ledgerDraft.receiptPhotoThumbnailDataUrl || ledgerDraft.receiptPhotoDataUrl
  );
  const lightboxReceiptPreview = lightboxEntry
    ? sanitizeSafeRasterImageDataUrl(
        lightboxEntry.receiptPhotoDataUrl ||
          (hydratedLightboxReceipt && hydratedLightboxReceipt.entryId === lightboxEntry.id
            ? hydratedLightboxReceipt.dataUrl
            : undefined) ||
          lightboxEntry.receiptPhotoThumbnailDataUrl
      )
    : null;
  const patchLedgerDraft = (patch: Partial<LedgerFormDraft>) =>
    setLedgerDraft((prev) => ({ ...prev, ...patch }));
  const patchProcDraft = (patch: Partial<ProcessingFormDraft>) =>
    setProcDraft((prev) => ({ ...prev, ...patch }));
  const patchProjectDraft = (patch: Partial<YouthProjectFormDraft>) =>
    setProjectDraft((prev) => ({ ...prev, ...patch }));
  const changeLedgerCategory = (cat: LedgerCategory) => {
    const opt = LEDGER_CATEGORY_OPTIONS.find((o) => o.value === cat);
    setLedgerDraft((prev) => ({
      ...prev,
      category: cat,
      entryType: opt ? opt.defaultType : prev.entryType,
    }));
  };
  const swapProcWeights = () =>
    setProcDraft((prev) => {
      const liveUnit = prev.liveWeightUnit ?? weightUnit;
      const dressedUnit = prev.dressedWeightUnit ?? weightUnit;
      return {
        ...prev,
        liveWeightInput: prev.dressedWeightInput,
        dressedWeightInput: prev.liveWeightInput,
        liveWeightUnit: dressedUnit,
        dressedWeightUnit: liveUnit,
      };
    });
  const toggleProjectAnimal = (animalId: string, checked: boolean) =>
    setProjectDraft((prev) => ({
      ...prev,
      linkedAnimalIds: checked
        ? [...prev.linkedAnimalIds, animalId]
        : prev.linkedAnimalIds.filter((x) => x !== animalId),
    }));
  return {
    ...props,
    youthBooksLabel,
    visibleYouthBooks,
    projectOrgFieldLabel,
    liveWeightUnit,
    dressedWeightUnit,
    liveWeightMeta,
    dressedWeightMeta,
    liveWeightError,
    dressedWeightError,
    dressedExceedsLive,
    ledgerReceiptPreview,
    lightboxReceiptPreview,
    patchLedgerDraft,
    patchProcDraft,
    patchProjectDraft,
    changeLedgerCategory,
    swapProcWeights,
    toggleProjectAnimal,
    closeLedger: () => setLedgerModalOpen(false),
    closeLightbox: () => setLightboxEntry(null),
    closeProc: () => setProcModalOpen(false),
    closeProject: () => setProjectModalOpen(false),
    closeReport: () => setReportPreview(null),
  };
}

export type EconomicsModalsModel = ReturnType<typeof useEconomicsModals>;
