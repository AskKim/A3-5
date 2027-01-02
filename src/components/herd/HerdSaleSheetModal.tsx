/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A small dialog that opens from the herd's Sale Sheet button. It holds the
 * options, shows the page before download, and saves one .html file that works offline.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders `buildSaleSheetResult` inside a sandboxed iframe and downloads through `downloadTextFile`.
 * Escape and focus return come from `useAccessibleDialog`; every button reaches 44px height.
 */

import { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { DialogShell } from '../DialogShell';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { downloadTextFile } from '@utils/webFileActions';
import { formatCountNoun, type WorkspaceSnapshot } from '../../domain/models';
import {
  buildSaleSheetResult,
  SALE_SHEET_MAX_ANIMALS,
  SALE_SHEET_MIN_ANIMALS,
} from '../../domain/saleSheetExport';

interface HerdSaleSheetModalProps {
  snapshot: WorkspaceSnapshot;
  selectedIds: string[];
  onClose: () => void;
}

const OPTION_LABEL_CLASS = 'inline-flex min-h-11 items-center gap-2 cursor-pointer text-xs';

function defaultContactLine(snapshot: WorkspaceSnapshot): string {
  const { settings } = snapshot;
  return [settings.breederName, settings.breederPhone, settings.breederEmail, settings.breederWebsite]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(' · ');
}

export function HerdSaleSheetModal({ snapshot, selectedIds, onClose }: HerdSaleSheetModalProps) {
  const dialogRef = useAccessibleDialog({ isOpen: true, onClose });
  const [includePrice, setIncludePrice] = useState(true);
  const [includeCoi, setIncludeCoi] = useState(true);
  const [include3GenPedigree, setInclude3GenPedigree] = useState(false);
  const [includeContact, setIncludeContact] = useState(
    () => defaultContactLine(snapshot).length > 0
  );
  const [contactLine, setContactLine] = useState(() => defaultContactLine(snapshot));
  const [includeThumbnails, setIncludeThumbnails] = useState(true);
  const [downloadError, setDownloadError] = useState('');

  const sheet = useMemo(() => {
    try {
      return {
        result: buildSaleSheetResult(snapshot, {
          selectedAnimalIds: selectedIds,
          includePrice,
          includeCoi,
          include3GenPedigree,
          contactLine: includeContact ? contactLine : '',
          includeThumbnails,
        }),
        error: '',
      };
    } catch (error) {
      // Build failures are shown in the modal alert through the returned error message.
      return {
        result: null,
        error: error instanceof Error ? error.message : 'Could not build the sale sheet.',
      };
    }
  }, [
    snapshot,
    selectedIds,
    includePrice,
    includeCoi,
    include3GenPedigree,
    includeContact,
    contactLine,
    includeThumbnails,
  ]);

  const handleDownload = async () => {
    if (!sheet.result) return;
    setDownloadError('');
    try {
      await downloadTextFile(sheet.result.filename, sheet.result.html, 'text/html');
    } catch {
      // Download failures are shown in the modal alert through downloadError; the user sees the message.
      setDownloadError(`Could not download ${sheet.result.filename}. Check device storage and try again.`);
    }
  };

  return (
    <div className="fixed inset-0 z-(--z-modal) flex items-center justify-center bg-black/50 p-3 sm:p-4">
      <DialogShell
        dialogRef={dialogRef}
        ariaLabelledBy="sale-sheet-modal-title"
        onBackdropDismiss={onClose}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5 text-[var(--workspace-ink)] shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="sale-sheet-modal-title" className="text-base font-semibold">
              Sale Sheet ({formatCountNoun(selectedIds.length, 'animal')})
            </h2>
            <p className="mt-1 text-xs text-[var(--workspace-muted)]">
              One self-contained page for {SALE_SHEET_MIN_ANIMALS} to {SALE_SHEET_MAX_ANIMALS} animals.
              Internal notes, medical notes and withdrawal notes stay out.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sale sheet"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <label className={OPTION_LABEL_CLASS}>
            <input
              type="checkbox"
              checked={includePrice}
              onChange={(e) => setIncludePrice(e.target.checked)}
              className="accent-[var(--workspace-sage)]"
            />
            <span>Include price</span>
          </label>
          <label className={OPTION_LABEL_CLASS}>
            <input
              type="checkbox"
              checked={includeCoi}
              onChange={(e) => setIncludeCoi(e.target.checked)}
              className="accent-[var(--workspace-sage)]"
            />
            <span>Include COI badge</span>
          </label>
          <label className={OPTION_LABEL_CLASS}>
            <input
              type="checkbox"
              checked={include3GenPedigree}
              onChange={(e) => setInclude3GenPedigree(e.target.checked)}
              className="accent-[var(--workspace-sage)]"
            />
            <span>Include 3-generation pedigree</span>
          </label>
          <label className={OPTION_LABEL_CLASS}>
            <input
              type="checkbox"
              checked={includeThumbnails}
              onChange={(e) => setIncludeThumbnails(e.target.checked)}
              className="accent-[var(--workspace-sage)]"
            />
            <span>Include thumbnails (smaller file)</span>
          </label>
          <label className={OPTION_LABEL_CLASS}>
            <input
              type="checkbox"
              checked={includeContact}
              onChange={(e) => setIncludeContact(e.target.checked)}
              className="accent-[var(--workspace-sage)]"
            />
            <span>Include contact line</span>
          </label>
        </div>

        {includeContact && (
          <label className="mt-2 block text-xs">
            <span className="mb-1 block text-[var(--workspace-muted)]">Contact line</span>
            <input
              type="text"
              value={contactLine}
              onChange={(e) => setContactLine(e.target.value)}
              maxLength={240}
              placeholder="Name · phone · email"
              className="min-h-11 w-full rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3 text-xs"
            />
          </label>
        )}

        {sheet.error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-[var(--workspace-danger)]/40 bg-[var(--workspace-surface)] px-3 py-2 text-xs text-[var(--workspace-danger)]"
          >
            {sheet.error}
          </p>
        ) : (
          <div className="mt-3 min-h-0 flex-1 overflow-hidden rounded-xl border border-[var(--workspace-border)] bg-white">
            <iframe
              title="Sale sheet preview"
              srcDoc={sheet.result?.html ?? ''}
              sandbox=""
              className="h-[45dvh] w-full border-0 bg-white"
            />
          </div>
        )}

        {sheet.result && sheet.result.sampleAnimalNames.length > 0 && (
          <p
            role="status"
            className="mt-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-subtle)] px-3 py-2 text-xs"
          >
            Sample animals in this sheet: {sheet.result.sampleAnimalNames.join(', ')}. The page shows a
            sample warning at the top.
          </p>
        )}

        {downloadError && (
          <p role="alert" className="mt-2 text-xs text-[var(--workspace-danger)]">
            {downloadError}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!sheet.result}
            className="min-h-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .HTML Sheet
          </button>
        </div>
      </DialogShell>
    </div>
  );
}
