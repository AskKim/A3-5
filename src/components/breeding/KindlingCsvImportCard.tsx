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
  const placeholderParents = result.placeholderParents ?? 0;
  const placeholderNote =
    placeholderParents > 0
      ? ` ${formatCountNoun(placeholderParents, 'placeholder parent')} added for parents not in the herd; review them in the herd.`
      : '';
  if (imported > 0 && existing > 0) {
    return `Imported ${formatCountNoun(imported, 'row')}. ${existing} already here.${sampleNote}${placeholderNote}`;
  }
  if (imported > 0)
    return `Imported ${formatCountNoun(imported, 'row')}.${sampleNote}${placeholderNote}`;
  if (existing > 0) return `No new rows - these ${existing} are already here.`;
  if (result.skipped.length > 0) {
    return `No rows imported. ${formatCountNoun(result.skipped.length, 'row')} skipped. Check the listed rows, then try again.`;
  }
  return 'No rows in that file. Pick a file with birth records.';
}

/**
 * The buttons the preview offers. The keeper makes one choice, so a file with both a missing
 * parent and a sample parent offers the pairings it can act on instead of two separate questions.
 */
export function computeImportChoices(
  plan: ReturnType<typeof planKindlingImport>,
  savePlan: (
    plan: ReturnType<typeof planKindlingImport>,
    skipSampleParentRows: boolean,
    skipPlaceholderRows?: boolean
  ) => unknown,
  cancel: () => unknown
): ReadonlyArray<readonly [string, () => unknown]> {
  const missingParent = plan.placeholderParentCount > 0;
  const sampleParent = plan.sampleParentRecords > 0;
  const choices: Array<[string, () => unknown]> = [];
  if (missingParent && sampleParent) {
    choices.push(
      [
        'Create the placeholder parents, skip the sample-parent rows',
        () => savePlan(plan, true, false),
      ],
      [
        'Create the placeholder parents, import them as sample data',
        () => savePlan(plan, false, false),
      ],
      ['Skip the rows with a missing parent', () => savePlan(plan, true, true)]
    );
  } else if (missingParent) {
    choices.push(
      ['Create the placeholder parents and import', () => savePlan(plan, false, false)],
      ['Skip the rows with a missing parent', () => savePlan(plan, false, true)]
    );
  } else if (sampleParent) {
    choices.push(
      ['Skip the sample-parent rows', () => savePlan(plan, true, false)],
      ['Import them as sample data', () => savePlan(plan, false, false)]
    );
  } else {
    choices.push(['Import these rows', () => savePlan(plan, false, false)]);
  }
  choices.push(['Cancel — save nothing', cancel]);
  return choices;
}

export function KindlingCsvImportCard({
  animals,
  breedings,
  onSave,
  onSavePlaceholders,
  onOpenRecoveryBackups,
}: {
  animals: Animal[];
  breedings: BreedingRecord[];
  onSave: (records: BreedingRecord[]) => Promise<void>;
  /** Writes the placeholder parents a missing-parent row needs; without it those rows can only be skipped. */
  onSavePlaceholders?: (animals: Animal[]) => Promise<void>;
  onOpenRecoveryBackups?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<KindlingImportResult | null>(null);
  const [busy, setBusy] = useState(false);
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
    skipSampleParentRows: boolean,
    skipPlaceholderRows = false
  ) => {
    const skipIds = new Set<string>([
      ...(skipSampleParentRows ? plan.sampleParentRecordIds : []),
      ...(skipPlaceholderRows ? plan.placeholderParentRecordIds : []),
    ]);
    const records = skipIds.size
      ? plan.records.filter((record) => !skipIds.has(record.id))
      : plan.records;
    const placeholderParents = skipPlaceholderRows ? [] : plan.placeholderParents;
    if (placeholderParents.length > 0 && !onSavePlaceholders) {
      failKindlingImport(
        new Error(
          'Placeholder parents cannot be saved from here, so the rows with a missing parent were not imported.'
        )
      );
      return;
    }
    await saveSubmitLock.runLocked(async () => {
      try {
        // The parents go in first: a litter never points at a parent that was not saved.
        if (placeholderParents.length > 0 && onSavePlaceholders) {
          await onSavePlaceholders(placeholderParents);
        }
        await onSave(records);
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
        placeholderParents: placeholderParents.length,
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
      const plan = planKindlingImport(await file.text(), animals, breedings, {
        nowIso: new Date().toISOString(),
        newId: () => generateUuid(),
      });
      if (plan.records.length > 0) {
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

  const fileLabel = busy ? 'Reading the file...' : 'Choose Litter Records Spreadsheet';
  return (
    <details className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold min-h-[44px] leading-6">
        Import Litter Records Spreadsheet (CSV)
      </summary>
      <div className="space-y-2 pt-2">
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Load the Litter Records Spreadsheet from Exporters. If a parent is not in the herd yet, a placeholder parent is made for you to review.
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
          {pendingPlan.sampleParentRecords > 0 && (
            <p>
              <strong>Sample parent warning:</strong> {pendingPlan.sampleParentRecords} imported{' '}
              {pendingPlan.sampleParentRecords === 1 ? 'litter has' : 'litters have'} a sample
              parent — offspring will be sample data too.
            </p>
          )}
          {pendingPlan.placeholderParentCount > 0 && (
            <p>
              <strong>Missing parent:</strong>{' '}
              {formatCountNoun(pendingPlan.placeholderParentCount, 'parent')} in this file{' '}
              {pendingPlan.placeholderParentCount === 1 ? 'is' : 'are'} not in the herd. A placeholder
              parent is made for each one, marked as needing attention, so you can add the real
              details later.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {(computeImportChoices(pendingPlan, savePlan, () => setPendingPlan(null)) as readonly [string, () => void][]).map(([label, onClick]) => (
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
              className="min-h-[44px] max-w-full px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
            >
              Rescue Toolbox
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
