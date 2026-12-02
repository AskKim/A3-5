/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-457, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from "../types";

export const PROSE_IMP_457: ImprovementProse = {
  summary:
    "New `src/app/ports/cloudAppFolderSync.ts` re-exports the storage implementation, and the four components that imported it directly (`CloudAppFolderSyncPanel`, `DevelopmentScreen`, `ImportExportHubScreen`, `SettingsAndSyncScreen`) now import the port. No component imports `../storage/` at all any more, and the capability stays swappable at the composition layer.",
  userIntent:
    "Keep the app layer owning the browser-storage edge, so a shell or a test can replace the capability without editing a screen.",
  restorePlaybook: [
    "If a screen needs another storage capability, add a port under `src/app/ports/` and import that, not the storage module.",
    "`npm run lint` proves the imports resolve, and `scripts/layer-allowlist.json` must stay `[]`.",
  ],
};
