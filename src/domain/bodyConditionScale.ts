/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Names the body-condition score scale — new scores are 1–9, old untagged scores are 1–5 — and formats them together without renumbering a saved value.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Body condition score scale labels (BCS-OLD-SCORES-1).
 * New scores are saved on the 1–9 scale and tagged with `bodyConditionScale: 9`.
 * Scores saved before the two-scale change carry no tag; they are read as the old
 * 1–5 scale. Saved numbers are never converted or rewritten here — only labeled.
 */

export type BodyConditionScale = 5 | 9;

const OLD_BODY_CONDITION_SCALE: BodyConditionScale = 5;
export const NEW_BODY_CONDITION_SCALE: BodyConditionScale = 9;

export const OLD_BODY_CONDITION_NOTE =
  'Saved on the old 1–5 scale. Enter a new score to move it to 1–9.';

function normalizeBodyConditionScale(value: unknown): BodyConditionScale | undefined {
  if (value === 5 || value === '5' || value === '1-5' || value === '1–5') return 5;
  if (value === 9 || value === '9' || value === '1-9' || value === '1–9') return 9;
  return undefined;
}

/** Untagged care-log scores predate the 1–9 change, so they resolve to the old 1–5 scale. */
export function resolveBodyConditionScale(log: { bodyConditionScale?: unknown }): BodyConditionScale {
  return normalizeBodyConditionScale(log.bodyConditionScale) ?? OLD_BODY_CONDITION_SCALE;
}

export function formatBodyConditionScore(score: number, scale: BodyConditionScale): string {
  return `BCS ${score}/${scale}`;
}

export function formatReportBodyCondition(score: number, scale: BodyConditionScale): string {
  return `${score.toFixed(1)}/${scale}`;
}

/** Highest score the entry form accepts for a species: 1-9 for rabbits and most stock, 1-5 for sheep and goats. */
export function bodyConditionMaxForSpecies(speciesName: string): BodyConditionScale {
  const name = speciesName.trim().toLowerCase();
  return name.includes('goat') || name.includes('sheep') ? OLD_BODY_CONDITION_SCALE : NEW_BODY_CONDITION_SCALE;
}
