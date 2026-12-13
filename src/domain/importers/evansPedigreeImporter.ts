/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the Evans Software / ARBA `.HTM` pedigree-chart reader and its registered
 * importer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Evans `.HTM` reader (`src/domain/importers/evansPedigreeImporter.ts`).
 *
 * Owns everything only this format needs — the HTML helpers, the rowspan grid parser and the ancestor
 * cell walk — so `MODULE_BUILD_STUBS` can redirect this module and take the reader out of the app and
 * worker bundles while `csvPedigreeImporter.ts` keeps its own.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL: 100% pure TypeScript, zero DOM dependencies (no `DOMParser`).
 */

import {
  sanitizeSingleLineText,
} from '../inputSanitization';
import {
  Animal,
  BiologicalSex,
  WorkspaceSnapshot,
} from '../models';
import {
  extractVirtualEntries,
} from '@engine/codecs/archiveAndCsvUtils';
import type {
  ImporterRunOptions,
  PlatformImporter,
  PlatformImportPreview,
  RawArchiveInput,
  VirtualArchiveEntry,
} from './importerTypes';
import {
  buildPedigreeImportPreview,
  createPedigreeImportState,
  parseAncestorTextLines,
  type ParsedCellMeta,
  type PedigreeImportState,
} from './pedigreeImportEngine';

function decodeHtmlEntities(raw: string): string {
  // `&amp;` is decoded last on purpose: decoding it first turns `&amp;lt;script&amp;gt;` into a real
  // `<script>` tag in one pass, which is the double-unescape this order closes. One pass now means
  // one pass — an escaped entity stays text, it never becomes markup.
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;|&ndash;/gi, '-')
    .replace(/&middot;|&bull;/gi, '·')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code >= 32 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code >= 32 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&amp;/gi, '&');
}

const HTML_SCRIPT_BLOCK_RE = /<script\b[^>]*>[\s\S]*?<\/script\b[^>]*>/gi;
const HTML_STYLE_BLOCK_RE = /<style\b[^>]*>[\s\S]*?<\/style\b[^>]*>/gi;
// The page title is read from the raw HTML by its own `<title>` match, so it is removed from the text
// passes entirely: left in, `Pedigree - Copper (CP-1)` landed on the same line as the first body text
// and was taken as the subject's name.
const HTML_HEAD_BLOCK_RE = /<head\b[^>]*>[\s\S]*?<\/head\b[^>]*>/gi;
const HTML_TITLE_BLOCK_RE = /<title\b[^>]*>[\s\S]*?<\/title\b[^>]*>/gi;

/**
 * Removes script, style and head bodies before the rest of the parser reads tags.
 *
 * Repeated to a fixed point because deleting an inner block can splice a tag out of its two halves;
 * each regex also accepts any end tag the HTML parser accepts — `</script >`, `</script data-x>`,
 * `</script\n>` — because an end tag's attributes are ignored rather than being part of its name.
 */
function stripScriptAndStyleBlocks(html: string): string {
  let stripped = html;
  for (let pass = 0; pass < 4; pass += 1) {
    const next = stripped
      .replace(HTML_SCRIPT_BLOCK_RE, ' ')
      .replace(HTML_STYLE_BLOCK_RE, ' ')
      .replace(HTML_HEAD_BLOCK_RE, ' ')
      .replace(HTML_TITLE_BLOCK_RE, ' ');
    if (next === stripped) return next;
    stripped = next;
  }
  return stripped;
}

/** Field labels that end a name, so `Name: Copper Ear Tag: CP-1` still yields `Copper`. */
const NAME_TRAILING_FIELD_RE =
  /\s+(?=(?:ear\s*tag|tag|tattoo|tat|sex|dob|born|reg|registration|wt|weight|breed)\s*:)/i;

