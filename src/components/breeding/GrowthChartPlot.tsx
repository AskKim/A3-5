/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The interactive growth chart plot: the SVG curves, the 44 px point buttons and the point inspection readout.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational plot of `GrowthAndSurvivalLab`. The lab keeps the chart model, geometry and hit targets; the JSX here is the block cut out of the lab unchanged.
 */

import { Scale, X } from 'lucide-react';
import type { ReactElement, RefObject } from 'react';
import {
  buildComparativeGrowthChartModel,
  formatCompactWeightAxisTick,
  formatRateOfGain,
} from '@askkim/pedigree-growth/growthAnalytics';
import { formatReadableDate, formatWeight, type SpeciesProfile, type WeightUnit } from '../../domain/models';
import { P_GROWTH_TERRA } from '../../domain/themePalette';
import { nearestChartHit } from './growthChartHits';

const MUTED_VAR = 'var(--workspace-muted)';
const BORDER_VAR = 'var(--workspace-border)';

export type ChartMetricMode = 'weight' | 'adg';

export interface InspectedChartPoint {
  animalId: string;
  animalName: string;
  color: string;
  ageDays: number;
  dateIso: string;
  weightGrams: number;
  segmentAdgGramsPerDay: number | null;
  label: string;
  source: 'care_log' | 'profile_weight';
}

type ChartModel = ReturnType<typeof buildComparativeGrowthChartModel>;
type PlottedSeries = ChartModel['series'][number] & { color: string };

