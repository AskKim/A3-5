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

import { Download, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import React, { useId, useMemo, useRef, useState } from 'react';
import {
  Animal,
  BreedMilestoneOffsetOverride,
  BreedScheduleOverride,
  DEFAULT_EAR_NUMBER_UNIQUENESS,
  EAR_NUMBER_UNIQUENESS_EXAMPLES,
  EAR_NUMBER_UNIQUENESS_LEVELS,
  EarNumberUniquenessLevel,
  generateUuid,
  isSameSpecies,
  MilestoneRelativeTo,
  normalizeBreedScheduleOverrides,
  normalizeCrossbreedSettings,
  normalizeEarNumberUniqueness,
  normalizeRecordStillbornOffspring,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  SpeciesMilestoneTemplate,
  SpeciesProfile,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TaskCategory,
  TaskPriority,
  WEIGHT_UNIT_OPTIONS,
  WeightUnit,
} from '../domain/models';
import { SLUG_NON_ALNUM_PATTERN } from '../domain/inputSanitization';
import { describeMilestoneOffset } from '../domain/taskMaster';
import { listEarNumberClashGroups } from '../domain/animalConflicts';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogScrollBody, DialogShell } from './DialogShell';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { LIST_GROUP_CLASS } from './speciesEditor/speciesEditorClasses';
import { useSpeciesEditorForm } from './speciesEditor/useSpeciesEditorForm';
import { SpeciesEditorFormFields } from './speciesEditor/SpeciesEditorFormFields';
import { SpeciesEditorRulesSection } from './speciesEditor/SpeciesEditorRulesSection';
import { SpeciesEditorFooter } from './speciesEditor/SpeciesEditorFooter';

interface SpeciesEditorModalProps {
  initialProfile: SpeciesProfile | null;
  existingNames: string[];
  recordCount?: number;
  onSave: (profile: SpeciesProfile) => Promise<boolean | void> | boolean | void;
  onDelete?: (profile: SpeciesProfile) => void;
  onDownloadTimestampedBackup?: (speciesName: string) => void;
  /**
   * The calendar-import code editor is host-supplied, not store-aware: the host passes this species'
   * current code, the uniqueness lookup and the writer, so this modal imports none of the domain
   * rules and a host with no settings writer simply gets no editor.
   */
  initialCalendarCode?: string;
  /** The species that already owns a code (case-insensitive), or null when the code is free. */
  calendarCodeOwner?: (code: string, speciesName: string) => string | null;
  /** Persists the code for a species name (the same `calendarImport` extra JSON Settings writes). */
  onSaveCalendarCode?: (speciesName: string, code: string) => void;
  /** This species' animals, so the section can list the ear numbers they already share. */
  speciesAnimals?: Animal[];
  onClose: () => void;
}

