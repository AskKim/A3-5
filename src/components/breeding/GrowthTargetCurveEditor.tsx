/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The growth lab's overlay controls and inline goal-curve editor: cohort benchmark and target-curve switches, age/weight checkpoint rows and save.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational editor of `GrowthAndSurvivalLab`. The lab keeps the goal-curve state and save handler; the JSX here is the block cut out of the lab unchanged.
 */

import { Check, Edit3, Plus, Trash2 } from 'lucide-react';
import type { Dispatch, ReactElement, SetStateAction } from 'react';
import { nowEpochMs, type SpeciesProfile, type TargetWeightPoint, type WeightUnit } from '../../domain/models';
import { getWeightInputMeta } from '../../domain/models/weightInput';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { WeightField } from '../WeightUnitSelect';

const MUTED_11 = 'text-[11px] text-[var(--workspace-muted)]';

interface GrowthTargetCurveEditorProps {
  baseId: string;
  speciesProfile: SpeciesProfile;
  unit: WeightUnit;
  weightMeta: ReturnType<typeof getWeightInputMeta>;
  chartModel: { targetCurve: TargetWeightPoint[] };
  cohortBenchmarkPointCount: number;
  cohortBenchmarkAvailable: boolean;
  cohortBenchmarkOn: boolean;
  setShowCohortBenchmark: (v: boolean) => void;
  targetCurveAvailable: boolean;
  targetCurveOn: boolean;
  setShowTargetCurve: (v: boolean) => void;
  editingTargetCurve: boolean;
  setEditingTargetCurve: (v: boolean) => void;
  openTargetEditor: () => void;
  draftTargetPoints: Array<{ id: string; ageDaysInput: string; weightInput: string; weightUnit: WeightUnit; label: string }>;
  setDraftTargetPoints: Dispatch<SetStateAction<Array<{ id: string; ageDaysInput: string; weightInput: string; weightUnit: WeightUnit; label: string }>>>;
  handleSaveTargetCurve: () => Promise<void>;
  targetSaveLock: ReturnType<typeof useAsyncSubmitLock>;
  targetCurveSaveError: string | null;
  onSaveTargetWeightCurve?: (speciesId: string, curve: TargetWeightPoint[]) => Promise<boolean> | boolean;
}

