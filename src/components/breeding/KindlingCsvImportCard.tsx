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
import { Download } from 'lucide-react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { formatCountNoun, generateUuid, type Animal, type BreedingRecord } from '../../domain/models';
import { BREEDING_CSV_HEADERS } from '../../domain/csvExport';
import {
  KINDLING_CSV_TOO_LARGE,
  planKindlingImport,
  type KindlingImportSkip,
} from '../../domain/importers/kindlingCsvImport';
import { MAX_CSV_TEXT_BYTES, validateUploadFileSize } from '../../domain/inputSanitization';
import { isStorageFullError } from '@engine/storage/storageWatch';
import { downloadTextFile } from '@utils/webFileActions';

const KINDLING_SAVE_FAILURE =
  'Could not save the imported rows; nothing was changed, so try again.';

interface KindlingImportResult {
  imported: number;
  existing: number;
  skipped: KindlingImportSkip[];
  sampleParentRecords?: number;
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
  if (imported > 0 && existing > 0) {
    return `Imported ${formatCountNoun(imported, 'row')}. ${existing} already here.${sampleNote}`;
  }
  if (imported > 0) return `Imported ${formatCountNoun(imported, 'row')}.${sampleNote}`;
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
  embedded = false,
}: {
  animals: Animal[];
  breedings: BreedingRecord[];
  onSave: (records: BreedingRecord[]) => Promise<void>;
  onOpenRecoveryBackups?: () => void;
  /** When true, renders the controls directly inside a Hub section card instead of a collapsed <details>. */
  embedded?: boolean;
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
    skipSampleParentRows: boolean
  ) => {
    const sampleIds = new Set(plan.sampleParentRecordIds);
    const records = skipSampleParentRows
      ? plan.records.filter((record) => !sampleIds.has(record.id))
      : plan.records;
    await saveSubmitLock.runLocked(async () => {
      try {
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

  const handleDownloadTemplate = () => {
    void downloadTextFile(
      'litter-records-template.csv',
      `\uFEFF${BREEDING_CSV_HEADERS}\r\n`,
      'text/csv;charset=utf-8'
    );
  };

  const fileLabel = busy ? 'Reading the file...' : 'Choose Litter Records CSV';
  const body = (
    <>
      <div className="space-y-2">
        <p className="text-xs text-[var(--workspace-muted)]">
          Import multiple breedings and litter outcomes from a spreadsheet. Both parents must
          already be in the herd (matched by name or ear tag). Download the blank template below,
          or re-import a Litter Records Spreadsheet exported from Exporters.
        </p>
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Required columns: <strong className="text-[var(--workspace-ink)]">Dam</strong>,{' '}
          <strong className="text-[var(--workspace-ink)]">Sire</strong>. Optional: Species,
          Bred_Date, Due_Date, Kindling_Date, Status, Live_Born, Stillborn, Fostered, Weaned,
          Notes, and scan/palpation fields.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-60"
          >
            {fileLabel}
          </button>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--workspace-subtle)]"
          >
            <Download className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Download Blank Template (.CSV)</span>
          </button>
        </div>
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
    </>
  );

  if (embedded) {
    return <div className="space-y-2">{body}</div>;
  }

  return (
    <details className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold min-h-[44px] leading-6">
        Import Litter Records Spreadsheet (CSV)
      </summary>
      <div className="pt-2">{body}</div>
    </details>
  );
}
