/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The live Wright COI and coat-color Punnett column for the selected pair.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen`; it owns no state. Every hook, handler, lock and gate
 * stays in the screen's bindings hook, and this panel takes a `Pick<BreedingBindings, …>` slice.
 */

import { getPedigreeCompletenessSummary } from '../../domain/pedigreeCalculator';

import { ColorGeneticsNotice } from '../ColorGeneticsNotice';
import { AlleleProvenanceLegend, ColoredGenotypeDisplay } from '../ColoredGenotypeDisplay';

import type { BreedingBindings } from './useBreedingBindings';

const PANEL_SMALL = 'p-2.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]';
const CANVAS_BORDER = 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]';
const MUTED_TEXT = 'text-[var(--workspace-muted)]';
const SPREAD_ROW = 'flex justify-between gap-2';
const MUTED_HEADING = 'text-xs font-semibold text-[var(--workspace-muted)]';
const SANS_MUTED_11 = 'font-sans text-[11px] text-[var(--workspace-muted)]';

export type GeneticsBreakdownSectionProps = Pick<
  BreedingBindings,
  | 'coiAnalysis'
  | 'damProvenance'
  | 'geneticsPreview'
  | 'pairingCarrierRisks'
  | 'selectedDam'
  | 'selectedSire'
  | 'sireProvenance'
  | 'speciesProfile'
  | 'usingQuickDam'
  | 'usingQuickSire'
>;

export function GeneticsBreakdownSection(props: GeneticsBreakdownSectionProps) {
  const { coiAnalysis, damProvenance, geneticsPreview, pairingCarrierRisks, selectedDam, selectedSire, sireProvenance, speciesProfile, usingQuickDam, usingQuickSire } = props;
  return (
    <>
      {/* Right 6 Columns: Live Wright COI & Coat Color Punnett Breakdown */}
      <section className="lg:col-span-6 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-5">
        <div className="space-y-2">
          <h2 className="font-display text-xl font-semibold">
            Projected Kinship (Wright COI) &amp; Punnett Analysis
          </h2>
          <ColorGeneticsNotice />
        </div>

        {!coiAnalysis ? (
          <p className="text-sm text-[var(--workspace-muted)]">
            {usingQuickSire || usingQuickDam
              ? 'Quick-added parent records start with unknown lineage and genotype. Task scheduling still runs immediately — update the flagged record in Herd later to unlock COI and Punnett analysis.'
              : `Pick a ${speciesProfile.maleLabel} and ${speciesProfile.femaleLabel} on the left to view genetic projections.`}
          </p>
        ) : (() => {
          const completeness = getPedigreeCompletenessSummary(coiAnalysis);
          return (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[var(--workspace-muted)]">
                    Projected Offspring Inbreeding Coefficient
                  </div>
                  <div className="font-mono text-3xl font-semibold tabular-nums mt-0.5">
                    {coiAnalysis.hasPedigreeCycle ? '—' : `${coiAnalysis.coiPercent.toFixed(2)}%`}
                  </div>
                  <div
                    role={coiAnalysis.hasPedigreeCycle ? 'alert' : undefined}
                    className={`text-xs mt-1 ${
                      coiAnalysis.hasPedigreeCycle
                        ? 'text-[var(--workspace-danger)] font-medium'
                        : MUTED_TEXT
                    }`}
                  >
                    {coiAnalysis.risk.label} — {coiAnalysis.risk.guidance}
                  </div>
                  <p className={`text-xs mt-1 ${MUTED_TEXT}`}>
                    COI shows how closely related the parents are, and a low number such as 0.00%
                    means no shared ancestor was found in the recorded pedigree.
                  </p>
                </div>
                <div className="text-right text-xs font-mono tabular-nums text-[var(--workspace-muted)]">
                  <div>
                    3-Gen Known: {completeness.known3Gen} / {completeness.max3Gen} ({completeness.percent3Gen}%)
                  </div>
                  <div>
                    4-Gen Known: {completeness.known4Gen} / {completeness.max4Gen}
                  </div>
                </div>
              </div>
              {completeness.isIncompleteZeroOutcross && (
                <p className="text-[11px] text-[var(--workspace-muted)] border-t border-[var(--workspace-border)]/70 pt-2">
                  Incomplete pedigree ({completeness.known3Gen}/{completeness.max3Gen} 3-gen ancestors recorded) — 0.00% reflects missing lineage records, not necessarily a full outcross.
                </p>
              )}
            </div>

            {coiAnalysis.sharedAncestors.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className={MUTED_HEADING}>
                    Shared Ancestor Path Contributions
                  </h3>
                  <span className="text-[11px] text-[var(--workspace-muted)]">
{coiAnalysis.breakdownTruncated
                      ? 'Evaluated to depth of 8 generations — deeper shared ancestors may be missing from this breakdown'
                      : 'Evaluated to depth of 8 generations'}
                  </span>
                </div>
                <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl text-xs">
                  {coiAnalysis.sharedAncestors.map((sa) => (
                    <div
                      key={sa.ancestor.id}
                      className="flex items-center justify-between px-3.5 py-2.5"
                    >
                      <div>
                        <span className="font-medium">{sa.ancestor.name}</span>{' '}
                        <span className="font-mono text-[var(--workspace-muted)]">
                          ({sa.ancestor.tattoo})
                        </span>
                        <div className={MUTED_TEXT}>
                          {sa.sireAppearances}× on Sire line · {sa.damAppearances}× on Dam line
                        </div>
                      </div>
                      <span className="font-mono font-semibold tabular-nums">
                        +{sa.coiContributionPercent.toFixed(2)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pairingCarrierRisks.length > 0 && (
              <div className="space-y-2 border-t border-[var(--workspace-border)] pt-4">
                <h3 className={MUTED_HEADING}>
                  Shared Carrier &amp; Lineage Risk Check ({pairingCarrierRisks.length})
                </h3>
                <div className="space-y-2 text-xs">
                  {pairingCarrierRisks.map((risk) => (
                    <div
                      key={risk.trait}
                      className={`p-3 rounded-xl border ${
                        risk.severity === 'danger'
                          ? 'bg-[var(--workspace-danger)]/10 border-[var(--workspace-danger)]/70'
                          : risk.severity === 'warning'
                          ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]/80'
                          : CANVAS_BORDER
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                        <span>{risk.trait}</span>
                        <span className="font-mono text-[11px] font-normal text-[var(--workspace-muted)]">
                          {risk.sireStatus} × {risk.damStatus}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] mt-1">{risk.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {geneticsPreview && geneticsPreview.isCustomSpeciesFallback && (
              <div className="space-y-2 border-t border-[var(--workspace-border)] pt-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">Genotype &amp; DNA Notes</h3>
                  <ColorGeneticsNotice compact />
                </div>
                <p className={MUTED_TEXT}>
                  {speciesProfile.name} uses custom species rules — Rabbit Punnett formulas are not applied.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono">
                  <div className={PANEL_SMALL}>
                    <div className={SANS_MUTED_11}>Sire</div>
                    <div className="mt-0.5">{geneticsPreview.sireRaw || 'Not recorded'}</div>
                  </div>
                  <div className={PANEL_SMALL}>
                    <div className={SANS_MUTED_11}>Dam</div>
                    <div className="mt-0.5">{geneticsPreview.damRaw || 'Not recorded'}</div>
                  </div>
                </div>
              </div>
            )}

            {geneticsPreview &&
              !geneticsPreview.isCustomSpeciesFallback &&
              geneticsPreview.locusBreakdowns.length === 0 &&
              geneticsPreview.lethalOrHealthAlerts.length === 0 &&
              geneticsPreview.uncertainLociNotes.length === 0 && (
              <div className="border-t border-[var(--workspace-border)] pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--workspace-muted)]">
                <span>
                  Record coat color genotype loci on both parents in Herd to preview{' '}
                  {geneticsPreview.speciesName} Punnett predictions.
                </span>
                <ColorGeneticsNotice compact />
              </div>
            )}

            {geneticsPreview &&
              !geneticsPreview.isCustomSpeciesFallback &&
              (geneticsPreview.locusBreakdowns.length > 0 ||
                geneticsPreview.lethalOrHealthAlerts.length > 0 ||
                geneticsPreview.uncertainLociNotes.length > 0) && (
              <div className="space-y-3 border-t border-[var(--workspace-border)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">
                      {geneticsPreview.speciesName} Coat Color Punnett Predictions
                    </h3>
                    <ColorGeneticsNotice compact />
                  </div>
                  {geneticsPreview.hasUnknownAlleles && (
                    <span className="text-[11px] text-[var(--workspace-terracotta)] font-medium">
                      Contains unverified &lsquo;_&rsquo; allele slots
                    </span>
                  )}
                </div>

                {((sireProvenance && !sireProvenance.isCustomSpeciesFallback && sireProvenance.loci.length > 0) ||
                  (damProvenance && !damProvenance.isCustomSpeciesFallback && damProvenance.loci.length > 0)) && (
                  <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <div className="text-[11px] font-medium text-[var(--workspace-slate)]">
                          Sire: {selectedSire?.name}
                        </div>
                        <div className="mt-0.5 break-words">
                          <ColoredGenotypeDisplay
                            provenance={sireProvenance}
                            fallbackText={selectedSire?.genotypeRaw || 'Not recorded'}
                            compact
                          />
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-medium text-[var(--workspace-terracotta)]">
                          Dam: {selectedDam?.name}
                        </div>
                        <div className="mt-0.5 break-words">
                          <ColoredGenotypeDisplay
                            provenance={damProvenance}
                            fallbackText={selectedDam?.genotypeRaw || 'Not recorded'}
                            compact
                          />
                        </div>
                      </div>
                    </div>
                    <AlleleProvenanceLegend compact />
                  </div>
                )}

                {geneticsPreview.lethalOrHealthAlerts.length > 0 && (
                  <div className="space-y-2 text-xs">
                    {geneticsPreview.lethalOrHealthAlerts.map((alert, idx) => (
                      <div
                        key={`${alert.title}-${idx}`}
                        className={`p-3 rounded-xl border ${
                          alert.severity === 'danger'
                            ? 'bg-[var(--workspace-danger)]/10 border-[var(--workspace-danger)]'
                            : alert.severity === 'warning'
                            ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
                            : CANVAS_BORDER
                        }`}
                      >
                        <div className="font-semibold text-[var(--workspace-ink)]">{alert.title}</div>
                        <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
                          {alert.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {geneticsPreview.uncertainLociNotes.length > 0 && (
                  <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/55 border border-[var(--workspace-terracotta)]/60 space-y-1 text-xs">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      Provisional &lsquo;_&rsquo; Loci Uncertainty ({geneticsPreview.uncertainLociNotes.length})
                    </div>
                    <ul className="space-y-0.5 text-[11px] text-[var(--workspace-muted)] list-disc pl-4">
                      {geneticsPreview.uncertainLociNotes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {geneticsPreview.predictedPhenotypes.length > 0 && (
                  <div className="space-y-1.5 text-xs">
                    {geneticsPreview.predictedPhenotypes.map((ph, idx) => (
                      <div
                        key={`${ph.sexGroup || 'all'}-${ph.label}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                      >
                        <div className="min-w-0">
                          {ph.sexGroup && (
                            <><span className="font-mono text-[11px] text-[var(--workspace-slate)]">
                              [{ph.sexGroup}]
                            </span>{' '}</>
                          )}
                          <span className="font-medium">{ph.label}</span>{' '}
                          <span className="font-mono text-[var(--workspace-muted)]">
                            {ph.genotypeSummary}
                          </span>
                          {ph.hasUnknownCarrier && (
                            <>{' '}<span className="text-[11px] text-[var(--workspace-terracotta)]">
                              (provisional &lsquo;_&rsquo;)
                            </span></>
                          )}
                        </div>
                        <span className="font-mono font-semibold tabular-nums shrink-0">
                          {ph.probabilityPercent.toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  {geneticsPreview.locusBreakdowns.map((lb) => {
                    const sireLocus = sireProvenance?.loci.find((l) => l.locus === lb.locus);
                    const damLocus = damProvenance?.loci.find((l) => l.locus === lb.locus);
                    return (
                    <div
                      key={lb.locus}
                      className="p-2.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5"
                    >
                      <div className="font-semibold">
                        {lb.locusName}{' '}
                        <span className="font-mono text-[var(--workspace-muted)]">
                          (
                          {sireLocus && sireProvenance ? (
                            <ColoredGenotypeDisplay
                              provenance={{ ...sireProvenance, loci: [sireLocus] }}
                              fallbackText={lb.sirePair}
                              compact
                            />
                          ) : (
                            lb.sirePair
                          )}
                          ×
                          {damLocus && damProvenance ? (
                            <ColoredGenotypeDisplay
                              provenance={{ ...damProvenance, loci: [damLocus] }}
                              fallbackText={lb.damPair}
                              compact
                            />
                          ) : (
                            lb.damPair
                          )}
                          )
                        </span>
                      </div>
                      {lb.sexSplitOutcomes ? (
                        <div className="font-mono text-[11px] text-[var(--workspace-muted)] space-y-1 tabular-nums">
                          <div>
                            <span className="font-sans font-medium text-[var(--workspace-slate)]">
                              Male (XY):
                            </span>
                            {lb.sexSplitOutcomes.male.map((o) => (
                              <div key={`m-${o.genotype}`} className={SPREAD_ROW}>
                                <span className="truncate">{o.displayLabel || o.genotype}</span>
                                <span>{o.probabilityPercent}%</span>
                              </div>
                            ))}
                          </div>
                          <div className="border-t border-[var(--workspace-border)]/60 pt-1">
                            <span className="font-sans font-medium text-[var(--workspace-terracotta)]">
                              Female (XX):
                            </span>
                            {lb.sexSplitOutcomes.female.map((o) => (
                              <div key={`f-${o.genotype}`} className={SPREAD_ROW}>
                                <span className="truncate">{o.displayLabel || o.genotype}</span>
                                <span>{o.probabilityPercent}%</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="font-mono text-[11px] text-[var(--workspace-muted)] space-y-0.5 tabular-nums">
                          {lb.outcomes.map((o) => (
                            <div key={o.genotype} className={SPREAD_ROW}>
                              <span className="truncate" title={o.displayLabel || o.genotype}>
                                {o.displayLabel || o.genotype}
                              </span>
                              <span className="shrink-0">{o.probabilityPercent}%</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {lb.uncertaintyNote && (
                        <div className="text-[10px] text-[var(--workspace-muted)] leading-snug">
                          {lb.uncertaintyNote}
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          );
        })()}
      </section>
    </>
  );
}
