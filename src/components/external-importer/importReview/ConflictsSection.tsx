/**
 * PART 1 — FOR HUMANS: Conflict resolver shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: Conflict resolver shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Conflict resolver shown in the import review.
 */
import { AlertTriangle, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { CLASSES } from '../../hub/hubClasses';
import { makeConflictSelectionKey } from '../../../domain/importers/conflictResolver';
import { ColorGeneticsNotice } from '../../ColorGeneticsNotice';
import { ModuleOwned } from '../../ModuleOwned';
import type { ExternalImporterBindings } from '../useExternalImporterBindings';
import { SEMIBOLD_INK, type ReviewPreview } from './shared';

type ConflictsSectionProps = Pick<
  ExternalImporterBindings,
  | 'conflictSelections'
  | 'expandedConflictIds'
  | 'setExpandedConflictIds'
  | 'setFieldChoice'
  | 'setAllChoicesForAnimal'
  | 'setAllChoicesBulk'
  | 'totalContradictingFieldsCount'
> & { preview: ReviewPreview };

const CHEVRON_CLASS = 'w-4 h-4 text-[var(--workspace-muted)] shrink-0';

export const ConflictsSection = ({ conflictSelections, expandedConflictIds, setExpandedConflictIds, setFieldChoice, setAllChoicesForAnimal, setAllChoicesBulk, preview, totalContradictingFieldsCount }: ConflictsSectionProps) => {
  const allConflictsAreRowFolds =
    preview.conflicts.length > 0 && preview.conflicts.every((conflict) => conflict.rowFold === true);
  const rowFoldPairCount = preview.conflicts.length;

  return (
          preview.conflicts.length > 0 && (
            <div className={`p-4 ${CLASSES.m} border border-[var(--workspace-terracotta)] space-y-3 text-base`}>
              <div className={`${CLASSES.L} gap-2.5`}>
                <div className="flex items-start gap-2.5 max-w-xl">
                  <AlertTriangle
                    className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <div className={SEMIBOLD_INK}>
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
                      className={`${CLASSES.G} border ${CLASSES.d} hover:bg-[var(--workspace-subtle)] ${CLASSES.v} whitespace-nowrap`}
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
                      className={`${CLASSES.O} ${CLASSES.a} overflow-hidden`}
                    >
                      <div className={`px-3 py-2.5 ${CLASSES.s} bg-[var(--workspace-subtle)]/40`}>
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
                            <ChevronUp className={CHEVRON_CLASS} />
                          ) : (
                            <ChevronDown className={CHEVRON_CLASS} />
                          )}
                          <div className="min-w-0">
                            <span className={SEMIBOLD_INK}>
                              {conflict.displayName}
                            </span>
                            {conflict.displayTag && (
                              <span className={`ml-1.5 font-mono ${CLASSES.b}`}>
                                ({conflict.displayTag})
                              </span>
                            )}
                            <span className={`ml-2 ${CLASSES.b}`}>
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
                              className={`min-h-[44px] px-2 py-0.5 rounded-md border ${CLASSES.g} text-base ${CLASSES.B}`}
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
                                <div className={`flex flex-wrap items-center gap-2 ${CLASSES.o} text-[var(--workspace-muted)]`}>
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
                                          <div className={`${CLASSES.v} break-words mt-0.5`}>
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
          )
  );
};
