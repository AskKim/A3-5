/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Brings a kindling spreadsheet back in, and says in words what happened:
 * how many rows came in, how many were already here, and which rows were refused and why.
 * PART 2 — FOR AI / DEVELOPERS: One file input over `importKindlingCsv`; the sentence and the skip
 * list are pure, so the same words are tested without a screen.
 */

import { useRef, useState } from 'react';
import type { KindlingImportResult } from '../../hooks/workspaceStore/useBreeding';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The one short line a breeder reads after an import. Never empty. */
export function describeKindlingImport(result: KindlingImportResult): string {
  const { imported, existing } = result;
  if (imported > 0 && existing > 0) {
    return `Imported ${plural(imported, 'row')}. ${existing} already here.`;
  }
  if (imported > 0) return `Imported ${plural(imported, 'row')}.`;
  if (existing > 0) return `No new rows - these ${existing} are already here.`;
  if (result.skipped.length > 0) return `No rows imported. ${plural(result.skipped.length, 'row')} skipped.`;
  return 'No rows in that file.';
}

export function KindlingCsvImportCard({
  onImport,
}: {
  onImport: (raw: string) => Promise<KindlingImportResult>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<KindlingImportResult | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      setResult(await onImport(await file.text()));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <details className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold">
        Bring in kindling records (CSV)
      </summary>
      <div className="space-y-2 pt-2">
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Load the kindling CSV from Exporters. Both parents must already be in the herd.
        </p>
        <label className="inline-flex cursor-pointer items-center rounded-lg border border-[var(--workspace-border)] px-3 py-1.5 text-xs font-medium hover:opacity-80">
          {busy ? 'Reading the file...' : 'Choose kindling CSV'}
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
      {result && (
        <div role="status" className="space-y-1 text-xs">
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
