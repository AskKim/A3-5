/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-233, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_233: ImprovementProse = {
  summary: 'Renames the shared state types and the field they are built around: `BarnSettings` to `WorkspaceSettings`, `BarnDatabaseSnapshot` to `WorkspaceSnapshot`, `BarnTask` / `BarnTasks` to `WorkspaceTask` / `WorkspaceTasks`, `barnName` to `workspaceName`, `barnNameOnboarded` to `workspaceNameOnboarded`, plus the local `workspaceTitle` / `workspaceSlug` / `workspacePrefix` / `workspaceSummary` / `workspaceFallback` variables and the props that carried the old field name. 186 TypeScript files move. Nothing persisted was renamed: the SQLite table `barn_tasks`, the column `barn_name`, the `barn_settings` and `barn_palette` rows and the `extra_settings_json` keys keep their spelling behind the row mappers, and every reader that can meet older data accepts the pre-rename spelling - backup JSON reads `workspaceName ?? barnName ?? warrenName` and `workspaceNameOnboarded ?? barnNameOnboarded`, the sync allowlist still admits the old field names and maps them onto the current fields when a delta lands, an OPFS archive listing reads both spellings, and the prior-use sentinel writes `barnName` beside the new name so a downgraded build still detects prior use instead of treating a wiped database as a fresh install. Writers emit the canonical name and the physical column is untouched, so a stored herd, settings row or synced calendar event is unaffected. The hook itself (`useBarnStore` and `src/hooks/barnStore/`) is the remaining slice.',
  userIntent: 'With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.',
  restorePlaybook: [
    'Rename the TypeScript layer, never the stored one: `barn_tasks`, `barn_name`, `barn_settings`, `barn_palette` and the `extra_settings_json` keys stay exactly as they are, and the row mappers translate.',
    'Every reader that can meet pre-rename data keeps both spellings: backup JSON, the sync allowlist plus its apply mapping, the OPFS archive listing, and the prior-use sentinel.',
    'The remaining barn cluster is the hook: `useBarnStore`, `src/hooks/barnStore/` and the `BarnStore*` types. Rename them together, keep `storeContract.keys.json` byte-identical, and raise its coverage rather than lowering it.',
  ],
};
