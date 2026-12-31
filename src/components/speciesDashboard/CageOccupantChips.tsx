/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The little animal chips inside a cage row in the Cages & Pens list — each
 * name opens the animal, each × removes it from that cage.
 * PART 2 — FOR AI / DEVELOPERS: Thin host re-export delegating to `@askkim/cages/CageOccupantChips`.
 * The per-animal unassign lock (`cageAssignLock.isKeyLocked('unassign:<id>')`) and the store call
 * stay in the screen, passed in as `isUnassignBusy` and `onUnassign`.
 */

export { CageOccupantChips } from '@askkim/cages/CageOccupantChips';
