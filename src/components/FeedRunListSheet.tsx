/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A big-print feed-run checklist built from low-stock feed batches and pinned
 * Memo Pad barn supply items. Read it on a phone or print it for the mill.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-119 lazy sheet. Loaded through dynamic `import()` from `FeedLedgerScreen` and
 * `SpeciesMemoScreen`, folded into the excluded `DailyBarnWrapUpSheet` lazy chunk in
 * `vite.config.ts`, so it never enters the service-worker precache. It reads data only: it never
 * clears the memo, never unpins a Memo item, writes no storage and makes no network call.
 */
import { useId, useMemo, useState } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { buildFeedShoppingList, type FeedShoppingMemoItem } from '../domain/feedShoppingList';
import type { FeedBatch } from '../domain/models';

export interface FeedRunListSheetProps {
  speciesName: string;
  feedBatches?: readonly FeedBatch[];
  memoText?: string;
  memoPinned?: boolean;
  onClose: () => void;
}

function readPinnedMemoItems(memoText: string | undefined, memoPinned: boolean | undefined): FeedShoppingMemoItem[] {
  if (memoPinned !== true || !memoText) return [];
  const lines = memoText
    .split(/\r?\n/)
    .map((rawLine) => rawLine.trim())
    .filter((line) => line && !line.startsWith('## '));
  const listLines = lines.filter((line) => /^(- \[[ xX]\]|[-*•]\s)/.test(line));
  const chosen = listLines.length > 0 ? listLines : lines;
  const items: FeedShoppingMemoItem[] = [];
  for (const line of chosen) {
    const text = line
      .replace(/^- \[[ xX]\]\s*/, '')
      .replace(/^[-*•]\s*/, '')
      .trim();
    if (text) items.push({ text, pinned: true });
  }
  return items;
}

export default function FeedRunListSheet({
  speciesName,
  feedBatches = [],
  memoText,
  memoPinned,
  onClose,
}: FeedRunListSheetProps) {
  const titleId = useId();
  const bigPrintId = useId();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: true, onClose });
  const [bigPrint, setBigPrint] = useState(false);
  const [status, setStatus] = useState('');

  const list = useMemo(
    () =>
      buildFeedShoppingList({
        speciesName,
        feedBatches,
        pinnedMemoItems: readPinnedMemoItems(memoText, memoPinned),
      }),
    [speciesName, feedBatches, memoText, memoPinned]
  );

  const handlePrint = () => {
    setStatus('Print dialog opened for the feed run list.');
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 print:static print:block print:bg-white print:p-0"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] p-4 sm:p-5 space-y-4 print:max-h-none print:overflow-visible print:border-0 print:p-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="font-display text-xl sm:text-2xl font-semibold break-words">
              {list.title}
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              Low-stock feed first, then pinned Memo Pad items. Pinned Memo items stay pinned.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] print:hidden"
          >
            Close
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <label
            htmlFor={bigPrintId}
            className="min-h-11 px-3 py-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <input
              id={bigPrintId}
              type="checkbox"
              checked={bigPrint}
              onChange={(event) => setBigPrint(event.target.checked)}
              className="h-5 w-5 accent-[var(--workspace-sage)]"
            />
            Big print
          </label>
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
          >
            Print List
          </button>
        </div>

        {list.isEmpty ? (
          <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2">
            <p
              role="status"
              aria-live="polite"
              className="text-sm text-[var(--workspace-muted)]"
            >
              {list.emptyMessage} Close this list, write a memo, and press Pin excerpt to Dashboard.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--workspace-muted)] print:hidden">
              {status ||
                `Feed run list ready: ${list.feedCount} low-stock feed item${list.feedCount === 1 ? '' : 's'} and ${list.memoCount} pinned Memo item${list.memoCount === 1 ? '' : 's'}.`}
            </p>
            <ul
              aria-label="Feed run checklist"
              className={
                bigPrint
                  ? 'space-y-4 text-xl leading-relaxed sm:text-2xl'
                  : 'space-y-3 text-base leading-relaxed sm:text-lg'
              }
            >
              {list.items.map((item) => (
                <li key={item.id} className="flex items-start gap-2.5 break-words">
                  <span aria-hidden="true" className="font-mono shrink-0">
                    [ ]
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{item.text}</p>
                    {item.kind === 'memo' && (
                      <p className="text-xs text-[var(--workspace-muted)]">Pinned Memo item — stays pinned</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
