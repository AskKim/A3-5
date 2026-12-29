/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The genotype field, variety helper and rufus intensity control in the animal editor's genetics section.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Parses and normalizes the genotype string and opens the guided variety identifier modal.
 */
import { HelpCircle } from 'lucide-react';
import { buildPresetGenotypeWithConfirmations, parseGenotypeStringWithUnmatchedTokens } from '../../../domain/geneticsEngine';
import { normalizeRufusLevel, RUFUS_LEVEL_OPTIONS } from '../../../domain/models';
import { ColorGeneticsNotice } from '../../ColorGeneticsNotice';
import { VarietyIdentifierModal } from '../../common/VarietyIdentifierModal';
import { CHECKBOX_CLASS, FIELD_HINT_BLOCK_CLASS, FIELD_INPUT_CLASS, FIELD_LABEL_CLASS, INK_SEMIBOLD_CLASS, MUTED_TEXT_11_CLASS, MUTED_TEXT_XS_MEDIUM_CLASS, ROW_BETWEEN_CLASS, ROW_CLASS, TEXT_INK_CLASS } from '../animalEditorClasses';
import type {
  AnimalEditorGeneticsSectionProps,
  H,
} from './shared';

export function GeneticsGenotypePart(props: AnimalEditorGeneticsSectionProps & H) {
  const {
    speciesProfile,
    baseId,
    speciesGeneticsSpec,
    speciesVarietyPresets,
    genotypeRaw,
    setGenotypeRaw,
    setVariety,
    showLocusBuilder,
    setShowLocusBuilder,
    stagedPreset,
    setStagedPreset,
    stagedPresetChecks,
    setStagedPresetChecks,
    handleSelectVarietyPreset,
    applyAnimalEditorPreset,
    varietyHelperOpen,
    setVarietyHelperOpen,
    geneticsEnabled,
    rufusLevel,
    setRufusLevel,
  } = props;

  return (
    <>
<div className={ROW_BETWEEN_CLASS}>
  <div className={ROW_CLASS}>
    <label
      htmlFor={`${baseId}-genotype`}
      className={MUTED_TEXT_XS_MEDIUM_CLASS}
    >
      {speciesGeneticsSpec
        ? `${speciesProfile.name} Coat Color Genotype Loci (${speciesGeneticsSpec.loci.map((l) => l.locus).join(', ')})`
        : `${speciesProfile.name} Color / DNA Genotype Notes`}
    </label>
    <ColorGeneticsNotice compact />
  </div>
  {speciesVarietyPresets.length > 0 && (
    <div className="flex flex-wrap items-center gap-2">
      {geneticsEnabled && setVariety && (
        <button
          type="button"
          onClick={() => setVarietyHelperOpen(true)}
          className="min-h-11 px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium text-[var(--workspace-ink)] inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
          Help identify color
        </button>
      )}
      <select
        aria-label={`Apply ${speciesProfile.name} variety genotype preset`}
        value=""
        onChange={(e) => handleSelectVarietyPreset(e.target.value)}
        className="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
      >
        <option value="">
          Conservative baseline from {speciesProfile.name} variety...
        </option>
        {speciesVarietyPresets.map((preset) => (
          <option key={preset.variety} value={preset.variety}>
            {preset.variety} ({preset.conservativeGenotype})
          </option>
        ))}
      </select>
    </div>
  )}
</div>

{geneticsEnabled && speciesVarietyPresets.length > 0 && setVariety && (
  <VarietyIdentifierModal
    open={varietyHelperOpen}
    onClose={() => setVarietyHelperOpen(false)}
    speciesName={speciesProfile.name}
    varietyPresets={speciesVarietyPresets}
    onSelectVariety={(variety) => setVariety(variety)}
  />
)}

{stagedPreset && (
  <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)] space-y-2.5 text-xs">
    <div className={ROW_BETWEEN_CLASS}>
      <div>
        <div className={INK_SEMIBOLD_CLASS}>
          Verify Optional Modifiers for &ldquo;{stagedPreset.variety}&rdquo;
        </div>
        <div className={MUTED_TEXT_11_CLASS}>
          Conservative baseline:{' '}
          <code className="font-mono text-[var(--workspace-ink)]">
            {buildPresetGenotypeWithConfirmations(
              stagedPreset,
              Object.entries(stagedPresetChecks)
                .filter(([, v]) => v)
                .map(([k]) => k),
              speciesProfile.name
            )}
          </code>
        </div>
      </div>
    </div>
    {(stagedPreset.optionalConfirmations || []).map((opt) => (
      <label
        key={opt.locus}
        className="flex items-start gap-2.5 p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] cursor-pointer"
      >
        <input
          type="checkbox"
          checked={Boolean(stagedPresetChecks[opt.locus])}
          onChange={(e) =>
            setStagedPresetChecks((prev) => ({
              ...prev,
              [opt.locus]: e.target.checked,
            }))
          }
          className={CHECKBOX_CLASS}
        />
        <span>
          <strong className={TEXT_INK_CLASS}>{opt.label}</strong>
          <span className={FIELD_HINT_BLOCK_CLASS}>
            {opt.explanation}
          </span>
        </span>
      </label>
    ))}
    {stagedPreset.note && (
      <p className={MUTED_TEXT_11_CLASS}>{stagedPreset.note}</p>
    )}
    <div className="flex justify-end gap-2">
      <button
        type="button"
        onClick={() => {
          setStagedPreset(null);
          setStagedPresetChecks({});
        }}
        className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={applyAnimalEditorPreset}
        className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
      >
        Apply Preset
      </button>
    </div>
  </div>
)}

