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
import { generateUuid, type Animal, type BreedingRecord } from '../../domain/models';
import { planKindlingImport } from '../../domain/importers/kindlingCsvImport';
import type { KindlingImportSkip } from '../../domain/importers/kindlingCsvImport';
import { MAX_CSV_TEXT_BYTES } from '../../domain/inputSanitization';

interface KindlingImportResult {
  imported: number;
  existing: number;
  skipped: KindlingImportSkip[];
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The one short line a breeder reads after an import. Never empty. */
export function describeKindlingImport(result: KindlingImportResult): string {
  const { imported, existing } = result;
  if (imported > 0 && existing > 0) {
    return `Imported ${plural(imported, 'row')}. ${existing} already here.`;
  }
  if (imported > 0) return `Imported ${plural(imported, 'row')}.`;
  if (existing > 0) return `No new rows - these ${existing} are already here.`;
  if (result.skipped.length > 0) {
    return `No rows imported. ${plural(result.skipped.length, 'row')} skipped. Check the listed rows, then try again.`;
  }
  return 'No rows in that file. Pick a file with birth records.';
}

export function KindlingCsvImportCard({
  animals,
  breedings,
  onSave,
}: {
  animals: Animal[];
  breedings: BreedingRecord[];
  onSave: (records: BreedingRecord[]) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<KindlingImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      if (file.size > MAX_CSV_TEXT_BYTES) {
        throw new Error('This kindling CSV is too large to import. Split it into smaller files and try again.');
      }
      const plan = planKindlingImport(await file.text(), animals, breedings, {
        nowIso: new Date().toISOString(),
        newId: () => generateUuid(),
      });
      await onSave(plan.records);
      setResult({ imported: plan.records.length, existing: plan.existing, skipped: plan.skipped });
    } catch (err) {
      // The failure is shown to the keeper below; nothing else is logged here.
      setResult(null);
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save the kindling CSV. Nothing was imported; try again.'
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <details className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold min-h-[44px] leading-6">
        Import Litter Records Spreadsheet (CSV)
      </summary>
      <div className="space-y-2 pt-2">
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Load the Litter Records Spreadsheet from Exporters. Both parents must already be in the herd.
        </p>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-[var(--workspace-border)] px-3 py-1.5 text-xs font-medium hover:opacity-80">
          {busy ? 'Reading the file...' : 'Choose Litter Records Spreadsheet'}
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            disabled={busy}
            onChange={(e) => void handleFile(e.target.files?.[0])}
            className="sr-only"
          />
        </label>
      </div>
      {error && (
        <div role="alert" className="space-y-1 pt-2 text-xs text-[var(--workspace-danger)]">
          <p>{error}</p>
        </div>
      )}
      {result && (
        <div role="status" className="space-y-1 pt-2 text-xs">
          <p>{describeKindlingImport(result)}</p>
          {result.skipped.length > 0 && (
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
