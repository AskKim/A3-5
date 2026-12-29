/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Goal Finder form and ranked pair results for the pairing comparison matrix.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Goal Finder part of `src/components/pairingComparisonMatrix/`.
 */

import { ArrowUpRight } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { Animal, SpeciesProfile } from '../../domain/models';
import {
  createDefaultGoalPairEvaluator,
  findBestPairsForGoal,
  parseMaxCoiPercentInput,
} from '../../domain/geneticGoalFinder';
import type { GoalFinderSearchRecord } from './shared';

interface GoalFinderPanelProps {
  baseId: string;
  speciesProfile: SpeciesProfile;
  herdById: Map<string, Animal>;
  males: Animal[];
  females: Animal[];
  goalVariety: string;
  setGoalVariety: Dispatch<SetStateAction<string>>;
  goalMaxCoiInput: string;
  setGoalMaxCoiInput: Dispatch<SetStateAction<string>>;
  goalExcludeCarriers: boolean;
  setGoalExcludeCarriers: Dispatch<SetStateAction<boolean>>;
  goalResult: GoalFinderSearchRecord | null;
  setGoalResult: Dispatch<SetStateAction<GoalFinderSearchRecord | null>>;
  onLoadPairingInLogger: (sireId: string, damId: string) => void;
}

export function GoalFinderPanel({
  baseId,
  speciesProfile,
  herdById,
  males,
  females,
  goalVariety,
  setGoalVariety,
  goalMaxCoiInput,
  setGoalMaxCoiInput,
  goalExcludeCarriers,
  setGoalExcludeCarriers,
  goalResult,
  setGoalResult,
  onLoadPairingInLogger,
}: GoalFinderPanelProps) {
  return (
    <>
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmedVariety = goalVariety.trim();
            const evaluator = createDefaultGoalPairEvaluator(
              herdById,
              speciesProfile.name,
              trimmedVariety
            );
            setGoalResult({
              result: findBestPairsForGoal({
                males,
                females,
                speciesName: speciesProfile.name,
                targetVariety: trimmedVariety,
                maxCoiPercent: parseMaxCoiPercentInput(goalMaxCoiInput),
                excludeCarriers: goalExcludeCarriers,
                evaluatePair: evaluator,
              }),
              searchedVariety: trimmedVariety,
              searchedMaxCoiInput: goalMaxCoiInput,
              searchedExcludeCarriers: goalExcludeCarriers,
            });
          }}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-5 space-y-1">
            <label htmlFor={`${baseId}-goal-variety`} className="block text-xs font-semibold">
              Target coat variety
            </label>
            <input
              id={`${baseId}-goal-variety`}
              type="text"
              value={goalVariety}
              onChange={(e) => setGoalVariety(e.target.value)}
              placeholder="Leave blank to rank by lowest COI"
              className="w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <label htmlFor={`${baseId}-goal-max-coi`} className="block text-xs font-semibold">
              Max COI % (optional)
            </label>
            <input
              id={`${baseId}-goal-max-coi`}
              type="number"
              min={0}
              step="0.1"
              inputMode="decimal"
              value={goalMaxCoiInput}
              onChange={(e) => setGoalMaxCoiInput(e.target.value)}
              placeholder="No limit"
              className="w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
            />
          </div>
          <div className="sm:col-span-2 flex items-center min-h-11">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer min-h-11">
              <input
                type="checkbox"
                checked={goalExcludeCarriers}
                onChange={(e) => setGoalExcludeCarriers(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--workspace-border)]"
              />
              <span>Carrier-free only</span>
            </label>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full min-h-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
            >
              Find pairs
            </button>
          </div>
        </form>

        {goalResult && (() => {
          const { result, searchedVariety, searchedMaxCoiInput, searchedExcludeCarriers } = goalResult;
          const isDirty =
            goalVariety.trim() !== searchedVariety ||
            goalMaxCoiInput !== searchedMaxCoiInput ||
            goalExcludeCarriers !== searchedExcludeCarriers;
          return (
            <div className="space-y-3">
              <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
                Showing {result.rankedPairs.length} matching pair
                {result.rankedPairs.length === 1 ? '' : 's'} from {result.evaluatedCount}{' '}
                evaluated ({result.totalEligiblePairs} total eligible).
                {result.truncated
                  ? ` Limited to the first ${result.evaluatedCount} pairs to keep this device responsive.`
                  : ''}
              </p>

              {isDirty && (
                <div className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs text-[var(--workspace-muted)]">
                  Filters changed — click <strong>Find pairs</strong> to update results.
                </div>
              )}

              {Boolean(searchedVariety) && result.hasCustomSpeciesFallback && (
                <div className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs text-[var(--workspace-muted)]">
                  Add parent genotypes to search by coat variety.
                </div>
              )}

              {result.rankedPairs.length === 0 ? (
                <div className="p-4 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs text-[var(--workspace-muted)]">
                  No eligible pairs matched those filters. Try widening the COI limit or clearing the variety filter.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[var(--workspace-border)]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[var(--workspace-canvas)] border-b border-[var(--workspace-border)] text-[var(--workspace-muted)]">
                        <th className="py-2.5 px-3 font-semibold">Pairing</th>
                        <th className="py-2.5 px-3 font-semibold">Target %</th>
                        <th className="py-2.5 px-3 font-semibold">COI %</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--workspace-border)]">
                      {result.rankedPairs.map((item) => {
                        const coiText = item.evaluation.hasPedigreeCycle
                          ? 'Cycle'
                          : `${item.evaluation.coiPercent.toFixed(2)}%${
                              item.evaluation.isIncompleteZeroOutcross ? ' · Incomplete lineage' : ''
                            }`;
                        return (
                          <tr key={item.pairKey} className="bg-[var(--workspace-surface)]">
                            <td className="py-2.5 px-3 font-semibold text-[var(--workspace-ink)]">
                              {item.sire.name} × {item.dam.name}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums">
                              {searchedVariety
                                ? `${item.evaluation.targetProbabilityPercent.toFixed(1)}%${
                                    item.evaluation.hasUnknownAlleles ? ' *' : ''
                                  }`
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums">{coiText}</td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => onLoadPairingInLogger(item.sire.id, item.dam.id)}
                                className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                              >
                                Load in Logger
                                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </>
  );
}

