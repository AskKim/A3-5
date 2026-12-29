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
 *     the Gradle `versionName`, and `pedigree.wrapper.versionName` in `wrapper.properties`
 *   - `public/version.json` `schemaVersion` drifting from `CURRENT_BACKUP_SCHEMA_VERSION`
 *   - `minDirectUpgradeSchema` above `schemaVersion`, or either not being a positive integer
 *   - an Android `versionCode` that is not wired from `wrapper.properties`, is not positive, or has no
 *     Fastlane changelog (including a changelog over 500 characters)
 *   - `releaseReadiness.test.ts` no longer pinning this version and changelog filename
 *   - `releaseNotes` outside the 20–280 character window the update service expects
 *   - `public/status.json` blocking updates or revoking the build being pinned
 *   - the Windows shell's `desktop-wrapper/src-tauri/Cargo.toml` version disagreeing with
 *     `package.json`, `tauri.conf.json` not taking its version from `../../package.json`, or the
 *     hand-pinned WiX MSI version not being the app version's numeric form (`0.1.0-alpha.3` →
 *     `0.1.0.3`)
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

const PKG = 'package.json';
const VERSION_JSON = 'public/version.json';
const STATUS_JSON = 'public/status.json';
const UPGRADE_GATE = 'src/domain/upgradeGate.ts';
const MODELS = 'src/domain/models/helpers/schemaAndSnapshots.ts';
const WRAPPER_PROPERTIES = 'android-wrapper/wrapper.properties';
const APP_GRADLE = 'android-wrapper/app/build.gradle.kts';
const RELEASE_READINESS = 'src/domain/__tests__/releaseReadiness.test.ts';
const FASTLANE_CHANGELOGS = 'fastlane/metadata/android/en-US/changelogs';
const TAURI_CONF = 'desktop-wrapper/src-tauri/tauri.conf.json';
const TAURI_CARGO = 'desktop-wrapper/src-tauri/Cargo.toml';
const PACKAGE_JSON_PATH_FROM_TAURI = '../../package.json';

const failures: string[] = [];
const passes: string[] = [];

const fileTextCache = new Map<string, string | null>();

function read(relPath: string): string | null {
  const absolute = path.join(ROOT, relPath);
  if (fileTextCache.has(absolute)) return fileTextCache.get(absolute) ?? null;
  let text: string | null;
  try {
    text = fs.readFileSync(absolute, 'utf8');
  } catch {
    // Absence is the answer: missing file returns null.
    text = null;
  }
  fileTextCache.set(absolute, text);
  return text;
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

interface TauriConfig {
  version?: string;
  bundle?: { windows?: { wix?: { version?: string } } };
}

const pkg = jsonFile<PackageJson>(PKG);
const versionJson = jsonFile<VersionJson>(VERSION_JSON);
const statusJson = jsonFile<StatusJson>(STATUS_JSON);
const tauriConf = jsonFile<TauriConfig>(TAURI_CONF);
const tauriCargoVersion = read(TAURI_CARGO)?.match(/^version = "([^"]+)"/m)?.[1] ?? '';

const version = pkg.value?.version ?? '';
const appVersion = versionJson.value?.appVersion ?? '';
const schemaVersion = versionJson.value?.schemaVersion;
const minDirectUpgradeSchema = versionJson.value?.minDirectUpgradeSchema;
const releaseNotes = versionJson.value?.releaseNotes ?? '';
const currentAppVersion =
  read(UPGRADE_GATE)?.match(/export const CURRENT_APP_VERSION = '([^']+)'/)?.[1] ?? '';
const gradlePropertyVersion =
  read(WRAPPER_PROPERTIES)
    ?.match(/^pedigree\.wrapper\.versionName=(.+)$/m)?.[1]
    ?.trim() ?? '';
const appGradleText = read(APP_GRADLE) ?? '';
const gradleVersionWired =
  appGradleText.includes('wrapperProp("pedigree.wrapper.versionName")') &&
  /versionName\s*=\s*wrapperVersionName\b/.test(appGradleText);
const gradleVersionName =
  gradleVersionWired
    ? gradlePropertyVersion
    : appGradleText.match(/versionName = "([^"]+)"/)?.[1] ?? '';
const schemaConstant = Number(
  read(MODELS)?.match(/export const CURRENT_BACKUP_SCHEMA_VERSION = (\d+)/)?.[1] ?? NaN
);
const versionCodeProperty =
  read(WRAPPER_PROPERTIES)?.match(/^pedigree\.wrapper\.versionCode=(\d+)$/m)?.[1] ?? '';
const versionCodeWired =
  appGradleText.includes('wrapperProp("pedigree.wrapper.versionCode")') &&
  /versionCode\s*=\s*wrapperVersionCode\b/.test(appGradleText);
const versionCodeFallback =
  appGradleText.match(/wrapperProp\("pedigree\.wrapper\.versionCode", "(\d+)"\)/)?.[1] ??
  (versionCodeWired ? versionCodeProperty : '');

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
    [`${WRAPPER_PROPERTIES} pedigree.wrapper.versionName`, gradlePropertyVersion],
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

check('Android versionCode is positive and wired from wrapper.properties', () => {
  if (!/^\d+$/.test(versionCodeProperty)) {
    return `${WRAPPER_PROPERTIES} must set pedigree.wrapper.versionCode to an integer`;
  }
  if (Number(versionCodeProperty) < 1) return 'pedigree.wrapper.versionCode must be 1 or greater';
  if (versionCodeFallback !== versionCodeProperty) {
    return `property ${versionCodeProperty} and build.gradle.kts value "${versionCodeFallback}" disagree`;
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

check('desktop shell Cargo.toml version agrees with package.json', () => {
  if (!tauriCargoVersion) return `${TAURI_CARGO} has no version line`;
  return tauriCargoVersion === version
    ? null
    : `${TAURI_CARGO} says "${tauriCargoVersion}", ${PKG} says "${version}"`;
});

check('desktop shell tauri.conf.json takes its version from package.json', () => {
  const conf = tauriConf.value;
  if (conf === null) return tauriConf.error ?? `missing ${TAURI_CONF}`;
  if (conf.version !== PACKAGE_JSON_PATH_FROM_TAURI) {
    return `${TAURI_CONF} version must be "${PACKAGE_JSON_PATH_FROM_TAURI}" so ${PKG} is the one version source (found "${String(conf.version)}")`;
  }
  const resolved = path.resolve(ROOT, 'desktop-wrapper/src-tauri', conf.version);
  return resolved === path.join(ROOT, PKG)
    ? null
    : `${TAURI_CONF} version path resolves to ${path.relative(ROOT, resolved)}, not ${PKG}`;
});

check('WiX MSI version is derived from the app version', () => {
  const conf = tauriConf.value;
  if (conf === null) return tauriConf.error ?? `missing ${TAURI_CONF}`;
  const wixVersion = conf.bundle?.windows?.wix?.version ?? '';
  const parts = version.match(SEMVER);
  if (!parts) return `no semver app version to derive a WiX version from`;
  const expected = parts[4]
    ? `${parts[1]}.${parts[2]}.${parts[3]}.${parts[5]}`
    : `${parts[1]}.${parts[2]}.${parts[3]}`;
  return wixVersion === expected
    ? null
    : `${TAURI_CONF} bundle.windows.wix.version is "${wixVersion}", expected "${expected}" from ${version}`;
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
    `changelogs/${versionCodeProperty}.txt ${releaseNotes.trim().length}-char release notes, ` +
    `desktop Cargo.toml ${tauriCargoVersion} and WiX ${tauriConf.value?.bundle?.windows?.wix?.version ?? ''}`
);
