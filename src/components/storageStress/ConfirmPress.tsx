/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One confirm question and two buttons, drawn in the page instead of a browser dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)); the write and remove panels open it.
 */

import React from 'react';
import { CLASSES, CLS_3 } from './classNames';

/**
 * One question and two buttons, in the page rather than a browser dialog: it can be read by a
 * screen reader, canceled, and tested. Nothing destructive runs until the keeper answers.
 */
export function ConfirmPress({
  question,
  detail,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  disabled = false,
}: {
  readonly question: string;
  readonly detail: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  readonly disabled?: boolean;
}): React.ReactElement {
  return (
    <div
      role="alertdialog"
      aria-label={question}
      className="space-y-2 rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3"
    >
      <p className="text-xs font-semibold leading-relaxed text-[var(--workspace-ink)]">
        {question}
      </p>
      <p className={CLS_3}>{detail}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onConfirm} disabled={disabled} className={`${CLASSES.BUTTON} font-bold disabled:opacity-50`}>
          <span>{confirmLabel}</span>
        </button>
        <button type="button" onClick={onCancel} className={CLASSES.BUTTON}>
          <span>{cancelLabel}</span>
        </button>
      </div>
    </div>
  );
}
