/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Edits the biological schedule of a species - gestation length, milestones - and its master task list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Custom Livestock & Species Biological Schedule / Master Task List Milestone Editor Modal.
 *
 * Portable UI Note: Maps cleanly to React Native `Modal` + `ScrollView` + `TextInput` + `Pressable`.
 */

import React from 'react';
import { Sparkles } from 'lucide-react';
import {
  isSameSpecies,
  PREDEFINED_SPECIES_PRESETS,
  SpeciesProfile,
  WEIGHT_UNIT_OPTIONS,
  WeightUnit,
} from '../../domain/models';
import {
  FIELD_LABEL_CLASS,
  INPUT_BASE_CLASS,
  INPUT_CODE_CLASS,
} from './speciesEditorClasses';
import type { SpeciesEditorFormState } from './useSpeciesEditorForm';

interface SpeciesEditorFormFieldsProps {
  form: SpeciesEditorFormState;
  isEditing: boolean;
  initialProfile: SpeciesProfile | null;
}

export function SpeciesEditorFormFields({
  form,
  isEditing,
  initialProfile,
}: SpeciesEditorFormFieldsProps): React.ReactElement {
  const {
    baseId, creationMode, setCreationMode, resetToCustomBlank, applyPreset,
    name, setName, errorMsg, setErrorMsg, birthEventLabel, setBirthEventLabel,
    showCalendarCode, calendarCode, setCalendarCode, heldCodeOwner,
    gestationDays, setGestationDays, weanDays, setWeanDays,
    rebreedDays, setRebreedDays, maturityDays, setMaturityDays,
    juniorAgeMonths, setJuniorAgeMonths, maleLabel, setMaleLabel,
    femaleLabel, setFemaleLabel, offspringLabel, setOffspringLabel,
    breedsCsv, setBreedsCsv, defaultAnimalPrefix, setDefaultAnimalPrefix,
    preferredUnit, setPreferredUnit,
  } = form;
  return (
    <>
          {!isEditing && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                <button
                  type="button"
                  aria-pressed={creationMode === 'custom'}
                  onClick={resetToCustomBlank}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                    creationMode === 'custom'
                      ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Custom Livestock (Blank)
                </button>
                <button
                  type="button"
                  aria-pressed={creationMode === 'preset'}
                  onClick={() => setCreationMode('preset')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    creationMode === 'preset'
                      ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Start From Preset Template
                </button>
              </div>

              {creationMode === 'preset' && (
                <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
                  <div className="text-xs text-[var(--workspace-muted)]">
                    Tap any preset to pre-fill its gestation dates &amp; tasks, then customize the
                    name or dates below:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PREDEFINED_SPECIES_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset.name)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          name.toLowerCase().startsWith(preset.name.toLowerCase())
                            ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent'
                            : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                        }`}
                      >
                        {preset.name} ({preset.gestationDays}d)
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor={`${baseId}-name`}
                className={FIELD_LABEL_CLASS}
              >
                Livestock / Species Name *
              </label>
              <input
                id={`${baseId}-name`}
                type="text"
                placeholder="e.g. Horse, Quail, Mini Donkey, Yak, Poultry..."
                value={name}
                disabled={isEditing && isSameSpecies(initialProfile?.name, 'Rabbit')}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm disabled:opacity-60"
                required
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-birth-event`}
                className={FIELD_LABEL_CLASS}
              >
                Birth / Hatch Event Term
              </label>
              <input
                id={`${baseId}-birth-event`}
                type="text"
                placeholder="e.g. Foaling, Hatching, Calving, Kindling"
                value={birthEventLabel}
                onChange={(e) => setBirthEventLabel(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
            </div>
          </div>

          {showCalendarCode && (
            <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-1.5">
              <label
                htmlFor={`${baseId}-calendar-code`}
                className="block text-xs font-medium text-[var(--workspace-muted)]"
              >
                Calendar code (2–3 letters or numbers)
              </label>
              <input
                id={`${baseId}-calendar-code`}
                type="text"
                maxLength={3}
                value={calendarCode}
                onChange={(e) => setCalendarCode(e.target.value.toUpperCase())}
                placeholder="RAB"
                className="w-24 min-h-[38px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm font-mono uppercase"
              />
              <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                An entry like <code>RAB - bred Buck x Dam</code> uses this to know the species. It is
                saved with the species, case never matters, and one code belongs to one species.
              </p>
              {heldCodeOwner && (
                <p className="text-[11px] text-[var(--workspace-terracotta)]">
                  Used by {heldCodeOwner}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor={`${baseId}-gestation`}
                className={FIELD_LABEL_CLASS}
              >
                Gestation / Incubation (Days)
              </label>
              <input
                id={`${baseId}-gestation`}
                type="number"
                min={1}
                max={750}
                value={gestationDays}
                onChange={(e) => setGestationDays(e.target.value)}
                className={INPUT_CODE_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-wean`}
                className={FIELD_LABEL_CLASS}
              >
                Wean / Separate (+Days)
              </label>
              <input
                id={`${baseId}-wean`}
                type="number"
                min={1}
                max={600}
                value={weanDays}
                onChange={(e) => setWeanDays(e.target.value)}
                className={INPUT_CODE_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-rebreed`}
                className={FIELD_LABEL_CLASS}
              >
                Rebreed Check (+Days)
              </label>
              <input
                id={`${baseId}-rebreed`}
                type="number"
                min={0}
                max={600}
                value={rebreedDays}
                onChange={(e) => setRebreedDays(e.target.value)}
                className={INPUT_CODE_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-maturity`}
                className={FIELD_LABEL_CLASS}
              >
                Maturity Cutoff (Days, opt.)
              </label>
              <input
                id={`${baseId}-maturity`}
                type="number"
                min={14}
                max={1500}
                placeholder={`Auto (${Math.max(28, (Number(weanDays) || 42) * 2)}d)`}
                value={maturityDays}
                onChange={(e) => setMaturityDays(e.target.value)}
                className={INPUT_CODE_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor={`${baseId}-junior-age`}
                className={FIELD_LABEL_CLASS}
              >
                Junior Age (Months, opt.)
              </label>
              <input
                id={`${baseId}-junior-age`}
                type="number"
                min={1}
                max={24}
                placeholder="Auto (rabbit 6, cavy 4)"
                value={juniorAgeMonths}
                onChange={(e) => setJuniorAgeMonths(e.target.value)}
                className={INPUT_CODE_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-male`}
                className={FIELD_LABEL_CLASS}
              >
                Male Term
              </label>
              <input
                id={`${baseId}-male`}
                type="text"
                placeholder="e.g. Stallion, Cock, Buck, Bull"
                value={maleLabel}
                onChange={(e) => setMaleLabel(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-female`}
                className={FIELD_LABEL_CLASS}
              >
                Female Term
              </label>
              <input
                id={`${baseId}-female`}
                type="text"
                placeholder="e.g. Mare, Hen, Doe, Cow"
                value={femaleLabel}
                onChange={(e) => setFemaleLabel(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-offspring`}
                className={FIELD_LABEL_CLASS}
              >
                Offspring Term
              </label>
              <input
                id={`${baseId}-offspring`}
                type="text"
                placeholder="e.g. Foal, Chick, Kid, Calf"
                value={offspringLabel}
                onChange={(e) => setOffspringLabel(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor={`${baseId}-breeds`}
                className={FIELD_LABEL_CLASS}
              >
                Common Breeds / Varieties (comma-separated, optional)
              </label>
              <input
                id={`${baseId}-breeds`}
                type="text"
                placeholder="e.g. Quarter Horse, Morgan, Arabian"
                value={breedsCsv}
                onChange={(e) => setBreedsCsv(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-prefix`}
                className={FIELD_LABEL_CLASS}
              >
                Optional Default Animal Name Prefix
              </label>
              <input
                id={`${baseId}-prefix`}
                type="text"
                placeholder="e.g. Copper Creek or Farm Prefix (editable per animal)"
                value={defaultAnimalPrefix}
                onChange={(e) => setDefaultAnimalPrefix(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
              <p className="text-[11px] text-[var(--workspace-muted)] mt-1">
                Pre-fills new animal names if omitted; breeders can clear or override it anytime.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor={`${baseId}-unit`}
                className={FIELD_LABEL_CLASS}
              >
                Species Weight Unit Override
              </label>
              <select
                id={`${baseId}-unit`}
                value={preferredUnit}
                onChange={(e) => setPreferredUnit(e.target.value as WeightUnit | '')}
                className={INPUT_BASE_CLASS}
              >
                <option value="">Use main setting</option>
                {WEIGHT_UNIT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
    </>
  );
}
