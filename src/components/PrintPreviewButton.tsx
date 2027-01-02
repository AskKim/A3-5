/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Print" button and the print preview it opens. The Breeding Tick Sheet
 * and the task-list print buttons share it, each with its own sheet.
 * PART 2 — FOR AI / DEVELOPERS: Owns the preview's open state and renders the button plus the
 * statically imported `PrintPreviewModal` for the document its caller built. Each caller keeps its
 * own HTML builder and `useMemo` (the window choice, the screen filter) and passes the built
 * document here. The modal stays a static import: a second lazy import site for it split four
 * shared chunks out of the audit build. Both callers pass no `buttonClassName`, so the default
 * keeps today's button markup byte-identical.
 */
import { Printer } from 'lucide-react';
import { useState } from 'react';
import { LazyPrintPreviewModal } from './LazyPrintPreviewModal';

/** The printable document shape a sheet builder returns: title, filename and HTML. */
interface PrintPreviewDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
}

/** Today's print button classes, shared by the Breeding Tick Sheet and task-list buttons. */
const PRINT_PREVIEW_BUTTON_CLASS =
  'min-h-11 px-3 py-1 rounded-xl border border-[var(--workspace-border)] text-[var(--workspace-ink)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[var(--workspace-subtle)]';

interface PrintPreviewButtonProps {
  /** The visible button text, in one `<span>`. */
  label: string;
  /** The button's `title` tooltip. */
  title: string;
  /** Overrides the button classes; defaults to the shared print button classes. */
  buttonClassName?: string;
  /** The built printable document, or null when there is nothing to preview. */
  document: PrintPreviewDocument | null;
}

export function PrintPreviewButton({
  label,
  title,
  buttonClassName,
  document,
}: PrintPreviewButtonProps) {
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        aria-haspopup="dialog"
        title={title}
        className={buttonClassName ?? PRINT_PREVIEW_BUTTON_CLASS}
      >
        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>
      {previewOpen && document && (
        <LazyPrintPreviewModal
          title={document.title}
          filename={document.filename}
          htmlContent={document.html}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  );
}
