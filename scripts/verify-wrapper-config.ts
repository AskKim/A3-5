/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that every build-time choice for the Android wrapper lives in
 *   `android-wrapper/wrapper.properties` and that the Gradle script, manifest and strings do not
 *   hardcode a copy of those values.
 * PART 2 — FOR AI / DEVELOPERS:
 *   Static gate for the wrapper configuration. It parses `android-wrapper/wrapper.properties`,
 *   checks the required keys and Pedigree's committed defaults, checks every key is consumed by
 *   `settings.gradle.kts` or `app/build.gradle.kts`, and fails when `app/build.gradle.kts`,
 *   `AndroidManifest.xml` or `res/values/strings.xml` contains an owned value as a literal
 *   (including the OPEN_ROUTE shortcut action and the theme style name). It also checks the
 *   label and application ID derivation chain from properties to manifest/resource. Run with
 *   `npx tsx scripts/verify-wrapper-config.ts`.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

const failures: string[] = [];
const passes: string[] = [];

function read(relPath: string): string | null {
  try {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  } catch {
    // Absence is the answer: a missing file is reported by the check that needs it.
    return null;
  }
}

function check(label: string, probe: () => string | null): void {
  const failure = probe();
  if (failure) failures.push(`${label} — ${failure}`);
  else passes.push(label);
}

function parseProperties(text: string): { props: Record<string, string>; duplicates: string[] } {
  const props: Record<string, string> = {};
  const duplicates: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('!')) continue;
    const index = trimmed.indexOf('=');
    if (index <= 0) continue;
    const key = trimmed.slice(0, index).trim();
    if (key in props) duplicates.push(key);
    props[key] = trimmed.slice(index + 1).trim();
  }
  return { props, duplicates };
}

