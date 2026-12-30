/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A small card above the journal timeline that shows entries from this same
 * calendar day in earlier years. It hides itself when no earlier year matches today.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-111 Slice B presentational card fed by `buildJournalOnThisDay`. Read-only: no storage writes,
 * no network, no schema change. Newest past year first comes from the helper.
 */
import { CalendarClock, Image as ImageIcon } from 'lucide-react';
import { useId, useMemo } from 'react';
import type { JournalEntry } from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { buildJournalOnThisDay } from '../../domain/journalOnThisDay';

interface JournalOnThisDayCardProps {
  entries: readonly JournalEntry[];
  /** Optional fixed date for tests; defaults to the workspace's today date. */
  todayIso?: string;
}

function bodyPreview(body: string): string {
  const text = body
    .replace(/[#*_`>~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  return text.length > 140 ? `${text.slice(0, 137).trimEnd()}...` : text;
}

export function JournalOnThisDayCard({ entries, todayIso }: JournalOnThisDayCardProps) {
  const headingId = useId();
  const day = todayIso ?? todayDateIso();
  const result = useMemo(() => buildJournalOnThisDay(entries, day), [entries, day]);

  if (result.isEmpty) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id={headingId}
          className="font-display text-base sm:text-lg font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-2"
        >
          <CalendarClock className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          On This Day (Past Years)
        </h2>
        <span className="text-xs font-mono text-[var(--workspace-muted)]">
          {result.monthDay} · {result.count} {result.count === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="space-y-3">
        {result.groups.map((group) => (
          <div key={group.year} className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
              {group.label} · {group.year}
            </h3>
            <ul className="space-y-1.5">
              {group.entries.map((item) => {
                const preview = bodyPreview(item.body);
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                        {item.title}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--workspace-muted)]">
                        {item.entryDateIso}
                      </span>
                      {item.photoAttachment ? (
                        <span className="px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[10px] font-semibold text-[var(--workspace-muted)] inline-flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" aria-hidden="true" />
                          Photo attached
                        </span>
                      ) : null}
                    </div>
                    {preview ? (
                      <p className="text-xs leading-relaxed text-[var(--workspace-muted)]">
                        {preview}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
