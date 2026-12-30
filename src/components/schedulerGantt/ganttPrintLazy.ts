/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { lazy } from 'react';

/** WO-85: on-demand Print Timeline button, hosted in the excluded PrintUi lazy chunk. */
export const P = lazy(() => import('./GanttPrintSheetButton'));
