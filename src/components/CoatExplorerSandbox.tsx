/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A what-if playground: try hypothetical pairings and see which coat colors could come out.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive "What-If" Genetic Variety & Coat Explorer Sandbox host (`src/components/CoatExplorerSandbox.tsx`);
 * the genotype editor lives in `./coatExplorer/SandboxGenotypeEditor`.
 *
 * Lets breeders experiment with hypothetical loci combinations, variety presets, and What-If
 * Sire × Dam Punnett crosses inside Breeding Lab without creating temporary animal records.
 * Strictly ephemeral React state — never writes to IndexedDB/SQLite or `useWorkspaceStore`.
 */

import { ArrowLeftRight, ChevronDown, ChevronUp, Dna, Sparkles } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { useSpeciesReset } from '../hooks/useSpeciesReset';
import { getGeneticsSpecForSpecies, getSpeciesVarietyPresets } from '../domain/geneticsEngine';
import {
  buildSandboxHypotheticalAnimal,
  evaluateSingleGenotypeSandbox,
  simulatePairingGenetics,
} from '../domain/genetics/pairingSimulation';
import { Animal, BiologicalSex, getSpeciesParentLabels, SpeciesProfile } from '../domain/models';
import { ColorGeneticsNotice } from './ColorGeneticsNotice';
import { SandboxGenotypeEditor } from './coatExplorer/SandboxGenotypeEditor';

type SandboxMode = 'single' | 'cross';

interface CoatExplorerSandboxProps {
  speciesProfile: SpeciesProfile;
  males: Animal[];
  females: Animal[];
  activeSire?: Animal;
  activeDam?: Animal;
}

interface CrossOutcomeRow {
  genotype: string;
  displayLabel?: string;
  probabilityPercent: number;
}

function crossSexOutcomeRows(prefix: 'm' | 'f', outcomes: CrossOutcomeRow[]) {
  return outcomes.map((o) => (
    <div key={`${prefix}-${o.genotype}`} className="flex justify-between gap-2">
      <span className="truncate">{o.displayLabel || o.genotype}</span>
      <span>{o.probabilityPercent}%</span>
    </div>
  ));
}

function sandboxModeButtonClass(active: boolean): string {
  return active
    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]';
}

