/**
 * PART 1 — FOR HUMANS: Matched existing animal summary shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: Matched existing animal summary shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Matched existing animal summary shown in the import review.
 */
import { Check } from 'lucide-react';
import { CLASSES } from '../../hub/hubClasses';
import type { ReviewPreview } from './shared';

type MatchedExistingNoticeProps = {
  preview: ReviewPreview;
  replacingSampleData?: boolean;
};

export const MatchedExistingNotice = ({ preview, replacingSampleData }: MatchedExistingNoticeProps) => (
          /* One outcome only: sample replacement hides this, and an all-matched import shows
              only the nothing-new warning instead of claiming enrichment changes. */
          !replacingSampleData &&
            preview.matchedExistingAnimalsCount > 0 &&
            preview.matchedExistingAnimalsCount < preview.animals.length &&
            preview.conflicts.length === 0 && (() => {
              const newAnimalCount = preview.animals.length - preview.matchedExistingAnimalsCount;
              return (
                <div className={`p-3 ${CLASSES.u} border-[var(--workspace-sage)]/50 text-base flex items-center gap-2`}>
                  <Check className={`w-4 h-4 ${CLASSES.n}`} aria-hidden="true" />
                  <span>
                    Matched <strong>{preview.matchedExistingAnimalsCount}</strong> existing animal
                    {preview.matchedExistingAnimalsCount === 1 ? '' : 's'} already in this workspace
                    with zero data contradictions — importing will add{' '}
                    <strong>{newAnimalCount}</strong> new animal{newAnimalCount === 1 ? '' : 's'} and
                    fill any blank fields, pedigree links, logs, and photos on the matched animal
                    {preview.matchedExistingAnimalsCount === 1 ? '' : 's'}.
                  </span>
                </div>
              );
            })()
);
