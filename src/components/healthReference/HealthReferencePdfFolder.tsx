/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The local vet-PDF folder pointer: connect, re-authorize, refresh, disconnect, search and upload controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the folder state and preview actions from `useHealthReferencePanel`, including its PDF list.
 */

import React from 'react';
import { AlertTriangle, CheckCircle2, Download, FileText, FolderOpen, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { formatIsoDateForDisplay } from '../../domain/models';
import { evaluateVetDocsBackupReminder } from '@askkim/health-reference/healthReference';
import { DialogShell } from '../DialogShell';
import type { useHealthReferencePanel } from './useHealthReferencePanel';
import { fieldLengthHint } from './shared';
import { HealthReferencePdfList } from './HealthReferencePdfList';

type Ctx = ReturnType<typeof useHealthReferencePanel>;

export function HealthReferencePdfFolder({ ctx }: { ctx: Ctx }) {
  const {
    status,
    vetDocs,
    setStatus,
    folderEntries,
    pickedEntries,
    scanTruncated,
    combinedPdfEntries,
    pdfQuery,
    setPdfQuery,
    locationNoteDraft,
    setLocationNoteDraft,
    noteDirty,
    setNoteDirty,
    panelError,
    preview,
    folderLock,
    pdfOpenLock,
    blockedNoteKey,
    setBlockedNoteKey,
    handleMapRef,
    pdfFileInputRef,
    folderDisabledReasonId,
    noteInputId,
    revokePreview,
    handleReauthorizeFolder,
    handleRefreshScan,
    handleDisconnectFolder,
    handleConnectFolder,
    handleSaveLocationNote,
    handlePickedPdfFiles,
    handlePreviewEntry,
    handleDownloadPreviewedPdf,
  } = ctx;

  return (
    <section className="space-y-4 border-t border-[var(--workspace-border)] pt-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0 flex-1">
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <FolderOpen className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Local Veterinary PDF Folder Pointer (Offline)</span>
          </h3>
          <p id={folderDisabledReasonId} className="text-[11px] text-[var(--workspace-muted)]">
            {!status
              ? 'Checking folder pointer availability...'
              : !status.supported
                ? 'This browser cannot keep a folder link for vet PDFs. Save a folder path note, or pick PDF files directly instead.'
                : status.hasDirectoryHandle
                  ? `Connected read-only to "${status.meta.folderName || 'Veterinary PDFs'}" · Files stay on your device and are never modified or copied into workspace exports.`
                  : 'Point Pedigree to a local device folder holding Merck/extension PDFs, vet instructions, or lab reports for quick offline access.'}
          </p>
          {status?.supported && status.hasDirectoryHandle && (
            <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)] pt-0.5">
              Permission:{' '}
              <span className="text-[var(--workspace-ink)] font-semibold">
                {status.permissionState === 'granted'
                  ? 'Ready (read-only)'
                  : status.permissionState === 'prompt'
                    ? 'Needs re-authorization'
                    : status.permissionState}
              </span>
              {status.meta.pdfCount !== null ? ` · ${status.meta.pdfCount} PDF(s)` : ''}
              {status.meta.lastScannedAtIso
                ? ` · Scanned ${formatIsoDateForDisplay(status.meta.lastScannedAtIso)}`
                : ''}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {status?.hasDirectoryHandle && status.supported ? (
            <>
              {status.permissionState !== 'granted' && (
                <button
                  type="button"
                  disabled={folderLock.isSubmitting}
                  onClick={() => void handleReauthorizeFolder()}
                  className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                >
                  Re-authorize Read Access
                </button>
              )}
              <button
                type="button"
                disabled={folderLock.isSubmitting}
                onClick={() => void handleRefreshScan()}
                className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Refresh List</span>
              </button>
              <button
                type="button"
                disabled={folderLock.isSubmitting}
                onClick={() => void handleDisconnectFolder()}
                className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Disconnect</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!status?.supported || folderLock.isSubmitting}
              aria-describedby={folderDisabledReasonId}
              onClick={() => void handleConnectFolder()}
              className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{folderLock.isSubmitting ? 'Opening Picker...' : 'Connect Vet PDF Folder'}</span>
            </button>
          )}

          <input
            ref={pdfFileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            aria-label="Open local veterinary PDF files directly"
            onChange={(e) => void handlePickedPdfFiles(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => pdfFileInputRef.current?.click()}
            className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Open PDF File(s)</span>
          </button>
        </div>
      </div>

      {/* Cross-Browser Folder Location Note */}
      <form
        onSubmit={handleSaveLocationNote}
        className="flex flex-col sm:flex-row sm:items-end gap-2 pt-1"
      >
        <div className="flex-1 min-w-0 space-y-1">
          <label
            htmlFor={noteInputId}
            className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
          >
            Device Folder Path / Location Note (cross-browser reference)
          </label>
          <input
            id={noteInputId}
            type="text"
            maxLength={180}
            placeholder="e.g. Files > On My iPad > Vet PDFs  or  D:\\Livestock\\Vet-Guides"
            value={locationNoteDraft}
            onChange={(e) => {
              setLocationNoteDraft(e.target.value);
              setNoteDirty(true);
            }}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />
          <p className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
            {fieldLengthHint(locationNoteDraft, 180)}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="submit"
            disabled={blockedNoteKey === locationNoteDraft}
            aria-busy={blockedNoteKey === locationNoteDraft}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold whitespace-nowrap disabled:opacity-60"
          >
            Save Path Note
          </button>
          {status?.meta.folderLocationNote && (
            <button
              type="button"
              onClick={() => {
                setLocationNoteDraft('');
                setNoteDirty(false);
                const updated = vetDocs.saveVetDocsLocationNote('');
                setStatus((prev) =>
                  prev
                    ? {
                        ...prev,
                        meta: updated,
                        reminder: evaluateVetDocsBackupReminder(
                          updated,
                          Date.now(),
                          prev.hasDirectoryHandle
                        ),
                      }
                    : prev
                );
              }}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      <HealthReferencePdfList ctx={ctx} />

    </section>
  );
}
