/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Records wool and fiber harvests and scores them on the IAGARB scale, loaded only when the panel is opened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazy-loaded Wool / Fiber Harvests & IAGARB 100-Point Judging Scorecard Panel.
 *
 * Strictly isolated from initial Herd Registry / Species Hub bundles and mounted ONLY
 * when `isWoolModuleEnabledForSpecies(speciesProfile)` is true.
 */

import { Loader2, Plus, Scissors, Trash2 } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  formatReadableDate,
  type IagarbScorecard,
  safeNonNegNumber,
  type SpeciesProfile,
  todayDateIso,
  WOOL_HARVEST_METHODS,
  type WoolHarvest,
  type WoolHarvestMethod,
  type WeightUnit,
} from '../domain/models';
import { getWeightInputMeta, parseWeightInputToGrams } from '../domain/models/weightInput';
import { computeShearDueBadge } from '../domain/woolLeaderboard';
import {
  compute90DayEquivalentGrams,
  computeDaysBetweenDateIso,
  computeIagarbScoreTotal,
  evaluateIagarbEligibility,
  IAGARB_JUDGING_POSITIONS,
  summarizeAnimalWoolHarvests,
} from '@askkim/wool/woolFiber';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { WeightField } from './WeightUnitSelect';

import type { WoolHarvestPanelProps } from './WoolHarvestPanelPluginProps';

export type { WoolHarvestPanelProps } from './WoolHarvestPanelPluginProps';

function makeEmptyIagarbScorecard(): IagarbScorecard {
  return {
    weightPts: 0,
    bodyTypePts: 0,
    densityLengthPts: 0,
    uniformityPts: 0,
    texturePts: 0,
    furnishingsPts: 0,
    conditionPts: 0,
    totalPts: 0,
    evaluatorName: '',
    evaluationDateIso: '',
  };
}

