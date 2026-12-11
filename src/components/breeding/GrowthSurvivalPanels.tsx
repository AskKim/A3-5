/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two results tables of the growth lab — the side-by-side rate-of-gain summary, and the per-parent survival ranking with its litter drilldown — plus the litter milestone badges they show.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational panels of `src/components/GrowthAndSurvivalLab.tsx`. Each panel takes the props
 * under the names the lab used, so the JSX inside is the block cut out of the lab unchanged. Every
 * number still comes from `src/domain/growthAnalytics.ts`; the lab keeps its state, its empty-state
 * and length guards, and the handlers it passes down.
 */

import { Award } from 'lucide-react';
import {
  formatRateOfGain,
  LitterSurvivalMetrics,
  ParentSurvivalPerformanceSummary,
} from '../../domain/growthAnalytics';
import { formatReadableDate, formatWeight } from '../../domain/models';

type GrowthSeries = ReturnType<
  typeof import('../../domain/growthAnalytics').buildComparativeGrowthChartModel
>['series'][number] & { color: string };

type WeightUnit = ReturnType<typeof import('../../domain/models').resolveSpeciesWeightUnit>;

/**
 * The species' own unit from a rate-of-gain sentence: `"+0.98 oz/d (+27.8 g/d)"` gives
 * `"+0.98 oz/d"`. The converting figure stays in the cell's `title`, because a growth table reads
 * with one unit per column — extension and breed-association record sheets print average daily gain
 * as a single figure — and two units in one cell is what pushed this table past its card.
 */
function primaryRateOfGain(text: string): string {
  return text.split(' (')[0];
}

