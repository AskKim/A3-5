/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The test that keeps an exporter card's words and the file it makes in step. It
 * runs every exporter on the sample herd, reads the file name each one wrote, and fails when a card
 * heading names a format (the badge already shows it), when the badge and the file disagree, or when
 * the button lists the extension twice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Finding 6 of `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`: the Formal
 * Pedigree card read `Formal Pedigree (.HTM / PDF)` with a `.HTM` badge and a button
 * `Export Formal Pedigree (.HTM / PDF) (.HTM)`. The label named a format the exporter cannot make
 * (PDF comes from the browser's print dialog) and listed the extension twice.
 *
 * The rule is `labelProblems` in `src/domain/exporters/exporterLabels.ts`, and the screen builds its
 * button with `exporterButtonText` from the same module, so the string this test judges is the string
 * a keeper sees. Every case runs the real exporter, so a label cannot drift from the file it makes.
 */
import { describe, expect, it } from 'vitest';
import { exporterButtonText, labelProblems } from '../exporters/exporterLabels';
import { BUILTIN_NON_NATIVE_EXPORTERS, runExternalExporter } from '../exporters/registry';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';

const snapshot = buildFullPredefinedSampleSnapshot();
const rabbit = snapshot.animals.find((animal) => animal.species === 'Rabbit') ?? snapshot.animals[0];

/** The file each exporter made on the sample herd, by exporter id. */
const produced = new Map<string, string>();
for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS) {
  const artifact = runExternalExporter(exporter.id, {
    snapshot,
    speciesName: 'Rabbit',
    animalId: rabbit.id,
    generations: 5,
    appBaseUrl: 'https://example.org/Pedigree/',
  });
  produced.set(exporter.id, artifact.filename);
}

describe('an exporter card names the file its exporter makes, once', () => {
  it('runs every exporter and records the file it made', () => {
    expect(produced.size).toBe(BUILTIN_NON_NATIVE_EXPORTERS.length);
    for (const filename of produced.values()) {
      expect(filename.length).toBeGreaterThan(0);
    }
  });

  it('keeps every card heading, badge and button in step with that file', () => {
    const problems: string[] = [];
    for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS) {
      const filename = produced.get(exporter.id) ?? '';
      for (const problem of labelProblems(exporter.name, exporter.formatExtension, filename)) {
        problems.push(`${exporter.id}: ${problem}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('renders one extension in the button, and it is the file’s own', () => {
    for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS) {
      const filename = produced.get(exporter.id) ?? '';
      const button = exporterButtonText(exporter.name, exporter.formatExtension, 'Rabbit ');
      const shown = button.match(/\.[A-Za-z0-9]+\b/g) ?? [];
      expect(shown).toEqual([exporter.formatExtension]);
      expect(filename.toLowerCase().endsWith(exporter.formatExtension.toLowerCase())).toBe(true);
    }
  });

  it('names no format the exporter cannot make', () => {
    const formal = BUILTIN_NON_NATIVE_EXPORTERS.find((exporter) => exporter.id === 'formal-pedigree-htm');
    expect(formal).toBeDefined();
    const problems = labelProblems(
      formal!.name,
      formal!.formatExtension,
      produced.get('formal-pedigree-htm') ?? ''
    );
    expect(problems.join(' ')).not.toMatch(/PDF/);
  });
});
