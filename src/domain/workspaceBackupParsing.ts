/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads one JSON backup of the herd — current files and the legacy
 * Kotlin demo ones — one entity family at a time, behind `parseWorkspaceBackupJsonWithStamp`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace Backup Parsers (`src/domain/workspaceBackupParsing.ts`).
 *
 * Re-export barrel. The parser bodies live under `./workspaceBackupParsing/` by concern (R10(a));
 * every existing public export stays at this path so all importers are unchanged.
 */

export { parseWorkspaceBackupHeader } from './workspaceBackupHeader';
export type { ParsedWorkspaceBackupHeader } from './workspaceBackupHeader';

export { parseWorkspaceBackupSettings } from './workspaceBackupParsing/settings';
export { parseWorkspaceBackupSpeciesProfiles } from './workspaceBackupParsing/speciesProfiles';
export { parseWorkspaceBackupAnimals } from './workspaceBackupParsing/animals';
export { parseWorkspaceBackupHerdRecords } from './workspaceBackupParsing/herdRecords';
export { parseWorkspaceBackupOperations } from './workspaceBackupParsing/operations';
export { parseWorkspaceBackupClientRegisters } from './workspaceBackupParsing/clientRegisters';
