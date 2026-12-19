/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The core shapes of the data: animals, litters, housing, health, and everything else a workspace record holds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Domain Models for The Free Pedigree Project (Package: Pedigree).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * This module has ZERO browser DOM (`window`, `document`) or framework dependencies.
 * It can be copied directly into a React Native / Expo project (`expo-sqlite`) without
 * modification. Every persisted entity carries a globally unique `id` (UUID v4) and an
 * ISO-8601 UTC `updatedAt` timestamp for deterministic multi-device file merging, plus
 * clean 1:1 compatibility with JSON, CSV, this app's own formal pedigree print (.HTM), and PDF
 * exports. That print is this app's document; there is no Evans Software exporter.
 */


export * from './models/primitives';
export * from './models/settingsAndSpecies';
export * from './models/herdRecords';
export * from './models/ledgerAndModules';
export * from './models/speciesPresets';
export * from './models/speciesAgeBounds';
export * from './models/helpers';
