/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of import formats, so a new source can be added without touching the screens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Central External Platform Importer Registry (`src/domain/importers/registry.ts`).
 *
 * Designed so every additional livestock/pedigree platform we add (Evans Software, Kintracs,
 * Hutch, Livestocked, CattleMax, etc.) registers cleanly in one array with zero UI rewrite.
 *
 * Evans `.HTM` charts and spreadsheet/JSON tables are separate entries over one shared parser, so the
 * app module registry can hide a broken or half-finished format without taking its sibling with it.
 * HerdBoss is the one format whose reader is stubbed whole (`MODULE_BUILD_STUBS`), which is why this
 * list keeps the declared entries apart from the shippable ones.
 */

import { createGenericImporterRegistry } from '@engine/primitives/genericRegistries';
import { HerdBossImporter } from './herdBossImporter';
import { PlatformImporter } from './importerTypes';
import { EvansPedigreeImporter, UniversalPedigreeImporter } from './universalPedigreeImporter';

/**
 * Every importer that still ships a reader in this build.
 *
 * A hidden format's module is replaced at build time (`MODULE_BUILD_STUBS`) by an empty stand-in
 * shaped `() => null`, which has no `parse`: filtering it out is what stops `getById` from handing
 * that stand-in back as if it were a reader. An active format passes unchanged.
 */
export const PLATFORM_IMPORTERS: PlatformImporter[] = [
  HerdBossImporter,
  EvansPedigreeImporter,
  UniversalPedigreeImporter,
].filter((entry) => typeof entry.parse === 'function');

const DEFAULT_IMPORTER_REGISTRY = createGenericImporterRegistry(PLATFORM_IMPORTERS);

export function getPlatformImporterById(id: string): PlatformImporter {
  return DEFAULT_IMPORTER_REGISTRY.getById(id);
}
