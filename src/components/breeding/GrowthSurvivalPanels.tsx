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
import { formatPairingLabel } from '../../domain/pairingLabel';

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

/**
 * `"84d · 1.20 kg"` for a weighed point, and `—` when the animal has no such point yet. Both forms
 * of the table (the six-column table and the phone card) read their text from here, so a missing
 * number can never appear in one place and be blank in the other.
 */
function ageWeightText(ageDays: number | null, grams: number | null, unit: WeightUnit): string {
  if (ageDays === null || grams === null) return '—';
  return `${ageDays}d · ${formatWeight(grams, unit)}`;
}

/** One measureGrowth of one animal, already formatted: the table cell and the card row share it. */
interface GrowthMeasure {
  label: string;
  value: string;
  tone: string;
  title?: string;
}

/**
 * The five measures of one animal, in column order. `label` is the table's header text and the
 * card's text label, so the two forms cannot drift apart, and the tone classes are the ones the
 * table has always used (a real gain is sage, a loss is terracotta, a dash is muted).
 */
function growthMeasures(s: GrowthSeries, unit: WeightUnit): GrowthMeasure[] {
  const adg = s.overallAdgGramsPerDay;
  const adgTone =
    adg === null || !Number.isFinite(adg)
      ? 'text-[var(--workspace-muted)]'
      : adg < 0
        ? 'font-semibold text-[var(--workspace-terracotta)]'
        : 'font-semibold text-[var(--workspace-sage)]';
  const targetTone =
    s.targetDeltaGrams === null
      ? 'text-[var(--workspace-muted)]'
      : s.targetDeltaGrams >= 0
        ? 'text-[var(--workspace-sage)]'
        : 'text-[var(--workspace-terracotta)]';
  const targetText =
    s.targetDeltaGrams !== null
      ? `${s.targetDeltaGrams >= 0 ? '+' : '-'}${formatWeight(Math.abs(s.targetDeltaGrams), unit)}${
          s.targetDeltaPct !== null
            ? ` (${s.targetDeltaPct >= 0 ? '+' : ''}${s.targetDeltaPct}%)`
            : ''
        }`
      : '—';
  return [
    { label: 'Start', value: ageWeightText(s.startAgeDays, s.startWeightGrams, unit), tone: '' },
    { label: 'Latest', value: ageWeightText(s.latestAgeDays, s.latestWeightGrams, unit), tone: '' },
    {
      label: 'Overall ADG',
      value: primaryRateOfGain(formatRateOfGain(adg, unit)),
      tone: adgTone,
      title: formatRateOfGain(adg, unit),
    },
    {
      label: 'Peak Segment',
      value: primaryRateOfGain(formatRateOfGain(s.peakAdgGramsPerDay, unit)),
      tone: '',
      title: formatRateOfGain(s.peakAdgGramsPerDay, unit),
    },
    { label: 'vs. Goal', value: targetText, tone: targetTone },
  ];
}

export type GrowthSort = 'chart' | 'name' | 'adg-desc' | 'goal-desc';

/**
 * One row order for both forms: the table and the phone cards map over this array, so a filter or a
 * sort can never show one animal on a phone and another on a desktop. `chart` keeps the order the
 * lab built; a missing measureGrowth sorts last instead of pretending to be zero.
 */
function orderedSeries(series: GrowthSeries[], query: string, sort: GrowthSort): GrowthSeries[] {
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? series.filter((s) =>
        [s.animal.name, s.animal.tattoo, s.animal.breed]
          .filter(Boolean)
          .some((field) => (field as string).toLowerCase().includes(needle))
      )
    : series;
  if (sort === 'chart') return filtered;
  const rows = [...filtered];
  if (sort === 'name') {
    rows.sort((a, b) => a.animal.name.localeCompare(b.animal.name));
    return rows;
  }
  const measureGrowth = (s: GrowthSeries) =>
    sort === 'adg-desc' ? s.overallAdgGramsPerDay : s.targetDeltaGrams;
  rows.sort((a, b) => {
    const left = measureGrowth(a);
    const right = measureGrowth(b);
    if (left === null) return right === null ? 0 : 1;
    if (right === null) return -1;
    return right - left;
  });
  return rows;
}

