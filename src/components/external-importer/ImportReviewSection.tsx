/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: review archived animals, custom species, conflicts and photos before merging.
 * PART 2 — FOR AI / DEVELOPERS: the lifecycle list, species card, conflict resolver, photo optimisation media notices and progress bar.
 */
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ImageOff,
  SlidersHorizontal,
} from 'lucide-react';
import {
  formatByteSizePure,
  IMAGE_OPTIMIZATION_PRESETS,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import {
  makeConflictSelectionKey,
} from '../../domain/importers/conflictResolver';
import {
  isAnimalArchived,
} from '../../domain/models';
import {
  ColorGeneticsNotice,
} from '../ColorGeneticsNotice';
import {
  ImageCompressionNotice,
} from '../ImageCompressionNotice';
import { ModuleOwned } from '../ModuleOwned';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

export type ImportReviewSectionProps = Pick<
  ExternalImporterBindings,
  | 'baseId'
  | 'conflictSelections'
  | 'likelyMatchChoices'
  | 'setLikelyMatchChoice'
  | 'expandedConflictIds'
  | 'setExpandedConflictIds'
  | 'archiveOverrides'
  | 'setArchiveOverrides'
  | 'showImportLifecycleList'
  | 'setShowImportLifecycleList'
  | 'importAndOptimizePhotos'
  | 'setImportAndOptimizePhotos'
  | 'importPreset'
  | 'setImportPreset'
  | 'photoProgress'
  | 'notePhotoFilenames'
  | 'setNotePhotoFilenames'
  | 'preview'
  | 'rawStagedPhotoBytes'
  | 'totalContradictingFieldsCount'
  | 'updateCustomSpeciesField'
  | 'setFieldChoice'
  | 'setAllChoicesForAnimal'
  | 'setAllChoicesBulk'
> & { replacingSampleData?: boolean };
export function ImportReviewSection(props: ImportReviewSectionProps) {
  const { baseId, conflictSelections, likelyMatchChoices, setLikelyMatchChoice, expandedConflictIds, setExpandedConflictIds, archiveOverrides, setArchiveOverrides, showImportLifecycleList, setShowImportLifecycleList, importAndOptimizePhotos, setImportAndOptimizePhotos, importPreset, setImportPreset, photoProgress, notePhotoFilenames, setNotePhotoFilenames, preview, rawStagedPhotoBytes, totalContradictingFieldsCount, updateCustomSpeciesField, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, replacingSampleData = false } = props;

  if (!preview) return null;

  const allConflictsAreRowFolds =
    preview.conflicts.length > 0 && preview.conflicts.every((conflict) => conflict.rowFold === true);
  const rowFoldPairCount = preview.conflicts.length;

  return (
    <>
          {/* Non-Active / Archived Detection & Lifecycle Review */}
          {preview.animals.length > 0 && (() => {
            const effectiveArchived = preview.animals.filter((a) =>
              a.id in archiveOverrides ? archiveOverrides[a.id] : isAnimalArchived(a)
            );
            const effectiveActiveCount = preview.animals.length - effectiveArchived.length;
            return (
              <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-base">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      {`Active and archived animals: ${preview.animals.length} animal${
                        preview.animals.length === 1 ? '' : 's'
                      } · ${effectiveActiveCount} active · ${effectiveArchived.length} archived`}
                    </div>
                    <p className="text-base text-[var(--workspace-muted)] mt-0.5">
                      Animals marked deceased, sold, retired, or only in the pedigree are saved as
                      Archived. They stay in pedigrees and are left out of active tasks.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-expanded={showImportLifecycleList}
                    onClick={() => setShowImportLifecycleList((v) => !v)}
                    className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    {showImportLifecycleList ? 'Hide' : 'Review'} Active / Archived (
                    {preview.animals.length} animal{preview.animals.length === 1 ? '' : 's'})
                  </button>
                </div>

                {showImportLifecycleList && (
                  <div className="max-h-56 overflow-y-auto divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-surface)] scrollbar-themed">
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
                                <span className="font-mono text-base text-[var(--workspace-muted)]">
                                  ({a.tattoo})
                                </span>
                              )}
                            </div>
                            <div className="text-base text-[var(--workspace-muted)]">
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
                              className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                            />
                            <span
                              className={`text-base font-medium ${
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
          })()}

          {/* New Non-Predefined / Custom Species Schedule Customization Card */}
          {preview.newSpeciesProfiles.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)]/60 space-y-3 text-base">
              <div className="flex items-start gap-2.5">
                <SlidersHorizontal
                  className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="font-semibold text-[var(--workspace-ink)]">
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
                    className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2.5"
                  >
                    <div className="font-semibold text-base flex items-center justify-between">
                      <span>{newSp.name} Biological Schedule</span>
                      <span className="text-base font-mono text-[var(--workspace-muted)]">
                        Auto-cascades tasks &amp; due dates
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-gestation`}
                          className="block text-base text-[var(--workspace-muted)] mb-0.5"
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
                          className="w-full min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base font-mono"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-wean`}
                          className="block text-base text-[var(--workspace-muted)] mb-0.5"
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
                          className="w-full min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base font-mono"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-rebreed`}
                          className="block text-base text-[var(--workspace-muted)] mb-0.5"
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
                          className="w-full min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-male`}
                          className="block text-base text-[var(--workspace-muted)] mb-0.5"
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
                          className="w-full min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-female`}
                          className="block text-base text-[var(--workspace-muted)] mb-0.5"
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
                          className="w-full min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-offspring`}
                          className="block text-base text-[var(--workspace-muted)] mb-0.5"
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
                          className="w-full min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${baseId}-sp-${spIdx}-birth`}
                          className="block text-base text-[var(--workspace-muted)] mb-0.5"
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
                          className="w-full min-h-[44px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Same-name rows: the keeper chooses Skip (the start choice) or Import as a new animal. */}
          {preview.likelyMatches && preview.likelyMatches.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)]/60 space-y-2 text-base">
              <div className="font-semibold">
                Likely matches already in your herd ({preview.likelyMatches.length} row{preview.likelyMatches.length === 1 ? '' : 's'})
              </div>
              <ul>
                {preview.likelyMatches.map((m) => {
                  const choice = likelyMatchChoices[m.animalId] ?? 'skip';
                  return (
                    <li
                      key={m.animalId}
                      className="rounded-lg border border-[var(--workspace-border)] p-2.5 mt-2"
                    >
                      <div className="text-base text-[var(--workspace-muted)] break-words">
                        {m.reason}
                      </div>
                      <div className="flex flex-wrap gap-3 mt-1.5">
                        {(['skip', 'import'] as const).map((value) => (
                          <label
                            key={value}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-2 text-base text-[var(--workspace-ink)]"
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
          )}

          {/* One outcome only: sample replacement hides this, and an all-matched import shows
              only the nothing-new warning instead of claiming enrichment changes. */}
          {!replacingSampleData &&
            preview.matchedExistingAnimalsCount > 0 &&
            preview.matchedExistingAnimalsCount < preview.animals.length &&
            preview.conflicts.length === 0 && (() => {
              const newAnimalCount = preview.animals.length - preview.matchedExistingAnimalsCount;
              return (
                <div className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 text-base flex items-center gap-2">
                  <Check className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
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
            })()}

          {/* Conflict resolver UI: saved-animal clashes or two rows in the file */}
          {preview.conflicts.length > 0 && (
            <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-terracotta)] space-y-3 text-base">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 max-w-xl">
                  <AlertTriangle
                    className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      {allConflictsAreRowFolds
                        ? `Two Rows in This File Disagree (${rowFoldPairCount} row pair${
                            rowFoldPairCount === 1 ? '' : 's'
                          })`
                        : `Preexisting Animal Contradictions Detected (${preview.conflicts.length} animal${
                            preview.conflicts.length === 1 ? '' : 's'
                          } · ${totalContradictingFieldsCount} field${
                            totalContradictingFieldsCount === 1 ? '' : 's'
                          })`}
                    </div>
                    <p className="text-[var(--workspace-muted)]">
                      {allConflictsAreRowFolds
                        ? 'Two rows in this file hold different values for the same animal. Pick the row you want to keep for each field below.'
                        : 'These animals already exist in this app with different values. Click the value you want to keep for each contradicting field below (or apply a bulk rule).'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                  {([
                    [
                      'existing',
                      allConflictsAreRowFolds ? 'Keep First Row' : 'Keep All Current',
                    ],
                    [
                      'incoming',
                      allConflictsAreRowFolds ? 'Use Second Row' : 'Use All Incoming',
                    ],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setAllChoicesBulk(value)}
                      className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-base font-medium whitespace-nowrap"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-0.5 scrollbar-themed">
                {preview.conflicts.map((conflict) => {
                  const isExpanded = expandedConflictIds[conflict.animalId] ?? true;
                  const isRowFold = conflict.rowFold === true;
                  return (
                    <div
                      key={conflict.animalId}
                      className="rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden"
                    >
                      <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[var(--workspace-subtle)]/40">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedConflictIds((prev) => ({
                              ...prev,
                              [conflict.animalId]: !isExpanded,
                            }))
                          }
                          className="flex items-center gap-2 text-left min-w-0 flex-1 min-h-[44px]"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <span className="font-semibold text-[var(--workspace-ink)]">
                              {conflict.displayName}
                            </span>
                            {conflict.displayTag && (
                              <span className="ml-1.5 font-mono text-base text-[var(--workspace-muted)]">
                                ({conflict.displayTag})
                              </span>
                            )}
                            <span className="ml-2 text-base text-[var(--workspace-muted)]">
                              {conflict.species} · Matched by {conflict.matchedBy} ·{' '}
                              {conflict.contradictions.length} conflict
                              {conflict.contradictions.length === 1 ? '' : 's'}
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {([
                            [
                              'existing',
                              isRowFold ? 'All First Row' : 'All Current',
                            ],
                            [
                              'incoming',
                              isRowFold ? 'All Second Row' : 'All Incoming',
                            ],
                          ] as const).map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => setAllChoicesForAnimal(conflict.animalId, value)}
                              className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-base font-medium hover:bg-[var(--workspace-subtle)]"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-3 divide-y divide-[var(--workspace-border)]">
                          {conflict.contradictions.map((item) => {
                            const selected =
                              conflictSelections[
                                makeConflictSelectionKey(conflict.animalId, item.field)
                              ] || item.defaultChoice;

                            return (
                              <div
                                key={item.field}
                                className="py-2.5 first:pt-0 last:pb-0 space-y-1.5"
                              >
                                <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-[var(--workspace-muted)]">
                                  <span>{item.label}</span>
                                  {(item.field === 'genotypeRaw' || item.field === 'rufusLevel') && (
                                    <ModuleOwned moduleId="genetics" label="Coat Genetics Notice">
                                      <ColorGeneticsNotice compact />
                                    </ModuleOwned>
                                  )}
                                </div>

                                <div
                                  className={`grid grid-cols-1 ${
                                    item.supportsCombine ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                                  } gap-2`}
                                >
                                  {([
                                    {
                                      choice: 'existing' as const,
                                      label: isRowFold ? 'First Row in File' : 'Current in App',
                                      text: item.existingDisplay,
                                    },
                                    {
                                      choice: 'incoming' as const,
                                      label: isRowFold ? 'Second Row in File' : 'Incoming Import',
                                      text: item.incomingDisplay,
                                    },
                                    ...(item.supportsCombine
                                      ? [
                                          {
                                            choice: 'combine' as const,
                                            label: 'Combine Both',
                                            text: 'Keep both notes together',
                                          },
                                        ]
                                      : []),
                                  ]).map((opt) => {
                                    const active = selected === opt.choice;
                                    return (
                                      <button
                                        key={opt.choice}
                                        type="button"
                                        onClick={() =>
                                          setFieldChoice(conflict.animalId, item.field, opt.choice)
                                        }
                                        className={`text-left p-2.5 rounded-lg border transition-colors flex items-start justify-between gap-2 ${
                                          active
                                            ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent'
                                            : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] hover:border-[var(--workspace-sage)]'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <div
                                            className={`text-[10px] uppercase tracking-wider font-semibold ${
                                              active
                                                ? 'opacity-90'
                                                : 'text-[var(--workspace-muted)]'
                                            }`}
                                          >
                                            {opt.label}
                                          </div>
                                          <div className="text-base font-medium break-words mt-0.5">
                                            {opt.text}
                                          </div>
                                        </div>
                                        {active && (
                                          <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Auto-Optimize Incoming Animal Photos Panel */}
          {preview.stagedPhotos.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)]/50 space-y-3 text-base">
              <div className="flex items-start gap-2.5">
                <Camera
                  className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    Incoming Animal Photos Ready to Optimize ({preview.stagedPhotos.length})
                  </div>
                  <p className="text-[var(--workspace-muted)] leading-relaxed">
                    Matched{' '}
                    <strong className="font-mono text-[var(--workspace-ink)]">
                      {preview.stagedPhotos.length}
                    </strong>{' '}
                    photo{preview.stagedPhotos.length === 1 ? '' : 's'} (
                    {formatByteSizePure(rawStagedPhotoBytes)} raw)
                    {preview.animalsWithMultipleImagesCount > 0 && (
                      <>
                        , including{' '}
                        <strong className="font-mono text-[var(--workspace-ink)]">
                          {preview.animalsWithMultipleImagesCount}
                        </strong>{' '}
                        animal{preview.animalsWithMultipleImagesCount === 1 ? '' : 's'} with{' '}
                        <strong>multiple gallery photos</strong>
                      </>
                    )}
                    . Each image is automatically resized, stripped of camera metadata, and WebP
                    compressed with a fast herd-list thumbnail.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none text-base font-medium text-[var(--workspace-ink)]">
                  <input
                    type="checkbox"
                    checked={importAndOptimizePhotos}
                    onChange={(e) => setImportAndOptimizePhotos(e.target.checked)}
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                  />
                  <span>Optimize &amp; import matched animal photos</span>
                </label>

                {importAndOptimizePhotos && (
                  <div className="flex items-center gap-2">
                    <span className="text-base text-[var(--workspace-muted)]">Compression:</span>
                    <select
                      value={importPreset}
                      onChange={(e) =>
                        setImportPreset(e.target.value as ImageOptimizationPresetId)
                      }
                      aria-label="Importer photo compression preset"
                      className="min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-base font-medium"
                    >
                      {Object.values(IMAGE_OPTIMIZATION_PRESETS).map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label} ({preset.typicalSizeHint})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {importAndOptimizePhotos && <ImageCompressionNotice />}

              {photoProgress && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-base font-mono">
                    <span>
                      Optimizing photo {photoProgress.completed} of {photoProgress.total}...
                    </span>
                    <span className="text-[var(--workspace-sage)]">
                      Saved {formatByteSizePure(photoProgress.savedBytesSoFar)}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Optimizing imported animal photos"
                    aria-valuenow={Math.round(
                      (photoProgress.completed / Math.max(1, photoProgress.total)) * 100
                    )}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 rounded-full bg-[var(--workspace-subtle)] overflow-hidden"
                  >
                    <div
                      className="h-full bg-[var(--workspace-sage)] transition-all duration-150"
                      style={{
                        width: `${Math.round(
                          (photoProgress.completed / Math.max(1, photoProgress.total)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Unmatched or Non-Image Media Notice */}
          {preview.deferredMediaCount > 0 && (
            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-base">
              <div className="flex items-start gap-2">
                <ImageOff
                  className="w-4 h-4 text-[var(--workspace-muted)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-[var(--workspace-muted)]">
                  <strong className="font-mono text-[var(--workspace-ink)]">
                    {preview.deferredMediaCount}
                  </strong>{' '}
                  additional media file{preview.deferredMediaCount === 1 ? '' : 's'} (
                  {formatByteSizePure(preview.deferredMediaBytes)}) had no matching animal tag/ID or
                  used a non-image format and will be skipped cleanly.
                </p>
              </div>

              <label className="flex items-start gap-2 cursor-pointer select-none text-base text-[var(--workspace-muted)]">
                <input
                  type="checkbox"
                  checked={notePhotoFilenames}
                  onChange={(e) => setNotePhotoFilenames(e.target.checked)}
                  className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>
                  Append original archive photo filenames to animal text notes as a reference
                  breadcrumb
                </span>
              </label>
            </div>
          )}

          {preview.warnings
            .filter(
              (w) =>
                !(
                  replacingSampleData &&
                  /^(?:Nothing new (?:will be|was) added|No new animals will be added):/i.test(w)
                )
            )
            .map((w, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base"
              >
                {w}
              </div>
            ))}
    </>
  );
}
