/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Bench batch weight table: one editable row per animal, save all at once.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * BenchTableMode (`src/components/bench/BenchTableMode.tsx`).
 *
 * Markup moved verbatim from `src/components/BenchScreen.tsx`.
 */

import { useRef } from 'react';
import { formatWeight } from '../../domain/models';
import type { WeightUnit } from '../../domain/models';
import { getWeightInputMeta } from '../../domain/models/weightInput';
import type { BatchWeightEvaluation } from '../../domain/batchWeightDrafts';
import type { BenchTableDraftValues, BenchTableRow } from './shared';

const TABLE_INPUT_CLASS =
  'w-full min-h-[44px] px-2 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium';
const TABLE_INPUT_BAD_CLASS = 'border-[var(--workspace-danger)]';

export function BenchTableMode({
  rows,
  drafts,
  weightUnit,
  evaluation,
  saving,
  statusMessage,
  onDraftChange,
  onSave,
}: {
  rows: readonly BenchTableRow[];
  drafts: Readonly<Record<string, BenchTableDraftValues>>;
  weightUnit: WeightUnit;
  evaluation: BatchWeightEvaluation;
  saving: boolean;
  statusMessage: string;
  onDraftChange: (animalId: string, field: keyof BenchTableDraftValues, value: string) => void;
  onSave: () => void;
}) {
  const weightInputRefs = useRef(new Map<string, HTMLInputElement>());
  const meta = getWeightInputMeta(weightUnit);
  const errorByAnimal = new Map(evaluation.rows.map((row) => [row.animalId, row]));

  const focusNextWeight = (index: number) => {
    const next = rows[index + 1];
    if (!next) return;
    weightInputRefs.current.get(next.animalId)?.focus();
  };

  return (
    <section
      aria-label="Bench batch weight table"
      className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)]/70 rounded-2xl p-3 sm:p-5 space-y-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold">Batch Weight Table</h2>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            Type New Wt and press Enter to move to the next animal. Blank New Wt rows are skipped.
          </p>
        </div>
        <span className="text-[11px] text-[var(--workspace-muted)] font-mono">
          Unit: {weightUnit === 'lbs_oz' || weightUnit === 'lbs_oz_hash' ? 'lb/oz' : weightUnit}
        </span>
      </div>

      <div className="overflow-x-auto max-w-full">
        <table className="w-full min-w-[620px] border-collapse text-left text-xs">
          <caption className="sr-only">
            One editable row per animal: cage, name, last weight, new weight, BCS and notes
          </caption>
          <thead>
            <tr className="border-b border-[var(--workspace-border)]">
              <th scope="col" className="px-2 py-2 font-semibold">Cage</th>
              <th scope="col" className="px-2 py-2 font-semibold">Name</th>
              <th scope="col" className="px-2 py-2 font-semibold">Last Wt</th>
              <th scope="col" className="px-2 py-2 font-semibold">New Wt</th>
              <th scope="col" className="px-2 py-2 font-semibold">BCS</th>
              <th scope="col" className="px-2 py-2 font-semibold">Notes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const draft = drafts[row.animalId] ?? { weightInput: '', bcsInput: '', notes: '' };
              const rowResult = errorByAnimal.get(row.animalId);
              const weightError = rowResult?.weightError ?? null;
              const bcsError = rowResult?.bcsError ?? null;
              const rowInvalid = Boolean(weightError || bcsError);
              return (
                <tr
                  key={row.animalId}
                  className={`border-b border-[var(--workspace-border)] ${
                    rowInvalid ? 'bg-[var(--workspace-terracotta-tint)]' : ''
                  }`}
                >
                  <td className="px-2 py-1.5 font-mono text-[var(--workspace-muted)] whitespace-nowrap">
                    {row.cageLabel || '—'}
                  </td>
                  <td className="px-2 py-1.5 font-semibold max-w-[140px] break-words">
                    {row.name}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[var(--workspace-muted)] whitespace-nowrap">
                    {row.lastWeightGrams > 0 ? formatWeight(row.lastWeightGrams, weightUnit) : '—'}
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      ref={(el) => {
                        if (el) weightInputRefs.current.set(row.animalId, el);
                        else weightInputRefs.current.delete(row.animalId);
                      }}
                      type="text"
                      inputMode="text"
                      value={draft.weightInput}
                      aria-label={`New weight for ${row.name}`}
                      aria-invalid={weightError ? true : undefined}
                      placeholder={meta.placeholder}
                      onChange={(e) => onDraftChange(row.animalId, 'weightInput', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          focusNextWeight(index);
                        }
                      }}
                      className={`${TABLE_INPUT_CLASS} min-w-[110px] font-mono ${
                        weightError ? TABLE_INPUT_BAD_CLASS : ''
                      }`}
                    />
                    {weightError && (
                      <div className="mt-1 text-[11px] text-[var(--workspace-danger)]">
                        {weightError}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draft.bcsInput}
                      aria-label={`BCS for ${row.name}`}
                      aria-invalid={bcsError ? true : undefined}
                      placeholder="1–9"
                      onChange={(e) => onDraftChange(row.animalId, 'bcsInput', e.target.value)}
                      className={`${TABLE_INPUT_CLASS} w-20 min-w-[72px] font-mono ${
                        bcsError ? TABLE_INPUT_BAD_CLASS : ''
                      }`}
                    />
                    {bcsError && (
                      <div className="mt-1 text-[11px] text-[var(--workspace-danger)]">
                        {bcsError}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={draft.notes}
                      aria-label={`Notes for ${row.name}`}
                      placeholder="Optional"
                      onChange={(e) => onDraftChange(row.animalId, 'notes', e.target.value)}
                      className={`${TABLE_INPUT_CLASS} min-w-[120px]`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={saving || evaluation.changedCount === 0}
          onClick={onSave}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-40"
        >
          {saving
            ? 'Saving…'
            : `Save ${evaluation.changedCount} Weight${evaluation.changedCount === 1 ? '' : 's'}`}
        </button>
        {evaluation.invalidCount > 0 && (
          <span className="text-[11px] font-semibold text-[var(--workspace-danger)]">
            {evaluation.invalidCount} row{evaluation.invalidCount === 1 ? '' : 's'} need a fix
            before saving.
          </span>
        )}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`text-xs font-medium ${
          statusMessage ? 'text-[var(--workspace-sage)]' : 'sr-only'
        }`}
      >
        {statusMessage || 'No batch saved yet.'}
      </div>
    </section>
  );
}
