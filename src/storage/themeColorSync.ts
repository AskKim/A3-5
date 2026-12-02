/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The bar at the top of the phone (and the installed app's window chrome) takes
 * the same colour as the screen behind it, whether the keeper picked light or dark inside the app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Theme-colour meta (`src/storage/themeColorSync.ts`).
 *
 * `index.html` ships two `theme-color` metas — one per `prefers-color-scheme` — so the status bar is
 * right on the very first paint, before React has read the saved settings. The in-app toggle is not
 * the OS preference, though: a keeper on a light phone who chose the woodland dark theme was left
 * with a light status bar above a dark app, and one on a dark phone who chose warm light got the
 * inverse. This module collapses the two metas into the single one the running app actually wants.
 *
 * The values are the `--workspace-canvas` tokens in `src/index.css`; the app overrides those tokens
 * per theme, so a custom palette still resolves to the same two canvas colours.
 */

/** The two canvas colours the shell can sit on. Mirrors `--workspace-canvas` in `src/index.css`. */
export const THEME_COLOR_BY_MODE = {
  light: '#f2e9da',
  dark: '#141814',
} as const;

export type ThemeColorMode = keyof typeof THEME_COLOR_BY_MODE;

/**
 * Pins the document's `theme-color` to one mode.
 *
 * The first meta keeps its place in `<head>` (browsers read the first match) and the media-scoped
 * copies that only existed for the pre-script paint are removed, so there is exactly one answer to
 * "what colour is the chrome" from then on. Returns the colour that was applied, for tests and for
 * callers that want to log it.
 */
export function syncThemeColorMeta(
  mode: ThemeColorMode,
  doc: Document = document
): string {
  const color = THEME_COLOR_BY_MODE[mode];
  const head = doc.head;
  const metas = Array.from(head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));

  const primary = metas[0] ?? head.appendChild(doc.createElement('meta'));
  if (!metas[0]) {
    primary.setAttribute('name', 'theme-color');
  }
  primary.setAttribute('content', color);
  primary.removeAttribute('media');

  for (const extra of metas.slice(1)) {
    extra.remove();
  }

  return color;
}
