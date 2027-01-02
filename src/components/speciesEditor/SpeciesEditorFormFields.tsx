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

import type { InputHTMLAttributes, ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import {
  PREDEFINED_SPECIES_PRESETS,
  SpeciesProfile,
  WEIGHT_UNIT_OPTIONS,
  WeightUnit,
} from '../../domain/models';
import {
  BORDER_CLASS,
  CANVAS_BG_CLASS,
  FIELD_LABEL_CLASS,
  HOVER_SUBTLE_CLASS,
  INPUT_BASE_CLASS,
  INPUT_CODE_CLASS,
  MUTED_TEXT_CLASS,
} from './speciesEditorClasses';
import type { SpeciesEditorFormState } from './useSpeciesEditorForm';

interface SpeciesEditorFormFieldsProps {
  form: SpeciesEditorFormState;
  isEditing: boolean;
  initialProfile: SpeciesProfile | null;
}

type FieldInputProps = {
  id: string;
  label: ReactNode;
  labelClassName?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>;

function FieldInput({ id, label, labelClassName = FIELD_LABEL_CLASS, ...input }: FieldInputProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <input id={id} {...input} />
    </div>
  );
}

export function SpeciesEditorFormFields({
  form,
  isEditing,
}: SpeciesEditorFormFieldsProps) {
  const {
    baseId, creationMode, setCreationMode, resetToCustomBlank, applyPreset,
    name, setName, errorMsg, setErrorMsg, speciesNameError, birthEventLabel, setBirthEventLabel,
    showCalendarCode, calendarCode, setCalendarCode, heldCodeOwner, calendarCodeError,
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
              <div className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl ${CANVAS_BG_CLASS} border ${BORDER_CLASS}`}>
                <button
                  type="button"
                  aria-pressed={creationMode === 'custom'}
                  onClick={resetToCustomBlank}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                    creationMode === 'custom'
                      ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                      : `${MUTED_TEXT_CLASS} hover:text-[var(--workspace-ink)]`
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
                      : `${MUTED_TEXT_CLASS} hover:text-[var(--workspace-ink)]`
                  }`}
                >
                  Start From Preset Template
                </button>
              </div>

              {creationMode === 'preset' && (
                <div className={`p-3 rounded-xl ${CANVAS_BG_CLASS} border ${BORDER_CLASS} space-y-2`}>
                  <div className={`text-xs ${MUTED_TEXT_CLASS}`}>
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
                            : `${BORDER_CLASS} ${HOVER_SUBTLE_CLASS}`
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
            <FieldInput
              id={`${baseId}-name`}
              label="Livestock / Species Name *"
              type="text"
              placeholder="e.g. Horse, Quail, Mini Donkey, Yak, Poultry..."
              value={name}
              onChange={(e) => {
                const nextName = e.target.value;
                setName(nextName);
                if (errorMsg && !speciesNameError(nextName)) setErrorMsg('');
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm disabled:opacity-60"
            />

            <FieldInput
              id={`${baseId}-birth-event`}
              label="Birth / Hatch Event Term"
              type="text"
              placeholder="e.g. Foaling, Hatching, Calving, Kindling"
              value={birthEventLabel}
              onChange={(e) => setBirthEventLabel(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
          </div>

          {showCalendarCode && (
            <div className={`rounded-xl border ${BORDER_CLASS} ${CANVAS_BG_CLASS} p-3 space-y-1.5`}>
              <FieldInput
                id={`${baseId}-calendar-code`}
                label="Calendar code (2–3 letters or numbers)"
                labelClassName={`block text-xs font-medium ${MUTED_TEXT_CLASS}`}
                type="text"
                maxLength={3}
                value={calendarCode}
                onChange={(e) => setCalendarCode(e.target.value.toUpperCase())}
                placeholder="ABC"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={calendarCodeError ? true : undefined}
                className="w-24 min-h-[38px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm font-mono uppercase"
              />
              <p className={`text-[11px] ${MUTED_TEXT_CLASS} leading-relaxed`}>
                An entry like <code>RAB - bred Buck x Dam</code> uses this to know the species. It is
                saved with the species, case never matters, and one code belongs to one species.
              </p>
              {calendarCodeError ? (
                <p className="text-[11px] text-[var(--workspace-terracotta)]">{calendarCodeError}</p>
              ) : (
                heldCodeOwner && (
                  <p className="text-[11px] text-[var(--workspace-terracotta)]">
                    Used by {heldCodeOwner}
                  </p>
                )
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <FieldInput
              id={`${baseId}-gestation`}
              label="Gestation / Incubation (Days)"
              type="number"
              min={1}
              max={750}
              value={gestationDays}
              onChange={(e) => setGestationDays(e.target.value)}
              className={INPUT_CODE_CLASS}
            />
            <FieldInput
              id={`${baseId}-wean`}
              label="Wean / Separate (+Days)"
              type="number"
              min={1}
              max={600}
              value={weanDays}
              onChange={(e) => setWeanDays(e.target.value)}
              className={INPUT_CODE_CLASS}
            />
            <FieldInput
              id={`${baseId}-rebreed`}
              label="Rebreed Check (+Days)"
              type="number"
              min={0}
              max={600}
              value={rebreedDays}
              onChange={(e) => setRebreedDays(e.target.value)}
              className={INPUT_CODE_CLASS}
            />
            <FieldInput
              id={`${baseId}-maturity`}
              label="Maturity Cutoff (Days, opt.)"
              type="number"
              min={14}
              max={1500}
              placeholder={`Auto (${Math.max(28, (Number(weanDays) || 42) * 2)}d)`}
              value={maturityDays}
              onChange={(e) => setMaturityDays(e.target.value)}
              className={INPUT_CODE_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <FieldInput
              id={`${baseId}-junior-age`}
              label="Junior Age (Months, opt.)"
              type="number"
              min={1}
              max={24}
              placeholder="Auto (species default)"
              value={juniorAgeMonths}
              onChange={(e) => setJuniorAgeMonths(e.target.value)}
              className={INPUT_CODE_CLASS}
            />
            <FieldInput
              id={`${baseId}-male`}
              label="Male Term"
              type="text"
              placeholder="e.g. Stallion, Cock, Buck, Bull"
              value={maleLabel}
              onChange={(e) => setMaleLabel(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
            <FieldInput
              id={`${baseId}-female`}
              label="Female Term"
              type="text"
              placeholder="e.g. Mare, Hen, Doe, Cow"
              value={femaleLabel}
              onChange={(e) => setFemaleLabel(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
            <FieldInput
              id={`${baseId}-offspring`}
              label="Offspring Term"
              type="text"
              placeholder="e.g. Foal, Chick, Kid, Calf"
              value={offspringLabel}
              onChange={(e) => setOffspringLabel(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldInput
              id={`${baseId}-breeds`}
              label="Common Breeds / Varieties (comma-separated, optional)"
              type="text"
              placeholder="e.g. Quarter Horse, Morgan, Arabian"
              value={breedsCsv}
              onChange={(e) => setBreedsCsv(e.target.value)}
              className={INPUT_BASE_CLASS}
            />

            <div>
              <FieldInput
                id={`${baseId}-prefix`}
                label="Optional Default Animal Name Prefix"
                type="text"
                placeholder="e.g. Copper Creek or Farm Prefix (editable per animal)"
                value={defaultAnimalPrefix}
                onChange={(e) => setDefaultAnimalPrefix(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
              <p className={`text-[11px] ${MUTED_TEXT_CLASS} mt-1`}>
                Pre-fills new animal names if omitted; breeders can clear or override it anytime.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={`${baseId}-unit`} className={FIELD_LABEL_CLASS}>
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
