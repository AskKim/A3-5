/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Add Location" card in Cages & Pens — label, capacity, section, type,
 * and the optional feedlot / maintenance section — with its Cancel and Save buttons.
 * PART 2 — FOR AI / DEVELOPERS: Thin host re-export delegating to `@askkim/cages/CagesNewCageForm`.
 * Field state, the advanced-section open flag and `submitCage` all stay in the screen and arrive
 * as values, setters, `onToggleAdvanced` and `onSubmit`.
 */

export { CagesNewCageForm, type CagesNewCageFormProps } from '@askkim/cages/CagesNewCageForm';
