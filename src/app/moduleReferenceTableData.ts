/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Module reference table types and rows for the Hide Module Helper.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Thin entry for `ADMIN_MODULE_REFERENCE_TABLE`: the rows live in three siblings by module family,
 * and this file re-exports the same names in the same order and joins the rows in their original order.
 */

export type {
  ModuleEvidence,
  ModuleCheckAuthor,
  ModuleCheck,
  ModuleHideEffect,
  ModuleReference,
  ModuleReferenceTable,
} from './moduleReferenceTableDataFramework';
import type { ModuleReferenceTable } from './moduleReferenceTableDataFramework';
import { ADMIN_MODULE_REFERENCE_FRAMEWORK_ROWS } from './moduleReferenceTableDataFramework';
import { ADMIN_MODULE_REFERENCE_SCREENS_ROWS } from './moduleReferenceTableDataScreens';
import { ADMIN_MODULE_REFERENCE_TOOLS_ROWS } from './moduleReferenceTableDataTools';

export const ADMIN_MODULE_REFERENCE_TABLE: ModuleReferenceTable = {
  ...ADMIN_MODULE_REFERENCE_FRAMEWORK_ROWS,
  ...ADMIN_MODULE_REFERENCE_SCREENS_ROWS,
  ...ADMIN_MODULE_REFERENCE_TOOLS_ROWS,
};
