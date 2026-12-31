/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The built-in export formats and their settings, plus the planned external schema targets.
 * PART 2 — FOR AI / DEVELOPERS: Thin entry; exporter bodies live in `builtinExporterBodies.ts`.
 */

import type { ExternalExporterDescriptor } from '../exporterTypes';
import { slugifySegment as sanitizeFileSlug } from '../../inputSanitization';
import { buildBuiltinExporterDescriptors } from './builtinExporterBodies';

export const BUILTIN_NON_NATIVE_EXPORTERS: readonly ExternalExporterDescriptor[] =
  buildBuiltinExporterDescriptors(sanitizeFileSlug);

export const PLANNED_EXTERNAL_SCHEMA_TARGETS: readonly ExternalExporterDescriptor[] = [];