export function GrowthTargetCurveEditor(props: GrowthTargetCurveEditorProps): ReactElement {
  const {
    baseId,
    speciesProfile,
    unit,
    weightMeta,
    chartModel,
    cohortBenchmarkPointCount,
    cohortBenchmarkAvailable,
    cohortBenchmarkOn,
    setShowCohortBenchmark,
    targetCurveAvailable,
    targetCurveOn,
    setShowTargetCurve,
    editingTargetCurve,
    setEditingTargetCurve,
    openTargetEditor,
    draftTargetPoints,
    setDraftTargetPoints,
    handleSaveTargetCurve,
    targetSaveLock,
    targetCurveSaveError,
    onSaveTargetWeightCurve,
  } = props;
  return (
            <div className="p-2 sm:p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
              {/* Overlay Controls & User-Defined Goal Curve Editor */}
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">Reference Curve Overlays</span>
                {onSaveTargetWeightCurve && (
                  <button
                    type="button"
                    onClick={() =>
                      editingTargetCurve ? setEditingTargetCurve(false) : openTargetEditor()
                    }
                    className="text-[11px] font-medium text-[var(--workspace-sage)] hover:underline inline-flex items-center gap-1 min-h-[44px] min-w-[44px]"
                  >
                    <Edit3 className="w-3 h-3" aria-hidden="true" />
                    {editingTargetCurve ? 'Close Editor' : 'Edit Goal Curve'}
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <label
                  className={`flex items-center justify-between gap-2 min-h-[44px]! ${
                    cohortBenchmarkAvailable ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                >
                  <span>
                    Cohort Benchmark (7-day mean) ({cohortBenchmarkPointCount}{' '}
                    {cohortBenchmarkPointCount === 1 ? 'pt' : 'pts'}
                    {cohortBenchmarkAvailable ? '' : ', off'})
                  </span>
                  <input
                    type="checkbox"
                    disabled={!cohortBenchmarkAvailable}
                    checked={cohortBenchmarkOn}
                    onChange={(e) => setShowCohortBenchmark(e.target.checked)}
                    className="accent-[var(--workspace-sage)]"
                  />
                </label>
                {!cohortBenchmarkAvailable && (
                  <p className={MUTED_11}>
                    No cohort data points yet — the cohort average needs at least one weight check
                    for {speciesProfile.name.toLowerCase()}s. Log a weight in Herd to see it.
                  </p>
                )}
              </div>

              <label
                className={`flex items-center justify-between gap-2 min-h-[44px]! ${
                  targetCurveAvailable ? 'cursor-pointer' : 'cursor-not-allowed'
                }`}
              >
                <span>
                  {speciesProfile.name} Target / Goal Curve ({chartModel.targetCurve.length}{' '}
                  {chartModel.targetCurve.length === 1 ? 'pt' : 'pts'}
                  {targetCurveAvailable ? '' : ', off'})
                </span>
                <input
                  type="checkbox"
                  checked={targetCurveOn}
                  disabled={!targetCurveAvailable}
                  onChange={(e) => setShowTargetCurve(e.target.checked)}
                  className="accent-[var(--workspace-sage)] disabled:opacity-40"
                />
              </label>
              {!targetCurveAvailable && (
                <p className={MUTED_11}>
                  No goal points yet, so no goal curve is drawn. Add a point with Edit Goal Curve,
                  and this turns on by itself.
                </p>
              )}

              {editingTargetCurve && (
                <div className="pt-2 border-t border-[var(--workspace-border)] space-y-2">
                  <p className={MUTED_11}>
                    Define your own goal weight checkpoints ({weightMeta.shortUnit}) by age in days
                    for {speciesProfile.name}.
                  </p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto overflow-x-hidden pr-0.5 scrollbar-themed">
                    {draftTargetPoints.map((row, idx) => {
                      const rowWeightMeta = getWeightInputMeta(row.weightUnit);
                      return (
                      <div key={row.id} className="space-y-1.5">
                        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,8fr)_44px] gap-1.5 items-center">
                          <input
                            type="number"
                            min={0}
                            max={2000}
                            placeholder="Days"
                            aria-label={`Goal checkpoint ${idx + 1} age in days`}
                            value={row.ageDaysInput}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftTargetPoints((prev) =>
                                prev.map((r) => (r.id === row.id ? { ...r, ageDaysInput: val } : r))
                              );
                            }}
                            className="min-h-[44px] px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs tabular-nums"
                          />
                          <input
                            type="text"
                            placeholder="Label"
                            aria-label={`Goal checkpoint ${idx + 1} label`}
                            value={row.label}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftTargetPoints((prev) =>
                                prev.map((r) => (r.id === row.id ? { ...r, label: val } : r))
                              );
                            }}
                            className="min-h-[44px] px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraftTargetPoints((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            aria-label={`Remove checkpoint ${idx + 1}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <WeightField
                          id={`${baseId}-goal-weight-${row.id}`}
                          value={row.weightInput}
                          unit={row.weightUnit}
                          placeholder={rowWeightMeta.placeholder}
                          ariaLabel={`Goal checkpoint ${idx + 1} weight in ${rowWeightMeta.shortUnit}`}
                          onValueChange={(val) =>
                            setDraftTargetPoints((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, weightInput: val } : r))
                            )
                          }
                          onUnitChange={(unit) =>
                            setDraftTargetPoints((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, weightUnit: unit } : r))
                            )
                          }
                        />
                      </div>
                      );
                    })}
                  </div>
                  {targetCurveSaveError && (
                    <p role="status" className="text-[11px] text-[var(--workspace-terracotta)]">
                      {targetCurveSaveError}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftTargetPoints((prev) => [
                          ...prev,
                          {
                            id: `tp-${nowEpochMs()}-${prev.length}`,
                            ageDaysInput: '',
                            weightInput: '',
                            weightUnit: unit,
                            label: '',
                          },
                        ])
                      }
                      className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      Add Age Point
                    </button>
                    <button
                      type="button"
                      disabled={targetSaveLock.isSubmitting}
                      onClick={() => void handleSaveTargetCurve()}
                      className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-55"
                    >
                      <Check className="w-3 h-3" aria-hidden="true" />
                      {targetSaveLock.isSubmitting ? 'Saving...' : 'Save Goal Curve'}
                    </button>
                  </div>
                </div>
              )}
            </div>
  );
}
