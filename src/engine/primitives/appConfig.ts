/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A small shared way to list the add-on pieces an app ships and to say which ones are switched on.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sterilized Module Registry Primitives (`@engine/primitives/appConfig.ts`).
 *
 * A registration is either a `framework` module (plumbing the shell ships) or a `content`
 * module (a feature pack), and it is either `active` or `hidden`. Nothing here knows what a
 * module does, so the same contract fits a browser PWA, a Kotlin WebView shell, an Apple
 * `WKWebView` wrapper and a desktop shell. The caller supplies the concrete registrations;
 * this module is pure, has no I/O and is safe in a worker.
 */

export type ModuleCategory = 'framework' | 'content';

export type ModuleStatus = 'active' | 'hidden';

/**
 * One add-on the host app ships, described without any content-specific vocabulary.
 */
export interface AppModuleRegistration {
  readonly id: string;
  readonly category: ModuleCategory;
  readonly status: ModuleStatus;
}

/**
 * Display strings and versioning for one app instance.
 */
export interface AppMetadataConfig {
  readonly appId: string;
  readonly appName: string;
  readonly appVersion: string;
  readonly description: string;
  readonly copyrightNotice: string;
  readonly defaultLocale: string;
}

/**
 * Root contract for an app configuration: identity plus its registered modules.
 */
export interface IAppConfiguration {
  readonly metadata: AppMetadataConfig;
  readonly modules: readonly AppModuleRegistration[];
}

/**
 * Whether a registered module exists and is switched on.
 *
 * @param config App configuration holding the registrations
 * @param id Module id to look up
 * @returns `true` when the module is registered with `status: 'active'`
 */
export function isModuleEnabled(config: IAppConfiguration, id: string): boolean {
  const registration = config.modules.find((module) => module.id === id);
  return registration !== undefined && registration.status === 'active';
}
