/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Personal Journal header, back and memo links, and export/create buttons.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Header section moved verbatim from `JournalScreen.tsx`.
 */
import { ArrowLeft, Download, Plus, Printer, StickyNote } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

interface JournalHeaderSectionProps {
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  onBackToHub: () => void;
  onOpenMemo?: (() => void) | undefined;
  handleExportMarkdown: () => Promise<void>;
  downloadJournalCsv: () => Promise<void>;
  setPrintOpen: Dispatch<SetStateAction<boolean>>;
  handleOpenCreate: () => void;
}

export function JournalHeaderSection({
  speciesProfile,
  onBackToHub,
  onOpenMemo,
  handleExportMarkdown,
  downloadJournalCsv,
  setPrintOpen,
  handleOpenCreate,
}: JournalHeaderSectionProps) {
  return (
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to {speciesProfile.name} Hub
          </button>
          {onOpenMemo && (
            <button
              type="button"
              onClick={onOpenMemo}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <StickyNote className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Open Scratch Memo Pad
            </button>
          )}
        </div>
        <h1 id="page-title" className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
          {speciesProfile.name} Personal Journal
        </h1>
        <p className="text-xs text-[var(--workspace-muted)]">
          Date-organized breeding diary, show prep notes, color categories, star ratings, tags,
          and full-text search.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleExportMarkdown()}
          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Markdown
        </button>
        <button
          type="button"
          onClick={() => void downloadJournalCsv()}
          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          CSV
        </button>
        <button
          type="button"
          onClick={() => setPrintOpen(true)}
          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          Print Journal
        </button>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Journal Entry
        </button>
      </div>
    </section>
  );
}
