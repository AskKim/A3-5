/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's visibility toggles and for-sale showcase panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `AnimalEditorVisibilityToggles` and `AnimalEditorShowcasePanel`.
 */
import {AlertCircle, AnimalWithdrawalEvaluation, CageAssignmentCapacityWarning, EDITOR_CANVAS_FRAME_CLASS, EDITOR_CHECK_ACCENT_CLASS, EDITOR_CHECK_ROW_CLASS, EDITOR_CHECK_SAGE_CLASS, EDITOR_FORM_GRID_3COL_CLASS, EDITOR_FORM_GRID_3_CLASS, EDITOR_INPUT38_CLASS, EDITOR_MUTED_HINT_CLASS, FIELD_LABEL_CLASS, IdLabels, RecordField, ShieldAlert, TEXT_INK_CLASS, WARNING_BOX_CLASS, formatReadableDate,} from './shared';

export function AnimalEditorVisibilityToggles({
  archived,
  setArchived,
  setForSale,
  setPendingCapacityWarning,
  needsAttention,
  setNeedsAttention,
  pedigreePending = false,
  setPedigreePending,
  pedigreeRequestedDate = '',
  setPedigreeRequestedDate,
  pedigreeRequestedDateError,
  baseId = 'animal-editor',
  idLabels,
}: {
  archived: boolean;
  setArchived: (value: boolean) => void;
  setForSale: (value: boolean) => void;
  setPendingCapacityWarning: (value: CageAssignmentCapacityWarning | null) => void;
  needsAttention: boolean;
  setNeedsAttention: (value: boolean) => void;
  pedigreePending?: boolean;
  setPedigreePending?: (value: boolean) => void;
  pedigreeRequestedDate?: string;
  setPedigreeRequestedDate?: (value: string) => void;
  pedigreeRequestedDateError?: string | null;
  baseId?: string;
  idLabels: IdLabels;
}) {
  const pendingInputId = `${baseId}-pedigree-pending`;
  const requestedDateId = `${baseId}-pedigree-requested-date`;
  const requestedDateErrorId = `${baseId}-pedigree-requested-date-error`;
  return (
          <div className={EDITOR_FORM_GRID_3_CLASS}>
            <label className={WARNING_BOX_CLASS}>
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setArchived(checked);
                  if (checked) setForSale(false);
                  setPendingCapacityWarning(null);
                }}
                className={EDITOR_CHECK_SAGE_CLASS}
              />
              <span>
                <strong className={TEXT_INK_CLASS}>
                  Archived (storage box for records)
                </strong>
                <span className={EDITOR_MUTED_HINT_CLASS}>
                  Moves this animal's records to the Archived storage box and out of the working
                  herd while keeping its lineage available when linking pedigrees. Archived is the
                  storage box; Retired stays only as a flag on an active animal.
                </span>
              </span>
            </label>

            <label
              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                needsAttention
                  ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
                  : {EDITOR_CANVAS_FRAME_CLASS}
              }`}
            >
              <input
                type="checkbox"
                checked={needsAttention}
                onChange={(e) => setNeedsAttention(e.target.checked)}
                className={EDITOR_CHECK_ACCENT_CLASS}
              />
              <span>
                <strong className="text-[var(--workspace-ink)] inline-flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                  Needs review (finish record details)
                </strong>
                <span className={EDITOR_MUTED_HINT_CLASS}>
                  Shows a reminder on Home &amp; Species Hub until details ({idLabels.shortLabel.toLowerCase()}, pedigree, breed)
                  are finished. Uncheck once resolved.
                </span>
              </span>
            </label>

            {setPedigreePending && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-2 transition-colors ${
                  pedigreePending
                    ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
                    : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    id={pendingInputId}
                    type="checkbox"
                    checked={pedigreePending}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setPedigreePending(checked);
                      if (!checked && setPedigreeRequestedDate) {
                        setPedigreeRequestedDate('');
                      }
                    }}
                    className={EDITOR_CHECK_SAGE_CLASS}
                  />
                  <label htmlFor={pendingInputId} className="cursor-pointer min-h-11 flex flex-col justify-center">
                    <strong className={TEXT_INK_CLASS}>Waiting on paper pedigree</strong>
                    <span className={EDITOR_MUTED_HINT_CLASS}>
                      Flags this animal under Pending Pedigree in Herd until the paperwork arrives.
                    </span>
                  </label>
                </div>
                {pedigreePending && setPedigreeRequestedDate && (
                  <div className="space-y-1">
                    <label
                      htmlFor={requestedDateId}
                      className="block text-xs font-medium text-[var(--workspace-ink)]"
                    >
                      Requested date (optional)
                    </label>
                    <input
                      id={requestedDateId}
                      type="date"
                      value={pedigreeRequestedDate}
                      onChange={(e) => setPedigreeRequestedDate(e.target.value)}
                      aria-invalid={pedigreeRequestedDateError ? true : undefined}
                      aria-describedby={pedigreeRequestedDateError ? requestedDateErrorId : undefined}
                      className="w-full min-h-11 px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs text-[var(--workspace-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
                    />
                    {pedigreeRequestedDateError && (
                      <p
                        id={requestedDateErrorId}
                        role="alert"
                        className="text-xs text-[var(--workspace-terracotta)] font-medium"
                      >
                        {pedigreeRequestedDateError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
  );
}


export function AnimalEditorShowcasePanel({
  forSale,
  setForSale,
  activeWithdrawal,
  baseId,
  resolvedCurrency,
  askingPriceInput,
  setAskingPriceInput,
  saleNotes,
  setSaleNotes,
}: {
  forSale: boolean;
  setForSale: (value: boolean) => void;
  activeWithdrawal: AnimalWithdrawalEvaluation | null;
  baseId: string;
  resolvedCurrency: string;
  askingPriceInput: string;
  setAskingPriceInput: (value: string) => void;
  saleNotes: string;
  setSaleNotes: (value: string) => void;
}) {
  return (
              <div
                className={`rounded-xl border p-3.5 space-y-3 text-xs transition-colors ${
                  forSale
                    ? 'bg-[var(--workspace-sage-tint)]/45 border-[var(--workspace-sage)]'
                    : {EDITOR_CANVAS_FRAME_CLASS}
                }`}
              >
                <label className={EDITOR_CHECK_ROW_CLASS}>
                  <input
                    type="checkbox"
                    checked={forSale}
                    onChange={(e) => setForSale(e.target.checked)}
                    className={EDITOR_CHECK_SAGE_CLASS}
                  />
                  <span>
                    <strong className={TEXT_INK_CLASS}>
                      Mark Available For Sale (Include in Breeder Showcase Catalog)
                    </strong>
                    <span className={EDITOR_MUTED_HINT_CLASS}>
                      Lists this animal with photo, asking price, and summarized pedigree in your
                      zero-server For-Sale Showcase HTML &amp; printable buyer stock sheet.
                    </span>
                  </span>
                </label>

                {forSale && (
                  <div className="space-y-3 pt-1">
                    {activeWithdrawal?.isActive && (
                      <div
                        role="status"
                        className="p-2.5 rounded-lg bg-[var(--workspace-terracotta-tint)]/75 border border-[var(--workspace-terracotta)]/70 flex items-start gap-2 text-[11px]"
                      >
                        <ShieldAlert
                          className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          <strong>Active Withdrawal Advisory:</strong> Medication withdrawal clears{' '}
                          {formatReadableDate(activeWithdrawal.clearDateIso)}. Showcase exports will
                          display a withdrawal hold notice until cleared.
                        </span>
                      </div>
                    )}
                    <div className={EDITOR_FORM_GRID_3COL_CLASS}>
                      <RecordField
                        htmlFor={`${baseId}-asking-price`}
                        labelClassName={FIELD_LABEL_CLASS}
                        label={<>Asking Price ({resolvedCurrency}, opt.)</>}
                      >
                        <input
                          id={`${baseId}-asking-price`}
                          type="text"
                          inputMode="decimal"
                          placeholder="Leave blank for Inquire"
                          value={askingPriceInput}
                          onChange={(e) => setAskingPriceInput(e.target.value)}
                          className="privacy-sensitive w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                        />
                      </RecordField>
                      <RecordField
                        className="sm:col-span-2"
                        htmlFor={`${baseId}-sale-notes`}
                        labelClassName={FIELD_LABEL_CLASS}
                        label={<>Buyer / Showcase Description (opt.)</>}
                      >
                        <input
                          id={`${baseId}-sale-notes`}
                          type="text"
                          placeholder="e.g. Show prospect, sweet temperament, ready for pickup after weaning"
                          value={saleNotes}
                          onChange={(e) => setSaleNotes(e.target.value)}
                          className={EDITOR_INPUT38_CLASS}
                        />
                      </RecordField>
                    </div>
                  </div>
                )}
              </div>
  );
}

