/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Brings a kindling spreadsheet back in, and says in words what happened:
 * how many rows came in, how many were already here, and which rows were refused and why.
 * PART 2 — FOR AI / DEVELOPERS: The reader and the planning live here, in the Breeding route's own
 * chunk, so boot keeps its 1213 KiB. The store only saves the records it is handed.
 */

import { useRef, useState } from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { formatCountNoun, generateUuid, type Animal, type BreedingRecord } from '../../domain/models';
import {
  KINDLING_CSV_TOO_LARGE,
  planKindlingImport,
  type KindlingImportSkip,
} from '../../domain/importers/kindlingCsvImport';
import { MAX_CSV_TEXT_BYTES, validateUploadFileSize } from '../../domain/inputSanitization';
import { isStorageFullError } from '@engine/storage/storageWatch';

const KINDLING_SAVE_FAILURE =
  'Could not save the imported rows; nothing was changed, so try again.';

interface KindlingImportResult {
  imported: number;
  existing: number;
  skipped: KindlingImportSkip[];
  sampleParentRecords?: number;
  placeholderParents?: number;
  error?: string;
  errorIsStorageFull?: boolean;
}

/** The one short line a breeder reads after an import. Never empty. */
export function describeKindlingImport(result: KindlingImportResult): string {
  const { imported, existing } = result;
  const sampleParents = result.sampleParentRecords ?? 0;
  const sampleNote =
    sampleParents > 0
      ? ` ${formatCountNoun(sampleParents, 'imported litter')} had a sample parent — offspring will be sample data too.`
      : '';
  const placeholderNote =
    (result.placeholderParents ?? 0) > 0
      ? ` ${formatCountNoun(result.placeholderParents ?? 0, 'new parent')} added as Needs Attention.`
      : '';
  if (imported > 0 && existing > 0) {
    return `Imported ${formatCountNoun(imported, 'row')}. ${existing} already here.${sampleNote}${placeholderNote}`;
  }
  if (imported > 0) return `Imported ${formatCountNoun(imported, 'row')}.${sampleNote}${placeholderNote}`;
  if (existing > 0) return `No new rows - these ${existing} are already here.`;
  if (result.skipped.length > 0) {
    return `No rows imported. ${formatCountNoun(result.skipped.length, 'row')} skipped. Check the listed rows, then try again.`;
  }
  return 'No rows in that file. Pick a file with birth records.';
}

