/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Pedigree OCR scanner panel's third part: generation groups, parent slot editor and parsed value controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

import { GENERATION_GROUPS } from './shared';
import { PedigreeOcrScannerPanelPart4 } from './PedigreeOcrScannerPanelPart4';

import type { PedigreeOcrScannerPanelProps, H } from './shared';

export function PedigreeOcrScannerPanelPart3(props: PedigreeOcrScannerPanelProps & H) {
  const {
    activeSlots,
    includedSlots,
    openGenerations,
    setOpenGenerations,
    scanLock,
    handleStageToImportQueue,
  } = props;

  return (
    <>
      {GENERATION_GROUPS.map((group) => {
        const groupSlots = activeSlots.filter((s) => s.generation === group.gen);
        const groupActiveCount = groupSlots.filter((s) => s.included && s.name.trim()).length;
        const isOpen = Boolean(openGenerations[group.gen]);

        return (
          <div
            key={group.gen}
            className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() =>
                setOpenGenerations((prev) => ({ ...prev, [group.gen]: !prev[group.gen] }))
              }
              className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-[var(--workspace-subtle)]/50 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                  {group.title}{' '}
                  <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                    ({groupActiveCount}/{groupSlots.length} ready)
                  </span>
                </div>
                <div className="text-[11px] text-[var(--workspace-muted)]">{group.subtitle}</div>
              </div>
              {isOpen ? (
                <ChevronUp className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              )}
            </button>

            {isOpen && (
              <div className="p-3 border-t border-[var(--workspace-border)] space-y-2.5">
                {groupSlots.map((slot) => (
                  <PedigreeOcrScannerPanelPart4 key={slot.slotKey} {...props} slot={slot} />
                ))}
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        disabled={includedSlots.length === 0 || scanLock.isSubmitting}
        onClick={handleStageToImportQueue}
        className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none inline-flex items-center justify-center gap-2 transition-opacity"
      >
        <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {includedSlots.length === 0
            ? 'Enter or Check At Least 1 Pedigree Slot to Stage'
            : `Stage ${includedSlots.length} Scanned Animal${includedSlots.length === 1 ? '' : 's'} to Import Review Queue`}
        </span>
      </button>
    </>
  );
}
