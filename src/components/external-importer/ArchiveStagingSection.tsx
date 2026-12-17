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
  const { externalOcrPreview, onClearExternalOcrPreview, platformImporters, setSelectedPlatformId, setConflictSelections, stagedArchives, setStagedArchives, setParseError, emptyFilesNotice, templateNotice, setCsvColumnMapping, fileInputRef, activePlatformId, importer, handleStageFiles, isParsingArchive, preview, effectiveParseError, handleDownloadStarterCsvTemplate } = props;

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

  return (
    <>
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

          <button
            type="button"
            onClick={() => {
              void handleDownloadStarterCsvTemplate();
            }}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Download Starter CSV Template</span>
          </button>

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
