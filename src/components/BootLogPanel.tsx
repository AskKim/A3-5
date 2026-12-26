/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Boot and crash log" card in the developer panel. It lists the last twenty
 * openings of the app and every message the app tried to show, newest first, in full — and one button
 * copies the whole thing so it can be pasted into a message.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The readable half of the boot record (`@storage/bootLog`, through the diagnostics port). The record
 * is written outside the database, before the database opens, so this card needs no store, no
 * snapshot and no adapter: it reads the record through `getDiagnosticsPort()` and renders it. Copy
 * goes through `copyTextWithFallback`, which uses the async clipboard when the browser grants it and
 * a selected textarea otherwise — that fallback is the path that works on iOS Safari and in an
 * installed home-screen app, both of which are where Kim tests.
 */

import { CheckCircle2, Copy, ListOrdered } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { BootLogEntry } from '@app/ports/diagnostics';
import { getDiagnosticsPort } from '@app/ports/diagnostics';
import { copyTextWithFallback } from '@utils/webFileActions';

const CARD_CLASS =
  'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3';

function entryTitle(entry: BootLogEntry): string {
  if (entry.kind === 'boot') {
    const outcome =
      entry.outcome === 'started'
        ? 'did not finish'
        : entry.outcome === 'crashed'
          ? 'crashed'
          : entry.outcome === 'recovery_shown'
            ? 'recovery shown'
            : 'landed';
    const size = entry.workspaceEmpty
      ? 'empty workspace'
      : `${entry.rowCount ?? 0} row${(entry.rowCount ?? 0) === 1 ? '' : 's'}`;
    return `Boot ${entry.bootNumber} · ${size} · ${entry.seconds ?? 0} s · ${outcome}`;
  }
  return `${entry.kind === 'crash' ? 'Crash' : 'Notice'} · ${entry.raised ?? 'unknown'}`;
}

export function BootLogPanel() {
  // Read on mount: the card is opened long after boot, and the record is in storage, not in state.
  const [entries] = useState<BootLogEntry[]>(() => getDiagnosticsPort().readBootLog());
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCopy = useCallback(async () => {
    const port = getDiagnosticsPort();
    const current = port.readBootLog();
    const mode = await copyTextWithFallback(port.bootLogAsPlainText(current));
    setFeedback(
      mode === 'unsupported'
        ? 'This browser refused the copy. Select the text below and copy it by hand.'
        : `Copied ${current.length} entr${current.length === 1 ? 'y' : 'ies'} as plain text.`
    );
  }, []);

  return (
    <section className={CARD_CLASS} aria-labelledby="boot-log-title">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <h2
            id="boot-log-title"
            className="font-display text-lg font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-2"
          >
            <ListOrdered className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            Boot and crash log
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            The last {entries.length} recorded {entries.length === 1 ? 'entry' : 'entries'}, newest
            first. It is written before the database opens, so a crash or a reload cannot take it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          Copy the whole log
        </button>
      </div>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className="text-[11px] text-[var(--workspace-muted)] inline-flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
          {feedback}
        </p>
      )}

      {entries.length === 0 ? (
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Nothing recorded yet. This device writes one entry each time the app opens.
        </p>
      ) : (
        <ol className="space-y-2">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-1"
            >
              <p className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                {entryTitle(entry)}
              </p>
              <p className="text-[10px] font-mono text-[var(--workspace-muted)]">
                {entry.atIso}
                {entry.kind === 'boot' ? '' : ` · screen: ${entry.screen ?? 'unknown'}`}
              </p>
              {entry.kind !== 'boot' && entry.message ? (
                <p className="text-[11px] leading-relaxed whitespace-pre-wrap break-words text-[var(--workspace-ink)]">
                  {entry.message}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
