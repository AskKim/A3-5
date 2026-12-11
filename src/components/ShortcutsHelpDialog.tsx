/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The quick-reference list of keyboard shortcuts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * ShortcutsHelpDialog — the dialog the `?` button and the key open. It owns the shortcut table, so
 * those sixteen rows live in this lazy chunk instead of the boot shell, and filters them against the
 * module switch with `isAppRouteEnabled` exactly as the shell did. Presentational: the shell passes
 * the dialog ref and the two close/open-docs handlers.
 */
import { ArrowRight, BookOpen, X } from 'lucide-react';
import type { RefObject } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { ROUTES } from './routes';
import type { WorkspaceRoute } from '../hooks/workspaceStore/workspaceRoutes';

const SHORTCUT_HELP_ENTRIES: ReadonlyArray<{
  key: string;
  label: string;
  desc: string;
  route?: WorkspaceRoute;
}> = [
  { key: 'H', label: 'All Species Home', desc: 'View workspace summary & species hub list', route: ROUTES.home },
  { key: 'D', label: 'Species Dashboard', desc: 'Open active species overview & tasks', route: ROUTES.dashboard },
  { key: 'R', label: 'Herd Registry', desc: 'Open Herd (or Select Livestock Herd from Home)', route: ROUTES.herd },
  { key: 'K', label: 'Bench', desc: 'Fast sequential cage-row entry for weights, BCS, trims & moves', route: ROUTES.bench },
  { key: 'B', label: 'Breeding Lab', desc: 'COI pairing check, Punnett predictions & births', route: ROUTES.breeding },
  { key: 'P', label: 'Pedigree Explorer', desc: 'Interactive 3–6 generation ancestry tree', route: ROUTES.pedigree },
  { key: 'F', label: 'Feed & Lot Ledger', desc: 'Feed purchases, tag OCR lot indexing & biosecurity purge', route: ROUTES.feed },
  { key: 'E', label: 'Economics & 4-H Ledger', desc: 'Expenses, receipts, P&L margins, meat/pelt yields, mileage tax & 4-H/FFA books', route: ROUTES.economics },
  { key: 'C', label: 'Client CRM & Waitlist', desc: 'Buyer contacts, ranked waitlist matching, deposits & sales agreements', route: ROUTES.crm },
  { key: 'J', label: 'Personal Journal', desc: 'Date-organized journal with rich notes, color tags, ratings & search', route: ROUTES.journal },
  { key: 'G', label: "The Judge's Notebook", desc: 'Optional show judge schedule, bids, contracts, club directory & travel expenses', route: ROUTES.judge },
  { key: 'O', label: 'Reports', desc: 'Reports, printable herd rosters & inventory summaries', route: ROUTES.reports },
  { key: 'I', label: 'Import / Export Hub', desc: 'System backups, native restores, sync & external exporters', route: ROUTES.importExport },
  { key: 'S', label: 'Settings', desc: 'Workspace preferences, calendar sync, appearance & diagnostics', route: ROUTES.settings },
  { key: '?', label: 'Shortcuts Help', desc: 'Open this quick keyboard reference' },
  { key: 'Tab / Esc', label: 'Dialog Controls', desc: 'Cycle controls inside modals or press Esc to close' },
];

export function ShortcutsHelpDialog({
  dialogRef,
  onClose,
  onOpenHelpDocs,
}: {
  dialogRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onOpenHelpDocs: () => void;
}) {
  const entries = SHORTCUT_HELP_ENTRIES.filter(
    (entry) => entry.route === undefined || isAppRouteEnabled(entry.route)
  );

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-md p-6 space-y-4 focus:outline-none">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="keyboard-shortcuts-title" className="font-display text-xl font-semibold">
              Keyboard Shortcuts &amp; Navigation
            </h2>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              Single-key navigation works anywhere outside text inputs or open modals.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts help"
            className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenHelpDocs}
          className="w-full min-h-[38px] px-3 py-2 rounded-xl border border-[var(--workspace-sage)]/55 bg-[var(--workspace-sage-tint)] hover:opacity-90 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            Open Full Documentation &amp; Species Guides
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
        </button>

        <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl text-xs bg-[var(--workspace-canvas)]">
          {entries.map((item) => (
            <div key={item.key} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-[var(--workspace-ink)]">{item.label}</div>
                <div className="text-[11px] text-[var(--workspace-muted)]">{item.desc}</div>
              </div>
              <kbd className="px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px] font-semibold text-[var(--workspace-ink)] shrink-0">
                {item.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
