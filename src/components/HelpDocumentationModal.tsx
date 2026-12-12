/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The in-app documentation and species guides. The guides are not written yet,
 * so this screen says that in one calm line and shows no guide content, instead of showing placeholder
 * text that reads like a finished manual.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-App Documentation & Species Guides modal (`HelpDocumentationModal`) plus the keyboard-shortcut
 * quick reference (`ShortcutsHelpDialog`), both in one lazy chunk.
 *
 * TEMPORARY: `DOCS_SECTION_PLACEHOLDER` is the honest "not built yet" line added on 2026-12-12. Row 6
 * of `docs/plans/workorder-header-menu-and-hidden-docs.yaml` deletes this constant and every line that
 * renders it, once the route-less `documentation` module is hidden. Do not ship it in a release.
 */

import { ArrowRight, BookOpen, X } from 'lucide-react';
import React from 'react';
import type { SpeciesProfile } from '../domain/models';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';

interface HelpDocumentationModalProps {
  speciesProfiles: SpeciesProfile[];
  activeSpeciesName?: string;
  onClose: () => void;
}

/**
 * The temporary honest line. Row 6 of `docs/plans/workorder-header-menu-and-hidden-docs.yaml` removes
 * it; until then it is the only content the documentation screen shows.
 */
export const DOCS_SECTION_PLACEHOLDER =
  'Not built yet. The documentation and species guides are still being written, so this screen shows no guide content today.';

export function HelpDocumentationModal({ onClose }: HelpDocumentationModalProps) {
  const modalRef = useAccessibleDialog({
    isOpen: true,
    onClose,
  });

  return (
    <DialogShell
      dialogRef={modalRef}
      onBackdropDismiss={onClose}
      ariaLabelledBy="help-docs-modal-title"
      className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl flex flex-col overflow-hidden focus:outline-none">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--workspace-border)] flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <h2 id="help-docs-modal-title" className="font-display text-xl font-semibold">
                Documentation &amp; Species Guides
              </h2>
            </div>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              In-app guides for everyday workflows and each species.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close documentation and species guides"
            className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* The honest state: no guide content until the guides are written. */}
        <div className="p-5 space-y-2">
          <p className="text-sm font-medium text-[var(--workspace-ink)]">{DOCS_SECTION_PLACEHOLDER}</p>
          <p className="text-xs text-[var(--workspace-muted)]">
            Nothing here is a care or breeding reference yet. Use your breed club or veterinarian
            material for those decisions.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <span className="text-[var(--workspace-muted)]">
            The species care notes and app guides will arrive in a later release.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold"
          >
            Close Guide
          </button>
        </div>
      </div>
    </DialogShell>
  );
}

/**
 * The keyboard-shortcut quick reference. It lives in this lazy chunk (not the boot shell) so its
 * sixteen-row table never reaches the first paint; `AppShellModals` loads it by name on open.
 */
const SHORTCUT_HELP_ENTRIES: ReadonlyArray<{
  key: string;
  label: string;
  desc: string;
  route?: string;
}> = [
  { key: 'H', label: 'All Species Home', desc: 'View workspace summary & species hub list', route: 'home' },
  { key: 'D', label: 'Species Dashboard', desc: 'Open active species overview & tasks', route: 'dashboard' },
  { key: 'R', label: 'Herd Registry', desc: 'Open Herd (or Select Livestock Herd from Home)', route: 'herd' },
  { key: 'K', label: 'Bench', desc: 'Fast sequential cage-row entry for weights, BCS, trims & moves', route: 'bench' },
  { key: 'B', label: 'Breeding Lab', desc: 'COI pairing check, Punnett predictions & births', route: 'breeding' },
  { key: 'P', label: 'Pedigree Explorer', desc: 'Interactive 3–6 generation ancestry tree', route: 'pedigree' },
  { key: 'F', label: 'Feed & Lot Ledger', desc: 'Feed purchases, tag OCR lot indexing & biosecurity purge', route: 'feed' },
  { key: 'E', label: 'Economics & 4-H Ledger', desc: 'Expenses, receipts, P&L margins, meat/pelt yields, mileage tax & 4-H/FFA books', route: 'economics' },
  { key: 'C', label: 'Client CRM & Waitlist', desc: 'Buyer contacts, ranked waitlist matching, deposits & sales agreements', route: 'crm' },
  { key: 'J', label: 'Personal Journal', desc: 'Date-organized journal with rich notes, color tags, ratings & search', route: 'journal' },
  { key: 'G', label: "The Judge's Notebook", desc: 'Optional show judge schedule, bids, contracts, club directory & travel expenses', route: 'judge' },
  { key: 'O', label: 'Reports', desc: 'Reports, printable herd rosters & inventory summaries', route: 'reports' },
  { key: 'I', label: 'Import / Export Hub', desc: 'System backups, native restores, sync & external exporters', route: 'importExport' },
  { key: 'S', label: 'Settings', desc: 'Workspace preferences, calendar sync, appearance & diagnostics', route: 'settings' },
  { key: '?', label: 'Shortcuts Help', desc: 'Open this quick keyboard reference' },
  { key: 'Tab / Esc', label: 'Dialog Controls', desc: 'Cycle controls inside modals or press Esc to close' },
];

export function ShortcutsHelpDialog({
  dialogRef,
  onClose,
  onOpenHelpDocs,
  isRouteEnabled,
}: {
  dialogRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onOpenHelpDocs: () => void;
  isRouteEnabled: (route: string) => boolean;
}) {
  const entries = SHORTCUT_HELP_ENTRIES.filter(
    (entry) => entry.route === undefined || isRouteEnabled(entry.route)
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

        {/* Temporary honest line next to that door — DOCS_SECTION_PLACEHOLDER's twin; row 6 removes it. */}
        <p className="text-[11px] text-[var(--workspace-muted)]">Documentation and species guides: not built yet.</p>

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