export function CoatExplorerSandbox({
  speciesProfile,
  males,
  females,
  activeSire,
  activeDam,
}: CoatExplorerSandboxProps) {
  const baseId = useId();
  const [isExpanded, setIsExpanded] = useState(true);
  const [mode, setMode] = useState<SandboxMode>('single');
  const [singleSex, setSingleSex] = useState<BiologicalSex>('Female');

  const spec = useMemo(
    () => getGeneticsSpecForSpecies(speciesProfile.name),
    [speciesProfile.name]
  );
  const varietyPresets = useMemo(
    () => getSpeciesVarietyPresets(speciesProfile.name),
    [speciesProfile.name]
  );

  const defaultSingleRaw = varietyPresets[0]?.conservativeGenotype || '';
  const defaultSireRaw = varietyPresets[0]?.conservativeGenotype || '';
  const defaultDamRaw =
    varietyPresets[1]?.conservativeGenotype || varietyPresets[0]?.conservativeGenotype || '';

  const [singleRaw, setSingleRaw] = useState<string>(defaultSingleRaw);
  const [sireRaw, setSireRaw] = useState<string>(defaultSireRaw);
  const [damRaw, setDamRaw] = useState<string>(defaultDamRaw);
  const [customNotesRaw, setCustomNotesRaw] = useState<string>('');

  useSpeciesReset(speciesProfile.name, () => {
    const nextPresets = getSpeciesVarietyPresets(speciesProfile.name);
    setSingleRaw(nextPresets[0]?.conservativeGenotype || '');
    setSireRaw(nextPresets[0]?.conservativeGenotype || '');
    setDamRaw(nextPresets[1]?.conservativeGenotype || nextPresets[0]?.conservativeGenotype || '');
    setCustomNotesRaw('');
  });

  const allHerdPool = useMemo(() => [...females, ...males], [females, males]);

  const singleEval = useMemo(
    () => evaluateSingleGenotypeSandbox(singleRaw, speciesProfile.name, singleSex),
    [singleRaw, speciesProfile.name, singleSex]
  );

  const sireEval = useMemo(
    () => evaluateSingleGenotypeSandbox(sireRaw, speciesProfile.name, 'Male'),
    [sireRaw, speciesProfile.name]
  );

  const damEval = useMemo(
    () => evaluateSingleGenotypeSandbox(damRaw, speciesProfile.name, 'Female'),
    [damRaw, speciesProfile.name]
  );

  const hasXLinkedLocus = useMemo(
    () => Boolean(spec?.loci.some((l) => l.inheritanceMode === 'x_linked')),
    [spec]
  );

  const crossSimulation = useMemo(() => {
    if (!spec || mode !== 'cross') return null;
    const hypoSire = buildSandboxHypotheticalAnimal({
      id: '__sandbox_sire__',
      name: `Hypothetical ${speciesProfile.maleLabel}`,
      speciesName: speciesProfile.name,
      sex: 'Male',
      genotypeRaw: sireRaw,
    });
    const hypoDam = buildSandboxHypotheticalAnimal({
      id: '__sandbox_dam__',
      name: `Hypothetical ${speciesProfile.femaleLabel}`,
      speciesName: speciesProfile.name,
      sex: 'Female',
      genotypeRaw: damRaw,
    });
    return simulatePairingGenetics(hypoSire, hypoDam, speciesProfile.name);
  }, [spec, mode, speciesProfile.name, speciesProfile.maleLabel, speciesProfile.femaleLabel, sireRaw, damRaw]);

  const canSeedFromActiveLogger = Boolean(
    activeSire?.genotypeRaw?.trim() || activeDam?.genotypeRaw?.trim()
  );

  const handleSeedBothFromLogger = () => {
    if (activeSire?.genotypeRaw?.trim()) setSireRaw(activeSire.genotypeRaw);
    if (activeDam?.genotypeRaw?.trim()) setDamRaw(activeDam.genotypeRaw);
    setMode('cross');
    setIsExpanded(true);
  };

  const handleSwapParents = () => {
    const prevSire = sireRaw;
    const prevDam = damRaw;
    setSireRaw(prevDam);
    setDamRaw(prevSire);
  };

  return (
    <section
      aria-label="Genetic Variety and Coat Explorer Sandbox"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold inline-flex items-center gap-2">
              <Dna className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Genetic Variety &amp; Coat Explorer Sandbox
            </h2>
            <ColorGeneticsNotice compact />
          </div>
          <p className="text-xs text-[var(--workspace-muted)]">
            Experimental estimate playground for {speciesProfile.name} — try hypothetical loci,
            presets, and test crosses. Results are estimates, not facts, and nothing is saved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {spec && (
            <div
              role="group"
              aria-label="Coat Explorer Sandbox Mode"
              className="inline-flex rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-1"
            >
              <button
                type="button"
                aria-pressed={mode === 'single'}
                onClick={() => {
                  setMode('single');
                  setIsExpanded(true);
                }}
                className={`min-h-11 px-3 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${sandboxModeButtonClass(mode === 'single')}`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Single Genotype
              </button>
              <button
                type="button"
                aria-pressed={mode === 'cross'}
                onClick={() => {
                  setMode('cross');
                  setIsExpanded(true);
                }}
                className={`min-h-11 px-3 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${sandboxModeButtonClass(mode === 'cross')}`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                What-If Cross
              </button>
            </div>
          )}

          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((v) => !v)}
            className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
          >
            {isExpanded ? (
              <>
                Collapse <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                Open Sandbox <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {isExpanded && !spec && (
        <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3 text-xs">
          <p className="text-[var(--workspace-muted)]">
            <strong className="text-[var(--workspace-ink)]">{speciesProfile.name}</strong> uses custom
            species rules — built-in coat color locus presets and built-in Punnett rules are not
            applied. You can still jot temporary DNA or color notes below without saving an animal
            record.
          </p>
          <div>
            <label htmlFor={`${baseId}-custom-notes`} className="sr-only">
              Custom species scratchpad genotype notes
            </label>
            <input
              id={`${baseId}-custom-notes`}
              type="text"
              value={customNotesRaw}
              onChange={(e) => setCustomNotesRaw(e.target.value)}
              placeholder={`Temporary ${speciesProfile.name} color / DNA scratchpad (not saved)...`}
              className="w-full min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono"
            />
          </div>
        </div>
      )}

      {isExpanded && spec && mode === 'single' && (
        <div className="space-y-3">
          {hasXLinkedLocus && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--workspace-muted)] font-medium">
                Simulated Sex (for X-linked loci):
              </span>
              <div
                role="group"
                aria-label="Simulated animal sex"
                className="inline-flex rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-0.5"
              >
                {(['Female', 'Male'] as const).map((sexOpt) => (
                  <button
                    key={sexOpt}
                    type="button"
                    aria-pressed={singleSex === sexOpt}
                    onClick={() => setSingleSex(sexOpt)}
                    className={`min-h-11 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      singleSex === sexOpt
                        ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {sexOpt === 'Male' ? speciesProfile.maleLabel : speciesProfile.femaleLabel}
                  </button>
                ))}
              </div>
            </div>
          )}

          <SandboxGenotypeEditor
            idPrefix={`${baseId}-single`}
            title={`Hypothetical ${speciesProfile.name} Genotype`}
            accentTone="neutral"
            speciesProfile={speciesProfile}
            spec={spec}
            varietyPresets={varietyPresets}
            herdPool={allHerdPool}
            genotypeRaw={singleRaw}
            sex={singleSex}
            onChangeGenotype={setSingleRaw}
            evaluation={singleEval}
          />
        </div>
      )}

      {isExpanded && spec && mode === 'cross' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--workspace-muted)]">
              Tweak either parent&apos;s loci or seed from your herd to preview hypothetical Punnett
              ratios.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {canSeedFromActiveLogger && (
                <button
                  type="button"
                  onClick={handleSeedBothFromLogger}
                  className="min-h-11 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] px-2.5 py-1 text-xs font-semibold text-[var(--workspace-ink)] hover:brightness-95"
                >
                  Copy Active Logger Parents
                </button>
              )}
              <button
                type="button"
                onClick={handleSwapParents}
                className="min-h-11 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
              >
                <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                Swap Sire &amp; Dam
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <SandboxGenotypeEditor
              idPrefix={`${baseId}-sire`}
              title={`Hypothetical ${getSpeciesParentLabels(speciesProfile).sire}`}
              accentTone="sire"
              speciesProfile={speciesProfile}
              spec={spec}
              varietyPresets={varietyPresets}
              herdPool={males}
              genotypeRaw={sireRaw}
              sex="Male"
              onChangeGenotype={setSireRaw}
              evaluation={sireEval}
              compactGrid
            />
            <SandboxGenotypeEditor
              idPrefix={`${baseId}-dam`}
              title={`Hypothetical ${getSpeciesParentLabels(speciesProfile).dam}`}
              accentTone="dam"
              speciesProfile={speciesProfile}
              spec={spec}
              varietyPresets={varietyPresets}
              herdPool={females}
              genotypeRaw={damRaw}
              sex="Female"
              onChangeGenotype={setDamRaw}
              evaluation={damEval}
              compactGrid
            />
          </div>

          {crossSimulation && (
            <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[var(--workspace-ink)]">
                    What-If {crossSimulation.speciesName} Offspring Projections
                  </h3>
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Estimate only — not a fact
                  </span>
                </div>
                {crossSimulation.hasUnknownAlleles && (
                  <span className="text-xs text-[var(--workspace-terracotta)] font-medium">
                    Contains unverified &lsquo;_&rsquo; allele slots
                  </span>
                )}
              </div>

              {crossSimulation.lethalOrHealthAlerts.length > 0 && (
                <div className="space-y-2 text-xs">
                  {crossSimulation.lethalOrHealthAlerts.map((alert, idx) => (
                    <div
                      key={`${alert.title}-${idx}`}
                      className={`p-3 rounded-xl border ${
                        alert.severity === 'danger'
                          ? 'bg-[var(--workspace-danger)]/10 border-[var(--workspace-danger)]'
                          : alert.severity === 'warning'
                          ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
                          : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)]'
                      }`}
                    >
                      <div className="font-semibold text-[var(--workspace-ink)]">{alert.title}</div>
                      <p className="text-xs text-[var(--workspace-muted)] mt-0.5">{alert.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {crossSimulation.uncertainLociNotes.length > 0 && (
                <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/55 border border-[var(--workspace-terracotta)]/60 space-y-1 text-xs">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    Provisional &lsquo;_&rsquo; Loci Uncertainty ({crossSimulation.uncertainLociNotes.length})
                  </div>
                  <ul className="space-y-0.5 text-xs text-[var(--workspace-muted)] list-disc pl-4">
                    {crossSimulation.uncertainLociNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {crossSimulation.locusBreakdowns.length === 0 ? (
                <p className="text-xs text-[var(--workspace-muted)]">
                  Enter at least one shared locus on both the hypothetical Sire and Dam above to
                  compute Punnett percentages.
                </p>
              ) : (
                <>
                  {crossSimulation.predictedPhenotypes.length > 0 && (
                    <div className="space-y-1.5 text-xs">
                      {crossSimulation.predictedPhenotypes.map((ph, idx) => (
                        <div
                          key={`${ph.sexGroup || 'all'}-${ph.label}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                        >
                          <div className="min-w-0">
                            {ph.sexGroup && (
                              <><span className="font-mono text-xs text-[var(--workspace-slate)]">
                                [{ph.sexGroup}]
                              </span>{' '}</>
                            )}
                            <span className="font-medium text-[var(--workspace-ink)]">{ph.label}</span>{' '}
                            <span className="font-mono text-[var(--workspace-muted)]">
                              {ph.genotypeSummary}
                            </span>
                            {ph.hasUnknownCarrier && (
                              <>{' '}<span className="text-xs text-[var(--workspace-terracotta)]">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
                    {crossSimulation.locusBreakdowns.map((lb) => (
                      <div
                        key={lb.locus}
                        className="p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1.5"
                      >
                        <div className="font-semibold text-[var(--workspace-ink)]">
                          {lb.locusName}{' '}
                          <span className="font-mono text-[var(--workspace-muted)]">
                            ({lb.sirePair} × {lb.damPair})
                          </span>
                        </div>
                        {lb.sexSplitOutcomes ? (
                          <div className="font-mono text-xs text-[var(--workspace-muted)] space-y-1 tabular-nums">
                            <div>
                              <span className="font-sans font-medium text-[var(--workspace-slate)]">
                                Male (XY):
                              </span>
                              {crossSexOutcomeRows('m', lb.sexSplitOutcomes.male)}
                            </div>
                            <div className="border-t border-[var(--workspace-border)]/60 pt-1">
                              <span className="font-sans font-medium text-[var(--workspace-terracotta)]">
                                Female (XX):
                              </span>
                              {crossSexOutcomeRows('f', lb.sexSplitOutcomes.female)}
                            </div>
                          </div>
                        ) : (
                          <div className="font-mono text-xs text-[var(--workspace-muted)] space-y-0.5 tabular-nums">
                            {lb.outcomes.map((o) => (
                              <div key={o.genotype} className="flex justify-between gap-2">
                                <span className="truncate" title={o.displayLabel || o.genotype}>
                                  {o.displayLabel || o.genotype}
                                </span>
                                <span className="shrink-0">{o.probabilityPercent}%</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
