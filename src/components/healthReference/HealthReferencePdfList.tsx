/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The searchable list of local vet PDFs with preview and Save / Share Copy actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the combined folder and uploaded PDF entries and the active preview controls from the panel hook.
 */

import React from 'react';
import { AlertTriangle, CheckCircle2, Download, FileText, Search, X } from 'lucide-react';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { fieldLengthHint } from './shared';
import type { useHealthReferencePanel } from './useHealthReferencePanel';

type Ctx = ReturnType<typeof useHealthReferencePanel>;

export function HealthReferencePdfList({ ctx }: { ctx: Ctx }) {
  const {
    folderEntries,
    pickedEntries,
    scanTruncated,
    combinedPdfEntries,
    pdfQuery,
    setPdfQuery,
    preview,
    setPreview,
    pdfOpenLock,
    revokePreview,
    handlePreviewEntry,
    handleDownloadPreviewedPdf,
  } = ctx;

  return (
    <>
      {/* Scanned / Picked PDF List */}
      {(folderEntries.length > 0 || pickedEntries.length > 0) && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search
                className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Filter local veterinary PDFs"
                placeholder="Search PDF filenames or subfolders..."
                value={pdfQuery}
                onChange={(e) => setPdfQuery(e.target.value)}
                className="w-full min-h-[36px] pl-8 pr-3 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              />
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
              Showing {combinedPdfEntries.length} PDF{combinedPdfEntries.length === 1 ? '' : 's'}
              {scanTruncated ? ' (capped at 250 files)' : ''}
            </span>
          </div>

          {combinedPdfEntries.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-[var(--workspace-muted)]">
              <p>No PDF filenames matched &ldquo;{pdfQuery}&rdquo;.</p>
              <button
                type="button"
                onClick={() => setPdfQuery('')}
                className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] scrollbar-themed">
              {combinedPdfEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex items-start gap-2">
                    <FileText
                      className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="font-medium truncate text-[var(--workspace-ink)]">
                        {entry.name}
                      </div>
                      <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums truncate">
                        {entry.relativePath !== entry.name ? `${entry.relativePath} · ` : ''}
                        {formatByteSizePure(entry.sizeBytes)}
                        {entry.lastModifiedMs > 0
                          ? ` · ${new Date(entry.lastModifiedMs).toLocaleDateString('en-US')}`
                          : ''}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={pdfOpenLock.isSubmitting}
                    onClick={() => void handlePreviewEntry(entry)}
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {preview?.id === entry.id ? 'Viewing' : 'Open PDF'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inline PDF Preview Box */}
      {preview && (
        <div className="border border-[var(--workspace-sage)] rounded-xl bg-[var(--workspace-canvas)] overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-surface)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <div className="font-semibold truncate">{preview.fileName}</div>
              <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                {formatByteSizePure(preview.sizeBytes)} · Local read-only preview
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleDownloadPreviewedPdf()}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save / Share Copy</span>
              </button>
              <button
                type="button"
                onClick={revokePreview}
                aria-label="Close PDF preview"
                className="min-h-11 rounded-lg border border-[var(--workspace-border)] px-2.5 py-1 text-xs hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 sm:min-h-[34px]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
          </div>
          <iframe
            title={`PDF preview: ${preview.fileName}`}
            src={preview.objectUrl}
            referrerPolicy="no-referrer"
            className="w-full h-[380px] bg-white"
          />
        </div>
      )}
    </>
  );
}
