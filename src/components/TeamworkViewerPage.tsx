/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Teamwork viewer. It lists the team files and shows each one in the
 * Admin room, read from the copies that live in this repo.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Teamwork Viewer (`src/components/TeamworkViewerPage.tsx`, Admin cluster).
 *
 * Rendered by `AdminScreen` in place, the way `RunPage` is, so it inherits the admin module's
 * visibility and never becomes a route or a module id of its own. The files are plain Markdown
 * assets the build writes under `assets/teamwork/` (`scripts/vite-plugin-teamwork-docs.ts`), read
 * from this repo's own copy of `docs/agent/team/README.md` and the
 * vendored copies of `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`, `OWNERSHIP.md` and `LANDED.md`
 * under `src/app/adminDocs/team/`. Nothing here writes.
 */

import { ArrowLeft, BookOpen, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MarkdownLite } from './MarkdownLite';
import { getEffectiveOnlineStatus } from '../app/PlatformBridgeContext';

interface TeamworkViewerPageProps {
  onBackToAdmin: () => void;
}

interface TeamworkDoc {
  readonly id: string;
  readonly label: string;
  readonly source: string;
}

/** The four team files, in display order; ids match `TEAMWORK_DOC_FILES` in the build plugin. */
const TEAMWORK_DOCS: readonly TeamworkDoc[] = [
  { id: 'README', label: 'Team README', source: 'docs/agent/team/README.md' },
  {
    id: 'STATE_OF_PLAY',
    label: 'State of play',
    source: 'AskKim/buffy agent/team/STATE_OF_PLAY.md',
  },
  { id: 'OWNERSHIP', label: 'Ownership', source: 'AskKim/buffy agent/team/OWNERSHIP.md' },
  { id: 'LANDED', label: 'Landed', source: 'AskKim/buffy agent/team/LANDED.md' },
];

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const CARD_BUTTON_CLASS = `${CARD_CLASS} min-w-0 text-left transition-colors hover:bg-[var(--workspace-subtle)]`;
const TEAMWORK_DOC_URL = `${import.meta.env.BASE_URL}assets/teamwork/`;

export function TeamworkViewerPage({ onBackToAdmin }: TeamworkViewerPageProps) {
  const [selectedId, setSelectedId] = useState(TEAMWORK_DOCS[0].id);
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selected = TEAMWORK_DOCS.find((doc) => doc.id === selectedId) ?? TEAMWORK_DOCS[0];

  useEffect(() => {
    let cancelled = false;
    setContent(null);
    setError(null);
    if (!getEffectiveOnlineStatus()) {
      setError('You are offline. Connect to the internet to load this team file.');
      return () => {
        cancelled = true;
      };
    }
    fetch(`${TEAMWORK_DOC_URL}${selected.id}.md`, { signal: AbortSignal.timeout?.(8000) })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((text) => {
        if (!cancelled) setContent(text);
      })
      .catch(() => {
        if (!cancelled) setError('This file is not included in this build.');
      });
    return () => {
      cancelled = true;
    };
  }, [selected.id]);

  return (
    <section className="space-y-4" aria-labelledby="page-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            <h1
              id="page-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Teamwork viewer
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            The team files, shown from this repo&apos;s own copies. Pick a file to read it.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToAdmin}
          className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--workspace-subtle)]"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Team files">
        {TEAMWORK_DOCS.map((doc) => {
          const active = doc.id === selected.id;
          return (
            <button
              key={doc.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(doc.id)}
              className={`${CARD_BUTTON_CLASS} ${
                active ? 'border-[var(--workspace-sage)]' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <FileText
                  className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]"
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                  {doc.label}
                </span>
              </div>
              <p className="mt-1 break-words font-mono text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                {doc.source}
              </p>
            </button>
          );
        })}
      </div>

      <section
        className={`${CARD_CLASS} min-w-0`}
        aria-labelledby="teamwork-doc-title"
        aria-live="polite"
      >
        <h2
          id="teamwork-doc-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          {selected.label}
        </h2>
        <p className="mt-0.5 break-words font-mono text-[11px] text-[var(--workspace-muted)]">
          {selected.source}
        </p>
        {error ? (
          <p role="alert" className="mt-3 text-xs leading-relaxed text-[var(--workspace-danger)]">
            {error}
          </p>
        ) : content === null ? (
          <p role="status" className="mt-3 text-xs leading-relaxed text-[var(--workspace-muted)]">
            Loading {selected.label}…
          </p>
        ) : (
          <div className="mt-3 min-w-0 overflow-hidden rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3.5 break-words">
            <MarkdownLite source={content} />
          </div>
        )}
      </section>
    </section>
  );
}