function stripComments(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map((line) => line.replace(/\/\/.*$/, ''))
    .filter((line) => !/^\s*\*/.test(line))
    .join('\n');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const PROPS_PATH = 'android-wrapper/wrapper.properties';
const APP_GRADLE = 'android-wrapper/app/build.gradle.kts';
const SETTINGS_GRADLE = 'android-wrapper/settings.gradle.kts';
const MANIFEST = 'android-wrapper/app/src/main/AndroidManifest.xml';
const STRINGS = 'android-wrapper/app/src/main/res/values/strings.xml';
const THEMES = 'android-wrapper/app/src/main/res/values/themes.xml';
const MAIN_ACTIVITY = 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt';
const EXTERNAL_NAV =
  'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ExternalNavigationBridge.kt';
const SHORTCUTS = 'android-wrapper/app/src/main/res/xml/shortcuts.xml';

const REQUIRED_KEYS = [
  'pedigree.wrapper.rootProjectName',
  'pedigree.wrapper.appName',
  'pedigree.wrapper.applicationId',
  'pedigree.wrapper.namespace',
  'pedigree.wrapper.versionCode',
  'pedigree.wrapper.versionName',
  'pedigree.wrapper.minSdk',
  'pedigree.wrapper.compileSdk',
  'pedigree.wrapper.targetSdk',
  'pedigree.wrapper.assetHost',
  'pedigree.wrapper.bridgeObjectName',
  'pedigree.wrapper.deepLinkScheme',
  'pedigree.wrapper.oauthRedirectScheme',
  'pedigree.wrapper.oauthRedirectPath',
  'pedigree.wrapper.oauthRedirectUri',
  'pedigree.wrapper.openRouteAction',
  'pedigree.wrapper.themeStyleName',
  'pedigree.wrapper.debugPagesHost',
  'pedigree.wrapper.debugPagesPathPrefix',
  'pedigree.wrapper.vaultDirName',
  'pedigree.wrapper.printDocumentName',
  'pedigree.wrapper.debugPrefsName',
  'pedigree.wrapper.defaultExportFilename',
] as const;

const COMMITTED_DEFAULTS: Record<string, string> = {
  'pedigree.wrapper.rootProjectName': 'pedigree-android-wrapper',
  'pedigree.wrapper.appName': 'Free Pedigree Project',
  'pedigree.wrapper.applicationId': 'org.askkim.pedigree.wrapper',
  'pedigree.wrapper.namespace': 'org.askkim.pedigree.wrapper',
  'pedigree.wrapper.versionCode': '3',
  'pedigree.wrapper.versionName': '0.1.0-alpha.4',
  'pedigree.wrapper.minSdk': '26',
  'pedigree.wrapper.compileSdk': '36',
  'pedigree.wrapper.targetSdk': '36',
  'pedigree.wrapper.assetHost': 'appassets.androidplatform.net',
  'pedigree.wrapper.bridgeObjectName': 'pedigreeNative',
  'pedigree.wrapper.deepLinkScheme': 'pedigree',
  'pedigree.wrapper.oauthRedirectScheme': 'org.askkim.wrapper.oauth',
  'pedigree.wrapper.oauthRedirectPath': '/oauth2redirect',
  'pedigree.wrapper.oauthRedirectUri': 'org.askkim.wrapper.oauth:/oauth2redirect',
  'pedigree.wrapper.openRouteAction': 'org.askkim.pedigree.wrapper.OPEN_ROUTE',
  'pedigree.wrapper.themeStyleName': 'Theme.PedigreeWrapper',
  'pedigree.wrapper.debugPagesHost': 'askkim.github.io',
  'pedigree.wrapper.debugPagesPathPrefix': '/Pedigree',
  'pedigree.wrapper.vaultDirName': 'pedigree-vault',
  'pedigree.wrapper.printDocumentName': 'Pedigree',
  'pedigree.wrapper.debugPrefsName': 'pedigree_wrapper_debug_prefs',
  'pedigree.wrapper.defaultExportFilename': 'pedigree-export.bin',
};

// Values that are checked in the files that must consume them.
const BUILD_FILE_VALUES: Record<string, { file: string; token: string }[]> = {
  'pedigree.wrapper.appName': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.appName")' },
    { file: APP_GRADLE, token: 'resValue("string", "app_name", wrapperAppName)' },
  ],
  'pedigree.wrapper.applicationId': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.applicationId")' },
    { file: APP_GRADLE, token: 'applicationId = wrapperApplicationId' },
  ],
  'pedigree.wrapper.namespace': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.namespace")' },
    { file: APP_GRADLE, token: 'namespace = wrapperNamespace' },
  ],
  'pedigree.wrapper.versionCode': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.versionCode")' },
    { file: APP_GRADLE, token: 'versionCode = wrapperVersionCode' },
  ],
  'pedigree.wrapper.versionName': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.versionName")' },
    { file: APP_GRADLE, token: 'versionName = wrapperVersionName' },
  ],
  'pedigree.wrapper.minSdk': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.minSdk")' },
    { file: APP_GRADLE, token: 'minSdk = wrapperMinSdk' },
  ],
  'pedigree.wrapper.compileSdk': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.compileSdk")' },
    { file: APP_GRADLE, token: 'compileSdk = wrapperCompileSdk' },
  ],
  'pedigree.wrapper.targetSdk': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.targetSdk")' },
    { file: APP_GRADLE, token: 'targetSdk = wrapperTargetSdk' },
  ],
  'pedigree.wrapper.assetHost': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.assetHost")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "ASSET_HOST", escapeBuildConfigString(wrapperAssetHost))' },
    { file: MAIN_ACTIVITY, token: 'BuildConfig.ASSET_HOST' },
  ],
  'pedigree.wrapper.bridgeObjectName': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.bridgeObjectName")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "BRIDGE_OBJECT_NAME", escapeBuildConfigString(wrapperBridgeObjectName))' },
    { file: MAIN_ACTIVITY, token: 'BuildConfig.BRIDGE_OBJECT_NAME' },
  ],
  'pedigree.wrapper.deepLinkScheme': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.deepLinkScheme")' },
    { file: APP_GRADLE, token: '$wrapperDeepLinkScheme://open?route=' },
    { file: SHORTCUTS, token: '@string/shortcut_uri_open_dashboard' },
  ],
  'pedigree.wrapper.oauthRedirectScheme': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.oauthRedirectScheme")' },
    { file: APP_GRADLE, token: 'manifestPlaceholders["wrapperOAuthRedirectScheme"] = wrapperOAuthRedirectScheme' },
    { file: MANIFEST, token: 'android:scheme="${wrapperOAuthRedirectScheme}"' },
    { file: EXTERNAL_NAV, token: 'BuildConfig.OAUTH_REDIRECT_SCHEME' },
  ],
  'pedigree.wrapper.oauthRedirectPath': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.oauthRedirectPath")' },
    { file: APP_GRADLE, token: 'manifestPlaceholders["wrapperOAuthRedirectPath"] = wrapperOAuthRedirectPath' },
    { file: MANIFEST, token: 'android:path="${wrapperOAuthRedirectPath}"' },
    { file: EXTERNAL_NAV, token: 'BuildConfig.OAUTH_REDIRECT_PATH' },
  ],
  'pedigree.wrapper.oauthRedirectUri': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.oauthRedirectUri")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "OAUTH_REDIRECT_URI", escapeBuildConfigString(wrapperOAuthRedirectUri))' },
    { file: EXTERNAL_NAV, token: 'BuildConfig.OAUTH_REDIRECT_URI' },
  ],
  'pedigree.wrapper.openRouteAction': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.openRouteAction")' },
    { file: APP_GRADLE, token: 'resValue("string", "shortcut_action_open_route", wrapperOpenRouteAction)' },
    { file: MAIN_ACTIVITY, token: 'BuildConfig.OPEN_ROUTE_ACTION' },
  ],
  'pedigree.wrapper.themeStyleName': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.themeStyleName")' },
    { file: APP_GRADLE, token: 'manifestPlaceholders["wrapperThemeStyleName"] = wrapperThemeStyleName' },
    { file: MANIFEST, token: 'android:theme="@style/${wrapperThemeStyleName}"' },
  ],
  'pedigree.wrapper.debugPagesHost': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.debugPagesHost")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "DEBUG_PAGES_HOST", escapeBuildConfigString(wrapperDebugPagesHost))' },
    { file: MAIN_ACTIVITY, token: 'BuildConfig.DEBUG_PAGES_HOST' },
  ],
  'pedigree.wrapper.debugPagesPathPrefix': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.debugPagesPathPrefix")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "DEBUG_PAGES_PATH_PREFIX", escapeBuildConfigString(wrapperDebugPagesPathPrefix))' },
    { file: MAIN_ACTIVITY, token: 'BuildConfig.DEBUG_PAGES_PATH_PREFIX' },
  ],
  'pedigree.wrapper.vaultDirName': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.vaultDirName")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "VAULT_DIR_NAME", escapeBuildConfigString(wrapperVaultDirName))' },
  ],
  'pedigree.wrapper.printDocumentName': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.printDocumentName")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "PRINT_DOCUMENT_NAME", escapeBuildConfigString(wrapperPrintDocumentName))' },
  ],
  'pedigree.wrapper.debugPrefsName': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.debugPrefsName")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "DEBUG_PREFS_NAME", escapeBuildConfigString(wrapperDebugPrefsName))' },
  ],
  'pedigree.wrapper.defaultExportFilename': [
    { file: APP_GRADLE, token: 'wrapperProp("pedigree.wrapper.defaultExportFilename")' },
    { file: APP_GRADLE, token: 'buildConfigField("String", "DEFAULT_EXPORT_FILENAME", escapeBuildConfigString(wrapperDefaultExportFilename))' },
  ],
  'pedigree.wrapper.rootProjectName': [
    { file: SETTINGS_GRADLE, token: 'settingsDir.resolve("wrapper.properties")' },
    { file: SETTINGS_GRADLE, token: 'pedigree.wrapper.rootProjectName' },
  ],
};

