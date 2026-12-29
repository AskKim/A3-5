/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The born, stillborn, fostered and weaned count fields and the optional pregnancy scan panel in the litter outcome dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `LitterOutcomeModal.tsx`; renders the outcome counts and the ultrasound disclosure.
 */
import { ChevronDown } from 'lucide-react';
import { ULTRASOUND_RESULTS, UltrasoundResult } from '../../../domain/models';
import { RecordField } from '../../RecordField';
import { mutedLabel, numInputCanvas, panelCanvas, inputSurface, errorText, selectAllOnFocus } from './shared';
import type { LitterOutcomeModalProps } from './shared';

interface LitterOutcomeCountsPanelProps {
  baseId: LitterOutcomeModalProps['baseId'];
  young: string;
  outLive: LitterOutcomeModalProps['outLive'];
  setOutLive: LitterOutcomeModalProps['setOutLive'];
  outStillborn: LitterOutcomeModalProps['outStillborn'];
  setOutStillborn: LitterOutcomeModalProps['setOutStillborn'];
  outFostered: LitterOutcomeModalProps['outFostered'];
  setOutFostered: LitterOutcomeModalProps['setOutFostered'];
  outWeaned: LitterOutcomeModalProps['outWeaned'];
  setOutWeaned: LitterOutcomeModalProps['setOutWeaned'];
  ultrasoundOpen: boolean;
  setUltrasoundOpen: (open: boolean) => void;
  ultrasoundPanelId: string;
  outUltrasoundDateIso: LitterOutcomeModalProps['outUltrasoundDateIso'];
  setOutUltrasoundDateIso: LitterOutcomeModalProps['setOutUltrasoundDateIso'];
  outUltrasoundResult: LitterOutcomeModalProps['outUltrasoundResult'];
  setOutUltrasoundResult: LitterOutcomeModalProps['setOutUltrasoundResult'];
  outUltrasoundFetalCount: LitterOutcomeModalProps['outUltrasoundFetalCount'];
  setOutUltrasoundFetalCount: LitterOutcomeModalProps['setOutUltrasoundFetalCount'];
  outUltrasoundProjectedDueIso: LitterOutcomeModalProps['outUltrasoundProjectedDueIso'];
  setOutUltrasoundProjectedDueIso: LitterOutcomeModalProps['setOutUltrasoundProjectedDueIso'];
  usDueDateMessage: string | null;
  usDueErrorId: string;
}