export function SpeciesEditorModal({
  initialProfile,
  existingNames,
  recordCount = 0,
  onSave,
  onDelete,
  onDownloadTimestampedBackup,
  initialCalendarCode,
  calendarCodeOwner,
  onSaveCalendarCode,
  speciesAnimals,
  onClose,
}: SpeciesEditorModalProps) {
  const form = useSpeciesEditorForm({
    initialProfile,
    existingNames,
    initialCalendarCode,
    calendarCodeOwner,
    onSave,
    onSaveCalendarCode,
    speciesAnimals,
    onClose,
  });
  const {
    baseId, submitLock, isEditing,
    earNumberUniqueness, setEarNumberUniqueness, earNumberClashes,
    recordStillbornOffspring, setRecordStillbornOffspring,
    birthEventLabel, offspringLabel,
  } = form;
  const dialogRef = useAccessibleDialog({
    isOpen: true,
    onClose: () => {
      if (!submitLock.isLockedNow()) onClose();
    },
  });
  const canDeleteEmptySpecies =
    isEditing && Boolean(onDelete) && recordCount === 0 && existingNames.length > 1;

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabel={isEditing ? `Configure ${initialProfile?.name}` : 'Add Livestock Species'}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--workspace-border)]">
          <div>
            <h2 className="font-display text-lg font-semibold">
              {isEditing
                ? `Edit ${initialProfile?.name} Livestock Schedule`
                : 'Add Livestock Species'}
            </h2>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              Start from a preset template, or define a custom species: name, prefix, gestation/weaning dates, sex terms, breeds, and Master Task List rules
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={form.submitSpeciesEditor} className="flex-1 flex flex-col min-h-0">
          <DialogScrollBody className="p-6" contentClassName="space-y-5">
            <SpeciesEditorFormFields
              form={form}
              isEditing={isEditing}
              initialProfile={initialProfile}
            />

          <fieldset className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
            <legend className="text-sm font-semibold">Ear number uniqueness</legend>
            <p className="text-xs text-[var(--workspace-muted)]">
              How strictly an ear number must be unique in this species.
            </p>
            <div className="space-y-1.5">
              {EAR_NUMBER_UNIQUENESS_LEVELS.map((level) => {
                const isDefault = level === DEFAULT_EAR_NUMBER_UNIQUENESS;
                return (
                  <label
                    key={level}
                    htmlFor={`${baseId}-ear-unique-${level.replace(/\s+/g, '-').toLowerCase()}`}
                    className="flex items-start gap-2.5 min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] cursor-pointer"
                  >
                    <input
                      id={`${baseId}-ear-unique-${level.replace(/\s+/g, '-').toLowerCase()}`}
                      type="radio"
                      name={`${baseId}-ear-unique`}
                      className="mt-0.5"
                      value={level}
                      checked={earNumberUniqueness === level}
                      onChange={() => setEarNumberUniqueness(level)}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[var(--workspace-ink)]">
                        {level}
                        {isDefault && (
                          <span className="ml-1 font-normal text-[var(--workspace-muted)]">
                            (default)
                          </span>
                        )}
                      </span>
                      <span className="block text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                        {EAR_NUMBER_UNIQUENESS_EXAMPLES[level]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {speciesAnimals && speciesAnimals.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[var(--workspace-muted)]">
                  Current clashes at this level
                </div>
                {earNumberClashes.length === 0 ? (
                  <p className="text-[11px] text-[var(--workspace-muted)]">
                    No current clashes at this level.
                  </p>
                ) : (
                  <ul className={LIST_GROUP_CLASS}>
                    {earNumberClashes.map((clash) => (
                      <li
                        key={clash.tattoo}
                        className="px-3.5 py-2.5 text-xs flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
                      >
                        <span className="font-mono font-semibold">{clash.tattoo}</span>
                        <span className="text-[var(--workspace-muted)]">
                          {clash.animalIds
                            .map((id) => {
                              const match = speciesAnimals.find((a) => a.id === id);
                              return match && match.name.trim() ? match.name.trim() : id;
                            })
                            .join(', ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </fieldset>

          <fieldset className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
            <legend className="text-sm font-semibold">Stillborn records</legend>
            <label className="flex items-start gap-2.5 min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[var(--workspace-sage)]"
                checked={recordStillbornOffspring}
                onChange={(e) => setRecordStillbornOffspring(e.target.checked)}
              />
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-[var(--workspace-ink)]">
                  Create a record for each stillborn {(offspringLabel.trim() || 'offspring').toLowerCase()}
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                  Off by default. When on, each stillborn {(offspringLabel.trim() || 'offspring').toLowerCase()} is
                  saved as an animal marked Deceased with the birth date. When off, stillbirths stay as a
                  count on the {(birthEventLabel.trim() || 'birth').toLowerCase()} event only.
                </span>
              </span>
            </label>
          </fieldset>

            <SpeciesEditorRulesSection form={form} />

            <SpeciesEditorFooter
              form={form}
              initialProfile={initialProfile}
              onDelete={onDelete}
              onDownloadTimestampedBackup={onDownloadTimestampedBackup}
              onClose={onClose}
              canDeleteEmptySpecies={canDeleteEmptySpecies}
              recordCount={recordCount}
            />
          </DialogScrollBody>
        </form>
      </div>
    </DialogShell>
  );
}

