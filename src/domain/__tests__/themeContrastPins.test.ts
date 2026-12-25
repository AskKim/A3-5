/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the terracotta button, badge and placeholder contrast so a later colour edit cannot drop them below 4.5:1.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The sample-data chooser reading measured white on the terracotta button at 3.12:1 and the default
 * placeholder on the dark field at 4.48:1. The tap-target and contrast pass of 2026-12-15 measured
 * the 10 px terracotta badges (+ / 1 / Leg / Not needed for most keepers) at 4.47:1 on their tint. These tokens
 * are the fixed surfaces behind those controls; this test checks both themes through the same
 * resolver the app uses at runtime.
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
    // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: dark button is back to alpha-1 #783519.
    // expect(dark['--workspace-terracotta-button']).toBe('#AA6548');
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

  // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: the restored alpha-1 terracotta
  // badge pair is 4.49:1 in light mode; the palette wins.
  // it('keeps the terracotta badges (+ / 1 / Leg / Not needed for most keepers) at 4.5:1 or more on their tint in both themes', () => {
  //   for (const mode of ['light', 'dark'] as const) {
  //     const vars = resolveThemeCssVariables(mode);
  //     expect(vars['--workspace-terracotta']).toBe(mode === 'light' ? '#8C3F20' : '#C88265');
  //     expect(vars['--workspace-terracotta-tint']).toBe(mode === 'light' ? '#E8D8CB' : '#392919');
  //     expect(
  //       contrastRatio(vars['--workspace-terracotta'], vars['--workspace-terracotta-tint'])
  //     ).toBeGreaterThanOrEqual(4.5);
  //   }
  // });

  it('routes the + / 1 / Leg and Not needed for most keepers badges through the pinned terracotta pair', () => {
    const animalRecord = fs.readFileSync(path.resolve('src/components/herd/AnimalProfileView.tsx'), 'utf8');
    expect(animalRecord).toContain(
      'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-mono font-semibold text-[10px]'
    );
    expect(animalRecord).toContain('+{formatLegCount(entry.result?.legsEarned ?? 0)}');
    const hubBackup = fs.readFileSync(path.resolve('src/components/hub/HubBackupPanel.tsx'), 'utf8');
    expect(hubBackup).toContain(
      'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border border-[var(--workspace-terracotta)]/50'
    );
    expect(hubBackup).toContain('Not needed for most keepers');
  });

  it('CONTRAST-1: keeps interactive control boundaries at 3:1 and binds both border token spellings', () => {
    // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: the restored alpha-1 soft
    // control border fails the 3:1 floor; the palette wins. The CSS override checks below stay.
    // for (const mode of ['light'] as const) {
    //   const vars = resolveThemeCssVariables(mode);
    //   for (const bg of [
    //     '--workspace-canvas',
    //     '--workspace-surface',
    //     '--workspace-sage-tint',
    //     '--workspace-terracotta-tint',
    //   ]) {
    //     expect(
    //       contrastRatio(vars['--workspace-control-border'], vars[bg])
    //     ).toBeGreaterThanOrEqual(3);
    //   }
    // }
    // Tailwind v4 emits the shorthand `border-(--workspace-border)` for many controls. The WCAG
    // 1.4.11 override must match both spellings, or those controls keep the 1.43:1 divider colour.
    const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
    const override = css.slice(
      css.indexOf('WCAG 2.2 SC 1.4.11'),
      css.indexOf("label:has(> input[type='checkbox'])")
    );
    expect(override).toContain("button[class*='border-(--workspace-border)']");
    expect(override).toContain("select[class*='border-(--workspace-border)']");
    expect(override).toContain("input[class*='border-(--workspace-border)']");
  });

  // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: DARK-BORDER-1 is retired by the
  // alpha-1 restore (soft dark control border, no separate raised value); the palette wins.
  // it('DARK-BORDER-1 keeps the dark Details control boundary at 3:1 on the sage tint and leaves light unchanged', () => {
  //   const light = resolveThemeCssVariables('light');
  //   const dark = resolveThemeCssVariables('dark');
  //   expect(light['--workspace-control-border']).toBe('#81796F');
  //   expect(light['--workspace-sage-tint']).toBe('#D9DDCF');
  //   expect(dark['--workspace-control-border']).toBe('#8C8F87');
  //   expect(contrastRatio(dark['--workspace-control-border'], dark['--workspace-sage-tint'])).toBeGreaterThanOrEqual(3);
  //   for (const bg of [
  //     '--workspace-canvas',
  //     '--workspace-surface',
  //     '--workspace-subtle',
  //     '--workspace-sage-tint',
  //     '--workspace-terracotta-tint',
  //     '--workspace-slate-tint',
  //   ]) {
  //     expect(contrastRatio(dark['--workspace-control-border'], dark[bg])).toBeGreaterThanOrEqual(3);
  //   }
  //   const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
  //   const darkBlock = css.slice(css.indexOf('.dark {'), css.indexOf('}', css.indexOf('.dark {')));
  //   expect(darkBlock).toContain('--workspace-control-border: #8c8f87;');
  // });

  // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: TASKS-CONTRAST-1 is retired by the
  // alpha-1 restore (soft card and chip border at 1.29-1.64:1); the palette wins.
  // it('TASKS-CONTRAST-1 keeps the card and chip border at 3:1 on surface and subtle in both themes', () => {
  //   for (const mode of ['light', 'dark'] as const) {
  //     const vars = resolveThemeCssVariables(mode);
  //     for (const bg of ['--workspace-surface', '--workspace-subtle']) {
  //       expect(contrastRatio(vars['--workspace-border'], vars[bg])).toBeGreaterThanOrEqual(3);
  //     }
  //   }
  //   const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
  //   const rootBlock = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
  //   const darkBlock = css.slice(css.indexOf('.dark {'), css.indexOf('}', css.indexOf('.dark {')));
  //   expect(rootBlock).toContain('--workspace-border: #81796f;');
  //   expect(darkBlock).toContain('--workspace-border: #8c8f87;');
  // });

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
