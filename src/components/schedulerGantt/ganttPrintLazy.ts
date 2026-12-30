/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lazy loader for the Gantt Print Timeline button, hosted in the excluded lazy chunk.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import { lazy } from 'react';

/** WO-85: on-demand Print Timeline button, hosted in the excluded Px lazy chunk. */
export const P = lazy(() => import('./GanttPrintSheetButton'));
