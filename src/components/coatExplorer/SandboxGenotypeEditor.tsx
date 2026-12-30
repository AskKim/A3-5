/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The single-genotype editor for the Coat Explorer Sandbox: seed from the herd, load a variety preset, see the live coat prediction and pick locus alleles.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Genotype editor split from `src/components/CoatExplorerSandbox.tsx`. The host keeps the raw
 * genotype, mode and species-reset state; this part keeps only its own preset staging, locus-grid
 * and helper-dialog state, mounted where the host renders it.
 */

import { AlertTriangle, HelpCircle, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSpeciesReset } from '../../hooks/useSpeciesReset';
import {
  buildPresetGenotypeWithConfirmations,
  parseGenotypeString,
  setLocusInGenotypeString,
  type SpeciesGeneticsSpec,
  type VarietyPresetDefinition,
} from '../../domain/geneticsEngine';
import type { SingleGenotypeEvaluation } from '../../domain/genetics/pairingSimulation';
import type { Animal, BiologicalSex, SpeciesProfile } from '../../domain/models';
import { VarietyIdentifierModal } from '../common/VarietyIdentifierModal';

const LOCUS_SELECT_CLASS: string =
  'flex-1 min-w-0 min-h-[32px] px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono';

interface SandboxGenotypeEditorProps {
  idPrefix: string;
  title: string;
  accentTone: 'neutral' | 'sire' | 'dam';
  speciesProfile: SpeciesProfile;
  spec: SpeciesGeneticsSpec;
  varietyPresets: VarietyPresetDefinition[];
  herdPool: Animal[];
  genotypeRaw: string;
  sex: BiologicalSex;
  onChangeGenotype: (next: string) => void;
  evaluation: SingleGenotypeEvaluation;
  compactGrid?: boolean;
}

