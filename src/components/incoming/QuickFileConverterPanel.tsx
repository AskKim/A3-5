/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS
 * A small panel that turns a file from another program into a herd table. It never saves over
 * anything: the table is built in memory, shown with a count, and downloaded only when the keeper
 * presses the download button. A wrong file can be dropped with Start over.
 *
 * PART 2 — FOR AI / DEVELOPERS
 * Presentational shell over `convertFilesToHerdCsv`. The panel owns the chosen file, the program
 * choice and the last result; it never reaches storage, the store, or the sync outbox.
 */

import { useId, useRef, useState } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  convertFilesToHerdCsv,
  QUICK_CONVERTER_LABEL,
  type QuickConversionResult,
  type QuickConverterKind,
} from '../../domain/importers/quickFileConverter';

const KIND_ORDER: readonly QuickConverterKind[] = ['other-program', 'herd-boss', 'evans'];

export interface QuickFileConverterPanelProps {
  snapshot: WorkspaceSnapshot;
}

function saveCsv(text: string, fileName: string): string | null {
  try {
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return null;
  } catch {
    // A browser that refuses the download gets a plain sentence, never a thrown error.
    return 'The browser would not save the table. Try the download again.';
  }
}

export function QuickFileConverterPanel({ snapshot }: QuickFileConverterPanelProps) {
  const inputId = useId();
  const kindId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<QuickConverterKind>('other-program');
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState<QuickConversionResult | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const clearResult = () => {
    setResult(null);
    setProblem('');
  };

  const handleFile = async (file: File | undefined) => {
    clearResult();
    if (!file) {
      setFileName('');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    setFileName(file.name);
    setBusy(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setResult(convertFilesToHerdCsv([{ fileName: file.name, bytes }], snapshot, kind));
    } catch {
      // An unreadable file is reported in the panel; nothing was saved.
      setProblem(`${file.name} could not be read here. Nothing was saved.`);
    } finally {
      setBusy(false);
    }
  };

  const startOver = () => {
    clearResult();
    setFileName('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const download = () => {
    if (!result || !result.csvText) return;
    setProblem(saveCsv(result.csvText, result.fileName) ?? '');
  };

  return (
    <section
      aria-labelledby={`${inputId}-heading`}
      className="rounded-2xl border border-[var(--workspace-border)] p-4"
    >
      <h3 id={`${inputId}-heading`} className="text-base font-semibold text-[var(--workspace-ink)]">
        Convert a file without saving it
      </h3>
      <p className="mt-1 text-base text-[var(--workspace-muted)]">
        Make a herd table from a file, look it over, then save it yourself. This never changes your
        saved herd.
      </p>

      <p className="mt-3 text-base font-medium text-[var(--workspace-ink)]">
        1. Which program made the file?
      </p>
      <label className="mt-1 block text-base text-[var(--workspace-muted)]" htmlFor={kindId}>
        Program
      </label>
      <select
        id={kindId}
        value={kind}
        onChange={(event) => {
          setKind(event.target.value as QuickConverterKind);
          clearResult();
          if (fileName) void handleFile(inputRef.current?.files?.[0]);
        }}
        className="mt-1 min-h-11 w-full rounded-xl border border-[var(--workspace-border)] px-3 text-base text-[var(--workspace-ink)]"
      >
        {KIND_ORDER.map((option) => (
          <option key={option} value={option}>
            {QUICK_CONVERTER_LABEL[option]}
          </option>
        ))}
      </select>

      <p className="mt-3 text-base font-medium text-[var(--workspace-ink)]">2. Add the file</p>
      <label className="mt-1 block text-base text-[var(--workspace-muted)]" htmlFor={inputId}>
        File from the other program
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept=".csv,.tsv,.txt,.json,.zip,.xml"
        onChange={(event) => void handleFile(event.target.files?.[0])}
        className="mt-1 block min-h-11 w-full text-base text-[var(--workspace-ink)]"
      />

      <p className="mt-3 text-base font-medium text-[var(--workspace-ink)]">3. Get the table</p>
      {busy ? (
        <p className="mt-1 text-base text-[var(--workspace-muted)]" role="status">
          Reading {fileName}…
        </p>
      ) : null}
      {result ? (
        <div className="mt-1">
          <p className="text-base text-[var(--workspace-ink)]" role="status">
            {result.animalCount === 0
              ? 'No animals came across yet.'
              : `${result.animalCount} ${result.animalCount === 1 ? 'animal' : 'animals'}${
                  result.speciesNames.length > 0 ? ` in ${result.speciesNames.join(', ')}` : ''
                }.`}{' '}
            Nothing was saved.
          </p>
          {result.notes.map((note) => (
            <p key={note} className="mt-1 text-base text-[var(--workspace-muted)]">
              {note}
            </p>
          ))}
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={download}
              disabled={!result.csvText}
              className="min-h-11 rounded-xl border border-[var(--workspace-border)] px-4 text-base text-[var(--workspace-ink)] disabled:opacity-50"
            >
              Download the table
            </button>
            <button
              type="button"
              onClick={startOver}
              className="min-h-11 rounded-xl px-4 text-base text-[var(--workspace-muted)]"
            >
              Start over
            </button>
          </div>
        </div>
      ) : null}
      {problem ? (
        <p className="mt-2 text-base text-[var(--workspace-muted)]" role="alert">
          {problem}
        </p>
      ) : null}
    </section>
  );
}
