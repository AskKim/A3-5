/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Back, Next and Move buttons at the bottom of the species migration dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the step navigation and confirm controls from the `useSpeciesMigration` form.
 */

import { ArrowLeft, ArrowRightLeft } from 'lucide-react';
import { CLASSES } from './shared';
import type { SpeciesMigrationForm } from './useSpeciesMigration';

export function FooterActions({
  form,
  step,
}: {
  form: SpeciesMigrationForm;
  step: 'configure' | 'confirm';
}) {
  const {
    canProceed,
    isMigrating,
    setStep,
    setErrorMsg,
    onClose,
    previewResult,
    effectiveTarget,
  } = form;

  if (step === 'configure') {
    return (
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--workspace-border)]">
        <button
          type="button"
          onClick={onClose}
          className={CLASSES.SHARED_CLASS_2}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!canProceed}
          onClick={() => {
            setErrorMsg(null);
            setStep('confirm');
          }}
          className={CLASSES.SHARED_CLASS_1}
        >
          <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Review &amp; Confirm Migration
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--workspace-border)]">
      <button
        type="button"
        disabled={isMigrating}
        onClick={() => setStep('configure')}
        className="min-h-[40px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back
      </button>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isMigrating}
          onClick={onClose}
          className={CLASSES.SHARED_CLASS_2}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!canProceed}
          onClick={() => void form.handleConfirmExecute()}
          className={CLASSES.SHARED_CLASS_1}
        >
          <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {isMigrating
            ? 'Migrating...'
            : `Confirm & Migrate to ${previewResult?.targetSpecies || effectiveTarget}`}
        </button>
      </div>
    </div>
  );
}
