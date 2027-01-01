/**
 * PART 1 — FOR HUMANS: New custom livestock species schedule card shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: New custom livestock species schedule card shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * New custom livestock species schedule card shown in the import review.
 */
import { SlidersHorizontal } from 'lucide-react';
import { CLASSES } from '../../hub/hubClasses';
import type { ExternalImporterBindings } from '../useExternalImporterBindings';
import { LABEL_CLASS, SEMIBOLD_INK, type ReviewPreview } from './shared';

type NewSpeciesSectionProps = Pick<
  ExternalImporterBindings,
  'baseId' | 'updateCustomSpeciesField'
> & { preview: ReviewPreview };

const INPUT_CLASS = `${CLASSES.w} border ${CLASSES.f}`;
const NUMBER_INPUT_CLASS = `${INPUT_CLASS} font-mono`;

export const NewSpeciesSection = ({ baseId, updateCustomSpeciesField, preview }: NewSpeciesSectionProps) => (
          preview.newSpeciesProfiles.length > 0 && (
            <div className={`p-3.5 ${CLASSES.m} border border-[var(--workspace-sage)]/60 space-y-3 text-base`}>
              <div className="flex items-start gap-2.5">
                <SlidersHorizontal
                  className={`w-4 h-4 ${CLASSES.n} mt-0.5`}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className={SEMIBOLD_INK}>
                    New Custom Livestock Species Detected ({preview.newSpeciesProfiles.length})
                  </div>
                  <p className="text-[var(--workspace-muted)]">
                    {preview.newSpeciesProfiles.length === 1
                      ? `"${preview.newSpeciesProfiles[0].name}" isn't in your configured species yet.`
                      : `These species aren't in your configured workspace list yet.`}{' '}
                    Review or customize gestation &amp; terminology below—it will be added to the
                    top of your Home page automatically.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {preview.newSpeciesProfiles.map((newSp, spIdx) => (
                  <div
                    key={newSp.id}
                    className={`p-3 ${CLASSES.O} ${CLASSES.a} space-y-2.5`}
                  >
                    <div className="font-semibold text-base flex items-center justify-between">
                      <span>{newSp.name} Biological Schedule</span>
                      <span className={`text-base ${CLASSES.I}`}>
                        Auto-cascades tasks &amp; due dates
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-gestation`}
                          className={LABEL_CLASS}
                        >
                          Gestation (days)
                        </label>
                        <input
                          id={`${baseId}-sp-${spIdx}-gestation`}
                          type="number"
                          min={1}
                          max={700}
                          value={newSp.gestationDays}
                          onChange={(e) =>
                            updateCustomSpeciesField(newSp.name, {
                              gestationDays: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className={NUMBER_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-wean`}
                          className={LABEL_CLASS}
                        >
                          Wean (+days)
                        </label>
                        <input
                          id={`${baseId}-sp-${spIdx}-wean`}
                          type="number"
                          min={1}
                          max={700}
                          value={newSp.weanDaysAfterBirth}
                          onChange={(e) =>
                            updateCustomSpeciesField(newSp.name, {
                              weanDaysAfterBirth: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className={NUMBER_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-rebreed`}
                          className={LABEL_CLASS}
                        >
                          Rebreed (+days)
                        </label>
                        <input
                          id={`${baseId}-sp-${spIdx}-rebreed`}
                          type="number"
                          min={1}
                          max={700}
                          value={newSp.rebreedDaysAfterBirth}
                          onChange={(e) =>
                            updateCustomSpeciesField(newSp.name, {
                              rebreedDaysAfterBirth: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className={NUMBER_INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-male`}
                          className={LABEL_CLASS}
                        >
                          Male Term
                        </label>
                        <input
                          id={`${baseId}-sp-${spIdx}-male`}
                          type="text"
                          value={newSp.maleLabel}
                          onChange={(e) =>
                            updateCustomSpeciesField(newSp.name, { maleLabel: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-female`}
                          className={LABEL_CLASS}
                        >
                          Female Term
                        </label>
                        <input
                          id={`${baseId}-sp-${spIdx}-female`}
                          type="text"
                          value={newSp.femaleLabel}
                          onChange={(e) =>
                            updateCustomSpeciesField(newSp.name, { femaleLabel: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-offspring`}
                          className={LABEL_CLASS}
                        >
                          Offspring Term
                        </label>
                        <input
                          id={`${baseId}-sp-${spIdx}-offspring`}
                          type="text"
                          value={newSp.offspringLabel}
                          onChange={(e) =>
                            updateCustomSpeciesField(newSp.name, { offspringLabel: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-birth`}
                          className={LABEL_CLASS}
                        >
                          Birth Event
                        </label>
                        <input
                          id={`${baseId}-sp-${spIdx}-birth`}
                          type="text"
                          value={newSp.birthEventLabel}
                          onChange={(e) =>
                            updateCustomSpeciesField(newSp.name, {
                              birthEventLabel: e.target.value,
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
);
