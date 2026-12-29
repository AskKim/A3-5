/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Export shows to their own file and import them back.
 * PART 2 — FOR AI / DEVELOPERS: The card reads/writes the show transfer envelope and reports
 * rows read and rows added. Kept in its own lazy chunk so boot and precache stay unchanged.
 */
import { useRef, useState } from 'react';
import { downloadTextFile } from '@utils/webFileActions';
import { isSameSpecies, type Animal, type ShowEvent } from '../../domain/models';
import {
  buildShowsTransferFileName,
  exportShowsTransferJson,
  planShowsTransferImport,
} from '../../domain/showsTransfer';

export function ShowsTransferCard({
  shows,
  animals,
  speciesName,
  workspaceName,
  today,
  onSaveShow,
}: {
  shows: ShowEvent[];
  animals: Animal[];
  speciesName: string;
  workspaceName: string;
  today: string;
  onSaveShow: (show: ShowEvent) => Promise<boolean>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const rowsForSpecies = shows.filter((show) => isSameSpecies(show.species, speciesName));

  const handleExport = async () => {
    setError('');
    try {
      const filename = buildShowsTransferFileName(workspaceName, speciesName, today);
      await downloadTextFile(
        filename,
        exportShowsTransferJson(shows, { speciesName }),
        'application/json;charset=utf-8'
      );
      setStatus(`Exported ${rowsForSpecies.length} show row(s) to ${filename}.`);
    } catch (err) {
      // Shown to the keeper in the inline alert; nothing else is logged here.
      setError(err instanceof Error ? err.message : 'Could not export shows.');
    }
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const plan = planShowsTransferImport(await file.text(), shows, animals);
      let added = 0;
      const failedNames: string[] = [];
      for (const show of plan.shows) {
        const saved = await onSaveShow(show);
        if (saved !== false) added += 1;
        else failedNames.push(show.name);
      }
      const failed = failedNames.length;
      const lines = [
        `Rows read: ${plan.rowsRead}. Rows added: ${added}. Already here: ${plan.existing}. Failed: ${failed}.`,
      ];
      if (failedNames.length > 0) {
        lines.push(`Failed shows: ${failedNames.join(', ')}.`);
      }
      if (plan.notes.length > 0) {
        lines.push(...plan.notes);
      }
      setStatus(lines.join(' '));
    } catch (err) {
      // Shown to the keeper in the inline alert; nothing else is logged here.
      setError(err instanceof Error ? err.message : 'Could not import shows.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <section className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3 space-y-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleExport()}
          className="min-h-[44px] rounded-lg border border-[var(--workspace-border)] px-3 py-1.5 font-medium"
        >
          Export Shows (.JSON)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setImportOpen(true)}
          className="min-h-[44px] rounded-lg border border-[var(--workspace-border)] px-3 py-1.5 font-medium"
        >
          {busy ? 'Reading shows...' : 'Import Shows (.JSON)'}
        </button>
        {importOpen && (
          <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-[var(--workspace-border)] px-3 py-1.5 font-medium">
            Choose Shows File
            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              disabled={busy}
              aria-label="Import shows from JSON"
              onChange={(e) => void handleImport(e.target.files?.[0])}
              className="sr-only"
            />
          </label>
        )}
      </div>
      {status && <p role="status">{status}</p>}
      {error && (
        <p role="alert" className="text-[var(--workspace-danger)]">
          {error}
        </p>
      )}
    </section>
  );
}