/** The side-by-side rate-of-gain table for the animals on the chart. */
export function GrowthAdgSummaryTable({
  plottedSeries,
  unit,
  query,
  sort,
  onQueryChange,
  onSortChange,
}: {
  plottedSeries: GrowthSeries[];
  unit: WeightUnit;
  query: string;
  sort: GrowthSort;
  onQueryChange: (next: string) => void;
  onSortChange: (next: GrowthSort) => void;
}) {
  const filterId = 'growth-adg-filter';
  const sortId = 'growth-adg-sort';
  const rows = orderedSeries(plottedSeries, query, sort);

  return (
    <div className="space-y-1.5">
      {/* One control row for both forms, so a phone filters and sorts the same numbers as a desk. */}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={filterId} className="sr-only">
          Filter animals by name, tattoo or breed
        </label>
        <input
          id={filterId}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Filter by name, tattoo or breed"
          className="min-w-0 flex-1 basis-40 min-h-[38px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2.5 text-xs"
        />
        <label htmlFor={sortId} className="sr-only">
          Sort animals
        </label>
        <select
          id={sortId}
          value={sort}
          onChange={(event) => onSortChange(event.target.value as GrowthSort)}
          className="min-h-[38px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 text-xs"
        >
          <option value="chart">Chart order</option>
          <option value="name">Name, A to Z</option>
          <option value="adg-desc">Overall ADG, high to low</option>
          <option value="goal-desc">vs. Goal, best first</option>
        </select>
        <span className="text-[11px] text-[var(--workspace-muted)]" role="status">
          {rows.length} of {plottedSeries.length}
        </span>
      </div>
      {rows.length === 0 && (
        <p className="text-xs text-[var(--workspace-muted)]">No animal matches this filter.</p>
      )}
      {/* The hint stays, but only where the table actually scrolls: below `sm` the cards answer it,
          and from `md` up the 38 rem table fits the pane again. */}
      <p className="hidden sm:block md:hidden text-[11px] text-[var(--workspace-muted)]">
        Swipe the table sideways to see every column.
      </p>
      {/* Phone form: one card per animal, so the five measures are on screen without a swipe. */}
      <ul
        aria-label="Comparative average daily gain per animal"
        className="sm:hidden print:hidden space-y-2"
      >
        {rows.map((s) => (
          <li
            key={s.animal.id}
            className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2.5 space-y-1.5"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="font-medium text-sm break-words min-w-0">{s.animal.name}</span>
              {s.animal.tattoo && (
                <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                  {s.animal.tattoo}
                </span>
              )}
            </div>
            {s.animal.breed && (
              <p className="text-[11px] text-[var(--workspace-muted)] break-words">
                {s.animal.breed}
              </p>
            )}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              {growthMeasures(s, unit).map((measureGrowth) => (
                <div key={measureGrowth.label} className="min-w-0">
                  <dt className="text-[10px] uppercase tracking-wide text-[var(--workspace-muted)]">
                    {measureGrowth.label}
                  </dt>
                  <dd
                    className={`font-mono tabular-nums break-words ${measureGrowth.tone}`}
                    title={measureGrowth.title}
                  >
                    {measureGrowth.value}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div
        role="region"
        tabIndex={0}
        aria-label="Comparative average daily gain summary table"
        className="hidden sm:block print:block overflow-x-auto overscroll-x-contain border border-[var(--workspace-border)] rounded-xl"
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
          {rows.map((s) => (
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
              {growthMeasures(s, unit).map((measureGrowth) => (
                <td
                  key={measureGrowth.label}
                  className={`px-3 py-2 text-right font-mono tabular-nums ${measureGrowth.tone}`}
                  title={measureGrowth.title}
                >
                  <span className="whitespace-nowrap">{measureGrowth.value}</span>
                </td>
              ))}
            </tr>
          ))}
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
                tabIndex={0}
                onClick={() => setExpandedParentKey(key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedParentKey(key);
                  }
                }}
                className={`cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--workspace-sage)] ${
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
                  {formatPairingLabel(litter.breeding.damName, litter.breeding.sireName)}{' '}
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
function SurvivalLitterMilestoneBadges({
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
