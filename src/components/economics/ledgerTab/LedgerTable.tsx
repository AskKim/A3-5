/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ledger entries table with its edit, receipt and two-step delete actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the ledger rows and shared delete prompt from `LedgerTabProps`.
 */

import type { LedgerTabProps } from './shared';
import { Edit3, ExternalLink, Plus, Receipt, Trash2 } from 'lucide-react';
import { ConfirmDeletePrompt } from '../../ConfirmDeletePrompt';
import { sanitizeSafeRasterImageDataUrl } from '../../../domain/inputSanitization';
import { getLedgerCategoryLabel } from '@askkim/pedigree-economics/economicsLedger';
import { formatCurrencyCents, formatReadableDate } from '../../../domain/models';
import { ledgerToDraft, makeEmptyLedgerDraft } from '../ledgerDrafts';
import { SampleDataModuleNote } from '../../SampleDataModuleNote';

export function LedgerTable(props: LedgerTabProps) {
  const {
    filteredLedgerEntries,
    herdById,
    breedingLabelById,
    currencyCode,
    confirmDeleteLedgerId,
    deleteLock,
    setLightboxEntry,
    onOpenAnimal,
    setLedgerDraft,
    setLedgerError,
    setLedgerModalOpen,
    setConfirmDeleteLedgerId,
    onDeleteLedgerEntry,
    ledgerSearch,
    ledgerTypeFilter,
    ledgerCategoryFilter,
    dateFromIso,
    dateToIso,
  } = props;

  const ledgerFilterActive =
    ledgerSearch.trim() !== '' ||
    ledgerTypeFilter !== 'all' ||
    ledgerCategoryFilter !== 'all' ||
    dateFromIso !== '' ||
    dateToIso !== '';

  if (filteredLedgerEntries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-6 text-center space-y-2">
        <p className="text-xs text-[var(--workspace-muted)]">
          {ledgerFilterActive
            ? 'No ledger entries match the current filter.'
            : 'No ledger entries yet. Record bedding, vet bills, equipment, show entries, or sales with compressed receipt photos.'}
          </p>
          <SampleDataModuleNote />
          <button
          type="button"
          onClick={() => {
            setLedgerDraft(makeEmptyLedgerDraft());
            setLedgerError(null);
            setLedgerModalOpen(true);
          }}
          className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add First Ledger Entry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {filteredLedgerEntries.map((entry) => {
        const safeThumb = sanitizeSafeRasterImageDataUrl(
          entry.receiptPhotoThumbnailDataUrl || entry.receiptPhotoDataUrl
        );
        const linkedAnimal = entry.linkedAnimalId
          ? herdById.get(entry.linkedAnimalId)
          : undefined;
        const linkedBreedingLabel = entry.linkedBreedingId
          ? breedingLabelById.get(entry.linkedBreedingId)
          : undefined;
        const deleting = deleteLock.isKeyLocked(`ledger:${entry.id}`);

        return (
          <div
            key={entry.id}
            className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              {safeThumb ? (
                <button
                  type="button"
                  onClick={() => setLightboxEntry(entry)}
                  aria-label={`View receipt photo for ${entry.title}`}
                  className="w-12 h-12 rounded-lg overflow-hidden border border-[var(--workspace-border)] shrink-0 hover:opacity-90"
                >
                  <img
                    src={safeThumb}
                    alt={`Receipt thumbnail for ${entry.title}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ) : (
                <div className="w-12 h-12 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] flex items-center justify-center shrink-0 text-[var(--workspace-muted)]">
                  <Receipt className="w-5 h-5" aria-hidden="true" />
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[var(--workspace-ink)]">
                    {entry.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      entry.entryType === 'income'
                        ? 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)]'
                        : 'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)]'
                    }`}
                  >
                    {entry.entryType === 'income' ? 'Income' : 'Expense'} ·{' '}
                    {getLedgerCategoryLabel(entry.category)}
                  </span>
                </div>

                <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span>{formatReadableDate(entry.dateIso)}</span>
                  {entry.vendorOrParty && <span className="privacy-sensitive">Party: {entry.vendorOrParty}</span>}
                  {linkedAnimal && (
                    <button
                      type="button"
                      onClick={() => onOpenAnimal(linkedAnimal.id)}
                      className="underline text-[var(--workspace-sage)] inline-flex items-center gap-0.5"
                    >
                      {linkedAnimal.name}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  {linkedBreedingLabel && <span>Litter: {linkedBreedingLabel}</span>}
                </div>

                {entry.notes && (
                  <p className="text-[11px] text-[var(--workspace-muted)] break-words">
                    {entry.notes}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
              <span
                className={`text-sm font-bold font-mono tabular-nums ${
                  entry.entryType === 'income'
                    ? 'text-[var(--workspace-sage)]'
                    : 'text-[var(--workspace-ink)]'
                }`}
              >
                {entry.entryType === 'income' ? '+' : '-'}
                <span className="privacy-sensitive">{formatCurrencyCents(entry.amountCents, currencyCode)}</span>
              </span>

              <button
                type="button"
                onClick={() => {
                  setLedgerDraft(ledgerToDraft(entry));
                  setLedgerError(null);
                  setLedgerModalOpen(true);
                }}
                aria-label={`Edit ${entry.title}`}
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs inline-flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                Edit
              </button>

              {confirmDeleteLedgerId === entry.id ? (
                <ConfirmDeletePrompt
                  message={`Delete “${entry.title}” (${formatReadableDate(entry.dateIso)})? Its linked animal and litter stay. This cannot be undone.`}
                  busy={deleting}
                  onConfirm={() =>
                    void deleteLock.runKeyLocked(`ledger:${entry.id}`, async () => {
                      await onDeleteLedgerEntry(entry.id);
                      setConfirmDeleteLedgerId(null);
                    })
                  }
                  onCancel={() => setConfirmDeleteLedgerId(null)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteLedgerId(entry.id)}
                  aria-label={`Delete ${entry.title}`}
                  className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-terracotta)] flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
