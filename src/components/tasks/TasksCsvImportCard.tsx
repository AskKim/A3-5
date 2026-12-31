/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Brings a Task List Spreadsheet back in, previews the rows first, and says
 * in words how many tasks were added. A file that cannot be read changes nothing.
 * PART 2 — FOR AI / DEVELOPERS: The reader and card live in the Tasks route's own chunk. Choosing
 * a file only plans and previews; the one batch save runs when the keeper confirms.
 */

import { useRef, useState } from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { formatCountNoun, generateUuid, type WorkspaceTask } from '../../domain/models';
import {
  planTaskCsvImport,
  TASK_CSV_TOO_LARGE,
  type TaskCsvImportPlan,
} from '../../domain/importers/taskCsvImport';
import { MAX_CSV_TEXT_BYTES, validateUploadFileSize } from '../../domain/inputSanitization';

const TASK_SAVE_FAILURE = 'Could not save the imported tasks; nothing was changed, so try again.';
const TASK_READ_FAILURE = 'That file could not be read. Pick the Task List Spreadsheet this app exports.';

interface TaskImportResult {
  imported: number;
  error?: string;
}

function describeTaskImportResult(result: TaskImportResult): string {
  if (result.imported > 0) return `Imported ${formatCountNoun(result.imported, 'task')}.`;
  return 'No tasks imported.';
}

export function TasksCsvImportCard({
  speciesName,
  onSave,
}: {
  speciesName: string;
  onSave: (tasks: WorkspaceTask[]) => Promise<boolean>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pendingPlan, setPendingPlan] = useState<TaskCsvImportPlan | null>(null);
  const [result, setResult] = useState<TaskImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const saveSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  const failImport = (err: unknown, fromSave = false) => {
    const message = err instanceof Error && err.message ? err.message : null;
    setResult({
      imported: 0,
      error: fromSave || !message ? TASK_SAVE_FAILURE : message,
    });
    setPendingPlan(null);
  };

  const savePlan = async (plan: TaskCsvImportPlan) => {
    await saveSubmitLock.runLocked(async () => {
      try {
        const saved = await onSave(plan.tasks);
        if (saved === false) throw new Error(TASK_SAVE_FAILURE);
      } catch (err) {
        // Shown to the keeper by failImport(); nothing else is logged here.
        failImport(err, true);
        return;
      }
      setResult({ imported: plan.tasks.length });
      setPendingPlan(null);
    });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setResult(null);
    setPendingPlan(null);
    try {
      const sizeCheck = validateUploadFileSize(
        file.name,
        file.size,
        MAX_CSV_TEXT_BYTES,
        'the Task List Spreadsheet'
      );
      if (!sizeCheck.ok) throw new Error(file.size === 0 ? sizeCheck.error : TASK_CSV_TOO_LARGE);
      const plan = planTaskCsvImport(await file.text(), speciesName, {
        nowIso: new Date().toISOString(),
        newId: () => generateUuid(),
      });
      setPendingPlan(plan);
    } catch (err) {
      // Shown to the keeper by failImport(); nothing else is logged here.
      const message = err instanceof Error && err.message ? err.message : TASK_READ_FAILURE;
      failImport(new Error(message));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const fileLabel = busy ? 'Reading the file...' : 'Choose Task List Spreadsheet';
  return (
    <details className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold min-h-[44px] leading-6">
        Import Task List Spreadsheet (CSV)
      </summary>
      <div className="space-y-2 pt-2">
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Load the Task List Spreadsheet from Exporters. Columns are matched by their exported
          headings; missing optional columns use safe defaults.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--workspace-border)] px-3 py-1.5 text-xs font-medium hover:opacity-80"
        >
          {fileLabel}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          tabIndex={-1}
          aria-label={fileLabel}
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="sr-only"
        />
      </div>
      {pendingPlan && (
        <div role="group" aria-label="Task import preview" className="space-y-2 pt-2 text-xs">
          <p>
            <strong>Preview:</strong> {formatCountNoun(pendingPlan.tasks.length, 'new task')}. Nothing
            saved yet — choose:
          </p>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            No rows are skipped. If one row has a problem, the whole file is refused and nothing is
            saved.
          </p>
          <ul className="list-disc pl-4 text-[11px] text-[var(--workspace-muted)]">
            {pendingPlan.tasks.slice(0, 5).map((task) => (
              <li key={task.id}>
                {task.title} — {task.dueDateIso || 'No due date'}
              </li>
            ))}
            {pendingPlan.tasks.length > 5 && (
              <li>…and {formatCountNoun(pendingPlan.tasks.length - 5, 'more task')}.</li>
            )}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || saveSubmitLock.isSubmitting}
              onClick={() => void savePlan(pendingPlan)}
              className="min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-medium"
            >
              Import these tasks
            </button>
            <button
              type="button"
              disabled={busy || saveSubmitLock.isSubmitting}
              onClick={() => setPendingPlan(null)}
              className="min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-medium"
            >
              Cancel — save nothing
            </button>
          </div>
        </div>
      )}
      {result && (
        <div
          role={result.error ? 'alert' : 'status'}
          className={`space-y-2 pt-2 text-xs${result.error ? ' text-[var(--workspace-danger)]' : ''}`}
        >
          <p>{result.error || describeTaskImportResult(result)}</p>
        </div>
      )}
    </details>
  );
}
