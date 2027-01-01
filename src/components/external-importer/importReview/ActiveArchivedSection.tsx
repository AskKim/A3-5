/**
 * PART 1 — FOR HUMANS: Active and archived animal lifecycle list shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: Active and archived animal lifecycle list shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Active and archived animal lifecycle list shown in the import review.
 */
import { CLASSES } from '../../hub/hubClasses';
import { isAnimalArchived } from '../../../domain/models';
import type { ExternalImporterBindings } from '../useExternalImporterBindings';
import { SEMIBOLD_INK, type ReviewPreview } from './shared';

type ActiveArchivedSectionProps = Pick<
  ExternalImporterBindings,
  'archiveOverrides' | 'setArchiveOverrides' | 'showImportLifecycleList' | 'setShowImportLifecycleList'
> & { preview: ReviewPreview };

export const ActiveArchivedSection = ({ archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, preview }: ActiveArchivedSectionProps) => (
          preview.animals.length > 0 && (() => {
            const effectiveArchived = preview.animals.filter((a) =>
              a.id in archiveOverrides ? archiveOverrides[a.id] : isAnimalArchived(a)
            );
            const effectiveActiveCount = preview.animals.length - effectiveArchived.length;
            return (
              <div className={`p-3.5 ${CLASSES.m} ${CLASSES.a} space-y-2.5 text-base`}>
                <div className={CLASSES.s}>
                  <div>
                    <div className={SEMIBOLD_INK}>
                      {`Active and archived animals: ${preview.animals.length} animal${
                        preview.animals.length === 1 ? '' : 's'
                      } · ${effectiveActiveCount} active · ${effectiveArchived.length} archived`}
                    </div>
                    <p className={`${CLASSES.b} mt-0.5`}>
                      Animals marked deceased, sold, retired, or only in the pedigree are saved as
                      Archived. They stay in pedigrees and are left out of active tasks.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-expanded={showImportLifecycleList}
                    onClick={() => setShowImportLifecycleList((v) => !v)}
                    className={`${CLASSES.G} border ${CLASSES.d} ${CLASSES.v} ${CLASSES.y} gap-1 whitespace-nowrap`}
                  >
                    {showImportLifecycleList ? 'Hide' : 'Review'} Active / Archived (
                    {preview.animals.length} animal{preview.animals.length === 1 ? '' : 's'})
                  </button>
                </div>

                {showImportLifecycleList && (
                  <div className={`max-h-56 overflow-y-auto divide-y divide-[var(--workspace-border)] ${CLASSES.a} ${CLASSES.O} scrollbar-themed`}>
                    {preview.animals.map((a) => {
                      const isArch =
                        a.id in archiveOverrides
                          ? archiveOverrides[a.id]
                          : isAnimalArchived(a);
                      return (
                        <label
                          key={a.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer hover:bg-[var(--workspace-subtle)]/40"
                        >
                          <div className="min-w-0">
                            <div className="font-medium truncate">
                              {a.name}{' '}
                              {a.tattoo && (
                                <span className={`font-mono ${CLASSES.b}`}>
                                  ({a.tattoo})
                                </span>
                              )}
                            </div>
                            <div className={CLASSES.b}>
                              {a.species} · Status: {a.status}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <input
                              type="checkbox"
                              checked={isArch}
                              onChange={(e) =>
                                setArchiveOverrides((prev) => ({
                                  ...prev,
                                  [a.id]: e.target.checked,
                                }))
                              }
                              className={CLASSES.t}
                            />
                            <span
                              className={`${CLASSES.v} ${
                                isArch ? 'text-[var(--workspace-terracotta)]' : 'text-[var(--workspace-sage)]'
                              }`}
                            >
                              {isArch ? 'Archived' : 'Active'}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()
);
