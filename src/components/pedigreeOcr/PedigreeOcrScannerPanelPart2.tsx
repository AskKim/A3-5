/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Pedigree OCR scanner panel's second part: page review, page list, active page and raw OCR text controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, FileText, ZoomIn, ZoomOut } from 'lucide-react';

import { clampOcrPreviewZoom, resetOcrPreviewZoom, swapOcrDraftSireDam, zoomInOcrPreview, zoomOutOcrPreview } from '../../domain/ocrDraftSwap';

import type { PedigreeOcrScannerPanelProps, H } from './shared';

export function PedigreeOcrScannerPanelPart2(props: PedigreeOcrScannerPanelProps & H) {
  const {
    baseId,
    session,
    activePage,
    activePageArrayIdx,
    setActivePageArrayIdx,
    previewObjectUrl,
    engineLabel,
    includedSlots,
    showRawOcrText,
    setShowRawOcrText,
    targetSpecies,
    setTargetSpecies,
    attachScanPhotoToSubject,
    setAttachScanPhotoToSubject,
    speciesSuggestions,
    openGenerations,
    setOpenGenerations,
    setSlotsByPageIdx,
    setStagedSuccessMessage,
  } = props;

  const [previewZoom, setPreviewZoom] = useState<number>(1);

  if (!session || !activePage) return null;

  return (
    <>
      {/* Page Switcher for Multi-Page PDFs */}
      {session.pages.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--workspace-muted)]">PDF Pages:</span>
          {session.pages.map((p, idx) => (
            <button
              key={`${p.pageIndex}-${idx}`}
              type="button"
              onClick={() => setActivePageArrayIdx(idx)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                idx === activePageArrayIdx
                  ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)] font-semibold'
                  : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              Page {p.pageIndex + 1} ({p.parseResult.populatedSlotCount} slots)
            </button>
          ))}
        </div>
      )}

      {/* Scan Warnings */}
      {session.warnings.map((w) => (
        <div
          key={w}
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)]"
        >
          {w}
        </div>
      ))}

      {/* Scan Summary, Thumbnail Preview & Target Species */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {previewObjectUrl && (
          <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <label htmlFor={`${baseId}-preview-zoom`} className="font-medium text-[var(--workspace-muted)]">
                Zoom
              </label>
              <button
                type="button"
                aria-label="Zoom out preview"
                onClick={() => setPreviewZoom((v) => zoomOutOcrPreview(v))}
                className="min-h-11 min-w-11 px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] inline-flex items-center justify-center"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <input
                id={`${baseId}-preview-zoom`}
                type="range"
                min={1}
                max={4}
                step={0.25}
                value={previewZoom}
                onChange={(e) => setPreviewZoom(clampOcrPreviewZoom(Number(e.target.value)))}
                className="flex-1 min-h-11 min-w-0"
                aria-label="Preview zoom level"
              />
              <button
                type="button"
                aria-label="Zoom in preview"
                onClick={() => setPreviewZoom((v) => zoomInOcrPreview(v))}
                className="min-h-11 min-w-11 px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] inline-flex items-center justify-center"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom(resetOcrPreviewZoom())}
                className="min-h-11 px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium"
              >
                Reset
              </button>
            </div>
            <div className="overflow-auto max-h-64 rounded-lg bg-white border border-[var(--workspace-border)]" tabIndex={0} aria-label="Pinned scan preview">
              <img
                src={previewObjectUrl}
                alt={`Preview of ${session.sourceFileName}`}
                className="max-w-none rounded-lg"
                style={{ transform: `scale(${previewZoom})`, transformOrigin: 'top left' }}
              />
            </div>
            <span className="text-[11px] font-mono text-[var(--workspace-muted)] truncate">
              {session.sourceFileName}
            </span>
          </div>
        )}

        <div
          className={`${
            previewObjectUrl ? 'md:col-span-2' : 'md:col-span-3'
          } p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3 text-xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="font-semibold text-[var(--workspace-ink)]">
                {activePage.sourceLabel}
              </div>
              <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
                {engineLabel}
                {activePage.confidence > 0 ? ` · ${activePage.confidence}% conf.` : ''} ·{' '}
                {activePage.parseResult.layoutMode === 'bounding_box_tree'
                  ? '2D Pedigree Tree Detected'
                  : activePage.parseResult.layoutMode === 'line_heuristic'
                    ? 'Text Label Mapping'
                    : 'Manual Draft'}{' '}
                · {includedSlots.length}/15 active slots
              </div>
            </div>

            {activePage.rawText && (
              <button
                type="button"
                aria-expanded={showRawOcrText}
                onClick={() => setShowRawOcrText((v) => !v)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>{showRawOcrText ? 'Hide Raw OCR Text' : 'Inspect Raw OCR Text'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${baseId}-target-species`}
                className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
              >
                Target Livestock Species
              </label>
              <input
                id={`${baseId}-target-species`}
                type="text"
                list={`${baseId}-species-datalist`}
                value={targetSpecies}
                onChange={(e) => setTargetSpecies(e.target.value)}
                placeholder="e.g. Rabbit, Goat, Sheep..."
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-semibold"
              />
              <datalist id={`${baseId}-species-datalist`}>
                {speciesSuggestions.map((sp) => (
                  <option key={sp} value={sp} />
                ))}
              </datalist>
            </div>

            {activePage.attachablePhoto && (
              <div className="flex items-end">
                <label className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center gap-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={attachScanPhotoToSubject}
                    onChange={(e) => setAttachScanPhotoToSubject(e.target.checked)}
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                  />
                  <span>Attach scanned pedigree photo to Subject animal (WebP)</span>
                </label>
              </div>
            )}
          </div>

          {showRawOcrText && activePage.rawText && (
            <pre
              role="region"
              tabIndex={0}
              aria-label="Raw OCR text for this page"
              className="max-h-44 overflow-auto p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px] whitespace-pre-wrap text-[var(--workspace-ink)] scrollbar-themed"
            >
              {activePage.rawText}
            </pre>
          )}
        </div>
      </div>

      {/* 3-Generation Editable Slot Review Queue */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-semibold text-[var(--workspace-ink)]">
            Review &amp; Edit Parsed Pedigree Slots (3 Generations · 15 Slots)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOpenGenerations({ 0: true, 1: true, 2: true, 3: true })}
              className="min-h-11 px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Expand All Generations
            </button>
            <button
              type="button"
              onClick={() => {
                setSlotsByPageIdx((prev) => ({
                  ...prev,
                  [activePageArrayIdx]: swapOcrDraftSireDam(
                    prev[activePageArrayIdx] ?? []
                  ),
                }));
                setStagedSuccessMessage?.('Swapped Sire and Dam branches.');
              }}
              className="min-h-11 px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Swap Sire ↔ Dam
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
