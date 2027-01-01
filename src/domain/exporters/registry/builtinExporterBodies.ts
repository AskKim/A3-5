/**
 * PART 1 — FOR HUMANS: Built-in exporter descriptors and payload bodies, built by the thin `builtinExporters.ts` entry.
 * PART 2 — FOR AI / DEVELOPERS: Thin entry; exporter bodies live in sibling exporter body modules.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Built-in exporter descriptors and payload bodies, built by the thin `builtinExporters.ts` entry.
 */

// Exporter bodies, including Litter Records Spreadsheet, live in the sibling modules.
import type { ExternalExporterDescriptor } from '../exporterTypes';
import { buildBuiltinExporterDocuments } from './builtinExporterBodiesDocuments';
import { buildBuiltinExporterExternalSchemas } from './builtinExporterBodiesExternalSchemas';

export function buildBuiltinExporterDescriptors(
  sanitizeFileSlug: (value: string, fallback?: string, maxLength?: number) => string
): readonly ExternalExporterDescriptor[] {
  return [
    ...buildBuiltinExporterDocuments(sanitizeFileSlug),
    ...buildBuiltinExporterExternalSchemas(sanitizeFileSlug),
  ];
}
