/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter survival and parent performance tab: parent role switch, season filter, KPI strip, seasonal curve and the per-parent ranking drilldown.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Tab component of `GrowthAndSurvivalLab`. The lab keeps the tab switch and the survival state; this component holds the JSX cut out of the lab unchanged.
 */

import { RotateCcw, X } from 'lucide-react';
import { useMemo, type Dispatch, type ReactElement, type SetStateAction } from 'react';
import {
  evaluateLitterSurvivalAndMilestones,
  ParentSurvivalPerformanceSummary,
} from '@askkim/pedigree-growth/growthAnalytics';
import {
  chartXAt,
  formatWeight,
  getSpeciesParentLabels,
  type Animal,
  type BreedingRecord,
  type CareLog,
  type SpeciesProfile,
  type WeightUnit,
} from '../../domain/models';
import { P_GROWTH_SAGE, P_GROWTH_TERRA } from '../../domain/themePalette';
import { SurvivalParentPerformancePanel } from './GrowthSurvivalPanels';
import { nearestChartHit, useSpreadChartHits } from './growthChartHits';

const PANEL_CARD = 'p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]';
const MUTED_11 = 'text-[11px] text-[var(--workspace-muted)]';
const SURFACE_ROW = 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border border-[var(--workspace-border)]';
const BIG_SAGE_NUMBER = 'font-mono tabular-nums text-xl font-semibold mt-0.5 text-[var(--workspace-sage)]';
const MUTED_HOVER_INK = 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]';

export type SurvivalRole = 'dam' | 'sire';

export interface InspectedSeasonPoint {
  seasonKey: string;
  littersBornCount: number;
  missedCount: number;
  liveBirthRatePct: number | null;
  weaningSurvivalRatePct: number | null;
  avg3WeekGrams: number | null;
  avg6WeekGrams: number | null;
  avg8WeekGrams: number | null;
}


interface GrowthSurvivalTabProps {
  baseId: string;
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  breedings: BreedingRecord[];
  careLogs: CareLog[];
  unit: WeightUnit;
  onOpenBreedingOutcome?: (record: BreedingRecord) => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
  survivalRole: SurvivalRole;
  setSurvivalRole: Dispatch<SetStateAction<SurvivalRole>>;
  seasonFilter: string;
  setSeasonFilter: Dispatch<SetStateAction<string>>;
  expandedParentKey: string | null;
  setExpandedParentKey: Dispatch<SetStateAction<string | null>>;
  inspectedSeason: InspectedSeasonPoint | null;
  setInspectedSeason: Dispatch<SetStateAction<InspectedSeasonPoint | null>>;
}

