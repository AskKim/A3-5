/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-152, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_152: ImprovementProse = {
  summary: 'Adds a developer-console render suite (mount with host telemetry and the tier matrix, switching between the storage/runtime/logs/maintenance workspaces, the open-all-sections toggle, and the destructive lab staying locked until safety is armed and the exact phrase is typed) and an external-importer suite (starter CSV template download, staging an uploaded file through the stubbed off-thread parser, merging the parsed preview into the barn, and surfacing a parse failure). Together they moved coverage to 59.91/50.12/45.66/61.36, so the floors rise to 58/49/44/60, components to 26/20/16/27, storage to 53/40/48/55 and the engine function floor to 75.',
  userIntent: 'The developer console carried 341 statements with zero executable coverage and the external importer panel sat at 24% even though both are screens a breeder opens to recover from a bad import or a storage problem.',
  restorePlaybook: [
    'For a screen with tab-gated workspaces, click every tab and assert its tabpanel; a single default-tab mount leaves the other workspaces unexecuted.',
    'For a phrase-gated destructive action, assert three states: locked (no input), armed with a wrong phrase (button disabled), armed with the exact phrase (callback fires).',
    'Stub the off-thread parser rather than mocking the whole panel; the staging tray, review queue and merge button are the panel code worth covering.',
  ],
};
