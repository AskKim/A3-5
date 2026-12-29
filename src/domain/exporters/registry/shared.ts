/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small shared helpers for the exporter registry: the keeper's local date slug, a CSV document builder and the plugin descriptor type.
 * PART 2 — FOR AI / DEVELOPERS: Shared helpers and types for `exporters/registry/`.
 */

import {
  escapeCsvCell,
  UTF8_BOM,
} from '../../csvExport';
import { todayDateIso } from '../../models';
import type { ExternalExporterDescriptor } from '../exporterTypes';

export function getLocalDateSlug(): string {
  // The date a keeper sees on the file is the keeper's own calendar day, the same `todayDateIso()`
  // backups and printed documents use. It was `nowIsoUtc().slice(0, 10)`, which named tomorrow's
  // file after 6 PM Central.
  return todayDateIso();
}

export function buildCsvDocument(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return `${UTF8_BOM}${lines.join('\r\n')}`;
}

export interface ExporterPluginDescriptor {
  readonly id: string;
  readonly label: string;
  readonly extensions: readonly string[];
  readonly moduleId: string;
  readonly category: ExternalExporterDescriptor['category'];
  readonly load: () => Promise<ExternalExporterDescriptor>;
}
