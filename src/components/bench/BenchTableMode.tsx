/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Bench batch weight table, the Cards / Table view toggle, and their state hook.
 * PART 2 — FOR AI / DEVELOPERS: Table mode split from `src/components/BenchScreen.tsx`; state stays mounted with the host, and the raw New Wt input stays in the host because `weightUnitSingleSource.test.ts` allowlists that box there.
 */

import {
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type Dispatch,
  type SetStateAction,
} from 'react';
import type { BenchBatchEntryDraft, buildBenchQueue } from '../../domain/bench';
import { saveBenchSession, type BenchLastEntryTemplate } from '../../domain/benchSession';
import { evaluateBatchWeightDrafts, type BatchWeightEvaluation } from '../../domain/batchWeightDrafts';
import { formatWeight, todayDateIso, type WeightUnit } from '../../domain/models';
import { getWeightInputMeta } from '../../domain/models/weightInput';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { useActionNotice } from '@utils/useActionNotice';
import { ActionNotice } from '../ActionNotice';

type BenchViewMode = 'cards' | 'table';
interface BenchTableDraftValues {
  weightInput: string;
  bcsInput: string;
  notes: string;
}
interface BenchTableRow {
  animalId: string;
  cageLabel: string;
  name: string;
  lastWeightGrams: number;
}

const TABLE_INPUT_CLASS =
  'w-full min-h-[44px] px-2 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium';
const TABLE_INPUT_BAD_CLASS = 'border-[var(--workspace-danger)]';

const BENCH_VIEW_MODE_KEY = 'pedigree.benchViewMode.v1';

function loadBenchViewMode(): BenchViewMode {
  try {
    return localStorage.getItem(BENCH_VIEW_MODE_KEY) === 'table' ? 'table' : 'cards';
  } catch {
    // Storage blocked: keep the in-memory default.
    return 'cards';
  }
}

export function useBenchViewMode(): [BenchViewMode, (mode: BenchViewMode) => void] {
  const [viewMode, setViewMode] = useState<BenchViewMode>(loadBenchViewMode);
  const changeViewMode = (mode: BenchViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(BENCH_VIEW_MODE_KEY, mode);
    } catch {
      // Storage blocked: the mode still changes for this visit.
    }
  };
  return [viewMode, changeViewMode];
}

const viewModeButtonClass = (active: boolean) =>
  `px-3.5 py-2 rounded-xl text-xs font-semibold border ${
    active
      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
      : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
  }`;

export function BenchViewModeToggle({
  viewMode,
  onChange,
}: {
  viewMode: BenchViewMode;
  onChange: (mode: BenchViewMode) => void;
}) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Clipboard view">
      <button
        type="button"
        aria-pressed={viewMode === 'cards'}
        onClick={() => onChange('cards')}
        className={`min-h-[44px] ${viewModeButtonClass(viewMode === 'cards')}`}
      >
        Cards
      </button>
      <button
        type="button"
        aria-pressed={viewMode === 'table'}
        onClick={() => onChange('table')}
        className={`min-h-[44px] ${viewModeButtonClass(viewMode === 'table')}`}
      >
        Table
      </button>
    </div>
  );
}

export interface BenchTableWeightInputProps {
  row: BenchTableRow;
  draft: BenchTableDraftValues;
  /** Weight unit the draft is typed in; pounds-and-ounces stays a text field. */
  unit: WeightUnit;
  weightError: string | null;
  placeholder: string;
  className: string;
  onDraftChange: (animalId: string, field: keyof BenchTableDraftValues, value: string) => void;
  inputRef: (el: HTMLInputElement | null) => void;
  onEnter: () => void;
}

export function BenchTableMode({
  rows,
  drafts,
  weightUnit,
  evaluation,
  saving,
  statusMessage,
  actionNotice,
  onDraftChange,
  onSave,
  WeightInput,
}: {
  rows: readonly BenchTableRow[];
  drafts: Readonly<Record<string, BenchTableDraftValues>>;
  weightUnit: WeightUnit;
  evaluation: BatchWeightEvaluation;
  saving: boolean;
  statusMessage: string;
  actionNotice: ReturnType<typeof useActionNotice>;
  onDraftChange: (animalId: string, field: keyof BenchTableDraftValues, value: string) => void;
  onSave: () => void;
  WeightInput: ComponentType<BenchTableWeightInputProps>;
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
      aria-label="Clipboard batch weight table"
      className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)]/70 rounded-2xl p-3 sm:p-5 space-y-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold">Batch Weight Table</h2>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            Type a new weight, then press Enter for the next animal. Blank rows are skipped. BCS means Body Condition Score, from 1 (thin) to 9 (obese).
          </p>
        </div>
        <span className="text-[11px] text-[var(--workspace-muted)] font-mono">
          Unit: {weightUnit === 'lbs_oz' || weightUnit === 'lbs_oz_hash' ? 'pounds and ounces' : weightUnit}
        </span>
      </div>

      <ActionNotice notice={actionNotice.notice} onDismiss={actionNotice.dismiss} className="w-full" />

      <div className="overflow-x-auto max-w-full">
        <table className="w-full min-w-[620px] border-collapse text-left text-xs">
          <caption className="sr-only">
            One row per animal: cage, name, weights, BCS and notes
          </caption>
          <thead>
            <tr className="border-b border-[var(--workspace-border)]">
              <th scope="col" className="px-2 py-2 font-semibold">Cage</th>
              <th scope="col" className="sticky left-0 bg-[var(--workspace-surface)] px-2 py-2 font-semibold">Name</th>
              <th scope="col" className="px-2 py-2 font-semibold">Last weight</th>
              <th scope="col" className="px-2 py-2 font-semibold">New weight</th>
              <th scope="col" className="px-2 py-2 font-semibold">Body condition</th>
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
                  <td className="sticky left-0 bg-[var(--workspace-surface)] px-2 py-1.5 font-semibold max-w-[140px] break-words">
                    {row.name}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[var(--workspace-muted)] whitespace-nowrap">
                    {row.lastWeightGrams > 0 ? formatWeight(row.lastWeightGrams, weightUnit) : '—'}
                  </td>
                  <td className="px-2 py-1.5">
                    <WeightInput
                      row={row}
                      draft={draft}
                      unit={weightUnit}
                      weightError={weightError}
                      placeholder={meta.placeholder}
                      className={`${TABLE_INPUT_CLASS} min-w-[110px] font-mono ${
                        weightError ? TABLE_INPUT_BAD_CLASS : ''
                      }`}
                      onDraftChange={onDraftChange}
                      inputRef={(el) => {
                        if (el) weightInputRefs.current.set(row.animalId, el);
                        else weightInputRefs.current.delete(row.animalId);
                      }}
                      onEnter={() => focusNextWeight(index)}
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

