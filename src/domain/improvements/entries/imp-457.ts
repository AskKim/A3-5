/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The screens no longer reach around the app into the browser storage layer;
 * they ask the app layer for the cloud-folder capability instead.
 * PART 2 — FOR AI / DEVELOPERS: IMP-457, allocated from `claims/IMP-457.json` (claimToken below).
 *
 * Four components imported `../storage/cloudAppFolderSync` directly. `@app/ports/cloudAppFolderSync`
 * is now the only edge they use, matching the existing `@app/ports/opfsStorage` pass-through, so a
 * host shell or a test can substitute the capability at composition without editing a screen.
 * Behaviour is unchanged: the port re-exports the same module.
 */
import type { ImprovementEntry } from "../types";

export const IMP_457: ImprovementEntry = {
  id: 'IMP-457',
  claimToken: '94e4413c-b12b-4b4d-bcbf-b022545a8678',
  title: "Cloud App-Folder Reaches The Screens Through Its Port",
  category: "ci-tooling",
  release: "alpha-3",
  source: "session",
  decidedOn: "2026-12-02",
  status: "active",
  files: [
    "src/app/ports/cloudAppFolderSync.ts",
    "src/components/CloudAppFolderSyncPanel.tsx",
    "src/components/DevelopmentScreen.tsx",
    "src/components/ImportExportHubScreen.tsx",
    "src/components/SettingsAndSyncScreen.tsx",
    "src/domain/improvements/entries/imp-457.ts",
    "src/domain/improvements/prose/imp-457.ts",
    "src/domain/improvements/claims/IMP-457.json",
  ],
  invariants: [
    {
      filePath: "src/app/ports/cloudAppFolderSync.ts",
      requiredSubstrings: ["export * from '../../storage/cloudAppFolderSync'"],
      rationale:
        "The port is a pass-through, not a fork: if it stops re-exporting the storage module, the screens and the engine drift apart.",
    },
    {
      filePath: "src/components/SettingsAndSyncScreen.tsx",
      requiredSubstrings: ["../app/ports/cloudAppFolderSync"],
      rationale:
        "The component must keep asking the app layer for the capability; a direct storage import is the coupling this slice removed.",
    },
  ],
};