/** Splits a page title such as `Pedigree - Copper (CP-1)` into its subject name and tattoo. */
function parseTitleSubject(titleText: string): { name: string; tattoo: string } {
  const titleMatch = titleText.match(/pedigree\s*(?:-|for|:)\s*(.+)$/i);
  if (!titleMatch) return { name: '', tattoo: '' };
  const tail = titleMatch[1].trim();
  const tattooMatch = tail.match(/\(([^)]+)\)\s*$/);
  const name = sanitizeSingleLineText(
    (tattooMatch ? tail.slice(0, tattooMatch.index) : tail).trim(),
    140
  );
  return {
    name,
    tattoo: tattooMatch ? sanitizeSingleLineText(tattooMatch[1].trim(), 60) : '',
  };
}

function htmlFragmentToLines(fragment: string): string[] {
  const withBreaks = stripScriptAndStyleBlocks(fragment)
    .replace(/<(?:br|hr)\s*\/?>/gi, '\n')
    .replace(/<\/(?:div|p|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withBreaks)
    .split('\n')
    .map((line) => sanitizeSingleLineText(line.replace(/\s+/g, ' ').trim(), 400))
    .filter(Boolean);
}

interface HtmlTableCell {
  textLines: string[];
  rowspan: number;
  colspan: number;
}

function parseHtmlTables(html: string): HtmlTableCell[][][] {
  const clean = stripScriptAndStyleBlocks(html);

  const tables: HtmlTableCell[][][] = [];
  const tableRegex = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  let tableMatch: RegExpExecArray | null;

  while ((tableMatch = tableRegex.exec(clean)) !== null) {
    const tableBody = tableMatch[1];
    const rows: HtmlTableCell[][] = [];
    const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch: RegExpExecArray | null;

    while ((trMatch = trRegex.exec(tableBody)) !== null) {
      const rowHtml = trMatch[1];
      const cells: HtmlTableCell[] = [];
      const tdRegex = /<(t[dh])\b([^>]*)>([\s\S]*?)<\/\1>/gi;
      let tdMatch: RegExpExecArray | null;

      while ((tdMatch = tdRegex.exec(rowHtml)) !== null) {
        const attrs = tdMatch[2] || '';
        const inner = tdMatch[3] || '';
        const rsMatch = attrs.match(/rowspan\s*=\s*["']?(\d+)/i);
        const csMatch = attrs.match(/colspan\s*=\s*["']?(\d+)/i);
        const rowspan = Math.max(1, Math.min(256, Number(rsMatch?.[1] || 1) || 1));
        const colspan = Math.max(1, Math.min(32, Number(csMatch?.[1] || 1) || 1));
        cells.push({
          textLines: htmlFragmentToLines(inner),
          rowspan,
          colspan,
        });
      }
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length > 0) tables.push(rows);
  }

  return tables;
}

function parseEvansHtmlEntry(
  entry: VirtualArchiveEntry,
  speciesName: string,
  createAnimalRecord: (
    meta: ParsedCellMeta,
    seedHint: string,
    defaultBreed?: string
  ) => Animal,
  linkParent: (child: Animal, role: 'sire' | 'dam', parent: Animal) => void,
  markShowHint: (meta: ParsedCellMeta, animalId: string) => void
): { animalsImported: number; ancestorLinks: number; cutTable: boolean } {
  const html = entry.textContent || '';
  if (!html.trim()) return { animalsImported: 0, ancestorLinks: 0, cutTable: false };

  // A download cut short leaves `<table` open with no `</table>` behind it. Every row inside the
  // table is then invisible to the reader, so the chart arrives as its subject alone — and a keeper
  // who believes the pedigree came across never checks it.
  const tableTags = stripScriptAndStyleBlocks(html);
  const cutTable =
    (tableTags.match(/<table\b/gi)?.length ?? 0) > (tableTags.match(/<\/table\b/gi)?.length ?? 0);

  let animalsImported = 0;
  let ancestorLinks = 0;

  // Extract subject header lines outside pedigree table
  const withoutTables = html.replace(/<table\b[\s\S]*?<\/table>/gi, '\n');
  const bodyLines = htmlFragmentToLines(withoutTables);

  // Extract title hint
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const titleText = titleMatch ? decodeHtmlEntities(titleMatch[1]).replace(/\s+/g, ' ').trim() : '';

  const subjectMeta = parseAncestorTextLines(bodyLines, 'Unknown');
  const titleSubject = parseTitleSubject(titleText);

  // A header block names the subject on its own labelled line; that line wins over whatever text came
  // first in the page (a masthead div, or a title that lost its block boundaries).
  const labelledName = bodyLines
    .map((line) => line.match(/^(?:name|animal)\s*:\s*(.+)$/i)?.[1])
    .find((value): value is string => Boolean(value && value.trim()));
  if (labelledName) {
    const cleaned = sanitizeSingleLineText(labelledName.split(NAME_TRAILING_FIELD_RE)[0].trim(), 140);
    if (cleaned && cleaned !== subjectMeta.name) {
      subjectMeta.name = cleaned;
      subjectMeta.isUnknown = false;
    }
  }

  // A chart whose header starts with `Tattoo:` (or any other field) has no name of its own; the first
  // line was only borrowed as one, so drop it and let the title name the subject.
  if (
    /^(?:id|ear(?:\s*tag|\s*#)?|tag|tattoo|tat\.?|dob|born|birth(?:\s*date)?|reg(?:istration)?|gc|legs?|wt|weight|sex|breed)\s*:/i.test(
      subjectMeta.name
    )
  ) {
    subjectMeta.name = '';
  }

  if (!subjectMeta.name || subjectMeta.name === 'Imported Ancestor') {
    if (titleSubject.name) {
      subjectMeta.name = titleSubject.name;
      subjectMeta.isUnknown = false;
      if (!subjectMeta.tattoo && titleSubject.tattoo) subjectMeta.tattoo = titleSubject.tattoo;
    }
  }

  // Try parsing breed & variety from combined "Breed & Variety:" line
  for (const line of bodyLines) {
    const bvMatch = line.match(/breed\s*(?:&|and)?\s*variety\s*:\s*(.+)$/i);
    if (bvMatch) {
      const val = bvMatch[1].trim();
      if (!subjectMeta.breed && val) {
        const parts = val.split(/\s+-\s+|\s*,\s*/);
        subjectMeta.breed = parts[0].trim();
        if (parts[1] && !subjectMeta.variety) subjectMeta.variety = parts[1].trim();
      }
    }
  }

  const parsedTables = parseHtmlTables(html);
  // Select largest table with >= 4 rows (the pedigree tree table)
  const treeTable = parsedTables
    .filter((t) => t.length >= 4)
    .sort((a, b) => b.length - a.length)[0];

  if (!treeTable) {
    // A login or redirect page still has a heading, and importing it would add an animal called
    // "Sign in". Only a page that says "pedigree", names the animal on a labelled line or lists
    // chart fields is read as a subject-only chart.
    const looksLikeChart =
      /pedigree/i.test(withoutTables) ||
      Boolean(labelledName) ||
      bodyLines.some((line) =>
        /^(?:name|animal|tattoo|tag|ear\s*tag|sex|dob|born|birth|breed|reg(?:istration)?|wt|weight)\s*:/i.test(
          line
        )
      );
    if (!looksLikeChart) return { animalsImported: 0, ancestorLinks: 0, cutTable };

    // No multi-row pedigree table, but if subject block has usable fields, import subject alone
    if (!subjectMeta.isUnknown && subjectMeta.name) {
      markShowHint(
        subjectMeta,
        createAnimalRecord(subjectMeta, `${entry.entryPath}-subject`).id
      );
      animalsImported++;
    }
    return { animalsImported, ancestorLinks, cutTable };
  }

  // Drop pure <th> header rows if row 0 is headers ("Parents (Gen 1)", etc.)
  let dataRows = treeTable;
  if (
    dataRows.length > 4 &&
    dataRows[0].every((c) => c.rowspan === 1) &&
    dataRows[0].some((c) => /gen\s*1|parents|sire|grandparents/i.test(c.textLines.join(' ')))
  ) {
    dataRows = dataRows.slice(1);
  }

  // Reconstruct 2D rowspan/colspan occupancy matrix
  interface GridSlot {
    cell: HtmlTableCell;
    originRow: number;
    originCol: number;
  }
  const numRows = dataRows.length;
  const occupied: Array<Array<GridSlot | undefined>> = Array.from({ length: numRows }, () => []);
  let maxCols = 0;

  for (let r = 0; r < numRows; r++) {
    let colCursor = 0;
    for (const cell of dataRows[r]) {
      while (occupied[r][colCursor]) colCursor++;
      const slot: GridSlot = { cell, originRow: r, originCol: colCursor };
      for (let dr = 0; dr < cell.rowspan && r + dr < numRows; dr++) {
        for (let dc = 0; dc < cell.colspan; dc++) {
          occupied[r + dr][colCursor + dc] = slot;
        }
      }
      colCursor += cell.colspan;
      if (colCursor > maxCols) maxCols = colCursor;
    }
  }

  // Detect whether column 0 is Subject (rowspan == numRows, single origin) or Gen 1 (Parents: 2 origins in col 0)
  const col0Origins = new Set<number>();
  for (let r = 0; r < numRows; r++) {
    const s = occupied[r][0];
    if (s && s.originCol === 0) col0Origins.add(s.originRow);
  }
  const hasSubjectCol = col0Origins.size === 1 && maxCols >= 3;

  let subjectAnimal: Animal | null = null;
  const cellAnimals = new Map<string, Animal>(); // `${originRow}:${originCol}` -> Animal

  if (hasSubjectCol) {
    const subSlot = occupied[0][0];
    const parsedCol0 = subSlot ? parseAncestorTextLines(subSlot.cell.textLines, 'Unknown') : null;
    // The show line can sit on either half of the subject's record; the cell wins, the header fills.
    const chosenMeta: ParsedCellMeta =
      parsedCol0 && !parsedCol0.isUnknown
        ? fillSubjectMetaGaps(
            {
              ...parsedCol0,
              showName: parsedCol0.showName || subjectMeta.showName,
              showAward: parsedCol0.showAward || subjectMeta.showAward,
            },
            subjectMeta
          )
        : subjectMeta;
    if (!chosenMeta.isUnknown && chosenMeta.name) {
      subjectAnimal = createAnimalRecord(chosenMeta, `${entry.entryPath}-subject`);
      markShowHint(chosenMeta, subjectAnimal.id);
      cellAnimals.set('0:0', subjectAnimal);
      animalsImported++;
    }
  } else if (!subjectMeta.isUnknown && subjectMeta.name) {
    subjectAnimal = createAnimalRecord(subjectMeta, `${entry.entryPath}-subject`);
    markShowHint(subjectMeta, subjectAnimal.id);
    animalsImported++;
  } else {
    const fallbackName = sanitizeSingleLineText(
      titleSubject.name || entry.baseName.replace(/\.[^.]+$/, ''),
      120
    );
    subjectAnimal = createAnimalRecord(
      {
        ...subjectMeta,
        name: fallbackName || 'Imported Subject',
        isUnknown: false,
      },
      `${entry.entryPath}-subject`
    );
    markShowHint(subjectMeta, subjectAnimal.id);
    animalsImported++;
  }

  const startGenCol = hasSubjectCol ? 1 : 0;
  for (let col = startGenCol; col < maxCols; col++) {
    const genDepth = col - startGenCol + 1;
    const expectedSlotSpan = Math.max(1, Math.floor(numRows / (1 << genDepth)));

    for (let r = 0; r < numRows; r++) {
      const slot = occupied[r][col];
      if (!slot || slot.originRow !== r || slot.originCol !== col) continue;

      const slotIndex =
        expectedSlotSpan > 0 ? Math.floor(r / expectedSlotSpan) : Math.floor(r);
      const defaultSex: BiologicalSex = slotIndex % 2 === 0 ? 'Male' : 'Female';
      const meta = parseAncestorTextLines(slot.cell.textLines, defaultSex);
      if (meta.isUnknown || !meta.name) continue;

      const ancAnimal = createAnimalRecord(
        meta,
        `${entry.entryPath}-g${genDepth}-s${slotIndex}`,
        subjectAnimal?.breed || ''
      );
      cellAnimals.set(`${r}:${col}`, ancAnimal);
      animalsImported++;
    }
  }

  // Link Gen 1 -> Subject
  if (subjectAnimal) {
    const half = Math.floor(numRows / 2);
    const sireSlot = occupied[0]?.[startGenCol];
    const damSlot = occupied[half]?.[startGenCol];
    const sireAnimal = sireSlot
      ? cellAnimals.get(`${sireSlot.originRow}:${sireSlot.originCol}`)
      : undefined;
    const damAnimal = damSlot
      ? cellAnimals.get(`${damSlot.originRow}:${damSlot.originCol}`)
      : undefined;
    if (sireAnimal) {
      linkParent(subjectAnimal, 'sire', sireAnimal);
      ancestorLinks++;
    }
    if (damAnimal) {
      linkParent(subjectAnimal, 'dam', damAnimal);
      ancestorLinks++;
    }
  }

  // Link Gen g -> Gen g+1
  for (let col = startGenCol; col < maxCols - 1; col++) {
    for (let r = 0; r < numRows; r++) {
      const slot = occupied[r][col];
      if (!slot || slot.originRow !== r || slot.originCol !== col) continue;
      const childAnimal = cellAnimals.get(`${r}:${col}`);
      if (!childAnimal) continue;

      const span = Math.max(2, slot.cell.rowspan);
      const nextCol = col + 1;
      const sireRow = r;
      const damRow = r + Math.floor(span / 2);

      const sireSlot = occupied[sireRow]?.[nextCol];
      const damSlot = occupied[damRow]?.[nextCol];

      const sireAnimal = sireSlot
        ? cellAnimals.get(`${sireSlot.originRow}:${sireSlot.originCol}`)
        : undefined;
      const damAnimal = damSlot
        ? cellAnimals.get(`${damSlot.originRow}:${damSlot.originCol}`)
        : undefined;

      if (sireAnimal) {
        linkParent(childAnimal, 'sire', sireAnimal);
        ancestorLinks++;
      }
      if (damAnimal) {
        linkParent(childAnimal, 'dam', damAnimal);
        ancestorLinks++;
      }
    }
  }

  // Species check reference unused variable
  void speciesName;

  return { animalsImported, ancestorLinks, cutTable };
}

function importHtmlPedigreeEntry(
  state: PedigreeImportState,
  entry: ReturnType<typeof extractVirtualEntries>[number],
  text: string
): void {
  const { warnings, ensureSpecies, resolveOrInsertAnimal, linkParentSafe, diagnostics, markShowHint } =
    state;
  const sp = ensureSpecies(undefined, text, entry.baseName);
  const res = parseEvansHtmlEntry(
    entry,
    sp.name,
    (meta, seedHint, defaultBreed) => resolveOrInsertAnimal(sp.name, meta, seedHint, defaultBreed),
    linkParentSafe,
    markShowHint
  );
  diagnostics.push({
    archiveName: entry.archiveName,
    entryPath: entry.entryPath,
    classification: 'animals',
    rowCount: res.animalsImported,
    headers: ['Evans / HTML Pedigree Tree'],
    matchedColumns: ['Evans / HTML Pedigree Tree'],
    unmappedColumns: [],
  });
  if (res.animalsImported === 0) {
    warnings.push(
      `Could not locate an animal or pedigree table inside "${entry.baseName}". Verify it is an exported pedigree HTML page rather than a login/redirect page.`
    );
  } else if (res.cutTable) {
    // One sentence, naming the file and what is missing from it. The subject was read, so the
    // import is not refused; nothing is claimed to have arrived that did not.
    warnings.push(
      `The pedigree table in "${entry.baseName}" is cut short, so the sire and dam and every other ancestor were not read — the animal itself was saved.`
    );
  }
}
const EVANS_IMPORTER_META = {
  id: 'evans-pedigree',
  name: 'Evans Software Pedigree (.HTM)',
} as const;

function parseEvansPedigreeFiles(
  inputs: RawArchiveInput[],
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions
): PlatformImportPreview {
  const archiveNames = inputs.map((i) => i.fileName);
  const entries = extractVirtualEntries(inputs);
  const state = createPedigreeImportState(existingSnapshot, options);

  for (const entry of entries) {
    if (entry.isMediaOrBinary) {
      if (!entry.imageBytes) {
        state.binaryUnsupportedNames.push(entry.baseName);
      }
      continue;
    }

    const text = entry.textContent || '';
    const trimmed = text.trim();
    if (!trimmed) {
      state.warnings.push(`Skipped empty file "${entry.baseName}".`);
      continue;
    }

    if (
      entry.extension === 'htm' ||
      entry.extension === 'html' ||
      /<(?:html|table|tr|td)\b/i.test(trimmed.slice(0, 1200))
    ) {
      importHtmlPedigreeEntry(state, entry, text);
      continue;
    }

    state.warnings.push(
      `Skipped "${entry.baseName}": the Evans importer reads .HTM/.HTML pedigree charts only.`
    );
  }

  // No CSV rows can exist in this scope (only the spreadsheet reader queues them), so pass 2 has
  // nothing to resolve here.
  return buildPedigreeImportPreview(EVANS_IMPORTER_META, state, existingSnapshot, archiveNames);
}

/**
 * Evans Software / ARBA `.HTM` pedigree charts only; spreadsheets and JSON are skipped.
 */
/**
 * A chart splits the subject's record between the page header block and the pedigree tree's subject
 * cell: Evans writes the name, tattoo and often the sex in the cell, but the DOB, breed or registration
 * can appear only on the header lines above the table. The cell wins wherever it says something, and
 * every field it leaves blank — or a sex it could not determine — is filled from the header.
 */
function fillSubjectMetaGaps(cell: ParsedCellMeta, header: ParsedCellMeta): ParsedCellMeta {
  return {
    ...cell,
    tattoo: cell.tattoo || header.tattoo,
    variety: cell.variety || header.variety,
    breed: cell.breed || header.breed,
    weightGrams: cell.weightGrams || header.weightGrams,
    birthDateIso: cell.birthDateIso || header.birthDateIso,
    registrationNumber: cell.registrationNumber || header.registrationNumber,
    grandChampionNumber: cell.grandChampionNumber || header.grandChampionNumber,
    legsCount: cell.legsCount || header.legsCount,
    showName: cell.showName || header.showName,
    showAward: cell.showAward || header.showAward,
    genotypeRaw: cell.genotypeRaw || header.genotypeRaw,
    sex: cell.sex === 'Unknown' && header.sex !== 'Unknown' ? header.sex : cell.sex,
    notes: cell.notes || header.notes,
  };
}

export const EvansPedigreeImporter: PlatformImporter = {
  ...EVANS_IMPORTER_META,
  badge: 'Evans · ARBA · .HTM',
  supportsMultiZip: true,
  acceptedExtensions: ['.htm', '.html', '.zip'],
  summary:
    'Imports Evans Software / ARBA 3-to-6-generation pedigree charts exported as `.HTM` or `.HTML` into animals and Sire/Dam/Grandparent links.',
  instructions:
    'Drop one or more Evans `.HTM`/`.HTML` pedigree files or a `.ZIP` bundle of them. Rows become animals with their pedigree links; the subject row becomes the animal record.',
  parse: (inputs, existingSnapshot, options) =>
    parseEvansPedigreeFiles(inputs, existingSnapshot, options),
};
