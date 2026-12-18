/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the two phone-width fixes from TAP-AND-CONTRAST-PHONE-FIX-1 so a later
 * edit cannot shrink the named controls back under 44 px or drop the selected Pedigree Doe label
 * back under 4.5:1.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defects from docs/agent/state/tap-and-contrast-phone-2026-12-18.md:
 * - TAP-UNDER-44-1: 68 enabled controls under 44 px at 390 x 844 on the keeper build (Home 2,
 *   Herd 12, Pedigree 5, Tasks 13, Settings 36). Failing check: rendered width or height < 44 px.
 * - CONTRAST-DOE-1: selected Pedigree subject card Doe label #C88265 on #293C2E = 3.83:1 at
 *   10 px / 500 weight. Failing check: normal-text contrast floor 4.5:1.
 *
 * The touch-floor fix lives in `src/index.css` because the media rule is the single place the
 * phone floor is stated; the selected-card colour lives in `PedigreeCanvas.tsx` because only that
 * card is tinted and the seven unselected Doe labels must stay unchanged.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeRelativeLuminance, mixHexColor } from '@engine/primitives/themeColor';
import { resolveThemeCssVariables } from '../../domain/themePalette';

function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [computeRelativeLuminance(a), computeRelativeLuminance(b)].sort(
    (x, y) => y - x
  );
  return (lighter + 0.05) / (darker + 0.05);
}

describe('TAP-AND-CONTRAST-PHONE-FIX-1', () => {
  it('TAP-UNDER-44-1: touch floor gives widths and heights of 44 px to buttons, fields and checkbox labels', () => {
    const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');

    // Checkbox labels (Herd row selects 40 x 24, Select All 138 x 24, Settings 324 x 24..32).
    expect(css).toMatch(
      /@media \(hover: none\)\s*\{\s*label:has\(> input\[type=['"]checkbox['"]\]\)\s*\{[^}]*min-height:\s*44px;[^}]*min-width:\s*44px;/
    );

    // Buttons, links and summaries need both sides (Fit 37 x 44, zoom 34 x 44, Home close
    // 36 x 44 / 28 x 44, Tasks complete/delete 32 x 44, All 40 x 44).
    const buttonRule = /button\[class\],[\s\S]*?a\[href\]\[class\]\s*\{([^}]*)\}/.exec(css);
    expect(buttonRule?.[1]).toMatch(/min-height:\s*44px/);
    expect(buttonRule?.[1]).toMatch(/min-width:\s*44px/);

    // Inputs and selects need 44 px on both sides (Species 271 x 38, search 366 x 42,
    // sorts and views 257-284 x 42, colour pickers 36 x 36, time 294 x 40, task range 81 x 30).
    const fieldBlocks = [
      ...css.matchAll(
        /input\[class\]:not\(\[type=['"]checkbox['"]\]\):not\(\[type=['"]radio['"]\]\):not\(\[type=['"]range['"]\]\),[\s\S]*?textarea\s*\{([^}]*)\}/g
      ),
    ].map((match) => match[1]);
    const fieldRule = fieldBlocks.find((body) => /min-height:\s*44px/.test(body));
    expect(fieldRule).toMatch(/min-width:\s*44px/);

    // The Settings footer link was an inline 110 x 13 px anchor that ignored min-height.
    const settings = fs.readFileSync(
      path.resolve('src/components/SettingsAndSyncScreen.tsx'),
      'utf8'
    );
    expect(settings).toContain(
      'inline-flex items-center min-h-[44px] text-[11px] text-[var(--workspace-muted)] underline'
    );
  });

  it('CONTRAST-DOE-1: selected Pedigree subject card Doe label reaches 4.5:1 in both themes', () => {
    const canvas = fs.readFileSync(
      path.resolve('src/components/pedigree/PedigreeCanvas.tsx'),
      'utf8'
    );
    // Selected/tinted cards use ink for the female label; unselected cards keep terracotta.
    expect(canvas).toMatch(
      /: isSubject \|\| isLinebred\s*\? 'text-\[var\(--workspace-ink\)\] font-medium shrink-0'\s*: 'text-\[var\(--workspace-terracotta\)\] font-medium shrink-0'/
    );

    for (const mode of ['light', 'dark'] as const) {
      const vars = resolveThemeCssVariables(mode);
      // Selected card fill is `bg-[var(--workspace-sage-tint)]/75` over the canvas: 75% tint.
      const effectiveBg = mixHexColor(vars['--workspace-sage-tint'], vars['--workspace-canvas'], 0.25);
      expect(contrastRatio(vars['--workspace-ink'], effectiveBg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
