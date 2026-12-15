/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the terracotta button and placeholder contrast so a later colour edit cannot drop them below 4.5:1.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The sample-data chooser reading measured white on the terracotta button at 3.12:1 and the default
 * placeholder on the dark field at 4.48:1. These tokens are the fixed surfaces behind those controls;
 * this test checks both themes through the same resolver the app uses at runtime.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeRelativeLuminance } from '@engine/primitives/themeColor';
import { resolveThemeCssVariables } from '../themePalette';

function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [computeRelativeLuminance(a), computeRelativeLuminance(b)].sort(
    (x, y) => y - x
  );
  return (lighter + 0.05) / (darker + 0.05);
}

describe('theme contrast pins', () => {
  it('keeps white button text and icons on terracotta at 4.5:1 or more in both themes', () => {
    const light = resolveThemeCssVariables('light');
    const dark = resolveThemeCssVariables('dark');

    expect(light['--workspace-terracotta-button']).toBe('#8C3F20');
    expect(dark['--workspace-terracotta-button']).toBe('#AA6548');
    expect(contrastRatio('#FFFFFF', light['--workspace-terracotta-button'])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', dark['--workspace-terracotta-button'])).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps placeholder text at 4.5:1 or more on surface and canvas in both themes', () => {
    for (const mode of ['light', 'dark'] as const) {
      const vars = resolveThemeCssVariables(mode);
      const placeholder = vars['--workspace-placeholder'];
      expect(placeholder).toBe(mode === 'light' ? '#6F6962' : '#84887F');
      expect(contrastRatio(placeholder, vars['--workspace-surface'])).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(placeholder, vars['--workspace-canvas'])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('routes the named buttons and default placeholders through the pinned tokens', () => {
    const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
    expect(css).toMatch(/input::placeholder,[\s\S]*?color:\s*var\(--workspace-placeholder\)/);
    for (const file of [
      'src/components/SampleDataNotice.tsx',
      'src/components/settings-sync/SettingsOverviewPanel.tsx',
    ]) {
      const source = fs.readFileSync(path.resolve(file), 'utf8');
      expect(source).toContain('bg-[var(--workspace-terracotta-button)] text-white');
      expect(source).not.toContain('bg-[var(--workspace-terracotta)] text-white');
    }
  });
});
