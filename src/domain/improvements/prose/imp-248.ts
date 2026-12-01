/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-248, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_248: ImprovementProse = {
  summary: 'Replaces every remaining barn string in src, index.html and vite.config.ts: 993 occurrences across 105 phrases in about 80 files. One vocabulary now runs through the product: Workspace is the data container and identity (My Workspace, Workspace Identity, Workspace Settings, Workspace Records, Workspace Logo, Workspace Background, Replace Current Workspace, workspace state store), Facility is a physical place (Facility section, Filter by facility section, Home Facility, General Facility feed group, ARBA & Facility Biosecurity), and Bench is the entry screen (Bench, Bench Mode, Bench Weight Check, Bench Note). Stored values moved with the words because no data exists to migrate: the default workspace name is My Workspace, the default care-log titles are Bench Weight Check and Bench Note, the journal default is Journal Entry, the task category is Maintenance,. Exports followed: the ZIP readme and support bundle say Workspace, the backup scope token is workspace, printed documents fall back to The Free Pedigree Project and Workspace, filenames use workspace-report and my-workspace, and calendar events carry Workspace: <name>, Reminder: <summary> and Source: Manual chore. Deliberately left: the read-only legacy keys barnName/barnNameOnboarded, the HerdBoss column aliases barn and barnname, and the schema-v10 migration that still renames barn_settings/barn_tasks/barn_name, because those describe file formats and a prior schema, not the product. Both boot-locked files changed, so BOOT_ENTRY_LOCK_CHECKSUMS was regenerated for src/App.tsx and index.html in this commit.',
  userIntent: 'The storage layer had already been renamed to workspace, but the product still read like the original rabbitry: the entry screen was Barn Bench, the settings said Barn Identity, backups announced a Barn, exports and calendar events embedded the word, and fresh databases were named My Barn. The owner confirmed the project has never carried live data, so nothing had to be preserved and the vocabulary could be settled in one pass instead of piecemeal.',
  restorePlaybook: [
    'Treat the three vocabulary senses separately when editing copy: Workspace is the data container, Facility is a physical place, Bench is the entry screen. A blanket replace produces sentences like "your global Workspace preferences" in places that meant a building.',
    'Do not rename the legacy backup keys barnName/barnNameOnboarded, the HerdBoss aliases barn/barnname, or the v10 migration in webSqliteAdapter: they read or rewrite older formats and schemas, and renaming them breaks restores and the migration fixture in schemaMigrations.test.ts.',
    'The backup scope token is now workspace, so any fixture that still says barn in a scope field is stale; the type is a two-value union and tsc points at every site.',
    'Filename defaults compare the workspace name against "my workspace" with a space, not a hyphen. That sentinel decides whether exports are prefixed pedigree- or with the workspace slug.',
    'Both boot-locked files changed here; regenerate BOOT_ENTRY_LOCK_CHECKSUMS for src/App.tsx and index.html in the same commit or modularLayerArchitecture.test.ts fails with the old hash.',
  ],
};
