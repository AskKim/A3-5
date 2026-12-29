/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's sold-stock details and mortality/loss details fields.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `AnimalEditorSaleDetails` and `AnimalEditorLossDetails`.
 */
import {EDITOR_CARD_TITLE_CLASS, EDITOR_FORM_GRID_3COL_CLASS, EDITOR_FORM_GRID_3_CLASS, EDITOR_INPUT40_CLASS, EDITOR_INPUT40_MONO_CLASS, EDITOR_SECTION_CARD_CLASS, FIELD_LABEL_CLASS, RecordField,} from './shared';

export function AnimalEditorSaleDetails({
  baseId,
  soldDateIso,
  setSoldDateIso,
  resolvedCurrency,
  salePriceInput,
  setSalePriceInput,
  buyerName,
  setBuyerName,
}: {
  baseId: string;
  soldDateIso: string;
  setSoldDateIso: (value: string) => void;
  resolvedCurrency: string;
  salePriceInput: string;
  setSalePriceInput: (value: string) => void;
  buyerName: string;
  setBuyerName: (value: string) => void;
}) {
  return (
            <div className={EDITOR_SECTION_CARD_CLASS}>
              <div className={EDITOR_CARD_TITLE_CLASS}>Sold Stock Details</div>
              <div className={EDITOR_FORM_GRID_3COL_CLASS}>
                <RecordField
                  htmlFor={`${baseId}-sold-date`}
                  labelClassName={FIELD_LABEL_CLASS}
                  label={<>Sold Date</>}
                >
                  <input
                    id={`${baseId}-sold-date`}
                    type="date"
                    value={soldDateIso}
                    onChange={(e) => setSoldDateIso(e.target.value)}
                    className={EDITOR_INPUT40_MONO_CLASS}
                  />
                </RecordField>
                <RecordField
                  htmlFor={`${baseId}-sale-price`}
                  labelClassName={FIELD_LABEL_CLASS}
                  label={<>Sale Price ({resolvedCurrency})</>}
                >
                  <input
                    id={`${baseId}-sale-price`}
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={salePriceInput}
                    onChange={(e) => setSalePriceInput(e.target.value)}
                    className="privacy-sensitive w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                  />
                </RecordField>
                <RecordField
                  htmlFor={`${baseId}-buyer-name`}
                  labelClassName={FIELD_LABEL_CLASS}
                  label={<>Buyer Name</>}
                >
                  <input
                    id={`${baseId}-buyer-name`}
                    type="text"
                    placeholder="Buyer / Farm name"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className={`${EDITOR_INPUT40_CLASS} privacy-sensitive`}
                  />
                </RecordField>
              </div>
            </div>
  );
}


export function AnimalEditorLossDetails({
  baseId,
  deceasedDateIso,
  setDeceasedDateIso,
  deathCause,
  setDeathCause,
}: {
  baseId: string;
  deceasedDateIso: string;
  setDeceasedDateIso: (value: string) => void;
  deathCause: string;
  setDeathCause: (value: string) => void;
}) {
  return (
            <div className={EDITOR_SECTION_CARD_CLASS}>
              <div className={EDITOR_CARD_TITLE_CLASS}>
                Mortality / Loss Details
              </div>
              <div className={EDITOR_FORM_GRID_3_CLASS}>
                <RecordField
                  htmlFor={`${baseId}-deceased-date`}
                  labelClassName={FIELD_LABEL_CLASS}
                  label={<>Date Deceased</>}
                >
                  <input
                    id={`${baseId}-deceased-date`}
                    type="date"
                    value={deceasedDateIso}
                    onChange={(e) => setDeceasedDateIso(e.target.value)}
                    className={EDITOR_INPUT40_MONO_CLASS}
                  />
                </RecordField>
                <RecordField
                  htmlFor={`${baseId}-death-cause`}
                  labelClassName={FIELD_LABEL_CLASS}
                  label={<>Cause / Category</>}
                >
                  <input
                    id={`${baseId}-death-cause`}
                    type="text"
                    list="death-cause-suggestions"
                    placeholder="e.g. Illness or Predator"
                    value={deathCause}
                    onChange={(e) => setDeathCause(e.target.value)}
                    className={EDITOR_INPUT40_CLASS}
                  />
                  <datalist id="death-cause-suggestions">
                    <option value="Illness" />
                    <option value="Birth Complication" />
                    <option value="Predator" />
                    <option value="Injury" />
                    <option value="Heat / Weather Stress" />
                    <option value="Old Age" />
                    <option value="Unknown" />
                  </datalist>
                </RecordField>
              </div>
            </div>
  );
}

