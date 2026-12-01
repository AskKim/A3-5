/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-306, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_306: ImprovementProse = {
  summary: 'Deletes the shim and points its three importers (`useWorkspaceStore`, `SettingsAndSyncScreen`, `alpha3ModularWiring.test`) at `@app/ModuleHider`, which exports the same `PEDIGREE_APP_CONFIG`, `APP_MODULES` and `isAppRouteEnabled`. The registry entries and rationale that tracked the shim now track the module that owns the registry, and the `src/app/README.md` row is gone so `verify:readmes` stays honest.',
  userIntent: '`src/app/pedigreeAppConfig.ts` was a 22-line re-export of `@app/ModuleHider` kept for pre-registry importers; after the Module Hider rename it was the only remaining double name for the same registry.',
  restorePlaybook: [
    'One name per registry: an importer reads `@app/ModuleHider`, and a compat re-export is not re-added to spare an import edit.',
    'If an external consumer needs the old path, it needs a deprecation note and a removal date — not a silent second door.',
  ],
};
