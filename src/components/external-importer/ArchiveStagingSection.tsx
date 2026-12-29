/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: choose the archive, CSV or JSON files to stage, and try the starter template.
 * PART 2 — FOR AI / DEVELOPERS: the staging controls, the staged-file tray and the parse notices.
 */
import { CLASSES } from '../hub/hubClasses';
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

interface StarterCsvTemplateButtonProps {
  onDownload: () => void;
  className?: string;
}

/**
 * PART 1 — FOR HUMANS: the one "Download Starter CSV Template" button, in section 2B
 * (the external importer staging controls).
 * PART 2 — FOR AI / DEVELOPERS: presentational only; the caller owns the download handler and notice.
 */
function StarterCsvTemplateButton({ onDownload, className }: StarterCsvTemplateButtonProps) {
  return (
    <button
      type="button"
      onClick={onDownload}
      className={
        className ??
        `min-h-[44px] px-3.5 py-2 rounded-xl border ${CLASSES.g} text-base ${CLASSES.h} ${CLASSES.y} gap-1.5 whitespace-nowrap`
      }
    >
      <Download className={`w-4 h-4 ${CLASSES.n}`} aria-hidden="true" />
      <span>Download Starter CSV Template</span>
    </button>
  );
}

type ArchiveStagingSectionProps = Pick<
  ExternalImporterBindings,
  | 'externalOcrPreview'
  | 'platformImporters'
  | 'setSelectedPlatformId'
  | 'stagedArchives'
  | 'setStagedArchives'
  | 'restoredFileSizes'
  | 'cancelStagedFiles'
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
  const { externalOcrPreview, platformImporters, setSelectedPlatformId, stagedArchives, setStagedArchives, restoredFileSizes, cancelStagedFiles, emptyFilesNotice, templateNotice, setCsvColumnMapping, csvDateWindowPreset, setCsvDateWindowPreset, csvDateWindowFromIso, setCsvDateWindowFromIso, csvDateWindowToIso, setCsvDateWindowToIso, csvDateWindow, fileInputRef, activePlatformId, importer, handleStageFiles, isParsingArchive, preview, effectiveParseError, handleDownloadStarterCsvTemplate } = props;

  // The button names the format the selected reader takes: only the HerdBoss reader stages export
  // archives, so a ZIP word there, and the table word on the reader that takes single files.
  const fileButtonLabel =
    stagedArchives.length === 0
      ? importer.id === 'herdboss'
        ? 'Select HerdBoss .ZIP File(s) (1 or Both)'
        : 'Choose files to import'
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
        <div className={`rounded-xl border ${CLASSES.g} p-3 space-y-2.5`}>
          <div>
            <h3 className={`text-base ${CLASSES.h}`}>Date window</h3>
            <p className="text-base leading-relaxed text-[var(--workspace-muted)]">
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
            className={`w-full min-h-[44px] px-2 rounded-lg border ${CLASSES.d} ${CLASSES.x}`}
          >
            <option value="all">All dates (no limit)</option>
            <option value="recent">Recent: 4 months back, 3 months ahead</option>
            <option value="wider">Wider: 12 months back, 3 months ahead</option>
            <option value="custom">Custom range</option>
          </select>
          {csvDateWindowPreset === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className={`${CLASSES.o} text-[var(--workspace-muted)]`}>
                From date
                <input
                  type="date"
                  value={csvDateWindowFromIso}
                  onChange={(event) => setCsvDateWindowFromIso(event.target.value)}
                  className={`mt-1 w-full min-h-[44px] px-2 rounded-lg border ${CLASSES.d} ${CLASSES.x}`}
                />
              </label>
              <label className={`${CLASSES.o} text-[var(--workspace-muted)]`}>
                To date
                <input
                  type="date"
                  value={csvDateWindowToIso}
                  onChange={(event) => setCsvDateWindowToIso(event.target.value)}
                  className={`mt-1 w-full min-h-[44px] px-2 rounded-lg border ${CLASSES.d} ${CLASSES.x}`}
                />
              </label>
            </div>
          )}
          {preview && (preview.csvTables?.length ?? 0) > 0 && (
            <p className={`text-base ${CLASSES.h}`}>
              {dateWindowLeftOutMessage}
            </p>
          )}
          {csvDateWindow && preview && preview.animals.length === 0 && dateWindowLeftOutCount > 0 && (
            <p className={`text-base ${CLASSES.h}`}>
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
            className={`min-h-[44px] px-4 py-2 rounded-xl ${CLASSES.r} ${CLASSES.o} hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap`}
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
              onClick={cancelStagedFiles}
              className={`min-h-[44px] px-3 py-2 rounded-xl border ${CLASSES.f} ${CLASSES.M} hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]`}
            >
              {stagedArchives.length > 0 ? 'Remove all files' : 'Clear Staged OCR Scan'}
            </button>
          )}
        </div>

        {stagedArchives.length === 0 && externalOcrPreview && (
          <div className={`p-3 rounded-xl ${CLASSES.k} text-base ${CLASSES.s}`}>
            <div>
              <strong className="text-[var(--workspace-ink)]">Staged from Paper / PDF OCR Scanner:</strong>{' '}
              <span className="font-mono">{externalOcrPreview.preview.archiveNames.join(', ')}</span>
            </div>
            <span className={`font-mono ${CLASSES.b}`}>
              {externalOcrPreview.preview.animals.length} animal(s) ready in review queue below
            </span>
          </div>
        )}

        {templateNotice && (
          <div
            role="status"
            aria-live="polite"
            className={`p-3 ${CLASSES.u} border-[var(--workspace-sage)]/60 text-base ${CLASSES.s}`}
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
                className={`min-h-[44px] px-2.5 py-1 ${CLASSES.A} border ${CLASSES.f} ${CLASSES.P} shrink-0`}
              >
                Switch to Spreadsheet Importer
              </button>
            )}
          </div>
        )}

        {/* Staged ZIP Tray */}
        {stagedArchives.length > 0 && (
          <div className="space-y-1.5">
            <div className={`text-base ${CLASSES.M}`}>
              {importer.id === 'herdboss' ? 'Staged Export Archives' : 'Files to import'} ({stagedArchives.length}):
            </div>
            <div className={`divide-y divide-[var(--workspace-border)] ${CLASSES.a} ${CLASSES.m}`}>
              {stagedArchives.map((arch, idx) => (
                <div
                  key={arch.fileName}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-base max-[24rem]:flex-wrap"
                >
                  <div className="flex items-center gap-2 min-w-0 max-[24rem]:w-full max-[24rem]:[display:grid] max-[24rem]:[grid-template-columns:auto_auto_minmax(0,1fr)] max-[24rem]:items-center max-[24rem]:gap-y-1">
                    <FileArchive
                      className={`w-4 h-4 ${CLASSES.n}`}
                      aria-hidden="true"
                    />
                    <span className={`${CLASSES.I} shrink-0`}>
                      {importer.id === 'herdboss' ? 'ZIP' : 'File'} #{idx + 1}:
                    </span>
                    <span className="font-medium min-w-0 break-words max-[24rem]:truncate" title={arch.fileName}>
                      {arch.fileName}
                    </span>
                    <span className={`font-mono ${CLASSES.b} shrink-0 max-[24rem]:col-start-2 max-[24rem]:row-start-2 max-[24rem]:justify-self-start`}>
                      ({formatByteSizePure(
                        arch.bytes.byteLength > 0
                          ? arch.bytes.byteLength
                          : restoredFileSizes[arch.fileName] ?? 0
                      )})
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
                    className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0 max-[24rem]:ml-auto"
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
          className={`p-3 ${CLASSES.u} border-[var(--workspace-sage)]/60 text-base ${CLASSES.R}`}
        >
          {emptyFilesNotice}
        </div>
      )}

      {isParsingArchive && (
        <div
          role="status"
          className={`p-3 rounded-xl ${CLASSES.k} ${CLASSES.v}`}
        >
          Unpacking and scanning archive in background worker...
        </div>
      )}

      {effectiveParseError && (
        <div
          role="alert"
          className={`p-3 rounded-xl ${CLASSES.c} ${CLASSES.v}`}
        >
          {effectiveParseError}
        </div>
      )}

    </>
  );
}
