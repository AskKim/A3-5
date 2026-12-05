/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that every place the app records its own version agrees, so a release cannot ship with five files claiming five different versions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Version unification gate (`npm run verify:versions`).
 *
 * `ver-update` and `release-check` used to describe version alignment in prose only, so a release
 * could be pinned with five files saying five different things and every gate still green. This
 * gate is the machine check behind those sentences. It fails on:
 *   - a version string that is not SemVer, or whose prerelease tag is not alpha/beta/rc
 *   - any disagreement between `package.json`, `public/version.json`, `CURRENT_APP_VERSION`,
 *     the Gradle `versionName`, and `pedigree.wrapper.versionName`
 *   - `public/version.json` `schemaVersion` drifting from `CURRENT_BACKUP_SCHEMA_VERSION`
 *   - `minDirectUpgradeSchema` above `schemaVersion`, or either not being a positive integer
 *   - an Android `versionCode` that disagrees with its Gradle fallback, is not positive, or has no
 *     Fastlane changelog (including a changelog over 500 characters)
 *   - `releaseReadiness.test.ts` no longer pinning this version and changelog filename
 *   - `releaseNotes` outside the 20–280 character window the update service expects
 *   - `public/status.json` blocking updates or revoking the build being pinned
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

const PKG = 'package.json';
const VERSION_JSON = 'public/version.json';
const STATUS_JSON = 'public/status.json';
const UPGRADE_GATE = 'src/domain/upgradeGate.ts';
const MODELS = 'src/domain/models/helpers.ts';
const GRADLE_PROPERTIES = 'android-wrapper/gradle.properties';
const APP_GRADLE = 'android-wrapper/app/build.gradle.kts';
const RELEASE_READINESS = 'src/domain/__tests__/releaseReadiness.test.ts';
const FASTLANE_CHANGELOGS = 'fastlane/metadata/android/en-US/changelogs';

const failures: string[] = [];
const passes: string[] = [];

function read(relPath: string): string | null {
  try {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  } catch {
    // Absence is the answer: missing file returns null.
    return null;
  }
}

function check(label: string, probe: () => string | null): void {
  const failure = probe();
  if (failure) failures.push(`${label} — ${failure}`);
  else passes.push(label);
}

function jsonFile<T>(relPath: string): { value: T | null; error: string | null } {
  const text = read(relPath);
  if (text === null) return { value: null, error: `missing ${relPath}` };
  try {
    return { value: JSON.parse(text) as T, error: null };
  } catch {
    // Returned error string reports invalid JSON to caller.
    return { value: null, error: `${relPath} is not valid JSON` };
  }
}

interface PackageJson {
  version?: string;
}

interface VersionJson {
  appVersion?: string;
  schemaVersion?: number;
  minDirectUpgradeSchema?: number;
  releaseNotes?: string;
}

interface StatusJson {
  allowUpdates?: boolean;
  revokedVersions?: string[];
}

const pkg = jsonFile<PackageJson>(PKG);
const versionJson = jsonFile<VersionJson>(VERSION_JSON);
const statusJson = jsonFile<StatusJson>(STATUS_JSON);

const version = pkg.value?.version ?? '';
const appVersion = versionJson.value?.appVersion ?? '';
const schemaVersion = versionJson.value?.schemaVersion;
const minDirectUpgradeSchema = versionJson.value?.minDirectUpgradeSchema;
const releaseNotes = versionJson.value?.releaseNotes ?? '';
const currentAppVersion =
  read(UPGRADE_GATE)?.match(/export const CURRENT_APP_VERSION = '([^']+)'/)?.[1] ?? '';
const gradlePropertyVersion =
  read(GRADLE_PROPERTIES)
    ?.match(/^pedigree\.wrapper\.versionName=(.+)$/m)?.[1]
    ?.trim() ?? '';
const gradleVersionName = read(APP_GRADLE)?.match(/versionName = "([^"]+)"/)?.[1] ?? '';
const schemaConstant = Number(
  read(MODELS)?.match(/export const CURRENT_BACKUP_SCHEMA_VERSION = (\d+)/)?.[1] ?? NaN
);
const versionCodeProperty =
  read(GRADLE_PROPERTIES)?.match(/^pedigree\.wrapper\.versionCode=(\d+)$/m)?.[1] ?? '';
const versionCodeFallback =
  read(APP_GRADLE)?.match(/wrapperProp\("pedigree\.wrapper\.versionCode", "(\d+)"\)/)?.[1] ?? '';

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)\.([1-9]\d*))?$/;
const parsedVersion = version.match(SEMVER);
const stage = parsedVersion?.[4] ?? 'release';

check('version is SemVer with an alpha/beta/rc counter or none', () => {
  if (!version) return PKG + ' has no version string';
  if (!parsedVersion) {
    return `"${version}" is not x.y.z or x.y.z-(alpha|beta|rc).N with a counter that starts at 1`;
  }
  return null;
});

