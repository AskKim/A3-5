/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: inspect the ZIP manifest and merge the reviewed import into the workspace.
 * PART 2 — FOR AI / DEVELOPERS: the diagnostics inspector and the merge button with its running progress.
 */
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
} from 'lucide-react';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

export type ImportCommitSectionProps = Pick<
  ExternalImporterBindings,
  | 'showDiagnostics'
  | 'setShowDiagnostics'
  | 'copiedReport'
  | 'manualCopyDiagnostic'
  | 'isImporting'
  | 'importAndOptimizePhotos'
  | 'photoProgress'
  | 'preview'
  | 'handleCopyDiagnostic'
  | 'handleCommit'
  | 'hasImportableRecords'
>;
export function ImportCommitSection(props: ImportCommitSectionProps) {
  const { showDiagnostics, setShowDiagnostics, copiedReport, manualCopyDiagnostic, isImporting, importAndOptimizePhotos, photoProgress, preview, handleCopyDiagnostic, handleCommit, hasImportableRecords } = props;

  if (!preview) return null;

  // Breedings and care rows in the file. A weight is not one of them, so they only get a clause
  // when the file brings at least one: a zero here reads as if nothing is coming.
  const fileRecordCount = preview.breedings.length + preview.careLogs.length;
  const fileTypes = Array.from(
    new Set(
      preview.archiveNames
        .map((name) => {
          const base = name.split('/').pop() ?? name;
          const dot = base.lastIndexOf('.');
          return dot > 0 ? base.slice(dot + 1).toUpperCase() : '';
        })
        .filter(Boolean)
    )
  );
  const fileTypeLabel = fileTypes.length > 0 ? fileTypes.join(' / ') : 'Import';
  const fileLabel = fileTypeLabel.includes('/') ? 'files' : 'file';
  const tableCount = preview.diagnostics.length;

  return (
    <>
          {/* Privacy-Safe ZIP Manifest & Column Header QA Inspector */}
          <div className="border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] overflow-hidden">
            <button
              type="button"
              aria-expanded={showDiagnostics}
              onClick={() => setShowDiagnostics((v) => !v)}
              className="w-full px-3.5 py-2.5 text-xs font-medium flex items-center justify-between hover:bg-[var(--workspace-subtle)] transition-colors"
            >
              <span>
                Inspect {fileTypeLabel} {fileLabel} &amp; detected columns ({tableCount} table
                {tableCount === 1 ? '' : 's'})
              </span>
              {showDiagnostics ? (
                <ChevronUp className="w-4 h-4 text-[var(--workspace-muted)]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--workspace-muted)]" />
              )}
            </button>

            {showDiagnostics && (
              <div className="p-3.5 border-t border-[var(--workspace-border)] space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--workspace-muted)]">
                    Privacy-safe header summary (contains filenames &amp; column names only—no
                    animal PII)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDiagnostic}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium inline-flex items-center gap-1 hover:bg-[var(--workspace-subtle)] shrink-0"
                  >
                    {copiedReport ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--workspace-sage)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy QA Schema Report
                      </>
                    )}
                  </button>
                </div>

                {manualCopyDiagnostic ? (
                  <div className="space-y-1.5">
                    <p role="status" className="text-[11px] text-[var(--workspace-terracotta)] font-medium">
                      Clipboard access is blocked in this browser — tap the box below to select and
                      copy manually.
                    </p>
                    <textarea
                      readOnly
                      aria-label="Selectable QA schema diagnostic report"
                      value={preview.schemaDiagnosticReport}
                      onFocus={(e) => e.currentTarget.select()}
                      onClick={(e) => e.currentTarget.select()}
                      rows={8}
                      className="w-full p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px]"
                    />
                  </div>
                ) : (
                  <pre
                    role="region"
                    tabIndex={0}
                    aria-label="Schema diagnostic report"
                    className="max-h-48 overflow-auto p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px] whitespace-pre-wrap scrollbar-themed"
                  >
                    {preview.schemaDiagnosticReport}
                  </pre>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!hasImportableRecords || isImporting}
            onClick={() => {
              void handleCommit();
            }}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-40 disabled:pointer-events-none transition-opacity"
          >
            {isImporting
              ? photoProgress
                ? `Optimizing Photos (${photoProgress.completed}/${photoProgress.total}) & Merging...`
                : 'Merging Into Local SQLite...'
              : `Merge ${preview.animals.length} Animals${
                  preview.conflicts.length > 0
                    ? ` (${preview.conflicts.length} Conflict Choices Applied)`
                    : ''
                }${
                  importAndOptimizePhotos && preview.stagedPhotos.length > 0
                    ? `, ${preview.stagedPhotos.length} Optimized Photos`
                    : ''
                }${fileRecordCount > 0 ? ` & ${fileRecordCount} Records` : ''} Into Workspace`}
          </button>
    </>
  );
}