let cachedProps: Record<string, string> | null = null;
function properties(): Record<string, string> | null {
  if (cachedProps) return cachedProps;
  const text = read(PROPS_PATH);
  if (text === null) return null;
  cachedProps = parseProperties(text).props;
  return cachedProps;
}

check('wrapper.properties exists, has no duplicate keys and sets every required key', () => {
  const text = read(PROPS_PATH);
  if (text === null) return `missing ${PROPS_PATH}`;
  const { props, duplicates } = parseProperties(text);
  if (duplicates.length > 0) return `duplicate keys: ${duplicates.join(', ')}`;
  const missing = REQUIRED_KEYS.filter((key) => !props[key]);
  if (missing.length > 0) return `missing required keys: ${missing.join(', ')}`;
  const unknown = Object.keys(props).filter((key) => !REQUIRED_KEYS.includes(key as (typeof REQUIRED_KEYS)[number]));
  if (unknown.length > 0) return `unknown keys not documented in the README table: ${unknown.join(', ')}`;
  for (const key of ['versionCode', 'minSdk', 'compileSdk', 'targetSdk']) {
    if (!/^\d+$/.test(props[`pedigree.wrapper.${key}`] ?? '')) {
      return `pedigree.wrapper.${key} must be an integer`;
    }
  }
  if (props['pedigree.wrapper.oauthRedirectUri'] !==
      `${props['pedigree.wrapper.oauthRedirectScheme']}:${props['pedigree.wrapper.oauthRedirectPath']}`) {
    return 'oauthRedirectUri must equal oauthRedirectScheme + ":" + oauthRedirectPath';
  }
  if (/^https?:/i.test(props['pedigree.wrapper.oauthRedirectScheme'])) {
    return 'oauthRedirectScheme must stay a custom scheme, not https';
  }
  return null;
});

