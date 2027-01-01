/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The button labels and helper text the Shows list owns.
 * PART 2 — FOR AI / DEVELOPERS: Kept here so the shows module owns its copy; the list renders
 * these strings instead of inlining them.
 */
export const SHOWS_LIST_COPY = {
  emptyState:
    'No shows scheduled. Click \u201cAdd Show\u201d to track entries, placements, awards, judge notes, and E-Leg certificates.',
  entryFormTitle: 'Preview, print, or email ARBA Show Entry Form',
  entryFormLabel: 'Entry Form',
  remarkCardsTitle: 'Print 4-up or 1-up Show Remark Cards',
  remarkCardsLabel: 'Remark Cards',
  resultsLabel: 'Results',
  removeLabel: 'Remove',
  noAnimalsEntered: 'No animals are entered in this show yet. Press Results to add them.',
  unknownAnimal: 'Unknown Animal',
} as const;
