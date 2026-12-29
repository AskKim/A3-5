/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The dialog that moves animals and their linked records to another species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Modal shell for cross-species migration: composes `useSpeciesMigration` with the target picker, preview and footer in configure and confirm steps.
 */

import { ArrowRightLeft, X } from 'lucide-react';
import { DialogShell } from './DialogShell';
import { useSpeciesMigration } from './speciesMigration/useSpeciesMigration';
import { TargetSpeciesPicker } from './speciesMigration/TargetSpeciesPicker';
import { MigrationPreview } from './speciesMigration/MigrationPreview';
import { FooterActions } from './speciesMigration/FooterActions';
import { CLASSES } from './speciesMigration/shared';
import type { SpeciesMigrationModalProps } from './speciesMigration/shared';

export { type SpeciesMigrationModalProps } from './speciesMigration/shared';

export function SpeciesMigrationModal(props: SpeciesMigrationModalProps) {
  const form = useSpeciesMigration(props);
  const {
    isBulkAll,
    sourceSpecies,
    onClose,
    familyExpansion,
    includeConnectedPedigree,
    setIncludeConnectedPedigree,
    showFullAnimalList,
    setShowFullAnimalList,
    step,
    animalsToMove,
    statusBreakdown,
    extraFamilyCount,
    heading,
    dialogRef,
    errorMsg,
  } = form;

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabel={heading}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-xl kb-sheet-90vh overflow-y-auto scrollbar-themed">
        <div className="sticky top-0 bg-[var(--workspace-surface)] border-b border-[var(--workspace-border)] px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ArrowRightLeft className={CLASSES.SHARED_CLASS_8} aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold truncate bsm-heading">
              {step === 'confirm' ? 'Confirm Cross-Species Migration' : heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close migration modal"
            className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'configure' ? (
          <div className="p-6 space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={CLASSES.SHARED_CLASS_9}>
                  {isBulkAll
                    ? `Moving ALL ${animalsToMove.length} ${sourceSpecies} animals & all ${sourceSpecies} species records`
                    : `Moving ${animalsToMove.length} ${animalsToMove.length === 1 ? 'animal' : 'animals'} out of ${sourceSpecies}`}
                </div>
                {animalsToMove.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowFullAnimalList((v) => !v)}
                    className={CLASSES.SHARED_CLASS_4}
                  >
                    {showFullAnimalList ? 'Hide list' : `View all (${animalsToMove.length})`}
                  </button>
                )}
              </div>

              {statusBreakdown.length > 0 && (
                <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
                  Statuses included:{' '}
                  {statusBreakdown.map((s) => `${s.count} ${s.status}`).join(' · ')}
                </div>
              )}

              {showFullAnimalList ? (
                <div
                  role="region"
                  tabIndex={0}
                  aria-label="All animals included in this migration"
                  className="max-h-40 overflow-y-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2 space-y-1 text-[11px] scrollbar-themed"
                >
                  {animalsToMove.map((a) => (
                    <div key={a.id} className={CLASSES.SHARED_CLASS_5}>
                      <span className={CLASSES.SHARED_CLASS_6}>
                        {a.name}
                        {a.tattoo ? ` (${a.tattoo})` : ''}
                      </span>
                      <span className={CLASSES.SHARED_CLASS_7}>
                        {a.sex} · {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                animalsToMove.length > 0 && (
                  <div className="text-[var(--workspace-muted)] leading-relaxed">
                    {animalsToMove
                      .slice(0, 6)
                      .map((a) => `${a.name}${a.tattoo ? ` (${a.tattoo})` : ''}`)
                      .join(', ')}
                    {animalsToMove.length > 6 ? `, and ${animalsToMove.length - 6} more` : ''}
                  </div>
                )
              )}
            </div>

            {!isBulkAll && (
              <label className="p-3.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeConnectedPedigree}
                  onChange={(e) => setIncludeConnectedPedigree(e.target.checked)}
                  className="mt-0.5 shrink-0"
                />
                <div className="space-y-1 leading-relaxed">
                  <div className={CLASSES.SHARED_CLASS_9}>
                    Include connected pedigree family (parents, offspring &amp; linked co-parents)
                    {extraFamilyCount > 0 ? ` (+${extraFamilyCount} animals)` : ''}
                  </div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {extraFamilyCount > 0 ? (
                      <>
                        Selected: {familyExpansion.directIds.length}
                        {familyExpansion.ancestorIds.length > 0
                          ? ` · Parents/ancestors: +${familyExpansion.ancestorIds.length}`
                          : ''}
                        {familyExpansion.descendantIds.length > 0
                          ? ` · Offspring/descendants: +${familyExpansion.descendantIds.length}`
                          : ''}
                        {familyExpansion.linkedCoParentAndRelativeIds.length > 0
                          ? ` · Linked co-parents & their ancestors: +${familyExpansion.linkedCoParentAndRelativeIds.length}`
                          : ''}
                      </>
                    ) : (
                      'No additional parents, offspring, or co-parents found for this selection in this species.'
                    )}
                  </div>
                </div>
              </label>
            )}

            <TargetSpeciesPicker form={form} />

            <MigrationPreview form={form} step="configure" />

            <FooterActions form={form} step="configure" />
          </div>
        ) : (
          <div className="p-6 space-y-4 text-xs">
            <MigrationPreview form={form} step="confirm" />

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium"
              >
                {errorMsg}
              </div>
            )}

            <FooterActions form={form} step="confirm" />
          </div>
        )}
      </div>
    </DialogShell>
  );
}
