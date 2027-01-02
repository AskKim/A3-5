/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Validates the Bench table-mode draft rows, counts good and bad entries, and builds the list of weights to save (blank New Wt rows are skipped).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-82 (Bench batch weight table). Zero DOM imports. Weight parsing and errors
 * always come from `parseWeightInputToGrams` / `getWeightInputError`, so `9.5` stays a decimal and
 * `9#5` stays 9 lb 5 oz. A row joins the save payload only when its New Wt box is not blank, its
 * weight is readable and its optional BCS is valid; BCS and Notes ride along with the weight.
 */

import type { BenchBatchEntryDraft } from './bench';
import type { WeightUnit } from './models';
import { NEW_BODY_CONDITION_SCALE } from './bodyConditionScale';
import { getWeightInputError, parseWeightInputToGrams } from './models/weightInput';

export interface BatchWeightDraftRow {
  animalId: string;
  weightInput: string;
  bcsInput?: string;
  notes?: string;
}

export interface BatchWeightRowEvaluation {
  animalId: string;
  weightGrams: number;
  weightError: string | null;
  bcs: number;
  bcsError: string | null;
  notes: string;
  hasWeightEntry: boolean;
  skippedBlank: boolean;
  isValid: boolean;
}

export interface BatchWeightEvaluation {
  rows: BatchWeightRowEvaluation[];
  savePayload: BenchBatchEntryDraft[];
  /** Valid rows with a New Wt value; equals `savePayload.length`. */
  changedCount: number;
  /** Rows with a weight or BCS error. */
  invalidCount: number;
  /** Rows skipped because New Wt is blank. */
  blankCount: number;
}

const BCS_ERROR = 'Type a BCS number, like 5.';

function evaluateBcs(raw: string | undefined): { bcs: number; error: string | null } {
  const clean = (raw ?? '').trim();
  if (!clean) return { bcs: 0, error: null };
  const parsed = Number(clean);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > NEW_BODY_CONDITION_SCALE) {
    return { bcs: 0, error: BCS_ERROR };
  }
  return { bcs: Math.round(parsed * 10) / 10, error: null };
}

/**
 * Validates every draft row and splits them into blank (skipped), invalid (flagged) and saveable.
 */
export function evaluateBatchWeightDrafts(
  rows: readonly BatchWeightDraftRow[],
  weightUnit: WeightUnit
): BatchWeightEvaluation {
  const evaluated: BatchWeightRowEvaluation[] = [];
  const savePayload: BenchBatchEntryDraft[] = [];
  let invalidCount = 0;
  let blankCount = 0;

  for (const row of rows) {
    const weightInput = row.weightInput ?? '';
    const hasWeightEntry = weightInput.trim().length > 0;
    const weightError = hasWeightEntry ? getWeightInputError(weightInput, weightUnit) : null;
    const weightGrams =
      hasWeightEntry && !weightError ? parseWeightInputToGrams(weightInput, weightUnit) : 0;
    const { bcs, error: bcsError } = evaluateBcs(row.bcsInput);
    const notes = (row.notes ?? '').trim();
    const isValid = weightError === null && bcsError === null;

    if (!hasWeightEntry) blankCount += 1;
    if (!isValid) invalidCount += 1;

    evaluated.push({
      animalId: row.animalId,
      weightGrams,
      weightError,
      bcs,
      bcsError,
      notes,
      hasWeightEntry,
      skippedBlank: !hasWeightEntry,
      isValid,
    });

    if (hasWeightEntry && isValid && weightGrams > 0) {
      savePayload.push({
        animalId: row.animalId,
        weightGrams,
        ...(bcs > 0 ? { bodyConditionScore: bcs } : {}),
        ...(notes ? { notes } : {}),
      });
    }
  }

  return {
    rows: evaluated,
    savePayload,
    changedCount: savePayload.length,
    invalidCount,
    blankCount,
  };
}
