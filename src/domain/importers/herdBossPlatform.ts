/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The HerdBoss importer's name and id, kept apart so its table passes can use them without importing the importer back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `herdBossTables.ts` writes the platform id and name into every import preview, and
 * `herdBossImporter.ts` imports the table passes — one static circle. The two values live here
 * instead, so the passes read them from a leaf module and the importer is free to import the passes.
 */

export const HERD_BOSS_PLATFORM_ID = 'herdboss';
export const HERD_BOSS_PLATFORM_NAME = 'HerdBoss (2-ZIP / CSV Export)';
