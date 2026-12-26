/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every GitHub workflow this project runs, grouped by the kind of work it
 * does, with the same plain-language paragraph at the top of each file — so you can tell what a
 * workflow does without opening the repository in another tab.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Workflows (`AdminWorkflowsScreen`). Read-only, owned by the `workflows` module (admin).
 *
 * The data is `ADMIN_WORKFLOWS` in `src/app/adminWorkflows.ts`, generated from `.github/workflows`
 * by `npm run workflows:write` — the browser cannot read those files, and shipping the summaries is
 * cheaper than a fetch that only works online. `ADMIN_WORKFLOW_SECTIONS` is pre-grouped so the page
 * never re-sorts on a render, and `src/app/__tests__/adminWorkflowsCatalog.test.ts` keeps the file
 * honest against the YAML.
 *
 * This screen must never write: it shows text that lives in the repository.
 */

import { ArrowLeft, ClipboardList, Info, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ADMIN_WORKFLOW_SECTIONS,
  ADMIN_WORKFLOWS,
  type AdminWorkflowEntry,
} from '../app/adminWorkflows';
import { DialogShell } from './DialogShell';

interface AdminWorkflowsScreenProps {
  onBackToAdmin: () => void;
}

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';

/** The id a `/workflows/#…` link names, or an empty string when the address has none. */
function readWorkflowHash(): string {
  if (typeof window === 'undefined') return '';
  try {
    return decodeURIComponent(window.location.hash.replace(/^#/, '')).trim();
  } catch {
    // A malformed escape is not worth a crash: the page opens with no id, as a plain visit would.
    return '';
  }
}

/** A workflow by its file path, its bare file name, or its title. */
function findWorkflow(id: string): AdminWorkflowEntry | null {
  if (!id) return null;
  return (
    ADMIN_WORKFLOWS.find(
      (entry) => entry.file === id || entry.file.endsWith(`/${id}`) || entry.name === id
    ) ?? null
  );
}

export function AdminWorkflowsScreen({ onBackToAdmin }: AdminWorkflowsScreenProps) {
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [hashId, setHashId] = useState(readWorkflowHash);
  useEffect(() => {
    // The address hash owns the open summary: browser Back/Forward that moves the hash must close
    // or swap the panel, even when the panel was opened by pressing an info button on a row.
    const onHashChange = () => {
      setOpenFile(null);
      setHashId(readWorkflowHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const hashEntry = findWorkflow(hashId);
  const openEntry: AdminWorkflowEntry | null =
    ADMIN_WORKFLOWS.find((entry) => entry.file === openFile) ?? hashEntry;
  // An id that names nothing is said out loud, not left as a blank panel.
  const missingId = hashId && !hashEntry ? hashId : null;

  return (
    <section className="space-y-5" aria-labelledby="page-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            <h1
              id="page-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Workflows
            </h1>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            {ADMIN_WORKFLOWS.length} GitHub workflows from{' '}
            <span className="font-mono">.github/workflows</span>, grouped by the work they do. Open
            a row&apos;s info button for its own summary.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToAdmin}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      {missingId && (
        <p
          role="status"
          className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2.5 text-xs text-[var(--workspace-ink)]"
        >
          No workflow named <span className="font-mono">{missingId}</span> is in this build.{' '}
          <button
            type="button"
            onClick={() => {
              window.history.replaceState(null, '', window.location.pathname);
              setHashId('');
            }}
            className="font-semibold underline"
          >
            Show all workflows
          </button>
        </p>
      )}

      {ADMIN_WORKFLOW_SECTIONS.map((section) => (
        <section key={section.group} className="space-y-3" aria-labelledby={`workflows-${section.group}`}>
          <div className="flex items-center gap-2">
            <h2
              id={`workflows-${section.group}`}
              className="font-display text-sm font-bold text-[var(--workspace-ink)]"
            >
              {section.group}
            </h2>
            <span className="text-[11px] text-[var(--workspace-muted)]">
              {section.entries.length}
            </span>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {section.entries.map((entry) => (
              <li
                key={entry.file}
                className="flex items-start justify-between gap-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[var(--workspace-ink)] line-clamp-2 min-h-8 break-words sm:block sm:min-h-0 sm:truncate">
                    {entry.name}
                  </p>
                  <p className="text-[11px] text-[var(--workspace-muted)] font-mono truncate">
                    {entry.file.replace('.github/workflows/', '')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextHash = entry.file.split('/').pop() ?? '';
                    setOpenFile(entry.file);
                    // A push, not a replace: Back then returns to the list and closes the panel.
                    const currentState =
                      window.history.state && typeof window.history.state === 'object'
                        ? window.history.state
                        : null;
                    window.history.pushState(currentState, '', `#${nextHash}`);
                    setHashId(nextHash);
                  }}
                  aria-label={`Read the human summary for ${entry.name}`}
                  className="min-h-[32px] min-w-[32px] shrink-0 inline-flex items-center justify-center rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {openEntry ? (
        <DialogShell
          ariaLabelledBy="admin-workflow-summary-title"
          onBackdropDismiss={() => setOpenFile(null)}
          tabIndex={undefined}
          className="fixed inset-0 kb-overlay-lg z-(--z-modal) flex items-start justify-center overflow-hidden bg-black/40"
        >
          <div
            className={`${CARD_CLASS} w-full max-w-2xl kb-sheet-85vh overflow-y-auto scrollbar-themed`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="admin-workflow-summary-title"
                  className="font-display text-base font-bold text-[var(--workspace-ink)]"
                >
                  {openEntry.name}
                </h2>
                <p className="mt-0.5 text-[11px] font-mono text-[var(--workspace-muted)]">
                  {openEntry.file}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpenFile(null);
                  window.history.replaceState(null, '', window.location.pathname);
                  setHashId('');
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
            <div className="mt-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5">
              {openEntry.humans ? (
                <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">
                  {openEntry.humans}
                </p>
              ) : (
                <p className="text-xs leading-relaxed text-[var(--workspace-muted)]">
                  This workflow has no <span className="font-mono">PART 1 — FOR HUMANS</span>{' '}
                  paragraph yet. Its file is human-gated, so read{' '}
                  <span className="font-mono">{openEntry.file}</span> before running it.
                </p>
              )}
            </div>
          </div>
        </DialogShell>
      ) : null}
    </section>
  );
}
