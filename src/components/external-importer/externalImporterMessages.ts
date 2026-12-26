/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The importer's plain failure sentences, the row-count receipt helpers and the starter spreadsheet download.
 * PART 2 — FOR AI / DEVELOPERS: Pure message and receipt helpers split out of `useExternalImporterBindings`.
 */

import { buildStarterCsvTemplate, STARTER_CSV_REAL_ANIMALS_SENTENCE } from '../../domain/importers/csvStarterTemplate';
import type { LikelyMatchChoice } from '../../domain/importers/conflictResolver';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { WorkspaceSnapshot } from '../../domain/models';
import { downloadTextFile } from '@utils/webFileActions';

/**
 * The one refusals this app writes for a file it could not read. A keeper may read these: each names
 * what is wrong and what to try. Anything else — a browser `NotReadableError`, a worker `Invalid
 * zip`, a stack — is replaced below by a sentence that says the same in the app's own words.
 */
const READER_OWNED_REFUSALS: readonly RegExp[] = [
  /^CSV ends inside a quoted field opened on row \d+/,
  /^Spreadsheet table ends inside a quoted field opened on row \d+/,
  /^File ".+" is empty \(\d+ bytes\) and cannot be imported\.$/,
  /^Text table is over the \d+ MB limit and cannot be imported\.$/,
  /^Spreadsheet table exceeds the [\d,]+-row safety limit\.$/,
];

/** Ids of likely-match rows the keeper left on Skip (the starting choice). */
export const likelyMatchSkippedIds = (
  matches: { animalId: string }[] | undefined,
  choices: Record<string, LikelyMatchChoice>
) => new Set((matches ?? []).filter((m) => choices[m.animalId] !== 'import').map((m) => m.animalId));

export type ExternalImportFailureStage = 'stage' | 'parse' | 'template' | 'commit';

/**
 * One sentence a keeper can read for a failed import step, and never a parser message.
 *
 * The quoted-field refusal is kept because it names the row the file stopped on; every other
 * failure is answered with the app's own words, because a browser or worker message (`The requested
 * file could not be read`, `Invalid zip data`) tells a keeper nothing they can act on.
 */
export function describeExternalImportFailure(
  stage: ExternalImportFailureStage,
  fileName: string,
  err: unknown
): string {
  const raw = err instanceof Error ? err.message : '';
  if (stage === 'parse' && READER_OWNED_REFUSALS.some((pattern) => pattern.test(raw))) {
    if (/is empty \(\d+ bytes\)/.test(raw)) {
      return `${raw} Pick a file that has data in it, then try again.`;
    }
    if (/^Text table is over /.test(raw)) {
      return `${raw} Split it into smaller files, then try again.`;
    }
    return `${raw} Open the file in a spreadsheet app and fix that row, then try again.`;
  }
  const named = fileName ? `"${fileName}"` : 'That file';
  switch (stage) {
    case 'stage':
      return `Could not read ${named} from this device. Pick the file again, or copy it to this device first.`;
    case 'parse':
      if (/\.vault\.zip$|^pedigree-(?:full-|pre-upgrade-|recovery-)?backup-.*\.(?:json|zip)$|^pedigree-(?:archive|photos)-.*\.zip$/i.test(fileName)) {
        return `${named} is a damaged Backup Copy from this app: it cannot be read. Nothing in your records were changed. If you have another Backup Copy, pick that one.`;
      }
      return `Could not read ${named} as a spreadsheet: no readable table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then try again.`;
    case 'template':
      return 'Could not save the starter spreadsheet to this device. Try the download again.';
    default:
      return `The import of ${named} did not finish. Look at your herd to see what arrived, then try the file again if anything is missing.`;
  }
}

/** What one merge receipt shows, in the order a keeper reads it. */
export interface ExternalImportReceipt {
  platformName: string;
  fileRows: number;
  rowsRead: number;
  rowsRefused: number;
  rowsAdded: number;
  rowsMatched: number;
  rowsRepeated: number;
  rowsSkipped: number;
  rowsLeftOutByDateWindow: number;
  sampleRemovedNote: string;
  ownHerdCsv: boolean;
}

export function animalTablesReadByRow(preview: PlatformImportPreview) {
  return preview.diagnostics.filter(
    (table) => table.classification === 'animals' && typeof table.animalsRead === 'number'
  );
}

/** Every data row in the file's animal table; falls back to the animal count when rows are not counted. */
export function countImportFileRows(preview: PlatformImportPreview): number {
  const tables = animalTablesReadByRow(preview);
  return tables.length > 0
    ? tables.reduce((total, table) => total + table.rowCount, 0)
    : preview.animals.length;
}

/** Animal rows the reader took from the file. */
export function countImportRowsRead(preview: PlatformImportPreview): number {
  const tables = animalTablesReadByRow(preview);
  return tables.length > 0
    ? tables.reduce((total, table) => total + (table.animalsRead ?? 0), 0)
    : preview.animals.length;
}

/** Rows in a table that named no animal and were left behind by the reader, not date-window rows. */
export function countSkippedImportRows(preview: PlatformImportPreview): number {
  return Math.max(
    0,
    countImportFileRows(preview) -
      countImportRowsRead(preview) -
      (preview.csvDateWindowLeftOutCount ?? 0) -
      (preview.duplicateRowsDropped ?? 0)
  );
}

/** The receipt's plain sentence for the rows that did not become animals. */
export function describeImportLeftOutRows(
  rowsSkipped: number,
  rowsLeftOutByDateWindow: number
): string {
  const rowWord = (count: number) => (count === 1 ? 'row' : 'rows');
  if (rowsLeftOutByDateWindow > 0) {
    const total = rowsSkipped + rowsLeftOutByDateWindow;
    if (rowsSkipped === 0) {
      return `Left out: ${total} ${rowWord(total)} — outside the date window, so ${
        total === 1 ? 'it was' : 'they were'
      } left out.`;
    }
    return `Left out: ${total} ${rowWord(total)} — ${rowsLeftOutByDateWindow} outside the date window, and ${rowsSkipped} had no animal name or ear tag.`;
  }
  if (rowsSkipped === 0) {
    return 'Left out: 0 rows — every row had an animal name or ear tag.';
  }
  return rowsSkipped === 1
    ? 'Left out: 1 row — no animal name or ear tag, so it was skipped.'
    : `Left out: ${rowsSkipped} rows — no animal name or ear tag, so they were skipped.`;
}

/**
 * Builds the starter spreadsheet, downloads it and returns the notice sentence. Sections 2A and 2B
 * call this one path, so the file and its notice stay the same in both places.
 */
export async function downloadStarterCsvTemplateFile(
  fallbackSpecies: string,
  activeSpeciesName: string,
  snapshot: WorkspaceSnapshot
): Promise<string> {
  const targetSpecies =
    fallbackSpecies.trim() || activeSpeciesName || snapshot.settings.defaultSpecies || 'Rabbit';
  const template = buildStarterCsvTemplate(targetSpecies, snapshot.speciesProfiles);
  await downloadTextFile(template.filename, template.content, 'text/csv;charset=utf-8');
  return `Downloaded ${template.filename} with all 15 columns and 3 example animals. Your browser saved it in your Downloads folder. ${STARTER_CSV_REAL_ANIMALS_SENTENCE} Fill it out in Excel or Google Sheets, then upload it from this screen.`;
}
