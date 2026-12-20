/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: choose the archive, CSV or JSON files to stage, and try the starter template.
 * PART 2 — FOR AI / DEVELOPERS: the staging controls, the staged-file tray and the parse notices.
 */
import {
  Download,
  FileArchive,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

export interface StarterCsvTemplateButtonProps {
  onDownload: () => void;
  className?: string;
}

/**
 * PART 1 — FOR HUMANS: the one "Download Starter CSV Template" button, shared by section 2A
 * (beside Import Herd (.CSV)) and section 2B (the external importer staging controls).
 * PART 2 — FOR AI / DEVELOPERS: presentational only; the caller owns the download handler and notice.
 */
export function StarterCsvTemplateButton({ onDownload, className }: StarterCsvTemplateButtonProps) {
  return (
    <button
      type="button"
      onClick={onDownload}
      className={
        className ??
        'min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap'
      }
    >
      <Download className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
      <span>Download Starter CSV Template</span>
    </button>
  );
}

export type ArchiveStagingSectionProps = Pick<
  ExternalImporterBindings,
  | 'externalOcrPreview'
  | 'onClearExternalOcrPreview'
  | 'platformImporters'
  | 'setSelectedPlatformId'
  | 'setConflictSelections'
  | 'stagedArchives'
  | 'setStagedArchives'
  | 'setParseError'
  | 'emptyFilesNotice'
  | 'templateNotice'
  | 'setCsvColumnMapping'
  | 'csvDateWindowPreset'
  | 'setCsvDateWindowPreset'
  | 'csvDateWindowFromIso'
  | 'setCsvDateWindowFromIso'
  | 'csvDateWindowToIso'
  | 'setCsvDateWindowToIso'
  | 'csvDateWindow'
  | 'fileInputRef'
  | 'activePlatformId'
  | 'importer'
  | 'handleStageFiles'
  | 'isParsingArchive'
  | 'preview'
  | 'effectiveParseError'
  | 'handleDownloadStarterCsvTemplate'
>;
export function ArchiveStagingSection(props: ArchiveStagingSectionProps) {
  const { externalOcrPreview, onClearExternalOcrPreview, platformImporters, setSelectedPlatformId, setConflictSelections, stagedArchives, setStagedArchives, setParseError, emptyFilesNotice, templateNotice, setCsvColumnMapping, csvDateWindowPreset, setCsvDateWindowPreset, csvDateWindowFromIso, setCsvDateWindowFromIso, csvDateWindowToIso, setCsvDateWindowToIso, csvDateWindow, fileInputRef, activePlatformId, importer, handleStageFiles, isParsingArchive, preview, effectiveParseError, handleDownloadStarterCsvTemplate } = props;

  // The button names the format the selected reader takes: only the HerdBoss reader stages export
  // archives, so a ZIP word there, and the table word on the reader that takes single files.
  const fileButtonLabel =
    stagedArchives.length === 0
      ? importer.id === 'herdboss'
        ? 'Select HerdBoss .ZIP File(s) (1 or Both)'
        : 'Select CSV / JSON / .ZIP File(s)'
      : importer.id === 'herdboss'
      ? `Add Companion .ZIP (#${stagedArchives.length + 1})`
      : `Add Another File (#${stagedArchives.length + 1})`;

  const dateWindowLeftOutCount = preview?.csvDateWindowLeftOutCount ?? 0;
  const dateWindowLeftOutMessage =
    dateWindowLeftOutCount === 0
      ? 'The date window left out no rows.'
      : `The date window left out ${dateWindowLeftOutCount} ${
          dateWindowLeftOutCount === 1 ? 'row' : 'rows'
        }.`;

  return (
    <>
      {/* CSV Date Window: the reader keeps only rows dated inside the chosen past-to-future range. */}
      {importer.id === 'universal-pedigree' && (
        <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2.5">
          <div>
            <h3 className="text-xs font-semibold text-[var(--workspace-ink)]">Date window</h3>
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              {csvDateWindow
                ? `Only rows with a birth date from ${csvDateWindow.fromIso || 'the first date'} to ${
                    csvDateWindow.toIso || 'the last date'
                  } come into the review. Rows outside the window, and rows with no birth date, are left out.`
                : 'No date range is set. Every row in the spreadsheet comes into the review.'}
            </p>
          </div>
          <select
            aria-label="Date window"
            value={csvDateWindowPreset}
            onChange={(event) =>
              setCsvDateWindowPreset(
                event.target.value as 'all' | 'recent' | 'wider' | 'custom'
              )
            }
            className="w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs text-[var(--workspace-ink)]"
          >
            <option value="all">All dates (no limit)</option>
            <option value="recent">Recent: 4 months back, 3 months ahead</option>
            <option value="wider">Wider: 12 months back, 3 months ahead</option>
            <option value="custom">Custom range</option>
          </select>
          {csvDateWindowPreset === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="text-[11px] font-semibold text-[var(--workspace-muted)]">
                From date
                <input
                  type="date"
                  value={csvDateWindowFromIso}
                  onChange={(event) => setCsvDateWindowFromIso(event.target.value)}
                  className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs text-[var(--workspace-ink)]"
                />
              </label>
              <label className="text-[11px] font-semibold text-[var(--workspace-muted)]">
                To date
                <input
                  type="date"
                  value={csvDateWindowToIso}
                  onChange={(event) => setCsvDateWindowToIso(event.target.value)}
                  className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs text-[var(--workspace-ink)]"
                />
              </label>
            </div>
          )}
          {preview && (preview.csvTables?.length ?? 0) > 0 && (
            <p className="text-[11px] font-semibold text-[var(--workspace-ink)]">
              {dateWindowLeftOutMessage}
            </p>
          )}
          {csvDateWindow && preview && preview.animals.length === 0 && dateWindowLeftOutCount > 0 && (
            <p className="text-[11px] font-semibold text-[var(--workspace-ink)]">
              No rows in this file are inside the date window. Widen the dates to review them.
            </p>
          )}
        </div>
      )}

      {/* Multi-ZIP File Staging Controls */}
      <div className="space-y-2.5">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={importer.acceptedExtensions.join(',')}
          className="hidden"
          onChange={(e) => {
            void handleStageFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {fileButtonLabel}
          </button>

          <StarterCsvTemplateButton
            onDownload={() => {
              void handleDownloadStarterCsvTemplate();
            }}
          />

          {(stagedArchives.length > 0 || externalOcrPreview) && (
            <button
              type="button"
              onClick={() => {
                setStagedArchives([]);
                setCsvColumnMapping({});
                setConflictSelections({});
                setParseError(null);
                onClearExternalOcrPreview?.();
              }}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
            >
              {stagedArchives.length > 0 ? 'Clear Staged Files' : 'Clear Staged OCR Scan'}
            </button>
          )}
        </div>

        {stagedArchives.length === 0 && externalOcrPreview && (
          <div className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-[var(--workspace-ink)]">Staged from Paper / PDF OCR Scanner:</strong>{' '}
              <span className="font-mono">{externalOcrPreview.preview.archiveNames.join(', ')}</span>
            </div>
            <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
              {externalOcrPreview.preview.animals.length} animal(s) ready in review queue below
            </span>
          </div>
        )}

        {templateNotice && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/60 text-xs flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-[var(--workspace-ink)]">{templateNotice}</span>
            {activePlatformId !== 'universal-pedigree' &&
              platformImporters.some((entry) => entry.id === 'universal-pedigree') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedPlatformId('universal-pedigree');
                  setCsvColumnMapping({});
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] shrink-0"
              >
                Switch to Spreadsheet Importer
              </button>
            )}
          </div>
        )}

        {/* Staged ZIP Tray */}
        {stagedArchives.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[var(--workspace-muted)]">
              {importer.id === 'herdboss' ? 'Staged Export Archives' : 'Staged Files'} ({stagedArchives.length}):
            </div>
            <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)]">
              {stagedArchives.map((arch, idx) => (
                <div
                  key={arch.fileName}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileArchive
                      className="w-4 h-4 text-[var(--workspace-sage)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[var(--workspace-muted)] shrink-0">
                      {importer.id === 'herdboss' ? 'ZIP' : 'File'} #{idx + 1}:
                    </span>
                    <span className="font-medium min-w-0 break-words" title={arch.fileName}>
                      {arch.fileName}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)] shrink-0">
                      ({formatByteSizePure(arch.bytes.byteLength)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setStagedArchives((prev) =>
                        prev.filter((x) => x.fileName !== arch.fileName)
                      )
                    }
                    aria-label={`Remove ${arch.fileName}`}
                    className="min-h-[30px] min-w-[30px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {emptyFilesNotice && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/60 text-xs font-medium text-[var(--workspace-ink)]"
        >
          {emptyFilesNotice}
        </div>
      )}

      {isParsingArchive && (
        <div
          role="status"
          className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs font-medium"
        >
          Unpacking and scanning archive in background worker...
        </div>
      )}

      {effectiveParseError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium"
        >
          {effectiveParseError}
        </div>
      )}

    </>
  );
}
