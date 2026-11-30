/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An old name for the app settings folder; the real list lives one file over now.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Compatibility Facade (`@app/pedigreeAppConfig.ts`).
 *
 * The registrations moved to `@app/appConfig.ts`, including the framework modules
 * (`document-export`, `backup-vault`, `csv-importer`, `csv-exporter`, `ics-calendar`,
 * `ocr-parser`, `p2p-sync`, `cloud-sync`) and every content module, all `status: 'active'`.
 * This module keeps the historical exports resolving for Alpha 3 importers without
 * loading storage, ZIP or SQLite engines into the boot chunk.
 */

import { PEDIGREE_APP_CONFIG as APP_CONFIG } from './ModuleHider';
import type { IPedigreeAppConfiguration } from './appConfig.interface';

export const PEDIGREE_APP_CONFIG: IPedigreeAppConfiguration = APP_CONFIG;

export { APP_MODULES, isAppRouteEnabled } from './ModuleHider';
