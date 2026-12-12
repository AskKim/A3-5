/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The in-app documentation and species guides. The guides are not written yet,
 * so this screen says that in one calm line and shows no guide content, instead of showing placeholder
 * text that reads like a finished manual.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-App Documentation & Species Guides modal (`HelpDocumentationModal`), in its own lazy chunk.
 *
 * The keyboard-shortcut quick reference used to share this file; it moved to `ShortcutsHelpDialog.tsx`
 * so that hiding the `documentation` module stubs this file alone and leaves the shortcuts dialog in
 * the release.
 *
 * TEMPORARY: `DOCS_SECTION_PLACEHOLDER` is the honest "not built yet" line added on 2026-12-12. Row 6
 * of `docs/plans/workorder-header-menu-and-hidden-docs.yaml` deletes this constant and every line that
 * renders it, once the route-less `documentation` module is hidden. Do not ship it in a release.
 */

import { BookOpen, X } from 'lucide-react';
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
