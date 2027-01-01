/**
 * PART 1 — FOR HUMANS: Shared constants and prop types for the import review section parts.
 * PART 2 — FOR AI / DEVELOPERS: Shared constants and prop types for the import review section parts.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared constants and prop types for the import review section parts.
 */
import { CLASSES } from '../../hub/hubClasses';
import type { ExternalImporterBindings } from '../useExternalImporterBindings';

export const LABEL_CLASS = `block ${CLASSES.b} mb-0.5`;
export const SEMIBOLD_INK = CLASSES.h;
export type ReviewPreview = NonNullable<ExternalImporterBindings['preview']>;