export function LitterOutcomeCountsPanel({
  baseId,
  young,
  outLive,
  setOutLive,
  outStillborn,
  setOutStillborn,
  outFostered,
  setOutFostered,
  outWeaned,
  setOutWeaned,
  ultrasoundOpen,
  setUltrasoundOpen,
  ultrasoundPanelId,
  outUltrasoundDateIso,
  setOutUltrasoundDateIso,
  outUltrasoundResult,
  setOutUltrasoundResult,
  outUltrasoundFetalCount,
  setOutUltrasoundFetalCount,
  outUltrasoundProjectedDueIso,
  setOutUltrasoundProjectedDueIso,
  usDueDateMessage,
  usDueErrorId,
}: LitterOutcomeCountsPanelProps) {
  return (
    <>
          <div className="grid grid-cols-4 gap-2 text-xs">
            <RecordField
              htmlFor={`${baseId}-out-live`}
              labelClassName={mutedLabel}
              label={<>Born ({young})</>}
            >
              <input
                id={`${baseId}-out-live`}
                type="number"
                min={0}
                value={outLive}
                onChange={(e) => setOutLive(e.target.value)}
                onFocus={selectAllOnFocus}
                className={numInputCanvas}
              />
            </RecordField>
            <RecordField
              htmlFor={`${baseId}-out-stillborn`}
              labelClassName={mutedLabel}
              label={<>Stillborn ({young})</>}
            >
              <input
                id={`${baseId}-out-stillborn`}
                type="number"
                min={0}
                value={outStillborn}
                onChange={(e) => setOutStillborn(e.target.value)}
                onFocus={selectAllOnFocus}
                className={numInputCanvas}
              />
            </RecordField>
            <RecordField
              htmlFor={`${baseId}-out-fostered`}
              labelClassName={mutedLabel}
              label={<>Fostered {young} (use + for in, − for out)</>}
            >
              <input
                id={`${baseId}-out-fostered`}
                type="number"
                inputMode="numeric"
                value={outFostered}
                onChange={(e) => setOutFostered(e.target.value)}
                onFocus={selectAllOnFocus}
                className={numInputCanvas}
              />
            </RecordField>
            <RecordField
              htmlFor={`${baseId}-out-weaned`}
              labelClassName={mutedLabel}
              label={<>Weaned ({young})</>}
            >
              <input
                id={`${baseId}-out-weaned`}
                type="number"
                min={0}
                value={outWeaned}
                onChange={(e) => setOutWeaned(e.target.value)}
                onFocus={selectAllOnFocus}
                className={numInputCanvas}
              />
            </RecordField>
          </div>

          <div className={panelCanvas}>
            <button
              type="button"
              onClick={() => setUltrasoundOpen(!ultrasoundOpen)}
              aria-expanded={ultrasoundOpen}
              aria-controls={ultrasoundPanelId}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left font-semibold text-[var(--workspace-ink)] rounded-lg hover:bg-[var(--workspace-subtle)]"
            >
              <span>Pregnancy scan confirmed (optional)</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  ultrasoundOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            <div id={ultrasoundPanelId} hidden={!ultrasoundOpen} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <RecordField
                className="min-w-0"
                htmlFor={`${baseId}-out-us-date`}
                labelClassName={mutedLabel}
                label={<>Scan Date</>}
              >
                <input
                  id={`${baseId}-out-us-date`}
                  type="date"
                  value={outUltrasoundDateIso}
                  onChange={(e) => setOutUltrasoundDateIso(e.target.value)}
                  className={inputSurface}
                />
              </RecordField>
              <RecordField
                className="min-w-0"
                htmlFor={`${baseId}-out-us-result`}
                labelClassName={mutedLabel}
                label={<>Scan Result</>}
              >
                <select
                  id={`${baseId}-out-us-result`}
                  value={outUltrasoundResult}
                  onChange={(e) => setOutUltrasoundResult(e.target.value as UltrasoundResult)}
                  className="w-full min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                >
                  {ULTRASOUND_RESULTS.map((opt) => (
                    <option key={opt.value || 'none'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </RecordField>
              <RecordField
                className="min-w-0"
                htmlFor={`${baseId}-out-us-fetal`}
                labelClassName={mutedLabel}
                label={<>Est. Fetal Count</>}
              >
                <input
                  id={`${baseId}-out-us-fetal`}
                  type="number"
                  min={0}
                  max={30}
                  placeholder="Optional"
                  value={outUltrasoundFetalCount}
                  onChange={(e) => setOutUltrasoundFetalCount(e.target.value)}
                  onFocus={selectAllOnFocus}
                  className="w-full min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
                />
              </RecordField>
              <RecordField
                className="min-w-0"
                htmlFor={`${baseId}-out-us-due`}
                labelClassName={mutedLabel}
                label={<>Ultrasound Due Date Override</>}
              >
                <input
                  id={`${baseId}-out-us-due`}
                  type="date"
                  value={outUltrasoundProjectedDueIso}
                  onChange={(e) => setOutUltrasoundProjectedDueIso(e.target.value)}
                  aria-invalid={usDueDateMessage ? true : undefined}
                  aria-describedby={usDueDateMessage ? usDueErrorId : undefined}
                  className={inputSurface}
                />
                {usDueDateMessage && (
                  <p
                    id={usDueErrorId}
                    role="alert"
                    className={errorText}
                  >
                    {usDueDateMessage}
                  </p>
                )}
              </RecordField>
            </div>
          </div>
    </>
  );
}
