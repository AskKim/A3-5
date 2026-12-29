/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks everything about the Android wrapper that can be checked without building an APK.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Static Android wrapper gate (`npm run verify:android`).
 *
 * Compiling an APK needs JDK 17 plus the Android SDK (see android-wrapper/README.md).
 * Everything that can be verified without that toolchain is checked here, so a broken
 * wrapper, a drifting version or an unstageable asset tree fails on any machine and in
 * `npm run verify`:
 *   - Gradle wrapper completeness and version pinning (wrapper files + CI agreement)
 *   - Release version alignment across package.json, version.json, wrapper.properties and app/build.gradle.kts
 *   - Manifest security flags (cleartext off, backup off, exported launcher, scoped FileProvider)
 *   - WebView asset staging guards (assets/www/.gitkeep, syncWebAssets, preBuild hook)
 *   - Minimal dependency policy (no Firebase/GMS/Capacitor/analytics SDKs)
 *   - Native bridge name agreement between wrapper.properties and src/native/pedigreeBridge.ts
 *   - Bridge conformance spec still pins the frame protocol, storage round-trips and origin guard
 */

import fs from 'node:fs';
import path from 'node:path';
import { ENGINE_DIR, requireEngineSubmodule } from './lib/framework-paths';

const ROOT = path.resolve(import.meta.dirname, '..');
requireEngineSubmodule('[verify:android]', ROOT);
const WRAPPER = path.join(ROOT, 'android-wrapper');

const failures: string[] = [];
const passes: string[] = [];

function rel(absPath: string): string {
  return path.relative(ROOT, absPath).split(path.sep).join('/');
}

function read(relPath: string): string | null {
  try {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  } catch {
    // Absence is the answer: missing file returns null for caller check.
    return null;
  }
}

/** Reads width/height from a PNG's IHDR chunk, without pulling in an image library. */
function pngSize(absPath: string): { width: number; height: number } | null {
  try {
    const buffer = fs.readFileSync(absPath);
    if (buffer.length < 24 || buffer.toString('latin1', 12, 16) !== 'IHDR') return null;
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } catch {
    // Absence is the answer: unreadable or invalid PNG returns null.
    return null;
  }
}

function check(label: string, probe: () => string | null): void {
  const failure = probe();
  if (failure) failures.push(`${label} — ${failure}`);
  else passes.push(label);
}

function missingFile(relPath: string): string | null {
  return fs.existsSync(path.join(ROOT, relPath)) ? null : `missing ${relPath}`;
}

function containsIn(relPath: string, needle: string, expectation: string): string | null {
  const content = read(relPath);
  if (content === null) return `missing ${relPath}`;
  return content.includes(needle) ? null : `${relPath} must contain ${expectation}`;
}

const WRAPPER_PROPERTIES = 'android-wrapper/wrapper.properties';
const APP_GRADLE = 'android-wrapper/app/build.gradle.kts';
const MANIFEST = 'android-wrapper/app/src/main/AndroidManifest.xml';

check('Gradle wrapper is complete', () => {
  for (const file of [
    'android-wrapper/gradlew',
    'android-wrapper/gradlew.bat',
    'android-wrapper/gradle/wrapper/gradle-wrapper.jar',
    'android-wrapper/gradle/wrapper/gradle-wrapper.properties',
  ]) {
    const failure = missingFile(file);
    if (failure) return failure;
  }
  return null;
});

check('Gradle wrapper jar is a valid archive', () => {
  try {
    const jar = fs.readFileSync(path.join(WRAPPER, 'gradle/wrapper/gradle-wrapper.jar'));
    if (jar.length < 1024) return 'gradle-wrapper.jar is implausibly small';
    return jar[0] === 0x50 && jar[1] === 0x4b ? null : 'gradle-wrapper.jar is not a ZIP/JAR archive';
  } catch {
    // Absence is the answer: returned error string reports the failure.
    return 'gradle-wrapper.jar is unreadable';
  }
});

