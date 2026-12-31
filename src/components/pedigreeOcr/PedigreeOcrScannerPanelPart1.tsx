/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Pedigree OCR scanner panel's first part: capture and page controls for source pages, scanning actions and status.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { Camera, ChevronDown, ChevronUp, FileText, FileUp, Layers, Loader2, RotateCcw, ScanText } from 'lucide-react';

import { ModuleBadge } from '../ModuleBadgeInspectorHost';
import type { BlankIntakeSheetDocument } from '../../domain/blankIntakeSheet';

import type { PedigreeOcrScannerPanelProps, H } from './shared';

export function PedigreeOcrScannerPanelPart1(props: PedigreeOcrScannerPanelProps & H) {
  const {
    baseId,
    cameraInputRef,
    fileInputRef,
    scanLock,
    scanError,
    scanProgress,
    stagedSuccessMessage,
    session,
    handleSelectedFile,
    handleOpenManualTemplate,
    resetOcrScanner,
    handlePrintBlankIntakeSheet,
  } = props;

  return (
    <>
      <ModuleBadge moduleId="ocr-parser" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--workspace-sage)]">
            Offline Paper &amp; PDF Pedigree Scanner
          </div>
          <h3 className="font-display text-lg sm:text-xl font-semibold text-[var(--workspace-ink)]">
            Snap Pedigree Photo or Scan PDF
          </h3>
          <p className="text-xs text-[var(--workspace-muted)] leading-relaxed">
            Runs 100% locally in your browser (PDF vector extractor + native{' '}
            <code className="font-mono">TextDetector</code> / Tesseract.js worker) to extract
            up to 3 generations into an editable draft before merging into your workspace.
          </p>
        </div>
        <ScanText className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
      </div>

      {/* File & Camera Triggers */}
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          aria-describedby={scanError ? `${baseId}-scan-error` : undefined}
          className="hidden"
          onChange={(e) => {
            void handleSelectedFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,application/pdf"
          aria-describedby={scanError ? `${baseId}-scan-error` : undefined}
          className="hidden"
          onChange={(e) => {
            void handleSelectedFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          disabled={scanLock.isSubmitting}
          aria-busy={scanLock.isSubmitting}
          aria-describedby={scanError ? `${baseId}-scan-error` : undefined}
          onClick={() => cameraInputRef.current?.click()}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2"
        >
          <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Take Pedigree Photo</span>
        </button>

        <button
          type="button"
          disabled={scanLock.isSubmitting}
          aria-describedby={scanError ? `${baseId}-scan-error` : undefined}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-60 inline-flex items-center gap-2"
        >
          <FileUp className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          <span>Upload Photo or PDF Scan</span>
        </button>

        <button
          type="button"
          disabled={scanLock.isSubmitting}
          onClick={handleOpenManualTemplate}
          className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          <Layers className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
          <span>Blank 3-Gen Entry</span>
        </button>

        <button
          type="button"
          disabled={scanLock.isSubmitting}
          onClick={() => handlePrintBlankIntakeSheet()}
          className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          <span>Print Blank Intake Sheet</span>
        </button>

{session && (
          <button
            type="button"
            disabled={scanLock.isSubmitting}
            onClick={resetOcrScanner}
            className="min-h-[44px] px-3 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Clear Scan</span>
          </button>
        )}
      </div>

      {/* Live OCR Progress */}
      {scanProgress && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs space-y-2"
        >
          <div className="flex items-center justify-between gap-2 font-semibold text-[var(--workspace-ink)]">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>{scanProgress.label}</span>
            </span>
            <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
              {scanProgress.pct}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--workspace-canvas)] overflow-hidden">
            <div
              className="h-full bg-[var(--workspace-sage)] transition-all duration-150"
              style={{ width: `${Math.max(4, Math.min(100, scanProgress.pct))}%` }}
            />
          </div>
        </div>
      )}

      {scanError && (
        <div
          id={`${baseId}-scan-error`}
          role="alert"
          className="p-3.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)] font-medium"
        >
          {scanError}
        </div>
      )}

      {stagedSuccessMessage && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs text-[var(--workspace-ink)] font-medium"
        >
          {stagedSuccessMessage}
        </div>
      )}
    </>
  );
}
