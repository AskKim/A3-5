/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser versions the app's code is compiled for. The build and `verify:browser-floor` read these lists, so a rewritten build config cannot hide or break the floor.
 * PART 2 — FOR AI / DEVELOPERS: The one source for `build.target` and `build.cssTarget` in `vite.config.ts`. `scripts/verify-browser-floor.ts` imports the same exported arrays and compares them with its recorded `SYNTAX_FLOOR`, so the gate reads the values the build uses instead of parsing `vite.config.ts` as text.
 */

/** The JavaScript syntax targets `vite.config.ts` passes to `build.target`. */
export const BUILD_SYNTAX_TARGETS = [
  'es2018',
  'chrome68',
  'safari12',
  'firefox63',
  'edge79',
] as const;

/** The CSS targets `vite.config.ts` passes to `build.cssTarget`: the syntax targets minus `es2018`. */
export const BUILD_CSS_TARGETS = ['chrome68', 'safari12', 'firefox63', 'edge79'] as const;
