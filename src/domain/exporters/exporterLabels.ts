/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The words on an exporter card, and the rule that keeps them true. A card shows
 * its format once, in the badge, and the button names the file it will write. A heading that names a
 * format lists it twice, and a heading that names a format the exporter cannot make is wrong.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Finding 6 of `AskKim/buffy` `agent/archive/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`. The Formal
 * Pedigree card read `Formal Pedigree (.HTM / PDF)` with a `.HTM` badge and a button
 * `Export Formal Pedigree (.HTM / PDF) (.HTM)`: the extension was listed twice, and PDF is not a file
 * this exporter makes — the browser's print dialog makes it.
 *
 * The screen builds its button with `exporterButtonText`, so the string a keeper reads is the string
 * `labelProblems` judges. `src/domain/__tests__/exporterLabelsMatchFiles.test.ts` runs every exporter
 * on the sample herd and feeds the real file name in, so a label cannot drift from its exporter.
 *
 * Pure: no DOM, no storage, no browser API.
 */

/** A file extension written in a label: `.HTM`, `.PDF`, `.CSV`, `.ZIP`, `.JSON`, `.ICS`. */
const EXTENSION_IN_LABEL = /\.(?:htm|html|pdf|csv|zip|json|ics|sqlite|xlsx?|xml)\b/gi;

/** The extension of a produced file, lower case, with its dot: `pedigree-c-101.htm` → `.htm`. */
function fileExtension(filename: string): string {
  const match = /\.[A-Za-z0-9]+$/.exec(filename.trim());
  return match === null ? '' : match[0].toLowerCase();
}

/**
 * The button's text, exactly as the Exporters screen renders it.
 *
 * @param name The card heading, e.g. `Printable Binder`
 * @param formatExtension The badge, e.g. `.HTM`
 * @param scopePrefix The species the export is scoped to, with its trailing space, or `''`
 * @returns `Export <scope><name> (<extension>)`
 */
export function exporterButtonText(
  name: string,
  formatExtension: string,
  scopePrefix = ''
): string {
  return `Export ${scopePrefix}${name} (${formatExtension})`.replace(/\s+/g, ' ').trim();
}

/**
 * What is wrong with one card's words, given the file its exporter really made.
 *
 * @param name The card heading
 * @param formatExtension The badge
 * @param producedFileName The file the exporter wrote on a real herd
 * @returns One sentence per problem; an empty list means the card tells the truth
 */
export function labelProblems(
  name: string,
  formatExtension: string,
  producedFileName: string
): string[] {
  const problems: string[] = [];

  const named = name.match(EXTENSION_IN_LABEL) ?? [];
  if (named.length > 0) {
    problems.push(
      `the heading "${name}" names ${named.join(', ')} — the badge already shows the format, so a heading that names one lists it twice`
    );
  }

  const produced = fileExtension(producedFileName);
  if (produced !== formatExtension.toLowerCase()) {
    problems.push(
      `the badge says ${formatExtension} but the exporter wrote ${producedFileName} (${produced || 'no extension'})`
    );
  }

  const button = exporterButtonText(name, formatExtension);
  const inButton = button.match(EXTENSION_IN_LABEL) ?? [];
  if (inButton.length !== 1) {
    problems.push(
      `the button "${button}" names ${inButton.length} extension(s)${inButton.length === 0 ? '' : `: ${inButton.join(', ')}`} — it must name the file's one extension`
    );
  }

  return problems;
}