check("Committed defaults stay Pedigree's current values", () => {
  const props = properties();
  if (props === null) return `missing ${PROPS_PATH}`;
  for (const [key, expected] of Object.entries(COMMITTED_DEFAULTS)) {
    if (props[key] !== expected) {
      return `${key} is "${props[key]}"; the committed default must stay "${expected}"`;
    }
  }
  return null;
});

check('Every owned property is consumed by the Gradle build, Kotlin or shortcuts', () => {
  const props = properties();
  if (props === null) return `missing ${PROPS_PATH}`;
  for (const key of REQUIRED_KEYS) {
    const consumers = BUILD_FILE_VALUES[key];
    if (!consumers) return `no usage check defined for ${key}`;
    for (const consumer of consumers) {
      const content = read(consumer.file);
      if (content === null) return `missing ${consumer.file}`;
      if (!content.includes(consumer.token)) {
        return `${consumer.file} must contain ${consumer.token} for ${key}`;
      }
    }
  }
  return null;
});

check('Build files do not hardcode values wrapper.properties owns', () => {
  const props = properties();
  if (props === null) return `missing ${PROPS_PATH}`;
  const targets = [APP_GRADLE, MANIFEST, STRINGS].map((file) => ({
    file,
    content: stripComments(read(file) ?? ''),
  }));
  for (const target of targets) {
    if (target.content === '' && read(target.file) === null) return `missing ${target.file}`;
  }

  const numericRules: { key: string; pattern: RegExp; where: string[] }[] = [
    { key: 'pedigree.wrapper.minSdk', pattern: /\bminSdk\s*=\s*\d+|\bminSdkVersion\s*=\s*"\d+"/, where: [APP_GRADLE, MANIFEST] },
    { key: 'pedigree.wrapper.compileSdk', pattern: /\bcompileSdk\s*=\s*\d+|\bcompileSdkVersion\s*=\s*"\d+"/, where: [APP_GRADLE, MANIFEST] },
    { key: 'pedigree.wrapper.targetSdk', pattern: /\btargetSdk\s*=\s*\d+|\btargetSdkVersion\s*=\s*"\d+"/, where: [APP_GRADLE, MANIFEST] },
    { key: 'pedigree.wrapper.versionCode', pattern: /\bversionCode\s*=\s*\d+|\bversionCode\s*=\s*"/, where: [APP_GRADLE, MANIFEST] },
    { key: 'pedigree.wrapper.versionName', pattern: /\bversionName\s*=\s*"/, where: [APP_GRADLE, MANIFEST] },
  ];
  for (const rule of numericRules) {
    for (const file of rule.where) {
      const content = stripComments(read(file) ?? '');
      if (rule.pattern.test(content)) {
        return `${file} hardcodes ${rule.key}; read it through wrapper${rule.key.split('.').pop()!.replace(/^./, (c) => c.toUpperCase())}`;
      }
    }
  }

  for (const key of REQUIRED_KEYS) {
    const value = props[key];
    if (!value) continue;
    if (['pedigree.wrapper.rootProjectName', 'pedigree.wrapper.deepLinkScheme'].includes(key)) continue;
    for (const target of targets) {
      if (key.startsWith('pedigree.wrapper.debug') && target.file !== APP_GRADLE) continue;
      if (value.length >= 3 && target.content.includes(value)) {
        return `${target.file} hardcodes ${value} (${key}); read it from wrapper.properties`;
      }
    }
  }

  // Deep-link scheme must not appear as a link scheme in the build files or shortcuts.
  const deepLink = props['pedigree.wrapper.deepLinkScheme'];
  for (const file of [APP_GRADLE, MANIFEST, STRINGS, SHORTCUTS]) {
    const content = stripComments(read(file) ?? '');
    if (new RegExp(`${escapeRegExp(deepLink)}://`).test(content)) {
      return `${file} hardcodes the deep-link scheme "${deepLink}://"; build it from wrapper.properties`;
    }
  }

  // Shortcut action and app name are generated as resources, not declared in strings.xml.
  const strings = stripComments(read(STRINGS) ?? '');
  if (strings.includes('name="shortcut_action_open_route"')) {
    return `${STRINGS} must not declare shortcut_action_open_route; resValue from wrapper.properties owns it`;
  }
  if (strings.includes('name="app_name"')) {
    return `${STRINGS} must not declare app_name; resValue wrapperAppName owns it`;
  }
  if (!read(MANIFEST)?.includes('android:label="@string/app_name"')) {
    return `${MANIFEST} must use @string/app_name`;
  }
  return null;
});

check('Manifest theme and shortcut action follow properties', () => {
  const props = properties();
  if (props === null) return `missing ${PROPS_PATH}`;
  const manifest = read(MANIFEST);
  const themes = read(THEMES);
  const gradle = read(APP_GRADLE);
  if (manifest === null) return `missing ${MANIFEST}`;
  if (themes === null) return `missing ${THEMES}`;
  if (gradle === null) return `missing ${APP_GRADLE}`;
  const styleName = props['pedigree.wrapper.themeStyleName'];
  if (!themes.includes(`<style name="${styleName}"`)) {
    return `${THEMES} must declare the style named "${styleName}" so the manifest placeholder resolves`;
  }
  if (themes.includes('Theme.PedigreeWrapper') && styleName !== 'Theme.PedigreeWrapper') {
    return `${THEMES} still declares Theme.PedigreeWrapper while wrapper.properties names ${styleName}`;
  }
  if (!manifest.includes('android:theme="@style/${wrapperThemeStyleName}"')) {
    return `${MANIFEST} must reference the theme through the wrapperThemeStyleName placeholder`;
  }
  if (!gradle.includes('resValue("string", "shortcut_action_open_route", wrapperOpenRouteAction)')) {
    return `${APP_GRADLE} must generate shortcut_action_open_route from pedigree.wrapper.openRouteAction`;
  }
  return null;
});

check('Changing app name and application ID in properties alone changes the label and manifest id', () => {
  const props = properties();
  if (props === null) return `missing ${PROPS_PATH}`;
  const gradle = read(APP_GRADLE);
  const manifest = read(MANIFEST);
  if (gradle === null) return `missing ${APP_GRADLE}`;
  if (manifest === null) return `missing ${MANIFEST}`;

  // wrapperProp must not have a defaultValue parameter, so a properties change is the only source.
  if (/fun wrapperProp\([^)]*,\s*defaultValue/.test(gradle)) {
    return 'wrapperProp must not carry a hardcoded default; wrapper.properties is the only source';
  }
  if (!gradle.includes('wrapperProp("pedigree.wrapper.appName")')) {
    return `${APP_GRADLE} must read appName through wrapperProp`;
  }
  if (!gradle.includes('wrapperProp("pedigree.wrapper.applicationId")')) {
    return `${APP_GRADLE} must read applicationId through wrapperProp`;
  }
  if (!gradle.includes('resValue("string", "app_name", wrapperAppName)')) {
    return `${APP_GRADLE} must generate app_name from wrapperAppName`;
  }
  if (!manifest.includes('android:label="@string/app_name"')) {
    return `${MANIFEST} must use @string/app_name so the label changes with appName`;
  }
  if (!gradle.includes('applicationId = wrapperApplicationId')) {
    return `${APP_GRADLE} must set applicationId from wrapperApplicationId so the manifest id changes with applicationId`;
  }
  if (manifest.includes(props['pedigree.wrapper.applicationId'])) {
    return `${MANIFEST} hardcodes the application id; use the Gradle applicationId`;
  }
  if (manifest.includes(props['pedigree.wrapper.appName'])) {
    return `${MANIFEST} hardcodes the app name; use @string/app_name`;
  }
  return null;
});

if (failures.length > 0) {
  console.error(`[verify-wrapper-config] FAIL — ${failures.length} wrapper config check(s) failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`[verify-wrapper-config] PASS — ${passes.length} wrapper config checks passed.`);
