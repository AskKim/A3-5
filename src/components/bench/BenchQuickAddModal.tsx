/**
 * PART 1 — FOR HUMANS: /
 * PART 2 — FOR AI / DEVELOPERS: /
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import React from 'react';
import { Plus, X } from 'lucide-react';
import { useBenchQuickAddModalState, type BenchQuickAddModalProps } from './useBenchQuickAddModalState';
import { renderBenchQuickAddModalTop } from './benchQuickAddModalTop';
import { renderBenchQuickAddModalBottom } from './benchQuickAddModalBottom';

export function BenchQuickAddModal(props: BenchQuickAddModalProps) {
  const s = useBenchQuickAddModalState(props);
  if (!s.open) return null;
  const { dialogRef, baseId, speciesProfile, onClose } = s;
  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${baseId}-title`}
    >
      <div className="w-full max-w-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl shadow-xl overflow-hidden flex flex-col kb-sheet-88">
        <div className="px-4 py-3 border-b border-[var(--workspace-border)] flex items-center justify-between gap-2">
          <h2 id={`${baseId}-title`} className="font-display text-lg font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Quick Add {speciesProfile.name}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick add animal"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form ref={s.formRef} tabIndex={0} aria-label="Quick add animal form" onSubmit={(e) => void s.submitBenchQuickAdd(e)} className="p-4 space-y-3.5 overflow-y-auto scrollbar-themed">
          {renderBenchQuickAddModalTop(s)}
          {renderBenchQuickAddModalBottom(s)}
        </form>
      </div>
    </div>
  );
}