check('Gradle wrapper pins 8.14.9', () =>
  containsIn(
    'android-wrapper/gradle/wrapper/gradle-wrapper.properties',
    'gradle-8.14.9-bin.zip',
    'the gradle-8.14.9-bin.zip distribution'
  )
);

check('CI pins the same Gradle version', () =>
  containsIn('.github/workflows/build-android-apk.yml', 'gradle-version: "8.14.9"', 'gradle-version: "8.14.9"')
);

check('Release version is aligned across manifests', () => {
  const pkgText = read('package.json');
  const versionJsonText = read('public/version.json');
  const wrapperPropsText = read(WRAPPER_PROPERTIES);
  const appGradleText = read(APP_GRADLE);
  if (!pkgText || !versionJsonText || !wrapperPropsText || !appGradleText) {
    return 'one of package.json, public/version.json, wrapper.properties, app/build.gradle.kts is unreadable';
  }
  const pkgVersion = (JSON.parse(pkgText) as { version?: string }).version;
  const versionJson = (JSON.parse(versionJsonText) as { appVersion?: string }).appVersion;
  const propsVersion = wrapperPropsText.match(/^pedigree\.wrapper\.versionName=(.+)$/m)?.[1]?.trim();
  const versions = { pkgVersion, versionJson, propsVersion };
  const unique = new Set(Object.values(versions).filter((value) => typeof value === 'string' && value.length > 0));
  if (unique.size !== 1) return `mismatched versions ${JSON.stringify(versions)}`;
  const gradleWiresVersion =
    appGradleText.includes('wrapperProp("pedigree.wrapper.versionName")') &&
    /versionName\s*=\s*wrapperVersionName\b/.test(appGradleText);
  return gradleWiresVersion ? null : 'app/build.gradle.kts must take versionName from pedigree.wrapper.versionName';
});

check('Google Play listing art matches the sizes Play accepts', () => {
  const images = 'fastlane/metadata/android/en-US/images';
  const icon = pngSize(path.join(ROOT, images, 'icon.png'));
  if (icon === null) return `missing or unreadable ${images}/icon.png`;
  if (icon.width !== 512 || icon.height !== 512) {
    return `${images}/icon.png is ${icon.width}x${icon.height}; Play wants 512x512`;
  }
  const feature = pngSize(path.join(ROOT, images, 'featureGraphic.png'));
  if (feature === null) return `missing or unreadable ${images}/featureGraphic.png`;
  if (feature.width !== 1024 || feature.height !== 500) {
    return `${images}/featureGraphic.png is ${feature.width}x${feature.height}; Play wants 1024x500`;
  }
  const shotsDir = path.join(ROOT, images, 'phoneScreenshots');
  const shots = fs.existsSync(shotsDir)
    ? fs
        .readdirSync(shotsDir)
        .filter((name) => name.toLowerCase().endsWith('.png'))
        .sort()
    : [];
  if (shots.length < 1 || shots.length > 8) {
    return `${images}/phoneScreenshots holds ${shots.length} PNG(s); Play wants 1-8`;
  }
  for (const name of shots) {
    const size = pngSize(path.join(shotsDir, name));
    if (size === null) return `${images}/phoneScreenshots/${name} is not a readable PNG`;
    const [shortEdge, longEdge] = [Math.min(size.width, size.height), Math.max(size.width, size.height)];
    if (shortEdge < 320 || longEdge > 3840) {
      return `${name} is ${size.width}x${size.height}; Play wants each edge between 320 and 3840`;
    }
    if (longEdge > shortEdge * 2) {
      return `${name} is ${size.width}x${size.height}; Play wants no edge longer than twice the other`;
    }
  }
  return null;
});

check('Manifest keeps cleartext traffic disabled', () =>
  containsIn(MANIFEST, 'android:usesCleartextTraffic="false"', 'android:usesCleartextTraffic="false"')
);

check('Manifest keeps Auto Backup disabled', () =>
  containsIn(MANIFEST, 'android:allowBackup="false"', 'android:allowBackup="false"')
);

