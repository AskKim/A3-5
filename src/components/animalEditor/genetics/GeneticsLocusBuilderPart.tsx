/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The locus-by-locus genotype builder in the animal editor's genetics section.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Writes each locus allele pair into the genotype string through `setLocusInGenotypeString`.
 */
import { setLocusInGenotypeString } from '../../../domain/geneticsEngine';
import { CARD_BODY_CLASS, INK_SEMIBOLD_CLASS, MONO_INPUT_SMALL_CLASS } from '../animalEditorClasses';
import type { AnimalEditorGeneticsSectionProps, H } from './shared';

export function GeneticsLocusBuilderPart(props: AnimalEditorGeneticsSectionProps & H) {
  const {
    speciesProfile,
    sex,
    speciesGeneticsSpec,
    parsedLocusPairsByCode,
    genotypeRaw,
    setGenotypeRaw,
    showLocusBuilder,
  } = props;

  return (
    <>
  {speciesGeneticsSpec && showLocusBuilder && (
    <div className={CARD_BODY_CLASS}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={INK_SEMIBOLD_CLASS}>
          {speciesProfile.name} Locus Allele Builder
        </span>
        {genotypeRaw.trim() && (
          <button
            type="button"
            onClick={() => setGenotypeRaw('')}
            className="text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] underline"
          >
            Clear all loci
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {speciesGeneticsSpec.loci.map((locusDef) => {
          const pair = parsedLocusPairsByCode.get(locusDef.locus);
          const isXLinkedMale =
            locusDef.inheritanceMode === 'x_linked' && sex === 'Male';
          const a1 = pair?.allele1 || '_';
          const a2 = isXLinkedMale ? 'Y' : pair?.allele2 || '_';
          const modeNote =
            locusDef.inheritanceMode === 'x_linked'
              ? 'X-linked'
              : locusDef.inheritanceMode === 'codominant'
              ? 'Codominant'
              : locusDef.inheritanceMode === 'incomplete_dominant'
              ? 'Incomplete dom.'
              : '';

          const renderGeneticsAlleleOptions = () => (
            <>
              <option value="_">_ (Unverified)</option>
              {locusDef.alleles.map((al) => (
                <option key={al} value={al}>
                  {al}
                </option>
              ))}
            </>
          );

          return (
            <div
              key={locusDef.locus}
              className="p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-[var(--workspace-ink)] truncate">
                  <span className="font-mono">{locusDef.locus}</span> · {locusDef.name}
                </span>
                {modeNote && (
                  <span className="text-[10px] text-[var(--workspace-muted)] shrink-0">
                    {modeNote}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label={`${locusDef.name} allele 1`}
                  value={a1}
                  onChange={(e) =>
                    setGenotypeRaw((prev) =>
                      setLocusInGenotypeString(
                        prev,
                        locusDef.locus,
                        e.target.value,
                        a2,
                        speciesProfile.name,
                        sex
                      )
                    )
                  }
                  className={MONO_INPUT_SMALL_CLASS}
                >
                  {renderGeneticsAlleleOptions()}
                </select>
                {isXLinkedMale ? (
                  <span className="min-h-[34px] px-2.5 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono text-[var(--workspace-muted)] inline-flex items-center">
                    Y
                  </span>
                ) : (
                  <select
                    aria-label={`${locusDef.name} allele 2`}
                    value={a2}
                    onChange={(e) =>
                      setGenotypeRaw((prev) =>
                        setLocusInGenotypeString(
                          prev,
                          locusDef.locus,
                          a1,
                          e.target.value,
                          speciesProfile.name,
                          sex
                        )
                      )
                    }
                    className={MONO_INPUT_SMALL_CLASS}
                  >
                    {renderGeneticsAlleleOptions()}
                  </select>
                )}
              </div>
              <p className="text-[10px] text-[var(--workspace-muted)] leading-snug">
                {locusDef.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  )}
    </>
  );
};
