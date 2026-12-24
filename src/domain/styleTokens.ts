/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared screen-width breakpoints, named once so generated print and share
 * pages and the app pick the same widths instead of repeating pixel numbers.
 * PART 2 — FOR AI / DEVELOPERS: Named pixel breakpoints for media queries built in TypeScript
 * (audit 93). The stylesheet's own media queries use the matching Tailwind tokens in
 * `src/index.css` (`--breakpoint-sm`, `--breakpoint-md`).
 */

/** Phone-to-desktop breakpoint shared with Tailwind `sm` (40rem). */
export const SM_BREAKPOINT_PX = 640;

/** Wide-page breakpoint for the generated breeder showcase page. */
export const SHOWCASE_BREAKPOINT_PX = 600;

/** Narrow layout breakpoint for the generated shareable pedigree card. */
export const PEDIGREE_CARD_BREAKPOINT_PX = 560;

/** Media query string for the app's phone-to-desktop breakpoint. */
export const DESKTOP_MEDIA_QUERY = `(min-width: ${SM_BREAKPOINT_PX}px)`;