/** The side-by-side rate-of-gain table for the animals on the chart. */
export function GrowthAdgSummaryTable({
  plottedSeries,
  unit,
}: {
  plottedSeries: GrowthSeries[];
  unit: WeightUnit;
}) {
  return (
    <div className="space-y-1.5">
      <p className="sm:hidden text-[11px] text-[var(--workspace-muted)]">
        Swipe the table sideways to see every column.
      </p>
      <div
        role="region"
        tabIndex={0}
        aria-label="Comparative average daily gain summary table"
        className="overflow-x-auto overscroll-x-contain border border-[var(--workspace-border)] rounded-xl"
      >
      <table
        aria-label="Comparative average daily gain summary"
        className="w-full min-w-[38rem] text-xs"
      >
        <thead className="bg-[var(--workspace-canvas)] border-b border-[var(--workspace-border)] text-[var(--workspace-muted)]">
          <tr>
            <th scope="col" className="text-left font-semibold px-3 py-2">Animal</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Start</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Latest</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Overall ADG</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Peak Segment</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">vs. Goal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--workspace-border)]">
          {plottedSeries.map((s) => {
            const adg = s.overallAdgGramsPerDay;
            // The dash is "no number yet", not a gain: only a real positive value gets the sage colour.
            const adgTone =
              adg === null || !Number.isFinite(adg)
                ? 'text-[var(--workspace-muted)]'
                : adg < 0
                  ? 'font-semibold text-[var(--workspace-terracotta)]'
                  : 'font-semibold text-[var(--workspace-sage)]';
            return (
            <tr key={s.animal.id} className="hover:bg-[var(--workspace-subtle)]/35">
              <td className="px-3 py-2 min-w-[10rem]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="font-medium break-words">{s.animal.name}</span>
                  {s.animal.tattoo && (
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      {s.animal.tattoo}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {s.startAgeDays !== null && s.startWeightGrams !== null ? (
                  <>
                    {s.startAgeDays}d ·
                    <span className="whitespace-nowrap"> {formatWeight(s.startWeightGrams, unit)}</span>
                  </>
                ) : (
                  '—'
                )}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {s.latestAgeDays !== null && s.latestWeightGrams !== null ? (
                  <>
                    {s.latestAgeDays}d ·
                    <span className="whitespace-nowrap"> {formatWeight(s.latestWeightGrams, unit)}</span>
                  </>
                ) : (
                  '—'
                )}
              </td>
              <td
                className={`px-3 py-2 text-right font-mono tabular-nums ${adgTone}`}
                title={formatRateOfGain(adg, unit)}
              >
                {primaryRateOfGain(formatRateOfGain(adg, unit))}
              </td>
              <td
                className="px-3 py-2 text-right font-mono tabular-nums"
                title={formatRateOfGain(s.peakAdgGramsPerDay, unit)}
              >
                {primaryRateOfGain(formatRateOfGain(s.peakAdgGramsPerDay, unit))}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {s.targetDeltaGrams !== null ? (
                  <span
                    className={
                      s.targetDeltaGrams >= 0
                        ? 'text-[var(--workspace-sage)]'
                        : 'text-[var(--workspace-terracotta)]'
                    }
                  >
                    {s.targetDeltaGrams >= 0 ? '+' : '-'}
                    {formatWeight(Math.abs(s.targetDeltaGrams), unit)} (
                    {s.targetDeltaPct !== null
                      ? `${s.targetDeltaPct >= 0 ? '+' : ''}${s.targetDeltaPct}%`
                      : ''}
                    )
                  </span>
                ) : (
                  <span className="text-[var(--workspace-muted)]">—</span>
                )}
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}

/** The per-parent survival ranking table and the drilldown for the selected parent. */
export function SurvivalParentPerformancePanel({
  parentSummaries,
  activeParentSummary,
  setExpandedParentKey,
  roleLabel,
  unit,
  onOpenBreedingOutcome,
}: {
  parentSummaries: ParentSurvivalPerformanceSummary[];
  activeParentSummary: ParentSurvivalPerformanceSummary | null;
  setExpandedParentKey: (key: string) => void;
  roleLabel: string;
  unit: WeightUnit;
  onOpenBreedingOutcome?: (record: import('../../domain/models').BreedingRecord) => void;
}) {
  return (
  <div className="space-y-3">
    <div
      role="region"
      tabIndex={0}
      aria-label="Litter growth by parent table"
      className="overflow-x-auto border border-[var(--workspace-border)] rounded-xl"
    >
      <table aria-label="Litter growth by parent" className="w-full text-xs">
        <thead className="bg-[var(--workspace-canvas)] border-b border-[var(--workspace-border)] text-[var(--workspace-muted)]">
          <tr>
            <th scope="col" className="text-left font-semibold px-3 py-2">{roleLabel}</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Litters</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Live / Weaned</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Live Birth %</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Wean Survival %</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">3w Avg</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">6w Avg</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">8w Avg</th>
            <th scope="col" className="text-right font-semibold px-3 py-2">Litter ADG</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--workspace-border)]">
          {parentSummaries.map((p) => {
            const key = `${p.role}-${p.parentId || p.parentName}`;
            const isActive =
              activeParentSummary &&
              `${activeParentSummary.role}-${
                activeParentSummary.parentId || activeParentSummary.parentName
              }` === key;
            return (
              <tr
                key={key}
                onClick={() => setExpandedParentKey(key)}
                className={`cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[var(--workspace-sage-tint)]/60'
                    : 'hover:bg-[var(--workspace-subtle)]/35'
                }`}
              >
                <td className="px-3 py-2 font-medium">
                  <button
                    type="button"
                    aria-pressed={Boolean(isActive)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedParentKey(key);
                    }}
                    className="text-left font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--workspace-sage)] rounded"
                  >
                    {p.parentName}
                  </button>
                  {p.parentTattoo && (
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)] ml-1.5">
                      ({p.parentTattoo})
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {p.littersBornCount}
                  {p.missedCount > 0 ? ` (${p.missedCount} miss)` : ''}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {p.totalLiveBorn} / {p.totalWeaned}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {p.liveBirthRatePct !== null ? `${p.liveBirthRatePct.toFixed(1)}%` : '—'}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-[var(--workspace-sage)]">
                  {p.weaningSurvivalRatePct !== null
                    ? `${p.weaningSurvivalRatePct.toFixed(1)}%`
                    : '—'}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                  {p.avg3WeekGrams !== null ? formatWeight(p.avg3WeekGrams, unit) : '—'}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                  {p.avg6WeekGrams !== null ? formatWeight(p.avg6WeekGrams, unit) : '—'}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                  {p.avg8WeekGrams !== null ? formatWeight(p.avg8WeekGrams, unit) : '—'}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatRateOfGain(p.meanLitterAdgGramsPerDay, unit)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    {/* Individual Litters Drilldown for Selected Dam/Sire */}
    {activeParentSummary && activeParentSummary.litters.length > 0 && (
      <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>
              {activeParentSummary.parentName} — Litter Milestones &amp; Survival Breakdown
            </span>
          </div>
          <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
            Conception:{' '}
            {activeParentSummary.conceptionRatePct !== null
              ? `${activeParentSummary.conceptionRatePct}%`
              : '—'}{' '}
            · Avg Live/Litter:{' '}
            {activeParentSummary.avgLivePerLitter !== null
              ? activeParentSummary.avgLivePerLitter.toFixed(1)
              : '—'}
          </span>
        </div>

        <div className="divide-y divide-[var(--workspace-border)]">
          {activeParentSummary.litters.map((litter) => (
            <div
              key={litter.breeding.id}
              className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="font-medium">
                  {litter.breeding.damName} × {litter.breeding.sireName}{' '}
                  <span className="text-[var(--workspace-muted)] font-normal">
                    · {formatReadableDate(litter.birthDateIso)}
                    {litter.season ? ` (${litter.season.seasonKey})` : ''}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
                  {litter.liveCount} live / {litter.stillbornCount} stillborn /{' '}
                  {litter.weanedCount} weaned
                  {litter.weaningSurvivalRatePct !== null
                    ? ` (${litter.weaningSurvivalRatePct}% wean survival)`
                    : ''}
                  {' · '}
                  <SurvivalLitterMilestoneBadges litter={litter} unit={unit} />
                </div>
              </div>
              {onOpenBreedingOutcome && (
                <button
                  type="button"
                  onClick={() => onOpenBreedingOutcome(litter.breeding)}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap self-start sm:self-center"
                >
                  Log / Edit Litter Weights
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
  );
}

/** The 3/6/8-week weight milestones of one litter, or a muted note when it has none. */
export function SurvivalLitterMilestoneBadges({
  litter,
  unit,
}: {
  litter: LitterSurvivalMetrics;
  unit: WeightUnit;
}) {
  if (litter.milestones.length === 0) {
    return <span className="text-[var(--workspace-muted)]">No weigh milestones</span>;
  }
  return litter.milestones.map((m, idx) => (
    <span key={m.id} className="font-mono tabular-nums">
      {idx > 0 ? ' · ' : ''}
      {m.ageDays}d avg {formatWeight(m.avgWeightGrams, unit)}
      {m.source === 'offspring_logs' ? ' (logs)' : ''}
    </span>
  ));
}