check('every release-version source agrees', () => {
  const sources: Array<[string, string]> = [
    [`${PKG} version`, version],
    [`${VERSION_JSON} appVersion`, appVersion],
    [`${UPGRADE_GATE} CURRENT_APP_VERSION`, currentAppVersion],
    [`${APP_GRADLE} versionName`, gradleVersionName],
    [`${GRADLE_PROPERTIES} pedigree.wrapper.versionName`, gradlePropertyVersion],
  ];
  const distinct = new Set(sources.map(([, value]) => value));
  if (distinct.size === 1 && sources[0][1].length > 0) return null;
  return `disagree: ${sources.map(([label, value]) => `${label}="${value}"`).join(', ')}`;
});

check('public/version.json schemaVersion equals CURRENT_BACKUP_SCHEMA_VERSION', () => {
  if (!Number.isInteger(schemaVersion)) return `${VERSION_JSON} schemaVersion must be an integer`;
  if (!Number.isInteger(schemaConstant)) return `${MODELS} is missing CURRENT_BACKUP_SCHEMA_VERSION`;
  return schemaVersion === schemaConstant
    ? null
    : `${VERSION_JSON} says ${String(schemaVersion)}, ${MODELS} says ${String(schemaConstant)}`;
});

check('minDirectUpgradeSchema is a positive integer no greater than schemaVersion', () => {
  if (!Number.isInteger(minDirectUpgradeSchema) || (minDirectUpgradeSchema ?? 0) < 1) {
    return `${VERSION_JSON} minDirectUpgradeSchema must be a positive integer`;
  }
  if (!Number.isInteger(schemaVersion)) return `${VERSION_JSON} schemaVersion must be an integer`;
  return (minDirectUpgradeSchema ?? 0) <= (schemaVersion ?? 0)
    ? null
    : `minDirectUpgradeSchema ${String(minDirectUpgradeSchema)} exceeds schemaVersion ${String(schemaVersion)}`;
});

check('Android versionCode is positive and matches its Gradle fallback', () => {
  if (!/^\d+$/.test(versionCodeProperty)) {
    return `${GRADLE_PROPERTIES} must set pedigree.wrapper.versionCode to an integer`;
  }
  if (Number(versionCodeProperty) < 1) return 'pedigree.wrapper.versionCode must be 1 or greater';
  if (versionCodeFallback !== versionCodeProperty) {
    return `property ${versionCodeProperty} and build.gradle.kts fallback "${versionCodeFallback}" disagree`;
  }
  return null;
});

check('the Fastlane changelog for this versionCode exists and is under 500 characters', () => {
  if (!/^\d+$/.test(versionCodeProperty)) return 'no usable versionCode to look up';
  const relPath = `${FASTLANE_CHANGELOGS}/${versionCodeProperty}.txt`;
  const text = read(relPath);
  if (text === null) return `missing ${relPath}`;
  const length = text.trim().length;
  return length > 0 && length <= 500
    ? null
    : `${relPath} is ${length} characters (must be 1–500)`;
});

check('releaseReadiness.test.ts pins this version and changelog filename', () => {
  const text = read(RELEASE_READINESS);
  if (text === null) return `missing ${RELEASE_READINESS}`;
  if (!text.includes(version)) return `${RELEASE_READINESS} must pin "${version}"`;
  if (!/^\d+$/.test(versionCodeProperty)) return 'no usable versionCode to look up';
  const changelog = `changelogs/${versionCodeProperty}.txt`;
  return text.includes(changelog) ? null : `${RELEASE_READINESS} must reference ${changelog}`;
});

check('releaseNotes stays inside the 20–280 character window', () => {
  if (!Number.isInteger(schemaVersion)) return `${VERSION_JSON} schemaVersion must be an integer`;
  const length = releaseNotes.trim().length;
  return length >= 20 && length <= 280
    ? null
    : `${VERSION_JSON} releaseNotes is ${length} characters (must be 20–280)`;
});

check('public/status.json allows updates and does not revoke this build', () => {
  const status = statusJson.value;
  if (status === null) return statusJson.error ?? `missing ${STATUS_JSON}`;
  if (status.allowUpdates !== true) return `${STATUS_JSON} allowUpdates must be true`;
  if (!Array.isArray(status.revokedVersions)) return `${STATUS_JSON} revokedVersions must be an array`;
  return status.revokedVersions.includes(version)
    ? `${STATUS_JSON} revokes "${version}", so this build could never install`
    : null;
});

if (failures.length > 0) {
  console.error(`[verify:versions] FAIL — ${failures.length} version-unification check(s) failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  console.error(
    '[verify:versions] One version per release: see prompts/preflight/uni/run/read/ver-update-readme.md for the checklist.'
  );
  process.exit(1);
}

console.log(
  `[verify:versions] PASS — ${passes.length} checks: ${version} (${stage}), schema ${String(
    schemaVersion
  )} (min direct ${String(minDirectUpgradeSchema)}), Android versionCode ${versionCodeProperty}, ` +
    `changelogs/${versionCodeProperty}.txt ${releaseNotes.trim().length}-char release notes`
);
