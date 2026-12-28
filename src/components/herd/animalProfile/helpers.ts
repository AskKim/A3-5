/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small pure helpers for the animal profile view: the shared button and icon attributes and the two sentence helpers for missing-parent notes and inbreeding.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure animal profile helpers (`src/components/herd/animalProfile/helpers.ts`).
 *
 * Moved verbatim from `src/components/herd/AnimalProfileView.tsx`; shared by the profile sections.
 */

import type { Animal, getCullKind } from '../../../domain/models';
import type { getPedigreeCompletenessSummary } from '../../../domain/pedigreeCalculator';

export const BUTTON_PROPS = { type: 'button' } as const;
export const ICON_PROPS = { 'aria-hidden': 'true' } as const;

export type ProfileCullKind = ReturnType<typeof getCullKind>;

export function hasUnlinkedMissingParentNote(activeAnimal: Animal, role: 'sire' | 'dam'): boolean {
  return (activeAnimal.notes || '').includes(`[Health Repair: unlinked missing ${role} ID `);
}

export function inbreedingExplanationFor(
  activeAnimal: Animal,
  factsCompleteness: ReturnType<typeof getPedigreeCompletenessSummary> | null
): string {
  return factsCompleteness?.isIncompleteZeroOutcross
    ? activeAnimal.sireId && activeAnimal.damId
      ? 'Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. Earlier generations are missing, so this is not proof they are unrelated.'
      : activeAnimal.sireId || activeAnimal.damId
        ? 'Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. One parent is missing, so this is not proof they are unrelated.'
        : 'Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. Parents are missing, so this is not proof they are unrelated.'
    : 'Inbreeding: 0% means the parents are unrelated. A higher number means shared ancestors.';
}
