/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Plots birth-year trends for effective founders, mean COI and weight heritability, with a data table.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Birth-year cohort trend chart and data table split from `src/components/FounderAndHeritabilityPanel.tsx`.
 */

import { chartXAt } from '../../domain/models';
import type { analyzeSpeciesHeritabilityTrends } from '../../domain/pedigreeAnalytics';

interface FounderCohortChartProps {
  speciesName: string;
  cohorts: ReturnType<typeof analyzeSpeciesHeritabilityTrends>['cohorts'];
}

export function FounderCohortChart({ speciesName, cohorts }: FounderCohortChartProps) {
  if (cohorts.length < 2) {
    return (
      <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)]">
        Record birth dates (`YYYY-MM-DD`) across at least 2 birth years to plot chronological
        Effective Founders (<span className="font-mono">fe</span>), Mean COI, and Weight{' '}
        <span className="font-mono">h²</span> trends.
      </div>
    );
  }

  const width = 640;
  const height = 190;
  const padL = 42;
  const padR = 42;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxFe = Math.max(
    4,
    ...cohorts.map((c) => c.meanEffectiveFoundersFe || 0)
  );
  const maxCoi = Math.max(
    12.5,
    ...cohorts.map((c) => c.meanCoiPercent || 0)
  );

  const yFe = (val: number) => padT + plotH - (Math.min(maxFe, val) / maxFe) * plotH;
  const yCoi = (val: number) => padT + plotH - (Math.min(maxCoi, val) / maxCoi) * plotH;
  const yH2 = (val: number) => padT + plotH - Math.min(1, Math.max(0, val)) * plotH;

  const fePoints = cohorts.map((c, i) => `${chartXAt(cohorts.length, i, padL, plotW).toFixed(1)},${yFe(c.meanEffectiveFoundersFe).toFixed(1)}`).join(' ');
  const coiPoints = cohorts.map((c, i) => `${chartXAt(cohorts.length, i, padL, plotW).toFixed(1)},${yCoi(c.meanCoiPercent).toFixed(1)}`).join(' ');
  const h2Coords = cohorts
    .map((c, i) =>
      c.cumulativeWeightH2 !== null
        ? `${chartXAt(cohorts.length, i, padL, plotW).toFixed(1)},${yH2(c.cumulativeWeightH2).toFixed(1)}`
        : null
    )
    .filter((pt): pt is string => pt !== null);

  return (
    <div className="space-y-3">
      <div
        role="region"
        tabIndex={0}
        aria-label="Birth-year cohort trend chart, scrolls sideways"
        className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3 overflow-x-auto"
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${speciesName} birth-year cohort trend chart for Effective Founders fe, Mean COI percent, and Cumulative Weight h-squared`}
          className="w-full min-w-[440px] h-[185px]"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padT + plotH * (1 - frac);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="var(--workspace-border)"
                  strokeWidth="1"
                  strokeDasharray={frac === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--workspace-muted)"
                  className="font-mono"
                >
                  {(maxFe * frac).toFixed(1)}
                </text>
                <text
                  x={width - padR + 6}
                  y={y + 3}
                  textAnchor="start"
                  fontSize="10"
                  fill="var(--workspace-muted)"
                  className="font-mono"
                >
                  {(maxCoi * frac).toFixed(0)}%
                </text>
              </g>
            );
          })}

          <polyline
            fill="none"
            stroke="var(--workspace-sage)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={fePoints}
          />
          <polyline
            fill="none"
            stroke="var(--workspace-terracotta)"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={coiPoints}
          />
          {h2Coords.length >= 2 && (
            <polyline
              fill="none"
              stroke="var(--workspace-slate)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={h2Coords.join(' ')}
            />
          )}

          {cohorts.map((c, i) => {
            const x = chartXAt(cohorts.length, i, padL, plotW);
            return (
              <g key={c.year}>
                <circle cx={x} cy={yFe(c.meanEffectiveFoundersFe)} r="3.5" fill="var(--workspace-sage)" />
                <circle cx={x} cy={yCoi(c.meanCoiPercent)} r="3" fill="var(--workspace-terracotta)" />
                {c.cumulativeWeightH2 !== null && (
                  <rect
                    x={x - 3}
                    y={yH2(c.cumulativeWeightH2) - 3}
                    width="6"
                    height="6"
                    rx="1"
                    fill="var(--workspace-slate)"
                  />
                )}
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--workspace-muted)"
                  className="font-mono"
                >
                  {c.year}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--workspace-border)]/70 text-[11px] text-[var(--workspace-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[var(--workspace-sage)] inline-block" />
            Mean Effective Founders (<span className="font-mono">fe</span>, left axis)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[var(--workspace-terracotta)] border-b border-dashed inline-block" />
            Mean Wright COI % (right axis)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--workspace-slate)] inline-block" />
            Cumulative Weight <span className="font-mono">h²</span> (0.00–1.00 normalized)
          </span>
        </div>
      </div>

      <div
        role="region"
        tabIndex={0}
        aria-label="Founder weight and COI chart data table"
        className="overflow-x-auto border border-[var(--workspace-border)] rounded-xl"
      >
        <table aria-label="Founder weight and COI chart data" className="w-full text-left text-xs">
          <thead className="bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Birth Year</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">Stock</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">Mean fe</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">Mean COI</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">3-Gen Known</th>
              <th scope="col" className="px-3 py-2 font-medium text-right">Cumulative Weight h²</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--workspace-border)] font-mono tabular-nums">
            {cohorts.map((c) => (
              <tr key={c.year} className="hover:bg-[var(--workspace-subtle)]/50">
                <td className="px-3 py-2 font-semibold text-[var(--workspace-ink)]">{c.year}</td>
                <td className="px-3 py-2 text-right">{c.animalCount}</td>
                <td className="px-3 py-2 text-right">
                  {c.meanEffectiveFoundersFe > 0 ? c.meanEffectiveFoundersFe.toFixed(2) : '—'}
                </td>
                <td className="px-3 py-2 text-right">{c.meanCoiPercent.toFixed(2)}%</td>
                <td className="px-3 py-2 text-right">{Math.round(c.meanKnownLineagePercent)}%</td>
                <td className="px-3 py-2 text-right">
                  {c.cumulativeWeightH2 !== null
                    ? `${c.cumulativeWeightH2.toFixed(2)} (n=${c.weightPairCount})`
                    : 'Insufficient'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