export function SandboxGenotypeEditor({
  idPrefix,
  title,
  accentTone,
  speciesProfile,
  spec,
  varietyPresets,
  herdPool,
  genotypeRaw,
  sex,
  onChangeGenotype,
  evaluation,
  compactGrid = false,
}: SandboxGenotypeEditorProps) {
  const [stagedPreset, setStagedPreset] = useState<VarietyPresetDefinition | null>(null);
  const [stagedChecks, setStagedChecks] = useState<Record<string, boolean>>({});
  const [showLocusGrid, setShowLocusGrid] = useState(true);
  const [varietyHelperOpen, setVarietyHelperOpen] = useState(false);

  useSpeciesReset(speciesProfile.name, () => {
    setStagedPreset(null);
    setStagedChecks({});
    setVarietyHelperOpen(false);
  });

  const parsedByLocus = useMemo(() => {
    const map = new Map<string, { allele1: string; allele2: string }>();
    for (const pair of parseGenotypeString(genotypeRaw, speciesProfile.name)) {
      map.set(pair.locus, { allele1: pair.allele1 || '_', allele2: pair.allele2 || '_' });
    }
    return map;
  }, [genotypeRaw, speciesProfile.name]);

  const handleSelectPreset = (varietyName: string) => {
    if (!varietyName) return;
    const preset = varietyPresets.find((p) => p.variety === varietyName);
    if (!preset) return;
    if (preset.optionalConfirmations && preset.optionalConfirmations.length > 0) {
      setStagedPreset(preset);
      setStagedChecks({});
    } else {
      setStagedPreset(null);
      setStagedChecks({});
      onChangeGenotype(preset.conservativeGenotype);
    }
  };

  const applyCoatExplorerPreset = () => {
    if (!stagedPreset) return;
    const confirmedLoci = Object.entries(stagedChecks)
      .filter(([, checked]) => checked)
      .map(([locus]) => locus);
    onChangeGenotype(
      buildPresetGenotypeWithConfirmations(stagedPreset, confirmedLoci, speciesProfile.name)
    );
    setStagedPreset(null);
    setStagedChecks({});
  };

  const handleSeedFromHerd = (animalId: string) => {
    if (!animalId) return;
    const picked = herdPool.find((a) => a.id === animalId);
    if (!picked) return;
    setStagedPreset(null);
    onChangeGenotype(picked.genotypeRaw || '');
  };

  const borderClass =
    accentTone === 'sire'
      ? 'border-[var(--workspace-slate)]/50'
      : accentTone === 'dam'
      ? 'border-[var(--workspace-terracotta)]/50'
      : 'border-[var(--workspace-border)]';

  const titleColorClass =
    accentTone === 'sire'
      ? 'text-[var(--workspace-slate)]'
      : accentTone === 'dam'
      ? 'text-[var(--workspace-terracotta)]'
      : 'text-[var(--workspace-ink)]';

  return (
    <div className={`p-4 rounded-xl bg-[var(--workspace-canvas)] border ${borderClass} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className={`text-xs font-semibold ${titleColorClass}`}>{title}</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {herdPool.length > 0 && (
            <select
              aria-label={`Copy genotype from ${speciesProfile.name} herd for ${title}`}
              value=""
              onChange={(e) => handleSeedFromHerd(e.target.value)}
              className="min-h-[32px] max-w-[190px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px]"
            >
              <option value="">Seed from herd...</option>
              {herdPool.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.tattoo || 'No ID'})
                  {a.genotypeRaw ? ` · ${a.genotypeRaw}` : ' · no genotype'}
                </option>
              ))}
            </select>
          )}
          {varietyPresets.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setVarietyHelperOpen(true)}
                className="min-h-11 px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium text-[var(--workspace-ink)] inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                Help identify color
              </button>
              <select
                aria-label={`Load variety preset for ${title}`}
                value=""
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="min-h-11 max-w-[200px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px]"
              >
                <option value="">Variety preset...</option>
                {varietyPresets.map((preset) => (
                  <option key={preset.variety} value={preset.variety}>
                    {preset.variety} ({preset.conservativeGenotype})
                  </option>
                ))}
              </select>
              <VarietyIdentifierModal
                open={varietyHelperOpen}
                onClose={() => setVarietyHelperOpen(false)}
                speciesName={speciesProfile.name}
                varietyPresets={varietyPresets}
                onSelectVariety={(variety) => handleSelectPreset(variety)}
              />
            </>
          )}
          {genotypeRaw.trim() && (
            <button
              type="button"
              onClick={() => {
                setStagedPreset(null);
                onChangeGenotype('');
              }}
              className="min-h-[32px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>

      {stagedPreset && (
        <div className="p-3 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-sage)] space-y-2 text-xs">
          <div className="font-semibold text-[var(--workspace-ink)]">
            Verify Optional Modifiers for &ldquo;{stagedPreset.variety}&rdquo;
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)]">
            Preview:{' '}
            <code className="font-mono text-[var(--workspace-ink)]">
              {buildPresetGenotypeWithConfirmations(
                stagedPreset,
                Object.entries(stagedChecks)
                  .filter(([, checked]) => checked)
                  .map(([locus]) => locus),
                speciesProfile.name
              )}
            </code>
          </div>
          {(stagedPreset.optionalConfirmations || []).map((opt) => (
            <label
              key={opt.locus}
              className="flex items-start gap-2 p-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(stagedChecks[opt.locus])}
                onChange={(e) =>
                  setStagedChecks((prev) => ({
                    ...prev,
                    [opt.locus]: e.target.checked,
                  }))
                }
                className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
              />
              <span>
                <strong className="text-[var(--workspace-ink)]">{opt.label}</strong>
                <span className="block text-[11px] text-[var(--workspace-muted)] mt-0.5">
                  {opt.explanation}
                </span>
              </span>
            </label>
          ))}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setStagedPreset(null);
                setStagedChecks({});
              }}
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyCoatExplorerPreset}
              className="min-h-[32px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
            >
              Apply Preset
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <label htmlFor={`${idPrefix}-raw`} className="sr-only">
            {title} shorthand genotype
          </label>
          <input
            id={`${idPrefix}-raw`}
            type="text"
            placeholder={
              varietyPresets[0]?.conservativeGenotype ||
              spec.loci.map(() => '__').join(' ')
            }
            value={genotypeRaw}
            onChange={(e) => onChangeGenotype(e.target.value)}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowLocusGrid((v) => !v)}
          aria-expanded={showLocusGrid}
          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap"
        >
          {showLocusGrid ? 'Hide Loci' : `Edit ${spec.loci.length} Loci`}
        </button>
      </div>

      <div className="p-3 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2 text-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="text-[11px] text-[var(--workspace-muted)]">Predicted Coat:</span>{' '}
            <span
              className={`font-semibold ${
                evaluation.hasInsufficientLoci
                  ? 'text-[var(--workspace-muted)]'
                  : 'text-[var(--workspace-ink)]'
              }`}
            >
              {evaluation.predictedVariety}
            </span>
          </div>
          {!evaluation.hasInsufficientLoci && evaluation.normalizedGenotype && (
            <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
              {evaluation.normalizedGenotype}
            </span>
          )}
        </div>

        {!evaluation.hasInsufficientLoci && evaluation.unverifiedCoreLoci.length > 0 && (
          <div className="text-[11px] text-[var(--workspace-terracotta)]">
            Unverified core loci ({evaluation.unverifiedCoreLoci.join(', ')}) — prediction assumes
            dominant/default expression where blank.
          </div>
        )}

        {evaluation.recessiveCarriers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[10px] font-medium text-[var(--workspace-muted)]">
              Hidden / Heterozygous Carriers:
            </span>
            {evaluation.recessiveCarriers.map((c) => (
              <span
                key={`${c.locus}-${c.allele}`}
                title={`${c.locusName} (${c.pair}): ${c.description}`}
                className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 font-mono text-[10px] text-[var(--workspace-ink)]"
              >
                {c.locus}: carries {c.allele} ({c.pair})
              </span>
            ))}
          </div>
        )}

        {evaluation.healthAlerts.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {evaluation.healthAlerts.map((alert, idx) => (
              <div
                key={`${alert.title}-${idx}`}
                className={`p-2 rounded-lg border text-[11px] ${
                  alert.severity === 'danger'
                    ? 'bg-[var(--workspace-danger)]/10 border-[var(--workspace-danger)] text-[var(--workspace-ink)]'
                    : alert.severity === 'warning'
                    ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
                    : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] text-[var(--workspace-muted)]'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  {alert.severity !== 'info' && (
                    <AlertTriangle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        alert.severity === 'danger'
                          ? 'text-[var(--workspace-danger)]'
                          : 'text-[var(--workspace-terracotta)]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{alert.title}</span>
                </div>
                <p className="text-[10px] text-[var(--workspace-muted)] mt-0.5">{alert.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {showLocusGrid && (
        <div
          className={`grid gap-2 ${
            compactGrid
              ? 'grid-cols-2 sm:grid-cols-3'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
          }`}
        >
          {spec.loci.map((locusDef) => {
            const pair = parsedByLocus.get(locusDef.locus);
            const isXLinkedMale = locusDef.inheritanceMode === 'x_linked' && sex === 'Male';
            const a1 = pair?.allele1 || '_';
            const a2 = isXLinkedMale ? 'Y' : pair?.allele2 || '_';

            // Both allele selects list the same options from the same locus, so one renderer keeps
            // the two lists from drifting apart. It reads `locusDef` only.
            const renderSandboxAlleleOptions = () => (
              <>
                <option value="_">_</option>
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
                title={locusDef.description}
                className="p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1"
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold text-[var(--workspace-ink)] truncate">
                    <span className="font-mono">{locusDef.locus}</span> · {locusDef.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <select
                    aria-label={`${title} ${locusDef.name} allele 1`}
                    value={a1}
                    onChange={(e) =>
                      onChangeGenotype(
                        setLocusInGenotypeString(
                          genotypeRaw,
                          locusDef.locus,
                          e.target.value,
                          a2,
                          speciesProfile.name,
                          sex
                        )
                      )
                    }
                    className={LOCUS_SELECT_CLASS}
                  >
                    {renderSandboxAlleleOptions()}
                  </select>
                  {isXLinkedMale ? (
                    <span className="min-h-[32px] px-2 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono text-[var(--workspace-muted)] inline-flex items-center">
                      Y
                    </span>
                  ) : (
                    <select
                      aria-label={`${title} ${locusDef.name} allele 2`}
                      value={a2}
                      onChange={(e) =>
                        onChangeGenotype(
                          setLocusInGenotypeString(
                            genotypeRaw,
                            locusDef.locus,
                            a1,
                            e.target.value,
                            speciesProfile.name,
                            sex
                          )
                        )
                      }
                      className={LOCUS_SELECT_CLASS}
                    >
                      {renderSandboxAlleleOptions()}
                    </select>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