export function WoolHarvestPanel({
  speciesProfile,
  animalId,
  animalWoolHarvests,
  onSaveWoolHarvest,
  onDeleteWoolHarvest,
}: WoolHarvestPanelProps) {
  const woolSummary = useMemo(
    () => summarizeAnimalWoolHarvests(animalWoolHarvests, animalId),
    [animalWoolHarvests, animalId]
  );

  const shearDueBadge = useMemo(() => {
    const latest = animalWoolHarvests && animalWoolHarvests.length > 0 ? animalWoolHarvests[0] : null;
    return computeShearDueBadge(
      latest ? latest.harvestDateIso : null,
      latest ? latest.shearingIntervalDays ?? null : null,
      undefined,
      14,
      90
    );
  }, [animalWoolHarvests]);

  const [showWoolForm, setShowWoolForm] = useState(false);
  const [woolDateIso, setWoolDateIso] = useState<string | null>(null);
  const [woolIntervalDays, setWoolIntervalDays] = useState('90');
  const [woolPrimeGrams, setWoolPrimeGrams] = useState('');
  const [woolPrimeUnit, setWoolPrimeUnit] = useState<WeightUnit>('grams');
  const [woolGradeGrams, setWoolGradeGrams] = useState('');
  const [woolGradeUnit, setWoolGradeUnit] = useState<WeightUnit>('grams');
  const [woolMethod, setWoolMethod] = useState<WoolHarvestMethod>('Shear');
  const [woolStapleMm, setWoolStapleMm] = useState('');
  const [woolWitnessedBy, setWoolWitnessedBy] = useState('');
  const [woolNotes, setWoolNotes] = useState('');
  const [showIagarbScorecard, setShowIagarbScorecard] = useState(false);
  const [woolIagarbScore, setWoolIagarbScore] = useState<IagarbScorecard>(
    makeEmptyIagarbScorecard
  );
  const woolSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  const resetWoolFields = () => {
    setWoolDateIso(null);
    setWoolIntervalDays('90');
    setWoolPrimeGrams('');
    setWoolPrimeUnit('grams');
    setWoolGradeGrams('');
    setWoolGradeUnit('grams');
    setWoolMethod('Shear');
    setWoolStapleMm('');
    setWoolWitnessedBy('');
    setWoolNotes('');
    setShowIagarbScorecard(false);
    setWoolIagarbScore(makeEmptyIagarbScorecard());
  };

  useEffect(() => {
    setShowWoolForm(false);
    resetWoolFields();
  }, [speciesProfile.id, animalId]);

  const submitWoolHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveWoolHarvest) return;
    await woolSubmitLock.runLocked(async () => {
      const prime = Math.min(100_000, parseWeightInputToGrams(woolPrimeGrams, woolPrimeUnit));
      const grade = Math.min(100_000, parseWeightInputToGrams(woolGradeGrams, woolGradeUnit));
      const interval = safeNonNegNumber(woolIntervalDays, true, 1825);
      const staple = safeNonNegNumber(woolStapleMm, false, 1000);
      const hasIagarbFields = Object.values(woolIagarbScore).some(
        (v) => typeof v === 'number' && Number.isFinite(v) && v > 0
      );
      await onSaveWoolHarvest({
        species: speciesProfile.name,
        animalId,
        harvestDateIso: woolDateIso || todayDateIso(),
        shearingIntervalDays: interval > 0 ? interval : undefined,
        primeWeightGrams: prime,
        gradeWeightGrams: grade,
        harvestMethod: woolMethod,
        stapleLengthMm: staple > 0 ? staple : undefined,
        iagarbScore:
          showIagarbScorecard && hasIagarbFields
            ? {
                ...woolIagarbScore,
                totalPts: computeIagarbScoreTotal(woolIagarbScore),
                evaluatorName: woolWitnessedBy.trim(),
                evaluationDateIso: woolDateIso || todayDateIso(),
              }
            : undefined,
        witnessedBy: woolWitnessedBy.trim(),
        notes: woolNotes.trim(),
      });
      resetWoolFields();
      setShowWoolForm(false);
    });
  };

  const woolPrimeMeta = getWeightInputMeta(woolPrimeUnit);
  const woolGradeMeta = getWeightInputMeta(woolGradeUnit);

  return (
    <div className="border-t border-[var(--workspace-border)] pt-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
            <Scissors className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Wool / Fiber Harvests &amp; IAGARB Scoring</span>
          </h3>
          <p className="text-xs text-[var(--workspace-muted)]">
            Track prime &amp; grade fleece weights (g), 90-day shearing yield vs. 325g benchmark, and IAGARB 7-position scores.
          </p>
        </div>
        {onSaveWoolHarvest && (
          <button
            type="button"
            aria-expanded={showWoolForm}
            onClick={() => setShowWoolForm((v) => !v)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Log Wool Harvest
          </button>
        )}
      </div>

      {woolSummary.harvestCount > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs">
          <div>
            <div className="text-[11px] text-[var(--workspace-muted)]">Lifetime Total</div>
            <div className="font-mono font-semibold tabular-nums mt-0.5">
              {woolSummary.totalGrams} g ({woolSummary.harvestCount} clip{woolSummary.harvestCount === 1 ? '' : 's'})
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--workspace-muted)]">Prime vs Grade</div>
            <div className="font-mono font-semibold tabular-nums mt-0.5">
              {woolSummary.primeGrams}g Prime / {woolSummary.gradeGrams}g Grade
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--workspace-muted)]">Latest 90-Day Rate</div>
            <div className="font-mono font-semibold tabular-nums mt-0.5">
              {woolSummary.latest90DayRateGrams !== null
                ? `${woolSummary.latest90DayRateGrams} g/90d`
                : '—'}
              {woolSummary.eligibility.meets90DayYieldThreshold && (
                <span className="ml-1.5 text-[11px] font-medium text-[var(--workspace-sage)]">
                  · ≥325g Pass
                </span>
              )}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--workspace-muted)]">Best IAGARB Score</div>
            <div className="font-mono font-semibold tabular-nums mt-0.5">
              {woolSummary.highestIagarbScore !== null
                ? `${woolSummary.highestIagarbScore.totalPts}/100`
                : '—'}
              {woolSummary.eligibility.meetsPointsThreshold && (
                <span className="ml-1.5 text-[11px] font-medium text-[var(--workspace-sage)]">
                  · Reg Eligible
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {woolSummary.harvestCount > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs min-h-[44px]"
        >
          <label htmlFor="wool-shear-due-status" className="text-[11px] text-[var(--workspace-muted)]">
            Shear due status
          </label>
          <span id="wool-shear-due-status" className="font-medium">
            {shearDueBadge.label}
            {shearDueBadge.dueDateIso ? ` (due ${shearDueBadge.dueDateIso})` : ''}
          </span>
        </div>
      )}

      {showWoolForm && onSaveWoolHarvest && (
        <form
          onSubmit={submitWoolHarvest}
          className="p-1 sm:p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--workspace-muted)]">Harvest Date</span>
              <input
                type="date"
                required
                value={woolDateIso ?? todayDateIso()}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  setWoolDateIso(nextDate);
                  const lastDate = animalWoolHarvests[0]?.harvestDateIso;
                  if (lastDate && nextDate) {
                    const diff = computeDaysBetweenDateIso(lastDate, nextDate);
                    if (diff !== null && diff > 0) setWoolIntervalDays(String(diff));
                  }
                }}
                className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--workspace-muted)]">Interval (Days)</span>
              <input
                type="number"
                min="0"
                max="1825"
                placeholder="90"
                value={woolIntervalDays}
                onChange={(e) => setWoolIntervalDays(e.target.value)}
                className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
              />
            </label>
            <div className="space-y-1">
              <span className="text-[11px] text-[var(--workspace-muted)]">Prime Weight</span>
              <WeightField
                id="wool-prime-weight"
                value={woolPrimeGrams}
                unit={woolPrimeUnit}
                placeholder={woolPrimeMeta.placeholder}
                ariaLabel={`Prime Weight (${woolPrimeMeta.shortUnit})`}
                onValueChange={setWoolPrimeGrams}
                onUnitChange={setWoolPrimeUnit}
              />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] text-[var(--workspace-muted)]">Grade / Seconds</span>
              <WeightField
                id="wool-grade-weight"
                value={woolGradeGrams}
                unit={woolGradeUnit}
                placeholder={woolGradeMeta.placeholder}
                ariaLabel={`Grade / Seconds (${woolGradeMeta.shortUnit})`}
                onValueChange={setWoolGradeGrams}
                onUnitChange={setWoolGradeUnit}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--workspace-muted)]">Method</span>
              <select
                value={woolMethod}
                onChange={(e) => setWoolMethod(e.target.value as WoolHarvestMethod)}
                className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
              >
                {WOOL_HARVEST_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--workspace-muted)]">Staple Length (mm)</span>
              <input
                type="number"
                min="0"
                step="0.5"
                placeholder="e.g. 75"
                value={woolStapleMm}
                onChange={(e) => setWoolStapleMm(e.target.value)}
                className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--workspace-muted)]">Witnessed By / Judge</span>
              <input
                type="text"
                placeholder="Registrar / judge name (optional)"
                value={woolWitnessedBy}
                onChange={(e) => setWoolWitnessedBy(e.target.value)}
                className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
              />
            </label>
          </div>

          {(() => {
            const p = parseWeightInputToGrams(woolPrimeGrams, woolPrimeUnit);
            const g = parseWeightInputToGrams(woolGradeGrams, woolGradeUnit);
            const d = Number(woolIntervalDays) || 0;
            const eq90 = compute90DayEquivalentGrams(p + g, d);
            const totalPts = computeIagarbScoreTotal(woolIagarbScore);
            const elig = evaluateIagarbEligibility(
              showIagarbScorecard ? totalPts : 0,
              eq90
            );
            return (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]">
                <span className="font-mono text-[11px] tabular-nums">
                  Total Clip: <strong>{Math.round(p + g)} g</strong>
                  {eq90 !== null ? ` · 90-Day Est: ${eq90} g` : ''}
                </span>
                <span className="text-[11px] font-medium text-[var(--workspace-sage)]">
                  {elig.statusLabel}
                </span>
              </div>
            );
          })()}

          <div>
            <button
              type="button"
              onClick={() => setShowIagarbScorecard((v) => !v)}
              className="text-xs font-medium text-[var(--workspace-sage)] hover:underline"
            >
              {showIagarbScorecard
                ? '− Hide IAGARB 7-Position Judging Scorecard'
                : '+ Add IAGARB 7-Position Judging Scorecard (100-Pt Scale)'}
            </button>
          </div>

          {showIagarbScorecard && (
            <div className="p-3 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">IAGARB 7-Position Scorecard</span>
                <span className="font-mono font-semibold tabular-nums">
                  Total: {computeIagarbScoreTotal(woolIagarbScore)} / 100 (Min 80 for Reg)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {IAGARB_JUDGING_POSITIONS.map((pos) => (
                  <label key={pos.key} className="space-y-0.5">
                    <span
                      className="text-[11px] text-[var(--workspace-muted)] block truncate"
                      title={pos.guidance}
                    >
                      {pos.label} (/{pos.maxPoints})
                    </span>
                    <input
                      type="number"
                      min="0"
                      max={pos.maxPoints}
                      step="0.5"
                      value={woolIagarbScore[pos.key] || ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const val =
                          raw === ''
                            ? 0
                            : Math.min(pos.maxPoints, Math.max(0, Number(raw) || 0));
                        setWoolIagarbScore((prev) => ({
                          ...prev,
                          [pos.key]: val,
                        }));
                      }}
                      className="w-full min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          <input
            type="text"
            aria-label="Wool harvest notes"
            placeholder="Optional fleece quality notes (crimps, web density, matting)..."
            value={woolNotes}
            onChange={(e) => setWoolNotes(e.target.value)}
            className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowWoolForm(false)}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={woolSubmitLock.isSubmitting}
              aria-busy={woolSubmitLock.isSubmitting}
              className="min-h-[36px] px-4 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold disabled:opacity-55 inline-flex items-center gap-1.5"
            >
              {woolSubmitLock.isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save Harvest
            </button>
          </div>
        </form>
      )}

      {animalWoolHarvests.length === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">
          No wool harvests recorded for this animal yet.
        </p>
      ) : (
        <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-surface)]">
          {animalWoolHarvests.map((wh) => {
            const total = wh.primeWeightGrams + wh.gradeWeightGrams;
            const eq90 = compute90DayEquivalentGrams(total, wh.shearingIntervalDays);
            const pts = wh.iagarbScore ? computeIagarbScoreTotal(wh.iagarbScore) : null;
            return (
              <div
                key={wh.id}
                className="px-3 py-2.5 flex items-start justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <span className="font-mono">{formatReadableDate(wh.harvestDateIso)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{wh.harvestMethod}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {total} g total ({wh.primeWeightGrams}g Prime / {wh.gradeWeightGrams}g Grade)
                    </span>
                    {eq90 !== null && (
                      <span className="font-mono text-[11px] text-[var(--workspace-muted)] tabular-nums">
                        · {eq90} g/90d
                      </span>
                    )}
                    {pts !== null && (
                      <span
                        className={`font-mono text-[11px] font-semibold tabular-nums ${
                          pts >= 80 ? 'text-[var(--workspace-sage)]' : 'text-[var(--workspace-muted)]'
                        }`}
                      >
                        · IAGARB {pts}/100
                      </span>
                    )}
                  </div>
                  {(wh.stapleLengthMm || wh.witnessedBy || wh.notes) && (
                    <div className="text-[11px] text-[var(--workspace-muted)]">
                      {wh.stapleLengthMm ? `Staple ${wh.stapleLengthMm} mm` : ''}
                      {wh.stapleLengthMm && wh.witnessedBy ? ' · ' : ''}
                      {wh.witnessedBy ? `Witnessed by ${wh.witnessedBy}` : ''}
                      {(wh.stapleLengthMm || wh.witnessedBy) && wh.notes ? ' · ' : ''}
                      {wh.notes}
                    </div>
                  )}
                </div>
                {onDeleteWoolHarvest && (
                  <button
                    type="button"
                    onClick={() => onDeleteWoolHarvest(wh.id)}
                    aria-label="Delete wool harvest"
                    className="min-h-[36px] min-w-[36px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default WoolHarvestPanel;
