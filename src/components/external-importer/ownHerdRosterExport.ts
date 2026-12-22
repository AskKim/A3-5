/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: whether the staged review file is the app's own Herd Records Spreadsheet.
 * PART 2 — FOR AI / DEVELOPERS: one shared detector so the heading, badge, 2B lines and own-file block agree.
 */
import { isHerdRosterCsvHeaders } from '../../domain/csvExport';
import type {
  CsvColumnMappingSelection,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';

/** The import name for the app's own Herd (.CSV) roster, shared by the toast and the receipt. */
export const OWN_HERD_CSV_PLATFORM_NAME = 'Herd (.CSV)';

export function isOwnHerdRosterExportPreview(
  preview: PlatformImportPreview | null | undefined,
  csvColumnMapping: Record<string, CsvColumnMappingSelection>
): boolean {
  if (!preview) return false;
  if (Object.keys(csvColumnMapping).length > 0) return false;
  if (!Array.isArray(preview.archiveNames) || preview.archiveNames.length !== 1) return false;
  if (!preview.csvTables || preview.csvTables.length !== 1) return false;
  return isHerdRosterCsvHeaders(preview.csvTables[0].columns.map((c) => c.header));
}
