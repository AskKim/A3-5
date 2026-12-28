/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The coat color genotype, carrier disclosures and allele inference panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileGenetics.tsx`.
 */
import { formatClearedProofBadge } from '../../../domain/carrierGenetics';
import { formatGenotypeArray } from '../../../domain/geneticsEngine';
import { ColorGeneticsNotice } from '../../ColorGeneticsNotice';
import { ColoredGenotypeDisplay } from '../../ColoredGenotypeDisplay';
import { ModuleOwned } from '../../ModuleOwned';
import type { AnimalProfileViewDeps } from './types';
import { CLASSES } from './classes';
import { BUTTON_PROPS } from './helpers';

export function renderAnimalProfileGenetics(
  deps: AnimalProfileViewDeps,
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  inlineAnimalLock: AnimalProfileViewDeps['inlineAnimalLock'],
  onSaveAnimal: AnimalProfileViewDeps['onSaveAnimal']
) {
  const { activeCarriers, activeLineageAnalysis, alleleInference, speciesGeneticsSpec } = deps;
  return (
    /* Coat Color Genotype, Carrier Disclosures & Allele Inference Panel */
    <ModuleOwned moduleId="genetics" label="Animal Genetics & Carrier Disclosures">
    {(activeAnimal.genotypeRaw ||
      activeAnimal.genotype.length > 0 ||
      speciesGeneticsSpec ||
      activeAnimal.rufusLevel ||
      activeCarriers.hasAny ||
      Boolean(activeLineageAnalysis?.hasAnyLineagePotential) ||
      (activeLineageAnalysis?.genotypeCleared.length ?? 0) > 0 ||
      (activeLineageAnalysis?.blockedBranches.length ?? 0) > 0) && (
      <div className={CLASSES.h}>
        <div className={CLASSES.g}>
          <div className={CLASSES.s}>
            <h3 className="text-sm font-semibold">
              Genetics, Carrier Disclosures &amp; Allele Inference
            </h3>
            <ColorGeneticsNotice compact />
          </div>
          {alleleInference && alleleInference.notes.length > 0 && (
            <button
              {...BUTTON_PROPS}
              disabled={inlineAnimalLock.isKeyLocked(`alleles-${activeAnimal.id}`)}
              onClick={() =>
                void inlineAnimalLock.runKeyLocked(`alleles-${activeAnimal.id}`, () =>
                  onSaveAnimal({
                    ...activeAnimal,
                    genotype: alleleInference.updatedPairs,
                    genotypeRaw: alleleInference.formatted,
                  })
                )
              }
              className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-60"
            >
              Save Inferred Alleles ({alleleInference.notes.length})
            </button>
          )}
        </div>

        {(activeAnimal.genotypeRaw ||
          activeAnimal.genotype.length > 0 ||
          speciesGeneticsSpec ||
          activeAnimal.rufusLevel) && (
          <div className="flex flex-wrap items-start justify-between gap-3 px-3 py-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm">
            <ColoredGenotypeDisplay
              provenance={deps.activeAlleleProvenance}
              fallbackText={
                activeAnimal.genotypeRaw ||
                formatGenotypeArray(activeAnimal.genotype) ||
                'No loci entered yet. Open Edit Details to add them.'
              }
              showLegend
            />
            {activeAnimal.rufusLevel && (
              <span className="text-xs font-medium text-[var(--workspace-terracotta)] shrink-0">
                Rufus Intensity: {activeAnimal.rufusLevel}
              </span>
            )}
          </div>
        )}

        {(activeCarriers.hasAny || (activeLineageAnalysis?.genotypeCleared.length ?? 0) > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className={CLASSES.e}>
              <div className={CLASSES.m}>Confirmed Carrier Of</div>
              <div className="mt-1 font-medium text-[var(--workspace-ink)]">
                {activeCarriers.confirmed.length > 0
                  ? activeCarriers.confirmed.join(', ')
                  : 'None recorded'}
              </div>
            </div>
            <div className={CLASSES.e}>
              <div className={CLASSES.m}>Suspected Carrier Of</div>
              <div className="mt-1 font-medium text-[var(--workspace-terracotta)]">
                {activeCarriers.suspected.length > 0
                  ? activeCarriers.suspected.join(', ')
                  : 'None recorded'}
              </div>
            </div>
            <div className={CLASSES.e}>
              <div className={CLASSES.m}>
                Cleared / Verified Non-Carrier
              </div>
              <div className="mt-1 font-medium text-[var(--workspace-sage)]">
                {activeCarriers.cleared.length > 0 ||
                (activeLineageAnalysis?.genotypeCleared.length ?? 0) > 0
                  ? [
                      ...activeCarriers.cleared.map(
                        (c) => `${c.trait} (${formatClearedProofBadge(c)})`
                      ),
                      ...(activeLineageAnalysis?.genotypeCleared || []).map(
                        (g) => `${g.trait} (${g.pair})`
                      ),
                    ].join(', ')
                  : 'None recorded'}
              </div>
            </div>
          </div>
        )}

        {activeLineageAnalysis && activeLineageAnalysis.lineagePotential.length > 0 && (
          <div className="px-3 py-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)]/60 border border-[var(--workspace-terracotta)]/70 text-xs space-y-1">
            <div className={CLASSES.i}>
              Lineage Potential Carriers (Inherited from Uncleared Pedigree Branches)
            </div>
            {activeLineageAnalysis.lineagePotential.map((lp) => (
              <div key={lp.trait} className={CLASSES.n}>
                <span className="font-medium">{lp.trait}</span>{' '}
                <span className={CLASSES.d}>
                  via {lp.viaBranches.join(' & ')} line (
                  {lp.sourceAncestors
                    .slice(0, 2)
                    .map((s) => `${s.name} [Gen ${s.generation}, ${s.status}]`)
                    .join(', ')}
                  )
                </span>
              </div>
            ))}
          </div>
        )}

        {activeLineageAnalysis && activeLineageAnalysis.blockedBranches.length > 0 && (
          <div className="px-3 py-2 rounded-xl bg-[var(--workspace-sage-tint)]/60 border border-[var(--workspace-sage)]/70 text-xs space-y-0.5">
            <div className="font-medium text-[var(--workspace-ink)]">
              Cleared Pedigree Branch Firewalls Active
            </div>
            {activeLineageAnalysis.blockedBranches.map((blk, i) => (
              <div
                key={`${blk.branch}-${blk.trait}-${i}`}
                className={CLASSES.l}
              >
                {blk.trait} on {blk.branch} line stopped by{' '}
                <strong className={CLASSES.n}>{blk.clearedByName}</strong> (
                {blk.proofLabel})
              </div>
            ))}
          </div>
        )}

        {alleleInference && alleleInference.notes.length > 0 && (
          <div className="space-y-1 text-xs text-[var(--workspace-sage)]">
            {alleleInference.notes.map((n) => {
              const locusDef = speciesGeneticsSpec?.loci.find((l) => l.locus === n.locus);
              return (
                <div key={`${n.locus}-${n.before}-${n.after}-${n.reason}`}>
                  Inferred {locusDef ? `${locusDef.name} (${n.locus})` : n.locus}:{' '}
                  <span className="font-mono">{n.before}</span> →{' '}
                  <span className="font-mono font-semibold">{n.after}</span> — {n.reason}
                </div>
              );
            })}
          </div>
        )}

        {alleleInference && alleleInference.conflicts.length > 0 && (
          <div className="space-y-1 text-xs text-[var(--workspace-danger)] font-medium">
            {alleleInference.conflicts.map((c) => (
              <div key={c}>Genetic Conflict: {c}</div>
            ))}
          </div>
        )}
      </div>
    )}
    </ModuleOwned>
  );
}
