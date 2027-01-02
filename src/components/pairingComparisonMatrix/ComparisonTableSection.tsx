/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Comparison table with per-candidate rows, risk flags, predicted varieties, actions and expandable details for the pairing comparison matrix.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Comparison table part of `src/components/pairingComparisonMatrix/`.
 */

import React, { useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { AlertTriangle, ArrowUpRight, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { isAnimalArchived, type Animal, type SpeciesProfile } from '../../domain/models';
import type { PairingAnchorRole } from '../../domain/pairingMatrix';
import { analyzeAnimalFounderContributions } from '../../domain/pedigreeAnalytics';
import { founderDiversityLabel } from '../../domain/founderDiversityLabel';
import { renderCoiBadgeClass, type PairingMatrixBuildResult } from './shared';

interface ComparisonTableSectionProps {
  selectedCandidateIds: string[];
  matrixResult: PairingMatrixBuildResult | null;
  candidatePluralLabel: string;
  setHideDangerRisks: Dispatch<SetStateAction<boolean>>;
  setMaxCoiFilter: Dispatch<SetStateAction<string>>;
  expandedRowKey: string | null;
  setExpandedRowKey: Dispatch<SetStateAction<string | null>>;
  activeSireId?: string;
  activeDamId?: string;
  onLoadPairingInLogger: (sireId: string, damId: string) => void;
  anchorRole: PairingAnchorRole;
  speciesProfile: SpeciesProfile;
  herdById?: Map<string, Animal>;
  siteFounderUsage?: Record<string, number>;
}

export function ComparisonTableSection({
  selectedCandidateIds,
  matrixResult,
  candidatePluralLabel,
  setHideDangerRisks,
  setMaxCoiFilter,
  expandedRowKey,
  setExpandedRowKey,
  activeSireId,
  activeDamId,
  onLoadPairingInLogger,
  anchorRole,
  speciesProfile,
  herdById,
  siteFounderUsage,
}: ComparisonTableSectionProps) {
  const diversityLabels = useMemo(() => {
    const map = new Map<string, string>();
    if (!matrixResult || !herdById) return map;
    for (const row of matrixResult.rows) {
      try {
        const sireShares = analyzeAnimalFounderContributions(row.sire, herdById).founders.map(
          (f: any) => ({ founderId: f.animal.id, sharePercent: f.contributionPercent })
        );
        const damShares = analyzeAnimalFounderContributions(row.dam, herdById).founders.map(
          (f: any) => ({ founderId: f.animal.id, sharePercent: f.contributionPercent })
        );
        const label = founderDiversityLabel({
          sireFounderShares: sireShares,
          damFounderShares: damShares,
          siteFounderUsage: siteFounderUsage || {},
        }).label;
        map.set(row.pairKey, label.replace(/-/g, ' '));
      } catch {
        // Founder analysis can throw on incomplete lineage; fall back to 'no founder data'.
        map.set(row.pairKey, 'no founder data');
      }
    }
    return map;
  }, [matrixResult, herdById, siteFounderUsage]);

  return (
    <>
        {/* Comparison Table */}
        {selectedCandidateIds.length === 0 ? (
          <div className="p-5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-center text-xs text-[var(--workspace-muted)]">
            Select two or more candidate {candidatePluralLabel.toLowerCase()} above to compare
            COI %, bottleneck ancestors, carrier risk flags, and predicted varieties side by side.
          </div>
        ) : matrixResult && matrixResult.rows.length === 0 ? (
          <div className="p-5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-center space-y-2">
            <p className="text-xs text-[var(--workspace-muted)]">
              All {matrixResult.summary.totalEvaluated} selected candidates were filtered out by
              your current COI or High-Risk filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setHideDangerRisks(false);
                setMaxCoiFilter('all');
              }}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Reset Matrix Filters
            </button>
          </div>
        ) : matrixResult ? (
          <div
            role="region"
            tabIndex={0}
            aria-label="Pairing comparison matrix table"
            className="overflow-x-auto rounded-xl border border-[var(--workspace-border)]"
          >
            <table aria-label="Pairing comparison matrix" className="min-[40rem]:max-xl:min-w-0 min-w-[780px] w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--workspace-canvas)] border-b border-[var(--workspace-border)] text-[11px] font-semibold text-[var(--workspace-muted)]">
                  <th scope="col" className="py-2.5 px-3">
                    Candidate {anchorRole === 'dam' ? speciesProfile.maleLabel : speciesProfile.femaleLabel}
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Projected COI %
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Shared Bottleneck Ancestors
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Carrier &amp; Genetic Risk Flags
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Predicted Coat Varieties
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--workspace-border)] bg-[var(--workspace-surface)]">
                {matrixResult.rows.map((row) => {
                  const isExpanded = expandedRowKey === row.pairKey;
                  const isCurrentlyLoaded =
                    activeSireId === row.sire.id && activeDamId === row.dam.id;
                  const hasExpandableDetails =
                    row.totalSharedAncestorCount > row.topBottlenecks.length ||
                    row.riskSummary.carrierRisks.length > 0 ||
                    row.riskSummary.geneticAlerts.length > 0;
  
                  return (
                    <React.Fragment key={row.pairKey}>
                      <tr
                        className={`align-top transition-colors ${
                          row.riskSummary.totalDangerCount > 0
                            ? 'bg-[var(--workspace-danger)]/[0.04]'
                            : row.isRecommendedLowestRisk
                            ? 'bg-[var(--workspace-sage-tint)]/35'
                            : 'hover:bg-[var(--workspace-canvas)]/60'
                        }`}
                      >
                        {/* Candidate */}
                        <td className="py-3 px-3 space-y-1 max-w-[190px]">
                          <div className="font-semibold text-[var(--workspace-ink)] flex flex-wrap items-center gap-1.5">
                            <span>{row.candidate.name}</span>
                            {row.isRecommendedLowestRisk && (
                              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]">
                                Lowest Risk
                              </span>
                            )}
                            {isCurrentlyLoaded && (
                              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded border border-[var(--workspace-slate)] text-[var(--workspace-slate)]">
                                In Logger
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-[var(--workspace-muted)]">
                            {row.candidate.tattoo || 'No ID'}
                            {row.candidate.breed ? ` · ${row.candidate.breed}` : ''}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-[11px] text-[var(--workspace-muted)]">
                            {row.candidate.variety && <span>{row.candidate.variety}</span>}
                            {row.sameBreed && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-ink)]">
                                Same breed
                              </span>
                            )}
                            {isAnimalArchived(row.candidate) && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)]">
                                Archived
                              </span>
                            )}
                          </div>
                        </td>
  
                        {/* Projected COI % */}
                        <td className="py-3 px-3 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-base font-semibold tabular-nums text-[var(--workspace-ink)]">
                              {row.coiPercent.toFixed(2)}%
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border ${renderCoiBadgeClass(
                                row
                              )}`}
                            >
                              {row.coiRisk.label}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[var(--workspace-muted)] tabular-nums">
                            3-Gen: {row.completeness.known3Gen}/{row.completeness.max3Gen} (
                            {row.completeness.percent3Gen}%)
                          </div>
                          <div className="text-[11px] text-[var(--workspace-muted)]">
                            Diversity: {diversityLabels.get(row.pairKey) ?? 'no founder data'}
                          </div>
                          {row.completeness.isIncompleteZeroOutcross && (
                            <div className="text-[11px] text-[var(--workspace-terracotta)] whitespace-normal max-w-[160px] leading-snug">
                              Incomplete lineage — 0% reflects unrecorded ancestors
                            </div>
                          )}
                        </td>
  
                        {/* Shared Bottleneck Ancestors */}
                        <td className="py-3 px-3 space-y-1 max-w-[230px]">
                          {row.topBottlenecks.length === 0 ? (
                            <span className="text-[var(--workspace-muted)]">
                              None (0 shared in 8 gen)
                            </span>
                          ) : (
                            <div className="space-y-1">
                              {row.topBottlenecks.map((bn) => (
                                <div
                                  key={bn.ancestorId}
                                  className="flex items-baseline justify-between gap-2 text-[11px]"
                                >
                                  <span className="truncate text-[var(--workspace-ink)]" title={`${bn.name} (${bn.tattoo})`}>
                                    <span className="font-medium">{bn.name}</span>
                                    {bn.tattoo ? (
                                      <>{' '}<span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                                        ({bn.tattoo})
                                      </span></>
                                    ) : null}{' '}
                                    <span className="text-[11px] text-[var(--workspace-muted)]">
                                      {bn.sireAppearances}S/{bn.damAppearances}D
                                    </span>
                                  </span>
                                  <span className="font-mono font-semibold tabular-nums shrink-0 text-[var(--workspace-terracotta)]">
                                    +{bn.coiContributionPercent.toFixed(2)}%
                                  </span>
                                </div>
                              ))}
                              {row.totalSharedAncestorCount > row.topBottlenecks.length && (
                                <div className="text-[11px] text-[var(--workspace-muted)]">
                                  +{row.totalSharedAncestorCount - row.topBottlenecks.length} more
                                  shared ancestor
                                  {row.totalSharedAncestorCount - row.topBottlenecks.length === 1
                                    ? ''
                                    : 's'}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
  
                        {/* Carrier & Genetic Risk Flags */}
                        <td className="py-3 px-3 space-y-1.5 max-w-[240px]">
                          {row.riskSummary.carrierRisks.length === 0 &&
                          row.riskSummary.geneticAlerts.length === 0 ? (
                            <span className="text-[var(--workspace-sage)] font-medium">
                              No risks flagged
                            </span>
                          ) : (
                            <div className="space-y-1">
                              {row.riskSummary.geneticAlerts.map((alert, idx) => (
                                <div
                                  key={`gen-${idx}-${alert.title}`}
                                  className={`px-2 py-1 rounded-md border text-[11px] leading-snug ${
                                    alert.severity === 'danger'
                                      ? 'bg-[var(--workspace-danger)]/10 border-[var(--workspace-danger)]/70 text-[var(--workspace-danger)] font-semibold'
                                      : alert.severity === 'warning'
                                      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]/70 text-[var(--workspace-ink)]'
                                      : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] text-[var(--workspace-muted)]'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {alert.severity === 'danger' && (
                                      <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
                                    )}
                                    {alert.severity === 'warning' && (
                                      <AlertTriangle className="w-3 h-3 shrink-0 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                                    )}
                                    <span>{alert.title}</span>
                                  </span>
                                </div>
                              ))}
                              {row.riskSummary.carrierRisks.slice(0, 3).map((risk) => (
                                <div
                                  key={`car-${risk.trait}`}
                                  className={`px-2 py-1 rounded-md border text-[11px] leading-snug ${
                                    risk.severity === 'danger'
                                      ? 'bg-[var(--workspace-danger)]/10 border-[var(--workspace-danger)]/70 text-[var(--workspace-danger)] font-semibold'
                                      : risk.severity === 'warning'
                                      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]/70 text-[var(--workspace-ink)]'
                                      : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] text-[var(--workspace-muted)]'
                                  }`}
                                >
                                  <span>{risk.trait}</span>{' '}
                                  <span className="font-mono text-[11px] opacity-80">
                                    ({risk.severity === 'danger' ? 'Both Confirmed' : risk.severity === 'warning' ? 'Shared' : '1-Side'})
                                  </span>
                                </div>
                              ))}
                              {row.riskSummary.carrierRisks.length > 3 && (
                                <div className="text-[11px] text-[var(--workspace-muted)]">
                                  +{row.riskSummary.carrierRisks.length - 3} more carrier flag
                                  {row.riskSummary.carrierRisks.length - 3 === 1 ? '' : 's'}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
  
                        {/* Predicted Coat Varieties */}
                        <td className="py-3 px-3 space-y-1 max-w-[230px]">
                          {row.genetics.isCustomSpeciesFallback ? (
                            <div className="text-[11px] text-[var(--workspace-muted)] space-y-0.5">
                              <div>Custom species DNA notes:</div>
                              <div className="font-mono text-[11px] text-[var(--workspace-ink)] truncate">
                                {row.candidate.genotypeRaw || 'Not recorded'}
                              </div>
                            </div>
                          ) : row.topVarieties.length === 0 ? (
                            <span className="text-[11px] text-[var(--workspace-muted)]">
                              Record genotype on both parents
                            </span>
                          ) : (
                            <div className="space-y-1">
                              {row.topVarieties.map((v, idx) => (
                                <div
                                  key={`${v.sexGroup || 'all'}-${v.label}-${idx}`}
                                  className="flex items-baseline justify-between gap-2 text-[11px]"
                                >
                                  <span className="truncate text-[var(--workspace-ink)]" title={`${v.label} (${v.genotypeSummary})`}>
                                    {v.sexGroup ? `[${v.sexGroup[0]}] ` : ''}
                                    {v.label}
                                    {v.hasUnknownCarrier ? ' *' : ''}
                                  </span>
                                  <span className="font-mono font-semibold tabular-nums shrink-0 text-[var(--workspace-muted)]">
                                    {v.probabilityPercent.toFixed(1)}%
                                  </span>
                                </div>
                              ))}
                              {row.genetics.predictedPhenotypes.length > row.topVarieties.length && (
                                <div className="text-[11px] text-[var(--workspace-muted)]">
                                  +{row.genetics.predictedPhenotypes.length - row.topVarieties.length}{' '}
                                  more varieties
                                </div>
                              )}
                              {row.genetics.hasUnknownAlleles && (
                                <div className="text-[11px] text-[var(--workspace-terracotta)]">
                                  * Provisional (&lsquo;_&rsquo; loci)
                                </div>
                              )}
                            </div>
                          )}
                        </td>
  
                        {/* Actions */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onLoadPairingInLogger(row.sire.id, row.dam.id)}
                              className="min-h-[34px] max-w-full px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold hover:opacity-95 inline-flex flex-wrap justify-end items-center gap-1 whitespace-normal text-left"
                            >
                              Load in Logger
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            {hasExpandableDetails && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRowKey(isExpanded ? null : row.pairKey)
                                }
                                aria-expanded={isExpanded}
                                className="text-[11px] font-medium text-[var(--workspace-slate)] hover:underline inline-flex items-center gap-0.5"
                              >
                                {isExpanded ? 'Hide details' : 'Details'}
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
  
                      {isExpanded && (
                        <tr className="bg-[var(--workspace-canvas)]/70">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px]">
                              <div className="space-y-1.5">
                                <div className="font-semibold text-[var(--workspace-ink)]">
                                  All Shared Bottleneck Ancestors ({row.sharedAncestors.length})
                                </div>
                                {row.sharedAncestors.length === 0 ? (
                                  <p className="text-[var(--workspace-muted)]">
                                    No shared ancestors detected across 8 evaluated generations.
                                  </p>
                                ) : (
                                  <ul className="space-y-1">
                                    {row.sharedAncestors.map((sa) => (
                                      <li
                                        key={sa.ancestor.id}
                                        className="flex items-center justify-between gap-2 text-[var(--workspace-muted)]"
                                      >
                                        <span>
                                          <strong className="text-[var(--workspace-ink)]">
                                            {sa.ancestor.name}
                                          </strong>{' '}
                                          ({sa.ancestor.tattoo || 'No ID'}) — {sa.sireAppearances}×
                                          Sire · {sa.damAppearances}× Dam
                                        </span>
                                        <span className="font-mono font-semibold text-[var(--workspace-ink)] tabular-nums">
                                          +{sa.coiContributionPercent.toFixed(2)}%
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
  
                              <div className="space-y-1.5">
                                <div className="font-semibold text-[var(--workspace-ink)]">
                                  Full Risk Breakdown (
                                  {row.riskSummary.carrierRisks.length +
                                    row.riskSummary.geneticAlerts.length}
                                  )
                                </div>
                                {row.riskSummary.geneticAlerts.map((alert, idx) => (
                                  <div
                                    key={`exp-gen-${idx}`}
                                    className="p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                                  >
                                    <div className="font-semibold text-[var(--workspace-ink)]">
                                      {alert.title}
                                    </div>
                                    <div className="text-[var(--workspace-muted)] mt-0.5">
                                      {alert.detail}
                                    </div>
                                  </div>
                                ))}
                                {row.riskSummary.carrierRisks.map((risk) => (
                                  <div
                                    key={`exp-car-${risk.trait}`}
                                    className="p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[var(--workspace-ink)]">
                                      <span>{risk.trait}</span>
                                      <span className="font-mono text-[11px] font-normal text-[var(--workspace-muted)]">
                                        {risk.sireStatus} × {risk.damStatus}
                                      </span>
                                    </div>
                                    <div className="text-[var(--workspace-muted)] mt-0.5">
                                      {risk.summary}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
    </>
  );
}

