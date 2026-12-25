/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Describes the settings this particular app must supply: its name, its record types, and its features.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Application and Domain Configuration Interface (`@app/appConfig.interface.ts`).
 *
 * Layer 3 Architectural Role:
 * Assembles content-agnostic engine services (@engine/*) with self-contained
 * feature modules (@features/*), providing concrete domain terminology,
 * multi-species settings, branding, UI route hierarchies, and runtime wiring.
 */

import type { IPlatformBridge } from '@engine/bridge/index';
import type { AppMetadataConfig, IAppConfiguration } from '@engine/primitives/appConfig';
import type { IStorageAdapter } from '@engine/storage/index';
import type { StorageAdapter } from '../storage/storageAdapter';

/**
 * Re-exported sterilized configuration contract (`@engine/primitives/appConfig`).
 * The root `IAppConfiguration` carries identity plus module registrations only; the
 * domain-specific fields this app adds live on `IPedigreeAppConfiguration` below.
 */
export type {
  AppMetadataConfig,
  AppModuleRegistration,
  IAppConfiguration,
  ModuleCategory,
  ModuleStatus,
} from '@engine/primitives/appConfig';
export { isModuleEnabled } from '@engine/primitives/appConfig';

export interface DomainTerminology {
  readonly singularAnimal: string;
  readonly pluralAnimal: string;
  readonly sireLabel: string;
  readonly damLabel: string;
  readonly offspringGroupLabel: string;
  readonly birthEventLabel: string;
  readonly identificationLabel: string;
}

/**
 * Legacy per-feature switch retained for callers predating the module registry.
 */
export interface AppFeatureRegistration {
  readonly featureId: string;
  readonly enabled: boolean;
  readonly config?: Record<string, unknown>;
}

/**
 * Composition-root configuration: the sterilized contract plus this app's domain fields.
 */
export interface IPedigreeAppConfiguration extends IAppConfiguration {
  readonly activeSpeciesId: string;
  readonly supportedSpecies: readonly string[];
  readonly terminology: Readonly<Record<string, DomainTerminology>>;
  readonly features: readonly AppFeatureRegistration[];
}

/**
 * Creates a normalized AppMetadataConfig from partial inputs with safe defaults.
 *
 * @param overrides Optional partial metadata overrides
 * @returns Fully populated, immutable AppMetadataConfig
 */
export function createDefaultAppMetadata(
  overrides?: Partial<AppMetadataConfig>
): AppMetadataConfig {
  return Object.freeze({
    appId: overrides?.appId ?? 'pedigree',
    appName: overrides?.appName ?? 'The Free Pedigree Project',
    // Kept literal on purpose: this chunk cannot import @domain without closing a chunk cycle.
    // `releaseReadiness.test.ts` pins it to package.json / CURRENT_APP_VERSION instead.
    appVersion: overrides?.appVersion ?? '0.1.0-alpha.4',
    description:
      overrides?.description ??
      '100% Free Offline-First Multi-Species Livestock Registry, Pedigree & Task Manager.',
    copyrightNotice:
      overrides?.copyrightNotice ??
      'Copyright (C) 2026 Pedigree Contributors (AGPL-3.0-or-later)',
    defaultLocale: overrides?.defaultLocale ?? 'en-US',
  });
}

/**
 * Composition-root runtime services injected across the application shell and hooks.
 */
export interface AppRuntimeServices {
  readonly bridge: IPlatformBridge;
  readonly storage: IStorageAdapter;
  readonly domainStorage?: StorageAdapter;
}

