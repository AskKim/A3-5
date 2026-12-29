/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the 24 px minimum height on the desktop controls from the
 * A11Y-P2-DESKTOP-TARGETS-1 pass. The browser walk proves the pixels; this small source guard
 * stops the class from being dropped later.
 * PART 2 — FOR AI / DEVELOPERS: Reads the touched source files and checks that each control
 * still states its desktop 24 px size (the 390 touch floor stays in src/index.css).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const CHECKS: ReadonlyArray<{ file: string; control: string; pattern: RegExp }> = [
  {
    file: 'src/App.tsx',
    control: 'Dismiss save notice',
    pattern: /aria-label="Dismiss save notice"[\s\S]{0,120}className="[^"]*min-h-11[^"]*"/,
  },
  {
    file: 'src/App.tsx',
    control: 'Shortcuts (?)',
    pattern: /className=\{APP_FOOTER_LINK\}[\s\S]{0,120}<HelpCircle/,
  },
  {
    file: 'src/App.tsx',
    control: 'Docs & Species Guides',
    pattern: /className=\{APP_FOOTER_LINK\}[\s\S]{0,120}<BookOpen/,
  },
  {
    file: 'src/components/home/HomeWeekAheadAgenda.tsx',
    control: 'Week Ahead toggle',
    pattern: /aria-label=\{`Week Ahead[\s\S]{0,160}className="[^"]*min-h-11[^"]*"/,
  },
  {
    file: 'src/components/speciesDashboard/TaskRowChrome.tsx',
    control: 'Dashboard task-row animal name',
    pattern: /onClick=\{\(\) => onOpenAnimal\(task\.linkedAnimalId\)\}[\s\S]{0,120}className="[^"]*min-h-\[44px\][^"]*"/,
  },
  {
    file: 'src/components/breeding/KindlingCsvImportCard.tsx',
    control: 'Kindling CSV summary',
    pattern: /<summary className="[^"]*min-h-\[44px\][^"]*leading-6[^"]*"/,
  },
  {
    file: 'src/components/SearchableParentPicker.tsx',
    control: 'Clear chip',
    pattern: /onClick=\{\(\) => handleSelect\(''\)\}[\s\S]{0,120}className="[^"]*min-h-\[44px\][^"]*"/,
  },
  {
    file: 'src/components/animalEditor/AnimalEditorBasicFields.tsx',
    control: 'Birth month',
    pattern: /aria-label="Birth month"[\s\S]{0,300}className="[^"]*min-h-11[^"]*min-w-11[^"]*"/,
  },
  {
    file: 'src/components/animalEditor/AnimalEditorBasicFields.tsx',
    control: 'Birth day',
    pattern: /aria-label="Birth day"[\s\S]{0,300}className="[^"]*min-h-11[^"]*min-w-11[^"]*"/,
  },
  {
    file: 'src/components/animalEditor/AnimalEditorBasicFields.tsx',
    control: 'Birth year',
    pattern: /aria-label="Birth year"[\s\S]{0,300}className="[^"]*min-h-11[^"]*"/,
  },
];

describe('desktop 24 px target sizes (A11Y-P2-DESKTOP-TARGETS-1)', () => {
  it('keeps a 24 px minimum height on all seven control kinds', () => {
    for (const check of CHECKS) {
      expect(read(check.file), `${check.control} in ${check.file}`).toMatch(check.pattern);
    }
  });

  it('keeps the shared footer link class at 24 px', () => {
    const app = read('src/App.tsx');
    expect(app).toMatch(/const APP_FOOTER_LINK =[\s\S]{0,120}min-h-11/);
    expect(app.match(/className=\{APP_FOOTER_LINK\}/g) ?? []).toHaveLength(3);
  });

  it('keeps the high-zoom min-width reset off controls with their own min-w floor', () => {
    const css = read('src/index.css');
    const highZoom = css.slice(css.indexOf('High-zoom global reflow'));
    const baseBrace = highZoom.indexOf('{');
    const baseRule = highZoom.slice(baseBrace, highZoom.indexOf('}', baseBrace));
    expect(baseRule).not.toMatch(/min-width:\s*0/);
    expect(baseRule).toMatch(/font-size:\s*11px/);
    const guard = highZoom.indexOf("button:not([class*='min-w-'])");
    expect(guard).toBeGreaterThan(-1);
    const guardBrace = highZoom.indexOf('{', guard);
    const guardedRule = highZoom.slice(highZoom.lastIndexOf('*/', guard), highZoom.indexOf('}', guardBrace));
    for (const selector of [
      'input',
      'select',
      'textarea',
      'button',
      '.aad-p input',
      '.aad-p select',
      '.aad-p textarea',
    ]) {
      expect(guardedRule, selector).toContain(`${selector}:not([class*='min-w-'])`);
    }
    expect(guardedRule).toMatch(/min-width:\s*0;/);
    const hub = read('src/components/speciesHubBlocks/tasksBlock.tsx');
    for (const label of ['Open ({openTasksCount})', 'Done ({tasks.length - openTasksCount})']) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(hub, label).toMatch(new RegExp(`min-h-\\[44px\\][\\s\\S]{0,420}${escaped}`));
    }
  });
});
