/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lazy entry for the herd dialogs that open after the screen is up.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-exports `CompareTwoAnimalsModal`, `HerdSaleSheetModal` and the three bulk-update dialogs from
 * one later chunk so first paint stays small; the bulk dialogs load only when one is opened.
 */

export { CompareTwoAnimalsModal } from './CompareTwoAnimalsModal';
export { HerdSaleSheetModal } from './HerdSaleSheetModal';
export {
  BulkAssignCageDialog,
  BulkLogGroupCareDialog,
  BulkSetStatusDialog,
} from './HerdBulkActionDialogs';
