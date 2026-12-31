/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows one animal's founder contributions, founder balance and ranked ancestor list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pedigree-mode founder contribution section split from `src/components/FounderAndHeritabilityPanel.tsx`.
 */

import { GitBranch } from 'lucide-react';
import type { Animal, SpeciesProfile } from '../../domain/models';
import type {
  analyzeAnimalFounderContributions,
  analyzeSpeciesFounderLoss,
} from '../../domain/pedigreeAnalytics';

interface FounderPedigreeSectionProps {
  subject: Animal;
  speciesProfile: SpeciesProfile;
  ancestorScope: 'founders' | 'all_ancestors';
  onAncestorScopeChange: (scope: 'founders' | 'all_ancestors') => void;
  subjectAnalysis: ReturnType<typeof analyzeAnimalFounderContributions>;
  founderLossReport: ReturnType<typeof analyzeSpeciesFounderLoss>;
  onSelectAnimal?: (animalId: string) => void;
}

export function FounderPedigreeSection({
  subject,
  speciesProfile,
  ancestorScope,
  onAncestorScopeChange,
  subjectAnalysis,
  founderLossReport,
  onSelectAnimal,
}: FounderPedigreeSectionProps) {
  const rows =
    ancestorScope === 'founders'
      ? subjectAnalysis.founders
      : subjectAnalysis.topAncestors.slice(0, 16);

  return (
    <section
      aria-label={`${subject.name} Founder Contributions & Species Diversity`}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            Founder Contributions &amp; Genetic Bottleneck Analysis
          </h2>
          <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
            Exact path-summed ancestor fractions (0.5^depth) and Lacy effective founders (
            <span className="font-mono">fe = 1 / Σpᵢ²</span>) for{' '}
            <strong className="text-[var(--workspace-ink)]">{subject.name}</strong>
          </p>
        </div>

        <div className="inline-flex flex-wrap max-w-full p-0.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <button
            type="button"
            aria-pressed={ancestorScope === 'founders'}
            onClick={() => onAncestorScopeChange('founders')}
            className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              ancestorScope === 'founders'
                ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                : 'text-[var(--workspace-muted)]'
            }`}
          >
            Founders ({subjectAnalysis.founders.length})
          </button>
          <button
            type="button"
            aria-pressed={ancestorScope === 'all_ancestors'}
            onClick={() => onAncestorScopeChange('all_ancestors')}
            className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              ancestorScope === 'all_ancestors'
                ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                : 'text-[var(--workspace-muted)]'
            }`}
          >
            Top Ancestors ({subjectAnalysis.topAncestors.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">Effective Founders (fe)</div>
          <div className="font-mono text-xl font-semibold tabular-nums mt-0.5">
            {subjectAnalysis.effectiveFoundersFe > 0
              ? subjectAnalysis.effectiveFoundersFe.toFixed(2)
              : '0.00'}
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
            of {subjectAnalysis.knownFounderCount} known founders
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">Founder Balance (fe / Nf)</div>
          <div className="font-mono text-xl font-semibold tabular-nums mt-0.5">
            {Math.round(subjectAnalysis.founderBalanceRatio * 100)}%
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
            Top share: {subjectAnalysis.dominantFounderSharePercent.toFixed(1)}%
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">Known vs Unknown Lineage</div>
          <div className="font-mono text-xl font-semibold tabular-nums mt-0.5">
            {subjectAnalysis.knownLineagePercent.toFixed(1)}%
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
            {subjectAnalysis.unknownOriginPercent.toFixed(1)}% unrecorded branches
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">
            {speciesProfile.name} Founder Loss
          </div>
          <div className="font-mono text-xl font-semibold tabular-nums mt-0.5">
            {founderLossReport.founderLossPercent.toFixed(0)}%
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
            {founderLossReport.lostFoundersCount} lost · {founderLossReport.endangeredFoundersCount} endangered
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">
          {subject.name} has no recorded ancestors in the current {speciesProfile.name} herd map,
          so it registers as a base founder (100% own line). Link parents in the tree above to trace
          founder contributions.
        </p>
      ) : (
        <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)]/50">
          {rows.map((entry) => {
            const barWidth = Math.min(100, Math.max(2, entry.contributionPercent));
            return (
              <div
                key={entry.animal.id}
                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {onSelectAnimal ? (
                      <button
                        type="button"
                        onClick={() => onSelectAnimal(entry.animal.id)}
                        className="font-semibold text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)] underline decoration-dotted underline-offset-2 truncate inline-flex items-center min-h-[24px]"
                      >
                        {entry.animal.name}
                      </button>
                    ) : (
                      <span className="font-semibold text-[var(--workspace-ink)] truncate">
                        {entry.animal.name}
                      </span>
                    )}
                    {entry.animal.tattoo && (
                      <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                        {entry.animal.tattoo}
                      </span>
                    )}
                    <span className="text-[11px] text-[var(--workspace-muted)]">
                      {entry.isFounder ? 'Founder' : `Gen ${entry.minDepth}`} ·{' '}
                      {entry.appearances} path{entry.appearances === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--workspace-subtle)] overflow-hidden flex">
                    {entry.sireLinePercent > 0 && (
                      <div
                        className="h-full bg-[var(--workspace-sage)]"
                        style={{
                          width: `${Math.min(100, (entry.sireLinePercent / Math.max(0.01, entry.contributionPercent)) * barWidth)}%`,
                        }}
                        title={`Sire line: ${entry.sireLinePercent.toFixed(1)}%`}
                      />
                    )}
                    {entry.damLinePercent > 0 && (
                      <div
                        className="h-full bg-[var(--workspace-terracotta)]"
                        style={{
                          width: `${Math.min(100, (entry.damLinePercent / Math.max(0.01, entry.contributionPercent)) * barWidth)}%`,
                        }}
                        title={`Dam line: ${entry.damLinePercent.toFixed(1)}%`}
                      />
                    )}
                  </div>
                </div>

                <div className="text-right font-mono text-xs tabular-nums shrink-0 space-y-0.5">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    {entry.contributionPercent.toFixed(2)}%
                  </div>
                  <div className="text-[10px] text-[var(--workspace-muted)]">
                    ♂ {entry.sireLinePercent.toFixed(1)}% · ♀ {entry.damLinePercent.toFixed(1)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
