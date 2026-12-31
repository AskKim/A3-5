/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The top of the show editor — the show's fields and its entered-animal picker.
 * PART 2 — FOR AI / DEVELOPERS: IMP-514, carved from the show editor panel body. Moved verbatim; the scroll container it sits inside stays in the screen.
 */

import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import { SHOW_SANCTIONS } from '../../domain/models';
import { formatWithdrawalHoldLabel } from '../../domain/withdrawalHoldLabel';
import type { Animal, SpeciesProfile } from '../../domain/models';

interface SpeciesShowFieldsGridProps {
  baseId: string;
  showName: string;
  setShowName: (value: string) => void;
  showLocation: string;
  setShowLocation: (value: string) => void;
  showSanction: string;
  setShowSanction: (value: string) => void;
  showDateIso: string;
  setShowDateIso: (value: string) => void;
  showDateError?: string | null;
  showFormError?: string | null;
  showDeadlineIso: string;
  setShowDeadlineIso: (value: string) => void;
  showNotes: string;
  setShowNotes: (value: string) => void;
  showPhotoError: string | null;
  showIncludeArchivedEntries: boolean;
  setShowIncludeArchivedEntries: (value: boolean) => void;
  showAnimalIds: string[];
  setShowAnimalIds: (updater: (prev: string[]) => string[]) => void;
  showDateWithdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
  setPendingShowWithdrawalWarning: (value: null) => void;
  animals: Animal[];
  activeAnimals: Animal[];
  speciesProfile: SpeciesProfile;
}

