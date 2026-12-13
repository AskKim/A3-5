/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: a mixed drop — a spreadsheet `.ZIP` that also carries Evans `.HTM` charts,
 * or a folder of both — reaches the right reader for each file, and the two halves come back as one
 * import.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Chart-entry routing for the pedigree importers (`src/domain/importers/pedigreeImportRouting.ts`).
 *
 * The importer panel picks one format per drop, so a spreadsheet `.ZIP` whose entries include Evans
 * chart pages would reach the table reader alone and be skipped with a warning. This module unpacks
 * the staged inputs once, splits the chart entries out by the same rule the Evans reader applies,
 * and hands each reader only the entries it owns — reusing the unpacked `VirtualArchiveEntry` list
 * (`RawArchiveInput.entries`) so the archive is never inflated twice. A build without the Evans
 * module never calls it, which leaves the table reader's warning in place.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL: 100% pure TypeScript, zero DOM dependencies.
 */

import { extractVirtualEntries } from '@engine/codecs/archiveAndCsvUtils';
import type { WorkspaceSnapshot } from '../models';
import type {
  ImporterRunOptions,
  PlatformImportPreview,
  RawArchiveInput,
  VirtualArchiveEntry,
} from './importerTypes';
import { mergePedigreeImportPreviews } from './pedigreeImportEngine';
import { getPlatformImporterById } from './registry';

const EMPTY_BYTES = new Uint8Array(0);

/** The Evans reader's own test: a chart page by extension, or HTML where a table was expected. */
function isChartEntry(entry: VirtualArchiveEntry): boolean {
  if (entry.isMediaOrBinary) return false;
  if (entry.extension === 'htm' || entry.extension === 'html') return true;
  return /<(?:html|table|tr|td)\b/i.test((entry.textContent || '').trim().slice(0, 1200));
}

function wrapEntries(byArchive: Map<string, VirtualArchiveEntry[]>): RawArchiveInput[] {
  return Array.from(byArchive, ([fileName, entries]) => ({
    fileName,
    bytes: EMPTY_BYTES,
    entries,
  }));
}

/**
 * Opens the staged inputs once and returns the two halves. The table half always carries the
 * unpacked entries, so a drop with no chart entry still pays for one unpack rather than two.
 */
export function splitStagedChartEntries(inputs: RawArchiveInput[]): {
  tableInputs: RawArchiveInput[];
  chartInputs: RawArchiveInput[];
  hasChartEntries: boolean;
} {
  const entries = extractVirtualEntries(inputs);
  const hasChartEntries = entries.some(isChartEntry);

  const tableByArchive = new Map<string, VirtualArchiveEntry[]>();
  const chartByArchive = new Map<string, VirtualArchiveEntry[]>();
  for (const entry of entries) {
    const target = isChartEntry(entry) ? chartByArchive : tableByArchive;
    const existing = target.get(entry.archiveName);
    if (existing) existing.push(entry);
    else target.set(entry.archiveName, [entry]);
  }

  return {
    tableInputs: wrapEntries(tableByArchive),
    chartInputs: wrapEntries(chartByArchive),
    hasChartEntries,
  };
}

/**
 * Runs an external import, sending any Evans chart entries to `chartPlatformId` and folding the two
 * previews into the one the review queue shows.
 */
export function runExternalImportParse(
  platformId: string,
  inputs: RawArchiveInput[],
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions,
  chartPlatformId?: string
): PlatformImportPreview {
  const parseWith = (id: string, forInputs: RawArchiveInput[]) =>
    getPlatformImporterById(id).parse(forInputs, existingSnapshot, options);
  if (!chartPlatformId) return parseWith(platformId, inputs);

  const split = splitStagedChartEntries(inputs);
  if (!split.hasChartEntries) return parseWith(platformId, split.tableInputs);

  const chartPreview = parseWith(chartPlatformId, split.chartInputs);
  if (split.tableInputs.length === 0) return chartPreview;

  const tablePreview = parseWith(platformId, split.tableInputs);
  return mergePedigreeImportPreviews(tablePreview, chartPreview);
}
