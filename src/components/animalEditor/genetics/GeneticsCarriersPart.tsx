/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The carrier-trait fields and clearance proofs inside the animal editor's genetics section.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders suspected and confirmed carrier pickers and the cleared-carrier proof rows from the section props.
 */
import { reconcileCarrierTraitLists } from '../../../domain/carrierGenetics';
import { CLEARED_CARRIER_PROOF_LABELS, ClearedCarrierProofType } from '../../../domain/models';
import { CarrierTraitCombobox } from '../../CarrierTraitCombobox';
import { MUTED_TEXT_11_CLASS, MUTED_TEXT_XS_MEDIUM_CLASS } from '../animalEditorClasses';
import type { AnimalEditorGeneticsSectionProps, H } from './shared';

export function GeneticsCarriersPart(props: AnimalEditorGeneticsSectionProps & H) {
  const {
    carrierTraitSuggestions,
    suspectedCarrierOf,
    setSuspectedCarrierOf,
    confirmedCarrierOf,
    setConfirmedCarrierOf,
    clearedCarrierOf,
    setClearedCarrierOf,
    handleClearedTraitsChange,
    updateClearedProof,
    liveHomozygousClearances,
  } = props;

  return (
  <div className="pt-2 space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <span className={MUTED_TEXT_XS_MEDIUM_CLASS}>
        Hidden Genetic Traits, Carrier Disclosures &amp; Branch Clearances
      </span>
      <span className={MUTED_TEXT_11_CLASS}>
        Displayed compactly on this animal&apos;s and descendants&apos; pedigrees
      </span>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <CarrierTraitCombobox
        label="Suspected Carrier Of"
        tone="suspected"
        selected={suspectedCarrierOf}
        suggestions={carrierTraitSuggestions}
        disabledTraits={[
          ...confirmedCarrierOf,
          ...clearedCarrierOf.map((c) => c.trait),
        ]}
        disabledReason="Confirmed or Cleared"
        placeholder="Select or type suspected recessive/trait..."
        helperText="Possible carrier from lineage, phenotype clues, or partial test breedings."
        onChange={(next) => {
          const reconciled = reconcileCarrierTraitLists(
            next,
            confirmedCarrierOf,
            clearedCarrierOf
          );
          setSuspectedCarrierOf(reconciled.suspectedCarrierOf);
        }}
      />
      <CarrierTraitCombobox
        label="Confirmed Carrier Of"
        tone="confirmed"
        selected={confirmedCarrierOf}
        suggestions={carrierTraitSuggestions}
        placeholder="Select or type confirmed recessive/trait..."
        helperText="Verified via DNA test, pedigree certainty, or offspring produced."
        onChange={(next) => {
          const reconciled = reconcileCarrierTraitLists(
            suspectedCarrierOf,
            next,
            clearedCarrierOf,
            'confirmed'
          );
          setConfirmedCarrierOf(reconciled.confirmedCarrierOf);
          setSuspectedCarrierOf(reconciled.suspectedCarrierOf);
          setClearedCarrierOf(reconciled.clearedCarrierOf);
        }}
      />
    </div>

    <div className="pt-1 space-y-2">
      <CarrierTraitCombobox
        label="Cleared / Verified Non-Carrier Of (Stops Ancestral Propagation)"
        tone="cleared"
        selected={clearedCarrierOf.map((c) => c.trait)}
        suggestions={carrierTraitSuggestions}
        placeholder="Select or type trait cleared by test breeding or DNA..."
        helperText="Marks this animal proven non-carrier on its branch so earlier ancestral suspicions do not pass forward to offspring."
        onChange={handleClearedTraitsChange}
      />

      {clearedCarrierOf.length > 0 && (
        <div className="space-y-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3">
          <div className="text-[11px] font-medium text-[var(--workspace-muted)]">
            Clearance Verification Details
          </div>
          {clearedCarrierOf.map((rec) => (
            <div
              key={rec.trait}
              className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b last:border-b-0 border-[var(--workspace-border)]/60"
            >
              <span className="font-medium text-[var(--workspace-ink)]">{rec.trait}</span>
              <div className="flex items-center gap-2">
                <select
                  aria-label={`Proof type for ${rec.trait}`}
                  value={rec.proofType}
                  onChange={(e) =>
                    updateClearedProof(rec.trait, {
                      proofType: e.target.value as ClearedCarrierProofType,
                    })
                  }
                  className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                >
                  {Object.entries(CLEARED_CARRIER_PROOF_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                {rec.proofType === 'test_bred' && (
                  <label className="inline-flex items-center gap-1 text-[11px] text-[var(--workspace-muted)]">
                    <span>Matings:</span>
                    <input
                      type="number"
                      aria-label={`Test breedings count for ${rec.trait}`}
                      min="1"
                      max="99"
                      value={rec.testBreedingCount ?? 2}
                      onChange={(e) =>
                        updateClearedProof(rec.trait, {
                          testBreedingCount: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-14 min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums text-xs"
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {liveHomozygousClearances.length > 0 && (
        <p className="text-[11px] text-[var(--workspace-sage)]">
          Explicit homozygous genotype loci also clear ancestral alerts automatically:{' '}
          <span className="font-mono">
            {liveHomozygousClearances.map((g) => `${g.trait} (${g.pair})`).join(', ')}
          </span>
        </p>
      )}
    </div>
  </div>
  );
};