export function SpeciesShowFieldsGrid({
  baseId,
  showName,
  setShowName,
  showLocation,
  setShowLocation,
  showSanction,
  setShowSanction,
  showDateIso,
  setShowDateIso,
  showDateError,
  showFormError,
  showDeadlineIso,
  setShowDeadlineIso,
  showNotes,
  setShowNotes,
  showPhotoError,
  showIncludeArchivedEntries,
  setShowIncludeArchivedEntries,
  showAnimalIds,
  setShowAnimalIds,
  showDateWithdrawalByAnimalId,
  setPendingShowWithdrawalWarning,
  animals,
  activeAnimals,
  speciesProfile,
}: SpeciesShowFieldsGridProps) {
  const formErrorId = showFormError ? `${baseId}-show-form-error` : undefined;
  const nameError = Boolean(showFormError && /show name/i.test(showFormError));
  const locationError = Boolean(showFormError && /show location/i.test(showFormError));
  const animalError = Boolean(showFormError && /show string/i.test(showFormError));
  const dateFormError = Boolean(showFormError && /show date/i.test(showFormError));
  return (
    <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`${baseId}-modal-show-name`}
                    className="block text-[var(--workspace-muted)] font-medium mb-1"
                  >
                    Show Name *
                  </label>
                  <input
                    id={`${baseId}-modal-show-name`}
                    type="text"
                    required
                    placeholder="e.g. Heartland Fall Classic Double Open"
                    value={showName}
                    onChange={(e) => setShowName(e.target.value)}
                    aria-invalid={nameError ? true : undefined}
                    aria-describedby={nameError ? formErrorId : undefined}
                    className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-modal-show-location`}
                    className="block text-[var(--workspace-muted)] font-medium mb-1"
                  >
                    Location / Fairgrounds *
                  </label>
                  <input
                    id={`${baseId}-modal-show-location`}
                    type="text"
                    required
                    placeholder="City, State"
                    value={showLocation}
                    onChange={(e) => setShowLocation(e.target.value)}
                    aria-invalid={locationError ? true : undefined}
                    aria-describedby={locationError ? formErrorId : undefined}
                    className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-modal-show-sanction`}
                    className="block text-[var(--workspace-muted)] font-medium mb-1"
                  >
                    Sanctioning Body *
                  </label>
                  <select
                    id={`${baseId}-modal-show-sanction`}
                    required
                    value={showSanction}
                    onChange={(e) => setShowSanction(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    {SHOW_SANCTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-modal-show-date`}
                    className="block text-[var(--workspace-muted)] font-medium mb-1"
                  >
                    Event Date *
                  </label>
                  <input
                    id={`${baseId}-modal-show-date`}
                    type="date"
                    required
                    value={showDateIso}
                    onChange={(e) => {
                      setShowDateIso(e.target.value);
                      setPendingShowWithdrawalWarning(null);
                    }}
                    aria-invalid={showDateError || dateFormError ? true : undefined}
                    aria-describedby={
                      showDateError
                        ? `${baseId}-modal-show-date-error`
                        : dateFormError
                          ? formErrorId
                          : undefined
                    }
                    className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
                  />
                  {showDateError && (
                    <p
                      id={`${baseId}-modal-show-date-error`}
                      role="alert"
                      className="mt-1 text-sm font-medium text-[var(--workspace-danger)]"
                    >
                      {showDateError}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={`${baseId}-modal-show-deadline`}
                    className="block text-[var(--workspace-muted)] font-medium mb-1"
                  >
                    Entry Deadline
                  </label>
                  <input
                    id={`${baseId}-modal-show-deadline`}
                    type="date"
                    value={showDeadlineIso}
                    onChange={(e) => setShowDeadlineIso(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`${baseId}-modal-show-notes`}
                    className="block text-[var(--workspace-muted)] font-medium mb-1"
                  >
                    General Show Notes
                  </label>
                  <input
                    id={`${baseId}-modal-show-notes`}
                    type="text"
                    placeholder="Travel notes, stall or pen numbers, or secretary contacts"
                    value={showNotes}
                    onChange={(e) => setShowNotes(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </div>
              </div>

              {/* Show String Selector */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--workspace-ink)]">
                    Show String * ({showAnimalIds.length} entered)
                  </span>
                  {animals.length > activeAnimals.length && (
                    <label className="inline-flex items-center gap-1.5 min-h-[44px]! min-w-[44px] text-base text-[var(--workspace-muted)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showIncludeArchivedEntries}
                        onChange={(e) => setShowIncludeArchivedEntries(e.target.checked)}
                      />
                      <span>Include Sold / Deceased / Archived stock</span>
                    </label>
                  )}
                </div>
                {(showIncludeArchivedEntries ? animals : activeAnimals).length === 0 ? (
                  <p className="text-[var(--workspace-muted)]">
                    {animals.length === 0
                      ? `No ${speciesProfile.name.toLowerCase()} animals recorded yet. Add one in the Herd tab, then pick it here for the show string.`
                      : `No active ${speciesProfile.name.toLowerCase()} animals to pick. Tick Include Sold / Deceased / Archived stock above to show archived animals.`}
                  </p>
                ) : (
                  <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 border border-[var(--workspace-border)] rounded-xl p-2.5 bg-[var(--workspace-canvas)] scrollbar-themed">
                    {(showIncludeArchivedEntries ? animals : activeAnimals).map((a) => {
                      const checked = showAnimalIds.includes(a.id);
                      const wEval = showDateWithdrawalByAnimalId.get(a.id);
                      return (
                        <label
                          key={a.id}
                          className="flex items-center gap-2 min-h-[44px]! px-2 py-1 rounded-lg hover:bg-[var(--workspace-subtle)] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            aria-invalid={animalError ? true : undefined}
                            aria-describedby={animalError ? formErrorId : undefined}
                            onChange={() => {
                              setPendingShowWithdrawalWarning(null);
                              setShowAnimalIds((prev) =>
                                checked ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                              );
                            }}
                          />
                          <span className="min-w-0 truncate">
                            <span className="font-medium">{a.name}</span>
                            {a.tattoo ? ` (${a.tattoo})` : ''}
                            {wEval?.isActive && (
                              <span className="text-sm font-medium text-[var(--workspace-terracotta)] ml-1 font-mono">
                                · {formatWithdrawalHoldLabel(wEval.clearDateIso)}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {showPhotoError && (
                <div
                  role="alert"
                  className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] text-[var(--workspace-danger)] font-medium"
                >
                  {showPhotoError}
                </div>
              )}
    </>
  );
}
