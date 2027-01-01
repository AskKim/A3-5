/**
 * PART 1 — FOR HUMANS: Likely same-name rows choice list shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: Likely same-name rows choice list shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Likely same-name rows choice list shown in the import review.
 */
import { CLASSES } from '../../hub/hubClasses';
import type { ExternalImporterBindings } from '../useExternalImporterBindings';
import type { ReviewPreview } from './shared';

type LikelyMatchesSectionProps = Pick<
  ExternalImporterBindings,
  'likelyMatchChoices' | 'setLikelyMatchChoice'
> & { preview: ReviewPreview };

export const LikelyMatchesSection = ({ likelyMatchChoices, setLikelyMatchChoice, preview }: LikelyMatchesSectionProps) => (
          /* Same-name rows: the keeper chooses Skip (the start choice) or Import as a new animal. */
          preview.likelyMatches && preview.likelyMatches.length > 0 && (
            <div className={`p-3.5 ${CLASSES.m} border border-[var(--workspace-sage)]/60 space-y-2 text-base`}>
              <div className="font-semibold">
                Likely matches already in your herd ({preview.likelyMatches.length} row{preview.likelyMatches.length === 1 ? '' : 's'})
              </div>
              <ul>
                {preview.likelyMatches.map((m) => {
                  const choice = likelyMatchChoices[m.animalId] ?? 'skip';
                  return (
                    <li
                      key={m.animalId}
                      className={`rounded-lg ${CLASSES.a} p-2.5 mt-2`}
                    >
                      <div className={`${CLASSES.b} break-words`}>
                        {m.reason}
                      </div>
                      <div className="flex flex-wrap gap-3 mt-1.5">
                        {(['skip', 'import'] as const).map((value) => (
                          <label
                            key={value}
                            className={`min-h-[44px] inline-flex items-center gap-1.5 px-2 ${CLASSES.x}`}
                          >
                            <input
                              type="radio"
                              name={`likely-${m.animalId}`}
                              checked={choice === value}
                              onChange={() => setLikelyMatchChoice(m.animalId, value)}
                              className="w-4 h-4 accent-[var(--workspace-sage)]"
                            />
                            {value === 'skip' ? 'Skip' : 'Import as a new animal'}
                          </label>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )
);
