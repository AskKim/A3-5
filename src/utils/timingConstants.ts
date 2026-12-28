/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared wait times for short feedback and UI work, named once so each use
 * says what it waits for instead of repeating a number.
 * PART 2 — FOR AI / DEVELOPERS: Named millisecond constants for delays shared by two or more
 * modules (audit 78). Each name states the intent; modules that share one wait import it here.
 */

/** Yield to the next event-loop turn so the browser can paint or handle input. */
export const UI_YIELD_MS = 0;

/** Short confirmation or saved pulse that clears itself after about two seconds. */
export const BRIEF_FEEDBACK_MS = 1800;

/** Delay before background cloud sync starts after a change. */
export const BACKGROUND_CLOUD_SYNC_DELAY_MS = 1800;

/** Debounce before a wheel zoom commits to React state. */
export const ZOOM_WHEEL_SYNC_MS = 120;

/** Delay before re-scanning heavy sections after a route paints. */
export const HEAVY_SECTION_SCAN_DELAY_MS = 250;

/** Wait before retrying an operation that just lost a race, such as a closed-tab IDB delete. */
export const RACE_RETRY_DELAY_MS = 250;

/** How long a "Copied" confirmation stays on screen. */
export const COPY_CONFIRMATION_MS = 2500;

/** How long a transient shell status message stays on screen. */
export const STATUS_MESSAGE_DURATION_MS = 5000;

/** Recheck delay while a failed manifest poll has marked the app unreachable. */
export const NETWORK_RECOVERY_RECHECK_MS = 5000;

/** Shared browser UI helpers live here so boot-loaded screens keep one precache chunk. */
export { afterPaint, createAbortOnParent, onBeforeUnload, resolveStateUpdate } from './browserUiHelpers';