check('Manifest exposes exactly one exported launcher activity', () => {
  const manifest = read(MANIFEST);
  if (manifest === null) return `missing ${MANIFEST}`;
  const exportedActivities = manifest.match(/<activity[\s\S]*?android:exported="true"[\s\S]*?>/g) ?? [];
  if (exportedActivities.length !== 1) return `expected 1 exported activity, found ${exportedActivities.length}`;
  return exportedActivities[0].includes('android:name=".MainActivity"')
    ? null
    : 'the exported activity must be .MainActivity';
});

check('FileProvider is scoped to the application id', () =>
  containsIn(MANIFEST, 'android:authorities="${applicationId}.fileprovider"', 'authorities="${applicationId}.fileprovider"')
);

check('Manifest requests only the documented permissions', () => {
  const manifest = read(MANIFEST);
  if (manifest === null) return `missing ${MANIFEST}`;
  const permissions = manifest.match(/<uses-permission[^>]*android:name="([^"]+)"/g) ?? [];
  const names = permissions
    .map((entry) => entry.match(/android:name="([^"]+)"/)?.[1])
    .filter((name): name is string => Boolean(name));
  if (names.length === 0) return 'no uses-permission declared (INTERNET is required for the virtual asset origin)';
  // INTERNET is required for the virtual asset origin; POST_NOTIFICATIONS only gates opt-in local
  // reminders. Everything else must stay out: the wrapper keeps a minimal permission footprint.
  const allowed = new Set([
    'android.permission.INTERNET',
    'android.permission.POST_NOTIFICATIONS',
  ]);
  const unexpected = names.filter((name) => !allowed.has(name));
  return unexpected.length === 0 ? null : `unexpected permissions: ${unexpected.join(', ')}`;
});

check('SDK levels are pinned', () => {
  const gradle = read(APP_GRADLE);
  const props = read(WRAPPER_PROPERTIES);
  if (gradle === null) return `missing ${APP_GRADLE}`;
  if (props === null) return `missing ${WRAPPER_PROPERTIES}`;
  for (const key of ['compileSdk', 'minSdk', 'targetSdk']) {
    const value = props.match(new RegExp(`^pedigree\\.wrapper\\.${key}=(.+)$`, 'm'))?.[1]?.trim();
    if (!value || !/^\d+$/.test(value)) return `pedigree.wrapper.${key} must be a number in ${WRAPPER_PROPERTIES}`;
    const wrapperName = `wrapper${key[0].toUpperCase()}${key.slice(1)}`;
    if (!gradle.includes('wrapperProp("pedigree.wrapper.' + key + '")') || !new RegExp(`${key}\\s*=\\s*${wrapperName}\\b`).test(gradle)) {
      return `${APP_GRADLE} must take ${key} from pedigree.wrapper.${key}`;
    }
  }
  return null;
});

check('WebView assets are stageable', () => {
  const keep = missingFile('android-wrapper/app/src/main/assets/www/.gitkeep');
  if (keep) return `${keep} (the asset root must exist after a clone)`;
  const script = missingFile('android-wrapper/scripts/stage-web-assets.sh');
  if (script) return script;
  return containsIn(APP_GRADLE, 'syncWebAssets', 'a syncWebAssets task that stages dist/');
});