interface GrowthChartPlotProps {
  chartModel: ChartModel;
  chartMode: ChartMetricMode;
  speciesProfile: SpeciesProfile;
  unit: WeightUnit;
  chartGeom: {
    width: number;
    height: number;
    padL: number;
    padR: number;
    padT: number;
    padB: number;
    plotW: number;
    plotH: number;
    xOfAge: (age: number) => number;
    yOfVal: (val: number) => number;
    xTicks: number[];
    yTicks: number[];
  };
  plottedSeries: PlottedSeries[];
  inspectedPoint: InspectedChartPoint | null;
  setInspectedPoint: (p: InspectedChartPoint | null) => void;
  growthChartRef: RefObject<HTMLDivElement | null>;
  growthHitTargets: Array<{
    key: string;
    label: string;
    leftPct: number;
    topPct: number;
    info: InspectedChartPoint;
  }>;
  showTargetCurve: boolean;
  cohortBenchmarkOn: boolean;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

export function GrowthChartPlot(props: GrowthChartPlotProps): ReactElement {
  const {
    chartModel,
    chartMode,
    speciesProfile,
    unit,
    chartGeom,
    plottedSeries,
    inspectedPoint,
    setInspectedPoint,
    growthChartRef,
    growthHitTargets,
    showTargetCurve,
    cohortBenchmarkOn,
  } = props;
  const openHerd = props.onGoToHerd ?? props.onOpenHerd;
  return (
            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
              {/* Interactive SVG Plot */}
              {plottedSeries.every((s) => s.points.length === 0) &&
              !(showTargetCurve && chartModel.targetCurve.length > 0 && chartMode === 'weight') &&
              !(cohortBenchmarkOn && chartModel.cohortCurve.length > 0 && chartMode === 'weight') ? (
                <div className="py-14 px-4 text-center space-y-2">
                  <Scale
                    className="w-7 h-7 mx-auto text-[var(--workspace-muted)]/70"
                    aria-hidden="true"
                  />
                  <div className="text-sm font-medium text-[var(--workspace-ink)]">
                    No weight-at-age data plotted yet
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] max-w-md mx-auto">
                    Select {speciesProfile.name.toLowerCase()}s with a Birth Date and logged Weight
                    Checks in Herd (or define a Target Goal Curve with Edit Goal Curve) to chart
                    growth rate trajectories.
                  </p>
                  {openHerd && (
                    <div className="flex justify-center pt-1">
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
                <div ref={growthChartRef} className="relative">
                <svg
                  viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
                  role="img"
                  aria-label={`${speciesProfile.name} ${
                    chartMode === 'weight' ? 'Comparative Weight at Age' : 'Rate of Gain ADG'
                  } chart`}
                  className="w-full h-auto overflow-visible select-none"
                >
                  {/* Horizontal Grid Lines + Y-Axis Labels */}
                  {chartGeom.yTicks.map((tick, idx) => {
                    const y = chartGeom.yOfVal(tick);
                    const tickText =
                      chartMode === 'weight'
                        ? formatCompactWeightAxisTick(tick, unit)
                        : `${tick.toFixed(1)} g/d`;
                    return (
                      <g key={`y-${idx}`}>
                        <line
                          x1={chartGeom.padL}
                          y1={y}
                          x2={chartGeom.width - chartGeom.padR}
                          y2={y}
                          stroke={BORDER_VAR}
                          strokeWidth="1"
                          opacity="0.7"
                        />
                        <text
                          x={chartGeom.padL - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fontSize="10"
                          fontFamily="monospace"
                          fill={MUTED_VAR}
                        >
                          {tickText}
                        </text>
                      </g>
                    );
                  })}

                  {/* Zero reference line in ADG mode when negative gains occur */}
                  {chartMode === 'adg' && chartModel.minAdgGramsPerDay < 0 && (
                    <line
                      x1={chartGeom.padL}
                      y1={chartGeom.yOfVal(0)}
                      x2={chartGeom.width - chartGeom.padR}
                      y2={chartGeom.yOfVal(0)}
                      stroke={MUTED_VAR}
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Vertical Grid Lines + X-Axis Age-in-Days Labels */}
                  {chartGeom.xTicks.map((age) => {
                    const x = chartGeom.xOfAge(age);
                    return (
                      <g key={`x-${age}`}>
                        <line
                          x1={x}
                          y1={chartGeom.padT}
                          x2={x}
                          y2={chartGeom.height - chartGeom.padB}
                          stroke={BORDER_VAR}
                          strokeWidth="1"
                          opacity="0.45"
                        />
                        <text
                          x={x}
                          y={chartGeom.height - chartGeom.padB + 16}
                          textAnchor="middle"
                          fontSize="10"
                          fontFamily="monospace"
                          fill={MUTED_VAR}
                        >
                          {age}d
                        </text>
                      </g>
                    );
                  })}

                  {/* X-Axis Caption */}
                  <text
                    x={chartGeom.padL + chartGeom.plotW / 2}
                    y={chartGeom.height - 6}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill={MUTED_VAR}
                  >
                    Age (Days from Birth)
                  </text>

                  {/* Cohort Benchmark Overlay (Weight Mode) */}
                  {chartMode === 'weight' &&
                    cohortBenchmarkOn &&
                    chartModel.cohortCurve.length >= 1 && (
                      <g>
                        {chartModel.cohortCurve.length >= 2 && (
                          <polyline
                            fill="none"
                            stroke={MUTED_VAR}
                            strokeWidth="2"
                            strokeDasharray="2 4"
                            opacity="0.85"
                            points={chartModel.cohortCurve
                              .map(
                                (c) =>
                                  `${chartGeom.xOfAge(c.ageDays).toFixed(1)},${chartGeom
                                    .yOfVal(c.meanWeightGrams)
                                    .toFixed(1)}`
                              )
                              .join(' ')}
                          />
                        )}
                        {chartModel.cohortCurve.length === 1 && (
                          <circle
                            cx={chartGeom.xOfAge(chartModel.cohortCurve[0].ageDays)}
                            cy={chartGeom.yOfVal(chartModel.cohortCurve[0].meanWeightGrams)}
                            r="3.5"
                            fill={MUTED_VAR}
                          />
                        )}
                      </g>
                    )}

                  {/* Target / Goal Curve Overlay (Weight Mode) */}
                  {chartMode === 'weight' &&
                    showTargetCurve &&
                    chartModel.targetCurve.length >= 1 && (
                      <g>
                        {chartModel.targetCurve.length >= 2 && (
                          <polyline
                            fill="none"
                            stroke={P_GROWTH_TERRA}
                            strokeWidth="2.2"
                            strokeDasharray="6 4"
                            points={chartModel.targetCurve
                              .map(
                                (t) =>
                                  `${chartGeom.xOfAge(t.ageDays).toFixed(1)},${chartGeom
                                    .yOfVal(t.weightGrams)
                                    .toFixed(1)}`
                              )
                              .join(' ')}
                          />
                        )}
                        {chartModel.targetCurve.map((t) => (
                          <rect
                            key={`goal-${t.ageDays}`}
                            x={chartGeom.xOfAge(t.ageDays) - 3}
                            y={chartGeom.yOfVal(t.weightGrams) - 3}
                            width="6"
                            height="6"
                            fill={P_GROWTH_TERRA}
                          />
                        ))}
                      </g>
                    )}

                  {/* Animal Series Lines & Interactive Points */}
                  {plottedSeries.map((s) => {
                    const plotPts =
                      chartMode === 'weight'
                        ? s.points.map((pt) => ({
                            pt,
                            val: pt.weightGrams,
                          }))
                        : s.points
                            .filter((pt) => pt.segmentAdgGramsPerDay !== null)
                            .map((pt) => ({
                              pt,
                              val: pt.segmentAdgGramsPerDay ?? 0,
                            }));

                    if (plotPts.length === 0) return null;

                    return (
                      <g key={s.animal.id}>
                        {plotPts.length >= 2 && (
                          <polyline
                            fill="none"
                            stroke={s.color}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            points={plotPts
                              .map(
                                ({ pt, val }) =>
                                  `${chartGeom.xOfAge(pt.ageDays).toFixed(1)},${chartGeom
                                    .yOfVal(val)
                                    .toFixed(1)}`
                              )
                              .join(' ')}
                          />
                        )}
                        {plotPts.map(({ pt, val }) => {
                          const cx = chartGeom.xOfAge(pt.ageDays);
                          const cy = chartGeom.yOfVal(val);
                          const isActive =
                            inspectedPoint?.animalId === s.animal.id &&
                            inspectedPoint.ageDays === pt.ageDays;
                          return (
                            <circle
                              key={`${s.animal.id}-${pt.ageDays}-${pt.dateIso}`}
                              cx={cx}
                              cy={cy}
                              r={isActive ? 6 : 4.2}
                              fill={s.color}
                              stroke="var(--workspace-surface)"
                              strokeWidth="1.5"
                              aria-hidden="true"
                              className="pointer-events-none"
                            />
                          );
                        })}
                      </g>
                    );
                  })}
                </svg>
                {growthHitTargets.map((hit) => (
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
                            growthHitTargets
                          )
                        : null;
                      setInspectedPoint((nearest ?? hit).info);
                    }}
                    onFocus={() => setInspectedPoint(hit.info)}
                    onClick={(e) => {
                      const wrapper = e.currentTarget.parentElement;
                      const nearest = wrapper
                        ? nearestChartHit(
                            e.clientX,
                            e.clientY,
                            wrapper.getBoundingClientRect(),
                            growthHitTargets
                          )
                        : null;
                      setInspectedPoint((nearest ?? hit).info);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setInspectedPoint(hit.info);
                      }
                    }}
                  />
                ))}
                </div>
              )}

              {/* Point Inspection Readout */}
              {inspectedPoint ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: inspectedPoint.color }}
                        aria-hidden="true"
                      />
                      {inspectedPoint.animalName}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
                      Day {inspectedPoint.ageDays} · {formatReadableDate(inspectedPoint.dateIso)}
                    </span>
                    <span className="font-mono tabular-nums font-semibold">
                      {formatWeight(inspectedPoint.weightGrams, unit)}
                    </span>
                    {inspectedPoint.segmentAdgGramsPerDay !== null && (
                      <span className="font-mono tabular-nums text-[var(--workspace-sage)]">
                        Segment ADG: {formatRateOfGain(inspectedPoint.segmentAdgGramsPerDay, unit)}
                      </span>
                    )}
                    <span className="text-[var(--workspace-muted)]">{inspectedPoint.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedPoint(null)}
                    aria-label="Clear chart point inspection"
                    className="text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center justify-center min-h-[44px] min-w-[44px]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="text-[11px] text-[var(--workspace-muted)] px-1">
                  Hover, tap, or focus any plotted point to inspect exact age, date, weight, and
                  segment Rate of Gain.
                </div>
              )}
            </div>
  );
}
