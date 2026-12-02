// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the phone's top bar follows the theme chosen inside the app, not the
 * phone's own light/dark setting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Theme-colour meta (`src/storage/__tests__/themeColorSync.test.ts`). The pre-script state ships two
 * media-scoped copies; the running app must collapse them to one pinned value.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { THEME_COLOR_BY_MODE, syncThemeColorMeta } from '../themeColorSync';

function setTwoPreferenceMetas(): void {
  document.head.innerHTML = `
    <meta name="theme-color" content="${THEME_COLOR_BY_MODE.dark}" media="(prefers-color-scheme: dark)" />
    <meta name="theme-color" content="${THEME_COLOR_BY_MODE.light}" media="(prefers-color-scheme: light)" />
  `;
}

const metas = (): HTMLMetaElement[] =>
  Array.from(document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));

describe('syncThemeColorMeta', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('pins the light canvas and drops the OS-scoped copy', () => {
    setTwoPreferenceMetas();

    expect(syncThemeColorMeta('light')).toBe(THEME_COLOR_BY_MODE.light);
    expect(metas()).toHaveLength(1);
    expect(metas()[0].getAttribute('content')).toBe(THEME_COLOR_BY_MODE.light);
    expect(metas()[0].hasAttribute('media')).toBe(false);
  });

  it('re-pins to the dark canvas on a later toggle', () => {
    setTwoPreferenceMetas();
    syncThemeColorMeta('light');

    syncThemeColorMeta('dark');
    expect(metas()).toHaveLength(1);
    expect(metas()[0].getAttribute('content')).toBe(THEME_COLOR_BY_MODE.dark);
  });

  it('creates the meta when the document shipped none', () => {
    document.head.innerHTML = '';

    expect(syncThemeColorMeta('dark')).toBe(THEME_COLOR_BY_MODE.dark);
    expect(metas()).toHaveLength(1);
    expect(metas()[0].getAttribute('name')).toBe('theme-color');
  });
});