check('Assembling without staged assets fails fast', () => {
  const gradle = read(APP_GRADLE);
  if (gradle === null) return `missing ${APP_GRADLE}`;
  const declaresGuard = gradle.includes('tasks.register("verifyWebAssets")');
  const wiresGuard = /tasks\.named\("preBuild"\)\s*\{\s*dependsOn\("verifyWebAssets"\)/.test(gradle);
  if (!declaresGuard) return 'app/build.gradle.kts must register a verifyWebAssets task';
  return wiresGuard ? null : 'preBuild must depend on verifyWebAssets';
});

check('Shell advertises the file ingress it implements', () => {
  const manifest = read(MANIFEST);
  if (manifest === null) return `missing ${MANIFEST}`;
  const filters = manifest
    .split('<intent-filter>')
    .slice(1)
    .map((block) => block.split('</intent-filter>')[0]);
  const declares = (action: string, mimeType: string) =>
    filters.some(
      (block) => block.includes(`android:name="${action}"`) && block.includes(`android:mimeType="${mimeType}"`)
    );
  for (const [action, label] of [
    ['android.intent.action.VIEW', 'an "Open with" filter'],
    ['android.intent.action.SEND', 'a share-sheet filter'],
  ] as const) {
    if (!declares(action, 'application/json')) {
      return `MainActivity must declare ${label} for application/json, or IncomingFileBridge can never receive a file`;
    }
  }
  return null;
});

check('Release APK can never ship unsigned', () => {
  const gradle = read(APP_GRADLE);
  if (gradle === null) return `missing ${APP_GRADLE}`;
  if (!gradle.includes('hasReleaseSigning')) return 'app/build.gradle.kts must detect a CI keystore';
  return gradle.includes('signingConfigs.getByName("debug")')
    ? null
    : 'the release buildType must fall back to the debug signing config when no CI keystore is configured — an unsigned APK cannot be installed';
});

check('Dependency policy stays minimal', () => {
  const forbidden = ['firebase', 'android.gms', 'capacitor', 'crashlytics', 'amplitude', 'mixpanel'];
  for (const relPath of ['android-wrapper/app/build.gradle.kts', 'android-wrapper/build.gradle.kts']) {
    const content = read(relPath);
    if (content === null) return `missing ${relPath}`;
    const stripped = content
      .split('\n')
      .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
      .join('\n')
      .toLowerCase();
    const hit = forbidden.find((needle) => stripped.includes(needle));
    if (hit) return `${relPath} references forbidden dependency "${hit}"`;
  }
  return null;
});

check('Native bridge name matches the TypeScript contract', () => {
  const props = read(WRAPPER_PROPERTIES);
  if (props === null) return `missing ${WRAPPER_PROPERTIES}`;
  const bridgeName = props.match(/^pedigree\.wrapper\.bridgeObjectName=(.+)$/m)?.[1]?.trim();
  if (!bridgeName) return 'pedigree.wrapper.bridgeObjectName is not set';
  const bridgeParts: string[] = [];
  const barrel = read('src/native/pedigreeBridge.ts');
  if (barrel !== null) bridgeParts.push(barrel);
  const dir = path.join(ROOT, 'src', 'native', 'pedigreeBridge');
  if (fs.existsSync(dir)) {
    for (const entry of fs.readdirSync(dir)) {
      if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
        const content = read('src/native/pedigreeBridge/' + entry);
        if (content !== null) bridgeParts.push(content);
      }
    }
  }
  if (bridgeParts.length === 0) return 'missing src/native/pedigreeBridge.ts';
  return bridgeParts.some((part) => part.includes(bridgeName))
    ? null
    : `src/native/pedigreeBridge never references "${bridgeName}"`;

});

/**
 * APK-SHIPPED-GOOGLE-OAUTH-CLIENT-1: every workflow that builds the web bundle for the Android
 * wrapper (or the release web bundle that the wrapper packages) must pass the public OAuth client
 * ID from the repository variable, never a literal value. An empty variable leaves the manual
 * Settings field in place; a missing env line ships a bundle whose Connect button is disabled.
 */
const OAUTH_CLIENT_VAR = 'VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID';
const OAUTH_CLIENT_ENV_VALUE = `\${{ vars.${OAUTH_CLIENT_VAR} }}`;
const APK_RELEASE_WEB_BUILD_WORKFLOWS = [
  '.github/workflows/reusable-platform-setup.yml',
  '.github/workflows/release.yml',
  '.github/workflows/reusable-android-apk.yml',
  '.github/workflows/reusable-release.yml',
] as const;

interface WorkflowStep {
  name: string;
  block: string;
}