export function GrowthSurvivalTab(props: GrowthSurvivalTabProps): ReactElement {
  const {
    baseId,
    speciesProfile,
    animals,
    breedings,
    careLogs,
    unit,
    onOpenBreedingOutcome,
    onGoToHerd,
    onOpenHerd,
    survivalRole,
    setSurvivalRole,
    seasonFilter,
    setSeasonFilter,
    expandedParentKey,
    setExpandedParentKey,
    inspectedSeason,
    setInspectedSeason,
  } = props;

  // Full survival evaluation (unfiltered first so seasonal dropdown has all seasons)
  const fullSurvivalEval = useMemo(
    () =>
      evaluateLitterSurvivalAndMilestones({
        speciesProfile,
        breedings,
        animals,
        careLogs,
      }),
    [speciesProfile, breedings, animals, careLogs]
  );

  const survivalEval = useMemo(() => {
    if (seasonFilter === 'all') return fullSurvivalEval;
    return evaluateLitterSurvivalAndMilestones({
      speciesProfile,
      breedings,
      animals,
      careLogs,
      seasonFilter,
    });
  }, [fullSurvivalEval, speciesProfile, breedings, animals, careLogs, seasonFilter]);

  const parentSummaries: ParentSurvivalPerformanceSummary[] =
    survivalRole === 'dam' ? survivalEval.damSummaries : survivalEval.sireSummaries;
  const roleLabel =
    survivalRole === 'dam' ? speciesProfile.femaleLabel : speciesProfile.maleLabel;

  const activeParentSummary = useMemo(() => {
    if (!expandedParentKey) return parentSummaries[0] ?? null;
    return (
      parentSummaries.find((p) => `${p.role}-${p.parentId || p.parentName}` === expandedParentKey) ??
      parentSummaries[0] ??
      null
    );
  }, [parentSummaries, expandedParentKey]);

  const seasonChartGeom = useMemo(() => {
    const seasons = survivalEval.seasonalSummaries;
    const width = 760;
    const height = 240;
    const padL = 48;
    const padR = 48;
    const padT = 20;
    const padB = 42;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const count = Math.max(1, seasons.length);
    const yPct = (pct: number) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;
    return {
      seasons,
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      xAt: (idx: number) => chartXAt(count, idx, padL, plotW),
      yPct,
    };
  }, [survivalEval.seasonalSummaries]);

  const seasonHitPoints = useMemo(
    () =>
      seasonChartGeom.seasons.flatMap((s, idx) => {
        const x = seasonChartGeom.xAt(idx);
        const info: InspectedSeasonPoint = {
          seasonKey: s.seasonKey,
          littersBornCount: s.littersBornCount,
          missedCount: s.missedCount,
          liveBirthRatePct: s.liveBirthRatePct,
          weaningSurvivalRatePct: s.weaningSurvivalRatePct,
          avg3WeekGrams: s.avg3WeekGrams,
          avg6WeekGrams: s.avg6WeekGrams,
          avg8WeekGrams: s.avg8WeekGrams,
        };
        const hits: Array<{
          key: string;
          label: string;
          leftPct: number;
          topPct: number;
          info: InspectedSeasonPoint;
        }> = [];
        if (s.liveBirthRatePct !== null) {
          hits.push({
            key: `${s.seasonKey}-live`,
            label: `${s.seasonKey} live birth rate ${s.liveBirthRatePct}%`,
            leftPct: (x / seasonChartGeom.width) * 100,
            topPct: (seasonChartGeom.yPct(s.liveBirthRatePct) / seasonChartGeom.height) * 100,
            info,
          });
        }
        if (s.weaningSurvivalRatePct !== null) {
          hits.push({
            key: `${s.seasonKey}-weaning`,
            label: `${s.seasonKey} weaning survival rate ${s.weaningSurvivalRatePct}%`,
            leftPct: (x / seasonChartGeom.width) * 100,
            topPct:
              (seasonChartGeom.yPct(s.weaningSurvivalRatePct) / seasonChartGeom.height) * 100,
            info,
          });
        }
        return hits;
      }),
    [seasonChartGeom]
  );

  const { wrapperRef: seasonChartRef, positionedHits: seasonHitTargets } =
    useSpreadChartHits(seasonHitPoints, true);
  const openHerd = onGoToHerd ?? onOpenHerd;
  return (
        <div className="space-y-5">
          {/* Controls + KPI Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <button
                type="button"
                onClick={() => {
                  setSurvivalRole('dam');
                  setExpandedParentKey(null);
                }}
                // Same chip rule on the survival tab: the chosen parent role is announced.
                aria-pressed={survivalRole === 'dam'}
                className={`min-h-[44px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                  survivalRole === 'dam'
                    ? SURFACE_ROW
                    : MUTED_HOVER_INK
                }`}
              >
                Maternal ({speciesProfile.femaleLabel}) Performance
              </button>
              <button
                type="button"
                onClick={() => {
                  setSurvivalRole('sire');
                  setExpandedParentKey(null);
                }}
                aria-pressed={survivalRole === 'sire'}
                className={`min-h-[44px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                  survivalRole === 'sire'
                    ? SURFACE_ROW
                    : MUTED_HOVER_INK
                }`}
              >
                {getSpeciesParentLabels(speciesProfile).sire} Performance
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor={`${baseId}-season-filter`}
                className="text-xs font-medium text-[var(--workspace-muted)]"
              >
                Season:
              </label>
              <select
                id={`${baseId}-season-filter`}
                value={seasonFilter}
                onChange={(e) => setSeasonFilter(e.target.value)}
                className="min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              >
                <option value="all">
                  All Seasons ({fullSurvivalEval.seasonalSummaries.length})
                </option>
                {fullSurvivalEval.seasonalSummaries.map((s) => (
                  <option key={s.seasonKey} value={s.seasonKey}>
                    {s.seasonKey} ({s.littersBornCount} litter
                    {s.littersBornCount === 1 ? '' : 's'})
                  </option>
                ))}
              </select>
              {seasonFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSeasonFilter('all')}
                  aria-label="Reset season filter"
                  className="min-h-[44px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] text-xs hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  All
                </button>
              )}
            </div>
          </div>

          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={PANEL_CARD}>
              <div className={MUTED_11}>
                Litters / Missed Pairings
              </div>
              <div className="font-mono tabular-nums text-xl font-semibold mt-0.5">
                {survivalEval.overallSummary.littersBornCount}{' '}
                <span className="text-xs font-normal text-[var(--workspace-muted)]">
                  / {survivalEval.overallSummary.missedCount} missed
                </span>
              </div>
            </div>
            <div className={PANEL_CARD}>
              <div className={MUTED_11}>Live Birth Survival</div>
              <div className={BIG_SAGE_NUMBER}>
                {survivalEval.overallSummary.liveBirthRatePct !== null
                  ? `${survivalEval.overallSummary.liveBirthRatePct.toFixed(1)}%`
                  : '—'}
              </div>
            </div>
            <div className={PANEL_CARD}>
              <div className={MUTED_11}>Weaning Survival</div>
              <div className={BIG_SAGE_NUMBER}>
                {survivalEval.overallSummary.weaningSurvivalRatePct !== null
                  ? `${survivalEval.overallSummary.weaningSurvivalRatePct.toFixed(1)}%`
                  : '—'}
              </div>
            </div>
            <div className={PANEL_CARD}>
              <div className={MUTED_11}>Mean 3w · 6w · 8w Avg</div>
              <div className="font-mono tabular-nums text-xs font-semibold mt-1.5 space-x-1.5">
                <span>
                  {survivalEval.overallSummary.avg3WeekGrams !== null
                    ? formatWeight(survivalEval.overallSummary.avg3WeekGrams, unit)
                    : '—'}
                </span>
                <span className="text-[var(--workspace-muted)]">·</span>
                <span>
                  {survivalEval.overallSummary.avg6WeekGrams !== null
                    ? formatWeight(survivalEval.overallSummary.avg6WeekGrams, unit)
                    : '—'}
                </span>
                <span className="text-[var(--workspace-muted)]">·</span>
                <span>
                  {survivalEval.overallSummary.avg8WeekGrams !== null
                    ? formatWeight(survivalEval.overallSummary.avg8WeekGrams, unit)
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Seasonal Survival Curve SVG */}
          <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold">
                Seasonal Survival Rate Curve (Live Birth % vs. Weaning Survival %)
              </h3>
              <div className="flex items-center gap-4 text-[11px] text-[var(--workspace-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-0.5" style={{ backgroundColor: P_GROWTH_SAGE }} />
                  Live Birth %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-0.5" style={{ backgroundColor: P_GROWTH_TERRA }} />
                  Weaning Survival %
                </span>
              </div>
            </div>

            {seasonChartGeom.seasons.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--workspace-muted)]">
                Log litter birth/weaning outcomes in the Breeding Record to chart seasonal survival
                trends.
              </div>
            ) : (
              <div ref={seasonChartRef} className="relative">
              <svg
                viewBox={`0 0 ${seasonChartGeom.width} ${seasonChartGeom.height}`}
                role="img"
                aria-label={`${speciesProfile.name} seasonal litter survival curves`}
                className="w-full h-auto overflow-visible select-none"
              >
                {[0, 25, 50, 75, 100].map((pct) => {
                  const y = seasonChartGeom.yPct(pct);
                  return (
                    <g key={`pct-${pct}`}>
                      <line
                        x1={seasonChartGeom.padL}
                        y1={y}
                        x2={seasonChartGeom.width - seasonChartGeom.padR}
                        y2={y}
                        stroke="var(--workspace-border)"
                        strokeWidth="1"
                        opacity="0.7"
                      />
                      <text
                        x={seasonChartGeom.padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="10"
                        fontFamily="monospace"
                        fill="var(--workspace-muted)"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {/* Live Birth % Line */}
                {seasonChartGeom.seasons.filter((s) => s.liveBirthRatePct !== null).length >= 2 && (
                  <polyline
                    fill="none"
                    stroke={P_GROWTH_SAGE}
                    strokeWidth="2.5"
                    points={seasonChartGeom.seasons
                      .map((s, idx) =>
                        s.liveBirthRatePct !== null
                          ? `${seasonChartGeom.xAt(idx).toFixed(1)},${seasonChartGeom
                              .yPct(s.liveBirthRatePct)
                              .toFixed(1)}`
                          : null
                      )
                      .filter(Boolean)
                      .join(' ')}
                  />
                )}

                {/* Weaning Survival % Line */}
                {seasonChartGeom.seasons.filter((s) => s.weaningSurvivalRatePct !== null).length >=
                  2 && (
                  <polyline
                    fill="none"
                    stroke={P_GROWTH_TERRA}
                    strokeWidth="2.5"
                    points={seasonChartGeom.seasons
                      .map((s, idx) =>
                        s.weaningSurvivalRatePct !== null
                          ? `${seasonChartGeom.xAt(idx).toFixed(1)},${seasonChartGeom
                              .yPct(s.weaningSurvivalRatePct)
                              .toFixed(1)}`
                          : null
                      )
                      .filter(Boolean)
                      .join(' ')}
                  />
                )}

                {seasonChartGeom.seasons.map((s, idx) => {
                  const x = seasonChartGeom.xAt(idx);
                  return (
                    <g key={s.seasonKey}>
                      <text
                        x={x}
                        y={seasonChartGeom.height - 12}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="monospace"
                        fill="var(--workspace-muted)"
                      >
                        {s.seasonKey}
                      </text>
                      {s.liveBirthRatePct !== null && (
                        <circle
                          cx={x}
                          cy={seasonChartGeom.yPct(s.liveBirthRatePct)}
                          r="4.5"
                          fill={P_GROWTH_SAGE}
                          stroke="var(--workspace-surface)"
                          strokeWidth="1.5"
                          aria-hidden="true"
                          className="pointer-events-none"
                        />
                      )}
                      {s.weaningSurvivalRatePct !== null && (
                        <circle
                          cx={x}
                          cy={seasonChartGeom.yPct(s.weaningSurvivalRatePct)}
                          r="4.5"
                          fill={P_GROWTH_TERRA}
                          stroke="var(--workspace-surface)"
                          strokeWidth="1.5"
                          aria-hidden="true"
                          className="pointer-events-none"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
              {seasonHitTargets.map((hit) => (
                <button
                  key={`hit-${hit.key}`}
                  type="button"
                  aria-label={hit.label}
                  style={{ left: `${hit.leftPct}%`, top: `${hit.topPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full border-0 bg-transparent p-0"
                  onMouseEnter={(e) => {
                    const wrapper = e.currentTarget.parentElement;
                    const nearest = wrapper
                      ? nearestChartHit(
                          e.clientX,
                          e.clientY,
                          wrapper.getBoundingClientRect(),
                          seasonHitTargets
                        )
                      : null;
                    setInspectedSeason((nearest ?? hit).info);
                  }}
                  onFocus={() => setInspectedSeason(hit.info)}
                  onClick={(e) => {
                    const wrapper = e.currentTarget.parentElement;
                    const nearest = wrapper
                      ? nearestChartHit(
                          e.clientX,
                          e.clientY,
                          wrapper.getBoundingClientRect(),
                          seasonHitTargets
                        )
                      : null;
                    setInspectedSeason((nearest ?? hit).info);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedSeason(hit.info);
                    }
                  }}
                />
              ))}
              </div>
            )}

            {inspectedSeason && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-sans font-semibold">{inspectedSeason.seasonKey}</span>
                  <span>
                    {inspectedSeason.littersBornCount} litter
                    {inspectedSeason.littersBornCount === 1 ? '' : 's'}
                  </span>
                  <span className="text-[var(--workspace-sage)]">
                    Live:{' '}
                    {inspectedSeason.liveBirthRatePct !== null
                      ? `${inspectedSeason.liveBirthRatePct}%`
                      : '—'}
                  </span>
                  <span className="text-[var(--workspace-terracotta)]">
                    Wean:{' '}
                    {inspectedSeason.weaningSurvivalRatePct !== null
                      ? `${inspectedSeason.weaningSurvivalRatePct}%`
                      : '—'}
                  </span>
                  {inspectedSeason.avg8WeekGrams !== null && (
                    <span>8w Avg: {formatWeight(inspectedSeason.avg8WeekGrams, unit)}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedSeason(null)}
                                      aria-label="Clear season readout"
                    className="text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center justify-center min-h-[44px] min-w-[44px]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Per-Dam / Per-Sire Performance Ranking Table + Drilldown */}
          {parentSummaries.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] space-y-2">
              No settled {speciesProfile.name.toLowerCase()} litters recorded yet for{' '}
              {roleLabel.toLowerCase()}s. A breeding settles once its status is past Planned in the
              Breeding Record — record an outcome there to see this ranking.
              {openHerd && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={openHerd}
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                  >
                    Open Herd
                  </button>
                </div>
              )}
            </div>
          ) : (
            <SurvivalParentPerformancePanel
              parentSummaries={parentSummaries}
              activeParentSummary={activeParentSummary}
              setExpandedParentKey={setExpandedParentKey}
              roleLabel={roleLabel}
              unit={unit}
              onOpenBreedingOutcome={onOpenBreedingOutcome}
            />
          )}
        </div>
  );
}