export function KindlingCsvImportCard({
  animals,
  breedings,
  onSave,
  onOpenRecoveryBackups,
}: {
  animals: Animal[];
  breedings: BreedingRecord[];
  onSave: (records: BreedingRecord[], animals?: Animal[]) => Promise<void>;
  onOpenRecoveryBackups?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<KindlingImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileText, setFileText] = useState<string | null>(null);
  const [creatingPlaceholders, setCreatingPlaceholders] = useState(false);
  const saveSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  // A plan with sample-parent rows waits here for the keeper's choice; nothing is saved yet.
  const [pendingPlan, setPendingPlan] = useState<ReturnType<typeof planKindlingImport> | null>(
    null
  );

  // The failure is shown to the keeper below; nothing else is logged here.
  const failKindlingImport = (err: unknown, fromSave = false) => {
    const message = err instanceof Error && err.message ? err.message : null;
    setResult({
      imported: 0,
      existing: 0,
      skipped: [],
      error: fromSave || !message ? KINDLING_SAVE_FAILURE : message,
      errorIsStorageFull: fromSave && isStorageFullError(err),
    });
    setPendingPlan(null);
  };

  const savePlan = async (
    plan: ReturnType<typeof planKindlingImport>,
    skipSampleParentRows: boolean
  ) => {
    const sampleIds = new Set(plan.sampleParentRecordIds);
    const records = skipSampleParentRows
      ? plan.records.filter((record) => !sampleIds.has(record.id))
      : plan.records;
    await saveSubmitLock.runLocked(async () => {
      try {
        await onSave(records, plan.placeholderAnimals);
      } catch (err) {
        // Shown to the keeper by failKindlingImport(); nothing else is logged here.
        failKindlingImport(err, true);
        return;
      }
      setResult({
        imported: records.length,
        existing: plan.existing,
        skipped: plan.skipped,
        sampleParentRecords: skipSampleParentRows ? 0 : plan.sampleParentRecords,
        placeholderParents: plan.placeholderAnimals.length,
      });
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
        'the Litter Records Spreadsheet'
      );
      if (!sizeCheck.ok) throw new Error(file.size === 0 ? sizeCheck.error : KINDLING_CSV_TOO_LARGE);
      const text = await file.text();
      setFileText(text);
      const plan = planKindlingImport(text, animals, breedings, {
        nowIso: new Date().toISOString(),
        newId: () => generateUuid(),
      });
      if (plan.records.length > 0 || plan.missingParentSkips > 0) {
        // Preview before anything is written: choosing the file is not the
        // commit. The keeper sees counts and refusals, then confirms.
        setPendingPlan(plan);
        return;
      }
      await savePlan(plan, false);
    } catch (err) {
      // Shown to the keeper by failKindlingImport(); nothing else is logged here.
      failKindlingImport(err);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const addPlaceholderParents = () => {
    if (!fileText) return;
    setCreatingPlaceholders(true);
    try {
      const plan = planKindlingImport(fileText, animals, breedings, {
        nowIso: new Date().toISOString(),
        newId: () => generateUuid(),
      }, { createPlaceholderParents: true });
      setPendingPlan(plan);
    } catch (err) {
      // The reason is not lost: failKindlingImport shows it in the card's visible error state.
      failKindlingImport(err);
    } finally {
      setCreatingPlaceholders(false);
    }
  };

  const fileLabel = busy ? 'Reading the file...' : 'Choose Litter Records Spreadsheet';
  return (
    <details className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold min-h-[44px] leading-6">
        Import Litter Records Spreadsheet (CSV)
      </summary>
      <div className="space-y-2 pt-2">
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Load the Litter Records Spreadsheet from Exporters. A parent that is not in the herd can be
          added as a placeholder marked Needs Attention.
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
        <div
          role="group"
          aria-label="Kindling import preview"
          className="space-y-2 pt-2 text-xs"
        >
          <p>
            <strong>Preview:</strong> {formatCountNoun(pendingPlan.records.length, 'new litter row')}
            {pendingPlan.existing > 0 ? `, ${pendingPlan.existing} already here` : ''}
            {pendingPlan.skipped.length > 0
              ? `, ${formatCountNoun(pendingPlan.skipped.length, 'row')} refused`
              : ''}
            . Nothing saved yet — choose:
          </p>
          {pendingPlan.skipped.length > 0 && (
            <ul className="list-disc pl-4 text-[11px] text-[var(--workspace-muted)]">
              {pendingPlan.skipped.map((skip) => (
                <li key={`${skip.line}-${skip.reason}`}>
                  Row {skip.line}: {skip.reason}.
                </li>
              ))}
            </ul>
          )}
          {pendingPlan.missingParentSkips > 0 && pendingPlan.placeholderAnimals.length === 0 && (
            <div className="space-y-1">
              <p>
                <strong>Missing parents:</strong> {formatCountNoun(pendingPlan.missingParentSkips, 'row')}{' '}
                name a parent that is not in the herd. You can add each one as a placeholder marked
                Needs Attention, or import without those rows.
              </p>
              <button
                type="button"
                disabled={busy || creatingPlaceholders || saveSubmitLock.isSubmitting}
                onClick={addPlaceholderParents}
                className="min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-medium"
              >
                Create placeholder parents
              </button>
            </div>
          )}
          {pendingPlan.placeholderAnimals.length > 0 && (
            <p>
              <strong>Placeholder parents:</strong>{' '}
              {formatCountNoun(pendingPlan.placeholderAnimals.length, 'new animal')} will be added and
              marked Needs Attention.
            </p>
          )}
          {pendingPlan.sampleParentRecords > 0 && (
            <p>
              <strong>Sample parent warning:</strong> {pendingPlan.sampleParentRecords} imported{' '}
              {pendingPlan.sampleParentRecords === 1 ? 'litter has' : 'litters have'} a sample
              parent — offspring will be sample data too.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ...(pendingPlan.sampleParentRecords > 0
                  ? ([
                      ['Skip the sample-parent rows', () => void savePlan(pendingPlan, true)],
                      ['Import them as sample data', () => void savePlan(pendingPlan, false)],
                    ] as const)
                  : ([['Import these rows', () => void savePlan(pendingPlan, false)]] as const)),
                ['Cancel — save nothing', () => setPendingPlan(null)],
              ] as const
            ).map(([label, onClick]) => (
              <button
                key={label}
                type="button"
                disabled={busy || saveSubmitLock.isSubmitting}
                onClick={onClick}
                className="min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-medium"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {result && (
        <div
          role={result.error ? 'alert' : 'status'}
          className={`space-y-2 pt-2 text-xs${result.error ? ' text-[var(--workspace-danger)]' : ''}`}
        >
          <p>{result.error || describeKindlingImport(result)}</p>
          {result.errorIsStorageFull && onOpenRecoveryBackups && (
            <button
              type="button"
              onClick={onOpenRecoveryBackups}
              className="min-h-11 sm:min-h-[30px] max-w-full px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
            >
              Open Recovery &amp; Backups
            </button>
          )}
          {!result.error && result.skipped.length > 0 && (
            <ul className="list-disc pl-4 text-[11px] text-[var(--workspace-muted)]">
              {result.skipped.map((skip) => (
                <li key={`${skip.line}-${skip.reason}`}>
                  Row {skip.line}: {skip.reason}.
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </details>
  );
}