/** Splits a workflow into its step entries (list items indented inside a job step list). */
function workflowSteps(workflow: string): WorkflowStep[] {
  const steps: WorkflowStep[] = [];
  let current: string[] | null = null;
  let indent = 0;
  const flush = () => {
    if (!current) return;
    const block = current.join('\n');
    const name = /^\s*-\s+name:\s*(.+?)\s*$/m.exec(current[0])?.[1] ?? 'unnamed step';
    steps.push({ name: name.replace(/^['"]|['"]$/g, ''), block });
    current = null;
  };
  for (const line of workflow.split(/\r?\n/)) {
    const item = /^(\s*)-\s+/.exec(line);
    if (item && item[1].length >= 4) {
      flush();
      current = [line];
      indent = item[1].length;
      continue;
    }
    if (!current) continue;
    if (line.trim() === '' || line.length - line.trimStart().length > indent) {
      current.push(line);
    } else {
      flush();
    }
  }
  flush();
  return steps;
}

function stripWorkflowComments(block: string): string {
  return block
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+#.*$/, ''))
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');
}

function stepRunsWebBuild(block: string): boolean {
  const code = stripWorkflowComments(block);
  if (/(?:npm|bun)\s+run\s+build(?:\s|$)/.test(code)) return true;
  return code.includes('inputs.build-command') && code.includes('build_cmd');
}

check('APK and release web builds pass the Google OAuth client ID repo variable', () => {
  for (const workflowPath of APK_RELEASE_WEB_BUILD_WORKFLOWS) {
    const workflow = read(workflowPath);
    if (workflow === null) return `missing ${workflowPath}`;
    const buildSteps = workflowSteps(workflow).filter((step) => stepRunsWebBuild(step.block));
    if (buildSteps.length === 0) return `${workflowPath} has no Vite web build step to check`;
    for (const step of buildSteps) {
      const valueLine = stripWorkflowComments(step.block)
        .split(/\r?\n/)
        .map((line) => /^\s*([A-Z0-9_]+):\s*(.+?)\s*$/.exec(line))
        .find((match) => match?.[1] === OAUTH_CLIENT_VAR);
      if (!valueLine) {
        return `${workflowPath} step "${step.name}" must pass ${OAUTH_CLIENT_VAR} from the repo variable (${OAUTH_CLIENT_ENV_VALUE}), so the wrapped web build carries the client ID`;
      }
      const allowedValue =
        workflowPath === '.github/workflows/reusable-platform-setup.yml'
          ? '${{ inputs.oauth-client-id }}'
          : OAUTH_CLIENT_ENV_VALUE;
      if (valueLine[2] !== allowedValue) {
        return `${workflowPath} step "${step.name}" must use ${allowedValue}; never hardcode a Google OAuth client ID`;
      }
    }
  }
  return null;
});

check('Android APK build calls the shared platform setup with the OAuth repo variable', () => {
  const workflow = read('.github/workflows/build-android-apk.yml');
  if (workflow === null) return 'missing .github/workflows/build-android-apk.yml';
  if (!workflow.includes('uses: ./.github/workflows/reusable-platform-setup.yml')) {
    return '.github/workflows/build-android-apk.yml must call ./.github/workflows/reusable-platform-setup.yml';
  }
  return workflow.includes(`oauth-client-id: ${OAUTH_CLIENT_ENV_VALUE}`)
    ? null
    : `.github/workflows/build-android-apk.yml must pass oauth-client-id: ${OAUTH_CLIENT_ENV_VALUE} to the shared setup`;
});

const BRIDGE_CONFORMANCE_SPEC = `${ENGINE_DIR}/bridge/__tests__/bridgeConformance.test.ts`;

check('Bridge conformance spec pins the wire protocol and the origin guard', () => {
  const spec = read(BRIDGE_CONFORMANCE_SPEC);
  if (spec === null) return `missing ${BRIDGE_CONFORMANCE_SPEC}`;
  const requiredFrames = [
    "BEGIN_BINARY_TRANSFER",
    "base64Data",
    "OPEN_EXTERNAL_URL",
    "NATIVE_STORAGE_OP",
    "dispatchBackPress",
  ];
  const missingFrame = requiredFrames.find((needle) => !spec.includes(needle));
  if (missingFrame) return `${BRIDGE_CONFORMANCE_SPEC} no longer asserts "${missingFrame}"`;
  const shimSuite = read('src/native/__tests__/pedigreeBridge.test.ts');
  if (shimSuite === null) return 'missing src/native/__tests__/pedigreeBridge.test.ts';
  return shimSuite.includes('REJECTED_UNTRUSTED_ORIGIN')
    ? null
    : 'src/native/__tests__/pedigreeBridge.test.ts must assert REJECTED_UNTRUSTED_ORIGIN';
});

check('OAuth redirect filter uses one custom scheme and no https app link', () => {
  const manifest = read(MANIFEST);
  const props = read(WRAPPER_PROPERTIES);
  if (manifest === null) return `missing ${MANIFEST}`;
  if (props === null) return `missing ${WRAPPER_PROPERTIES}`;
  const oauthScheme = props.match(/^pedigree\.wrapper\.oauthRedirectScheme=(.+)$/m)?.[1]?.trim();
  const oauthPath = props.match(/^pedigree\.wrapper\.oauthRedirectPath=(.+)$/m)?.[1]?.trim();
  const oauthUri = props.match(/^pedigree\.wrapper\.oauthRedirectUri=(.+)$/m)?.[1]?.trim();
  if (!oauthScheme || !oauthPath || !oauthUri) {
    return `${WRAPPER_PROPERTIES} must set oauthRedirectScheme, oauthRedirectPath and oauthRedirectUri`;
  }
  if (/^https?:/i.test(oauthScheme) || oauthUri !== `${oauthScheme}:${oauthPath}`) {
    return 'OAuth redirect must be one custom scheme whose URI equals scheme + ":" + path';
  }
  const filters = manifest
    .split('<intent-filter>')
    .slice(1)
    .map((block) => block.split('</intent-filter>')[0]);
  const oauthFilter = filters.find(
    (block) =>
      block.includes('android:scheme="${wrapperOAuthRedirectScheme}"') &&
      block.includes('android:path="${wrapperOAuthRedirectPath}"')
  );
  if (!oauthFilter) return 'AndroidManifest.xml must declare the OAuth redirect intent filter from wrapper.properties placeholders';
  if (!oauthFilter.includes('android.intent.action.VIEW')) return 'OAuth filter must use ACTION_VIEW';
  if (!oauthFilter.includes('android.intent.category.DEFAULT')) return 'OAuth filter must include DEFAULT';
  if (!oauthFilter.includes('android.intent.category.BROWSABLE')) return 'OAuth filter must include BROWSABLE';
  if (oauthFilter.includes('https') || oauthFilter.includes('autoVerify')) {
    return 'OAuth filter must stay a custom scheme, not an https app link';
  }
  const schemes = [...new Set(oauthFilter.match(/android:scheme="([^"]+)"/g) ?? [])];
  return schemes.length === 1 ? null : `OAuth filter must declare one scheme, found ${schemes.length}`;
});

check('Kotlin OAuth bridge checks state, carries no token exchange and is wired for cold starts', () => {
  const bridge = read('android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ExternalNavigationBridge.kt');
  if (bridge === null) return 'missing ExternalNavigationBridge.kt';
  if (!bridge.includes('fun onOAuthRedirectIntent(intent: Intent?): Boolean')) {
    return 'ExternalNavigationBridge.kt must implement onOAuthRedirectIntent';
  }
  for (const needle of ['OAUTH_RESULT', 'pendingOAuthState', 'state_mismatch', 'flushPending']) {
    if (!bridge.includes(needle)) return `ExternalNavigationBridge.kt must contain ${needle}`;
  }
  if (bridge.includes('oauth2.googleapis.com/token')) {
    return 'Kotlin must not exchange the OAuth code; the page finishes the token exchange';
  }
  const activity = read('android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt');
  if (activity === null) return 'missing MainActivity.kt';
  const oauthCalls = activity.match(/onOAuthRedirectIntent\(intent\)/g) ?? [];
  if (oauthCalls.length < 2) return 'MainActivity.kt must handle the redirect on cold start and onNewIntent';
  if (!activity.includes('externalNavigationBridge.flushPending()')) {
    return 'MainActivity.kt must flush a parked OAuth result when the page is ready';
  }
  return null;
});

check('README documents the OAuth redirect URI, message shape and console step', () => {
  const readme = read('android-wrapper/README.md');
  if (readme === null) return 'missing android-wrapper/README.md';
  for (const needle of [
    'org.askkim.wrapper.oauth',
    'org.askkim.wrapper.oauth:/oauth2redirect',
    'OAUTH_RESULT',
    'Authorized redirect URI',
  ]) {
    if (!readme.includes(needle)) return `android-wrapper/README.md must contain ${needle}`;
  }
  return null;
});

check('TypeScript native OAuth constant agrees with the Kotlin redirect URI', () => {
  const engine = read(`${ENGINE_DIR}/bridge/nativeOAuth.ts`);
  const props = read(WRAPPER_PROPERTIES);
  if (engine === null) return `missing ${ENGINE_DIR}/bridge/nativeOAuth.ts`;
  if (props === null) return `missing ${WRAPPER_PROPERTIES}`;
  const oauthScheme = props.match(/^pedigree\.wrapper\.oauthRedirectScheme=(.+)$/m)?.[1]?.trim();
  const oauthPath = props.match(/^pedigree\.wrapper\.oauthRedirectPath=(.+)$/m)?.[1]?.trim();
  const oauthUri = props.match(/^pedigree\.wrapper\.oauthRedirectUri=(.+)$/m)?.[1]?.trim();
  if (!oauthScheme || !oauthPath || !oauthUri) {
    return `${WRAPPER_PROPERTIES} must set oauthRedirectScheme, oauthRedirectPath and oauthRedirectUri`;
  }
  const bridge = read('android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ExternalNavigationBridge.kt');
  if (bridge === null) return 'missing ExternalNavigationBridge.kt';
  if (!engine.includes(`'${oauthScheme}'`)) return `nativeOAuth.ts must name the custom OAuth scheme "${oauthScheme}"`;
  if (!engine.includes(`'${oauthPath}'`)) return `nativeOAuth.ts must name the OAuth redirect path "${oauthPath}"`;
  for (const constant of ['OAUTH_REDIRECT_SCHEME', 'OAUTH_REDIRECT_PATH', 'OAUTH_REDIRECT_URI']) {
    if (!bridge.includes(`BuildConfig.${constant}`)) {
      return `ExternalNavigationBridge.kt must read ${constant} from BuildConfig`;
    }
  }
  const storage = read('src/storage/cloudAppFolderSync.ts');
  if (storage === null) return 'missing src/storage/cloudAppFolderSync.ts';
  if (!storage.includes(`'${oauthUri}'`)) {
    return `src/storage/cloudAppFolderSync.ts must carry the same redirect URI as ${WRAPPER_PROPERTIES} ("${oauthUri}")`;
  }
  return null;
});

check('README documents the wrapper build path', () => {
  const readme = read('android-wrapper/README.md');
  if (readme === null) return 'missing android-wrapper/README.md';
  if (!readme.includes('./gradlew')) return 'android-wrapper/README.md must document ./gradlew';
  return readme.includes('stage-web-assets.sh') ? null : 'android-wrapper/README.md must document android-wrapper/scripts/stage-web-assets.sh';
});

if (failures.length > 0) {
  console.error(`[verify:android] FAIL — ${failures.length} static wrapper check(s) failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  console.error(
    '[verify:android] These checks do not build an APK; a real build needs JDK 17 + the Android SDK (see android-wrapper/README.md).'
  );
  process.exit(1);
}

console.log(`[verify:android] PASS — ${passes.length} static Android wrapper checks passed (no SDK required).`);