export function useBenchTable({
  queue,
  hasCagesInUse,
  weightUnit,
  entryDateIso,
  speciesName,
  lastEntryTemplate,
  submitLock,
  actionNotice,
  onCommitEntry,
  setLoggedSessionMap,
}: {
  queue: ReturnType<typeof buildBenchQueue>;
  hasCagesInUse: boolean;
  weightUnit: WeightUnit;
  entryDateIso: string | null;
  speciesName: string;
  lastEntryTemplate: BenchLastEntryTemplate | undefined;
  submitLock: ReturnType<typeof useAsyncSubmitLock>;
  actionNotice: ReturnType<typeof useActionNotice>;
  onCommitEntry: (draft: BenchBatchEntryDraft) => Promise<{
    ok: boolean;
    summary: string[];
    reason?: string;
  }>;
  setLoggedSessionMap: Dispatch<SetStateAction<Record<string, string[]>>>;
}) {
  const [tableDrafts, setTableDrafts] = useState<Record<string, BenchTableDraftValues>>({});
  const [tableStatus, setTableStatus] = useState<string>('');

  const rows = useMemo(
    () =>
      queue.map((row) => ({
        animalId: row.animal.id,
        cageLabel: row.hasAssignedCage ? row.cageLabel.trim() : hasCagesInUse ? 'Unassigned' : '',
        name: row.animal.name,
        lastWeightGrams: row.animal.weightGrams,
      })),
    [queue, hasCagesInUse]
  );

  const evaluation = useMemo(
    () =>
      evaluateBatchWeightDrafts(
        queue.map((row) => {
          const draft = tableDrafts[row.animal.id];
          return {
            animalId: row.animal.id,
            weightInput: draft?.weightInput ?? '',
            bcsInput: draft?.bcsInput ?? '',
            notes: draft?.notes ?? '',
          };
        }),
        weightUnit
      ),
    [queue, tableDrafts, weightUnit]
  );

  const onDraftChange = (
    animalId: string,
    field: keyof BenchTableDraftValues,
    value: string
  ) => {
    setTableDrafts((prev) => {
      const current = prev[animalId] ?? { weightInput: '', bcsInput: '', notes: '' };
      return { ...prev, [animalId]: { ...current, [field]: value } };
    });
  };

  const handleSaveTable = async () => {
    if (evaluation.savePayload.length === 0) return;
    const payload = evaluation.savePayload;
    const dateIso = entryDateIso || todayDateIso();
    const locked = await submitLock.runLocked(async () => {
      const saved: Array<{ animalId: string; summary: string[] }> = [];
      let failedAnimalId = '';
      let failureReason = '';
      for (const draft of payload) {
        const result = await onCommitEntry({ ...draft, dateIso });
        if (!result.ok) {
          failedAnimalId = draft.animalId;
          failureReason = result.reason || '';
          break;
        }
        saved.push({ animalId: draft.animalId, summary: result.summary });
      }
      return { saved, failedAnimalId, failureReason };
    });
    if (locked.skipped || !locked.value) return;
    const { saved, failedAnimalId, failureReason } = locked.value;
    if (saved.length > 0) {
      const savedIds = new Set(saved.map((item) => item.animalId));
      setLoggedSessionMap((prev) => {
        const nextMap = { ...prev };
        for (const item of saved) {
          const existing = prev[item.animalId] || [];
          nextMap[item.animalId] = Array.from(new Set([...existing, ...item.summary]));
        }
        saveBenchSession({
          version: 1,
          species: speciesName,
          dateKey: todayDateIso(),
          loggedMap: nextMap,
          lastEntry: lastEntryTemplate,
        });
        return nextMap;
      });
      setTableDrafts((prev) =>
        Object.fromEntries(Object.entries(prev).filter(([id]) => !savedIds.has(id)))
      );
      setTableStatus(
        `Saved ${saved.length} weight${saved.length === 1 ? '' : 's'}.`
      );
    }
    if (failedAnimalId) {
      const failedRow = queue.find((row) => row.animal.id === failedAnimalId);
      const failedName = failedRow?.animal.name ?? 'one animal';
      actionNotice.showError(
        failureReason ||
          `Could not save ${failedName}; drafts are still here. Check storage and retry.`
      );
    }
  };

  return {
    rows,
    drafts: tableDrafts,
    evaluation,
    statusMessage: tableStatus,
    onDraftChange,
    onSave: () => void handleSaveTable(),
  };
}
