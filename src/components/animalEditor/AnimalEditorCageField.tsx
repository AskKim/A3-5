/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Thin host wrapper for the cage or pen assignment field in the animal editor.
 * PART 2 — FOR AI / DEVELOPERS: Delegates UI to `@askkim/cages/AnimalEditorCageField` while
 * supplying the host's input and label class names. Kept as a local stub target for
 * `MODULE_MOUNTED_PANELS.cages`.
 */

import { AnimalEditorCageField as PluginAnimalEditorCageField } from '@askkim/cages/AnimalEditorCageField';
import { FIELD_INPUT_MONO_CLASS, FIELD_LABEL_CLASS } from './animalEditorClasses';
import type { AnimalEditorCageFieldProps } from './AnimalEditorCageFieldPluginProps';

export function AnimalEditorCageField(props: AnimalEditorCageFieldProps) {
  return (
    <PluginAnimalEditorCageField
      {...props}
      inputClassName={FIELD_INPUT_MONO_CLASS}
      labelClassName={FIELD_LABEL_CLASS}
    />
  );
}
