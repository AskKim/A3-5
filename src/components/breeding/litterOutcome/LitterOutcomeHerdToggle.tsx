/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The add-kits-to-herd checkbox and its copy, including the sample-parent warning, in the litter outcome dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `LitterOutcomeModal.tsx`; renders the herd toggle and the kit-record count copy.
 */
import { SampleParentWarning } from '../../SampleParentWarning';
import type { LitterOutcomeModalProps } from './shared';

interface LitterOutcomeHerdToggleProps {
  outAddKitsToHerd: LitterOutcomeModalProps['outAddKitsToHerd'];
  setAddKitsToHerd: LitterOutcomeModalProps['setAddKitsToHerd'];
  outExistingLitterKitCount: LitterOutcomeModalProps['outExistingLitterKitCount'];
  kitCountPrompt: string | null;
  keptKitsForCopy: number;
  addedKitsForCopy: number;
  offeredKitsForCopy: number;
  sampleParentLitter: boolean;
}

export function LitterOutcomeHerdToggle({
  outAddKitsToHerd,
  setAddKitsToHerd,
  outExistingLitterKitCount,
  kitCountPrompt,
  keptKitsForCopy,
  addedKitsForCopy,
  offeredKitsForCopy,
  sampleParentLitter,
}: LitterOutcomeHerdToggleProps) {
  return (
    <>
            <div>
              {/* No second number to read: the box says in words what the save will create. */}
              <label className="flex w-full min-h-[56px] items-center gap-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-4 py-4 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={outAddKitsToHerd}
                  onChange={(e) => setAddKitsToHerd(e.target.checked)}
                  className="h-6 w-6 shrink-0 accent-[var(--workspace-sage)] rounded"
                />
                <span className="text-base font-semibold leading-snug text-[var(--workspace-ink)]">
                  {outExistingLitterKitCount > 0
                    ? 'Keep these kits in the herd as animals'
                    : 'Add these kits to the herd'}
                </span>
              </label>
              <p
                role={kitCountPrompt ? 'alert' : undefined}
                className={`mt-1 text-[11px] ${kitCountPrompt ? 'font-semibold text-[var(--workspace-terracotta)]' : 'text-[var(--workspace-muted)]'}`}
              >
                {kitCountPrompt ??
                  (outAddKitsToHerd
                    ? outExistingLitterKitCount > 0
                      ? keptKitsForCopy === 0
                        ? 'No kit records will be changed. The counts are kept on the litter.'
                        : addedKitsForCopy > 0
                          ? `${keptKitsForCopy} kit record${keptKitsForCopy === 1 ? '' : 's'} in your herd will be updated and ${addedKitsForCopy} added.`
                          : `${keptKitsForCopy} kit record${keptKitsForCopy === 1 ? '' : 's'} in your herd will be updated.`
                      : `${offeredKitsForCopy} kit record${
                          offeredKitsForCopy === 1 ? '' : 's'
                        } will be added to your herd.`
                    : outExistingLitterKitCount > 0
                      ? 'No animal records will be changed. The counts are kept on the litter.'
                      : 'No animal records will be added. The counts are kept on the litter.')}
              </p>
              {outExistingLitterKitCount > 0 && (
                <p className="mt-1 text-[11px] text-[var(--workspace-muted)]">
                  {outExistingLitterKitCount} kit record{outExistingLitterKitCount === 1 ? '' : 's'}{' '}
                  already in the herd — kept, nothing deleted.
                </p>
              )}
            </div>

            {outAddKitsToHerd && sampleParentLitter && <SampleParentWarning subject="kits" />}
    </>
  );
}
