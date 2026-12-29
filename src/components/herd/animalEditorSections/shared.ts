/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared imports, class names and types for the animal editor section parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-exports the domain models, `RecordField` and editor class constants the sections share.
 */
import type { ReactNode, RefObject } from 'react';
import {AlertCircle, AlertTriangle, ShieldAlert} from 'lucide-react';
import type {
  AnimalWithdrawalEvaluation,
  CageAssignmentCapacityWarning,
  WithdrawalDispositionWarning,
} from '../../../domain/alerts';
import {ANIMAL_STATUSES, Animal, AnimalStatus, BiologicalSex, CullKind, OWNERSHIP_TYPES, SpeciesProfile, formatReadableDate, formatSexForSpecies, getSpeciesIdentifierLabels, getSpeciesParentLabels, normalizeOwnershipType, todayDateIso,} from '../../../domain/models';
import type { calculatePairingCoi } from '../../../domain/pedigreeCalculator';
import {getPedigreeCompletenessSummary} from '../../../domain/pedigreeCalculator';
import {ParentPicker} from '../../SearchableParentPicker';
import {SampleParentWarning, isSampleParentId} from '../../SampleParentWarning';
import {ModuleOwned} from '../../ModuleOwned';
import {RecordField} from '../../RecordField';
import {BASIC_GRID_CLASS, CARD_BODY_CLASS, CHECKBOX_CLASS, FIELD_ERROR_CLASS, FIELD_HINT_BLOCK_CLASS, FIELD_INPUT_CLASS, FIELD_INPUT_MONO_CLASS, FIELD_LABEL_CLASS, INK_XS_SEMIBOLD_CLASS, MUTED_TEXT_XS_MEDIUM_CLASS, ROW_BETWEEN_CLASS, SECTION_DIVIDER_CLASS, TEXT_INK_CLASS, WARNING_BOX_CLASS,} from '../../animalEditor/animalEditorClasses';

export type {ReactNode, RefObject};
export {AlertCircle, AlertTriangle, ShieldAlert};
export type {AnimalWithdrawalEvaluation, CageAssignmentCapacityWarning, WithdrawalDispositionWarning};
export {ANIMAL_STATUSES, OWNERSHIP_TYPES, formatReadableDate, formatSexForSpecies, getSpeciesIdentifierLabels, getSpeciesParentLabels, normalizeOwnershipType, todayDateIso};
export type {Animal, AnimalStatus, BiologicalSex, CullKind, SpeciesProfile};
export type {calculatePairingCoi};
export {getPedigreeCompletenessSummary};
export {ParentPicker};
export {SampleParentWarning, isSampleParentId};
export {ModuleOwned};
export {RecordField};
export {BASIC_GRID_CLASS, CARD_BODY_CLASS, CHECKBOX_CLASS, FIELD_ERROR_CLASS, FIELD_HINT_BLOCK_CLASS, FIELD_INPUT_CLASS, FIELD_INPUT_MONO_CLASS, FIELD_LABEL_CLASS, INK_XS_SEMIBOLD_CLASS, MUTED_TEXT_XS_MEDIUM_CLASS, ROW_BETWEEN_CLASS, SECTION_DIVIDER_CLASS, TEXT_INK_CLASS, WARNING_BOX_CLASS,};

export type IdLabels = ReturnType<typeof getSpeciesIdentifierLabels>;
export type OwnershipType = ReturnType<typeof normalizeOwnershipType>;
export type CoiProjection = ReturnType<typeof calculatePairingCoi>;

export const EDITOR_ALERT_ICON_CLASS = 'w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5';
export const EDITOR_MUTED_HINT_CLASS = FIELD_HINT_BLOCK_CLASS;
export const EDITOR_INPUT40_MONO_CLASS = 'w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono';
export const EDITOR_INPUT40_CLASS = 'w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm';
export const EDITOR_INPUT38_CLASS = 'w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm';
export const EDITOR_SEGMENT_GROUP_CLASS = 'grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]';
export const EDITOR_OWNERSHIP_GROUP_CLASS = 'flex flex-wrap gap-1.5 p-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]';
export const EDITOR_SECTION_CARD_CLASS = CARD_BODY_CLASS;
export const EDITOR_CHECK_ACCENT_CLASS = 'mt-0.5 min-w-11 min-h-11 rounded border-[var(--workspace-border)] accent-[var(--workspace-terracotta)]';
export const EDITOR_CHECK_SAGE_CLASS = CHECKBOX_CLASS;
export const EDITOR_ACTIVE_FILL_CLASS = 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]';
export const EDITOR_ERROR_TEXT_CLASS = 'text-[11px] text-[var(--workspace-terracotta)] font-medium mt-1';
export const EDITOR_CARD_TITLE_CLASS = INK_XS_SEMIBOLD_CLASS;
export const EDITOR_CHECK_ROW_CLASS = 'flex items-start gap-2.5 cursor-pointer';
export const EDITOR_CANVAS_FRAME_CLASS = 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]';
export const EDITOR_FORM_GRID_4_CLASS = 'grid grid-cols-1 sm:grid-cols-2 gap-4';
export const EDITOR_FORM_GRID_3_CLASS = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
export const EDITOR_FORM_GRID_3COL_CLASS = 'grid grid-cols-1 sm:grid-cols-3 gap-3';