<div className="flex flex-col sm:flex-row gap-2">
  <input
    id={`${baseId}-genotype`}
    type="text"
    placeholder={
      speciesGeneticsSpec
        ? `e.g. ${speciesVarietyPresets[0]?.conservativeGenotype || speciesGeneticsSpec.loci.map(() => '__').join(' ')}`
        : 'Custom species plain-text genotype or DNA notes (stored verbatim)'
    }
    value={genotypeRaw}
    onChange={(e) => setGenotypeRaw(e.target.value)}
    className="flex-1 min-w-0 min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
  />
  {speciesGeneticsSpec && (
    <button
      type="button"
      onClick={() => setShowLocusBuilder((v) => !v)}
      aria-expanded={showLocusBuilder}
      className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap shrink-0"
    >
      {showLocusBuilder
        ? 'Hide Locus Builder'
        : `Locus Builder (${speciesGeneticsSpec.loci.length} Loci)`}
    </button>
  )}
</div>

{speciesGeneticsSpec &&
  (() => {
    const { unmatchedTokens } = parseGenotypeStringWithUnmatchedTokens(
      genotypeRaw,
      speciesProfile.name
    );
    if (unmatchedTokens.length === 0) return null;
    return (
      <p
        role="status"
        className="text-[11px] leading-snug px-2.5 py-1.5 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]"
      >
        Not matched to a {speciesProfile.name} locus:{' '}
        <code className="font-mono">{unmatchedTokens.join(', ')}</code> — kept in the
        genotype text, ignored by the genetics engine. Check the spelling, or set it in the
        Locus Builder.
      </p>
    );
  })()}

{!speciesGeneticsSpec && (
  <p className={MUTED_TEXT_11_CLASS}>
    Custom species stores genotypes as plain-text breeder notes without Rabbit locus assumptions.
  </p>
)}

{(speciesGeneticsSpec?.supportsRufusIntensity || rufusLevel) && (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
    <div>
      <label
        htmlFor="editor-rufus-select"
        className={FIELD_LABEL_CLASS}
      >
        Rufus Intensity (Polygenic Pigment Richness)
      </label>
      <select
        id="editor-rufus-select"
        value={rufusLevel}
        onChange={(e) => setRufusLevel(normalizeRufusLevel(e.target.value))}
        className={FIELD_INPUT_CLASS}
      >
        {RUFUS_LEVEL_OPTIONS.map((opt) => (
          <option key={opt.value || 'none'} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
    <div className="flex items-end">
      <p className="text-[11px] text-[var(--workspace-muted)] pb-1">
        Tracked separately from Mendelian Wide-Band (<code className="font-mono">W / w</code>): rich Reds can have High Rufus without being proven{' '}
        <code className="font-mono">ww</code>.
      </p>
    </div>
  </div>
)}
    </>
  );
};
