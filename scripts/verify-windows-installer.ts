/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Guards the Windows installer workflows. It fails if either Windows workflow
 *   stops calling the one shared reusable workflow, if a moving WebView2 `latest` URL comes back,
 *   if the SHA-256 check is missing or runs after extraction, if the runtime version or Microsoft
 *   signature check is missing, or if the shared setup stops being used by Android and Windows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Static Windows installer workflow gate (`npm run verify:windows-installer`).
 *
 * The two Windows callers (`build-windows-installer.yml` and `build-windows-admin-test.yml`) must
 * both call `reusable-windows-installer.yml`, which is the only file allowed to hold the WebView2
 * pin block, the portable marker and the Tauri build steps. The reusable workflow must:
 *   - upload the portable folder itself (no `Compress-Archive`) so the artifact download is one zip;
 *   - contain no `/releases/latest/` URL and no `http://` URL;
 *   - pin the official Microsoft WebView2 Fixed Version Runtime 159.0.4402.55 URL and SHA-256;
 *   - verify the SHA-256 before `expand.exe` runs, and remove the cab on mismatch;
 *   - check `msedgewebview2.exe` `ProductVersion` against the pinned version;
 *   - check the Microsoft Authenticode signature with `Get-AuthenticodeSignature`;
 *   - keep one `portable.marker` and one WebView2 pin block;
 *   - upload the assembled portable folder, not an inner zip, so the GitHub artifact download is one zip;
 *   - unset an empty `TAURI_CONFIG` before the build and branch on it, so tauri-build never parses an empty JSON value.
 * The admin-test caller may differ only by its admin-test config, `dev-pages-repo: AskKim/A3-5`,
 * portable names, artifact names and its own label. The keeper caller must never name
 * `DEV_PAGES_REPO` or pass `tauri-config`. Both Windows and Android must call `reusable-platform-setup.yml`, and every
 * action in these build workflows must be pinned to a 40-character commit SHA; the Tauri CLI must
 * be pinned to an exact version.
 *
 * `checkWindowsInstallerWorkflows(root)` is the whole rule set as a pure function of a directory,
 * so the focused suite drives it against throwaway fixtures without starting a child process.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KEEPER_CALLER = '.github/workflows/build-windows-installer.yml';
const ADMIN_CALLER = '.github/workflows/build-windows-admin-test.yml';
const WINDOWS_REUSABLE = '.github/workflows/reusable-windows-installer.yml';
const PLATFORM_SETUP = '.github/workflows/reusable-platform-setup.yml';
const ANDROID_CALLER = '.github/workflows/build-android-apk.yml';

const PIN_URL =
  'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/23187849-6448-4ddb-a795-f73e2e5381e5/Microsoft.WebView2.FixedVersionRuntime.159.0.4402.55.x64.cab';
const PIN_SHA = '959cd7b6a485455e48c4434c8a91d41d35d2f46412ab4c9a75def82320be3fe4';
const PIN_VERSION = '159.0.4402.55';
const TAURI_CLI_VERSION = '=2.13.1';

const KEEPER_ARTIFACTS = ['windows-installer-nsis', 'windows-installer-msi', 'windows-portable-zip'];
const ADMIN_ARTIFACTS = [
  'windows-admin-test-installer',
  'windows-admin-test-msi',
  'windows-admin-test-portable',
];

const PINNED_ACTION_FILES = [
  KEEPER_CALLER,
  ADMIN_CALLER,
  WINDOWS_REUSABLE,
  PLATFORM_SETUP,
  ANDROID_CALLER,
];

export interface WindowsInstallerReport {
  /** One line per problem; empty means the gate passes. */
  problems: string[];
  /** The PASS line the CLI prints. */
  summary: string;
}

function read(root: string, relPath: string): string | null {
  try {
    return fs.readFileSync(path.join(root, relPath), 'utf8');
  } catch {
    // Absence is the answer: a missing workflow is reported by the caller.
    return null;
  }
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

/** Workflow text without comment lines, so a header sentence cannot satisfy a rule. */
function stripComments(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');
}

/** Every `uses:` line must be a local workflow or a 40-character commit SHA, never a moving tag. */
function unpinnedActions(file: string, text: string): string[] {
  const problems: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*-?\s*uses:\s*(\S+)/.exec(line);
    if (!match) continue;
    const ref = match[1];
    if (ref.startsWith('./')) continue;
    if (!/@[0-9a-f]{40}$/.test(ref)) {
      problems.push(`${file}: action "${ref}" is not pinned to a 40-character commit SHA`);
    }
  }
  return problems;
}

export function checkWindowsInstallerWorkflows(root: string = process.cwd()): WindowsInstallerReport {
  const problems: string[] = [];
  const files = new Map<string, string>();
  for (const relPath of [
    KEEPER_CALLER,
    ADMIN_CALLER,
    WINDOWS_REUSABLE,
    PLATFORM_SETUP,
    ANDROID_CALLER,
  ]) {
    const text = read(root, relPath);
    if (text === null) problems.push(`missing ${relPath}`);
    else files.set(relPath, text);
  }

  const keeper = files.get(KEEPER_CALLER);
  const admin = files.get(ADMIN_CALLER);
  const windows = files.get(WINDOWS_REUSABLE);
  const setup = files.get(PLATFORM_SETUP);
  const android = files.get(ANDROID_CALLER);

  // 1. Both Windows variants come from one source.
  for (const [label, text] of [
    ['keeper', keeper],
    ['admin-test', admin],
  ] as const) {
    if (text === undefined) continue;
    if (!text.includes('uses: ./.github/workflows/reusable-windows-installer.yml')) {
      problems.push(
        `${label} Windows caller must call ./.github/workflows/reusable-windows-installer.yml so both variants share one source`
      );
    }
    for (const owned of ['WEBVIEW2_RUNTIME_URL', 'Get-FileHash', 'expand.exe', 'cargo tauri build', 'portable.marker']) {
      if (text.includes(owned)) {
        problems.push(
          `${label} Windows caller must not carry "${owned}" itself; the shared reusable workflow owns the WebView2 pin and build steps`
        );
      }
    }
  }

  // 2. The shared Windows workflow owns one WebView2 pin block, one portable marker and one build.
  if (windows !== undefined) {
    if (/\/releases\/latest\//i.test(windows)) {
      problems.push(`${WINDOWS_REUSABLE} must not use a moving WebView2 /releases/latest/ URL`);
    }
    if (/http:\/\//i.test(windows)) {
      problems.push(`${WINDOWS_REUSABLE} must not contain an http:// URL`);
    }
    const urlLine = windows.split(/\r?\n/).find((line) => line.includes('WEBVIEW2_RUNTIME_URL:'));
    if (urlLine && /latest/i.test(urlLine)) {
      problems.push(`${WINDOWS_REUSABLE} WEBVIEW2_RUNTIME_URL must not contain "latest"`);
    }
    if (!windows.includes(PIN_URL)) {
      problems.push(`${WINDOWS_REUSABLE} must pin the WebView2 ${PIN_VERSION} x64 URL`);
    }
    if (!windows.includes(PIN_SHA)) {
      problems.push(`${WINDOWS_REUSABLE} must pin the WebView2 archive SHA-256 ${PIN_SHA}`);
    }
    if (!windows.includes(`WEBVIEW2_RUNTIME_VERSION: ${PIN_VERSION}`)) {
      problems.push(`${WINDOWS_REUSABLE} must pin WEBVIEW2_RUNTIME_VERSION: ${PIN_VERSION}`);
    }
    const hashAt = windows.indexOf('Get-FileHash -Path $cab -Algorithm SHA256');
    const extractAt = windows.indexOf('expand.exe');
    if (hashAt === -1) {
      problems.push(`${WINDOWS_REUSABLE} must compute the WebView2 archive SHA-256 with Get-FileHash`);
    }
    if (extractAt === -1) {
      problems.push(`${WINDOWS_REUSABLE} must extract the verified WebView2 archive with expand.exe`);
    }
    if (hashAt !== -1 && extractAt !== -1 && hashAt > extractAt) {
      problems.push(`${WINDOWS_REUSABLE} must verify the WebView2 SHA-256 before expand.exe extracts it`);
    }
    if (!windows.includes('SHA-256 mismatch') || !windows.includes('Remove-Item -Force $cab')) {
      problems.push(`${WINDOWS_REUSABLE} must fail and remove the cab on a WebView2 SHA-256 mismatch`);
    }
    if (
      !windows.includes('$exe.VersionInfo.ProductVersion -notlike "$env:WEBVIEW2_RUNTIME_VERSION*"') ||
      !windows.includes('Unexpected WebView2 runtime version')
    ) {
      problems.push(`${WINDOWS_REUSABLE} must check msedgewebview2.exe ProductVersion against the pinned version`);
    }
    if (
      !windows.includes('Get-AuthenticodeSignature') ||
      !windows.includes("$sig.Status -ne 'Valid'") ||
      !windows.includes("SignerCertificate.Subject -notmatch 'Microsoft'")
    ) {
      problems.push(`${WINDOWS_REUSABLE} must check the Microsoft Authenticode signature on msedgewebview2.exe`);
    }
    if (count(windows, 'Set-Content -Path "portable/$env:PORTABLE_DIR/portable.marker"') !== 1) {
      problems.push(`${WINDOWS_REUSABLE} must have exactly one portable.marker write`);
    }
    if (windows.includes('Compress-Archive')) {
      problems.push(
        `${WINDOWS_REUSABLE} must not wrap the portable folder in a second zip with Compress-Archive; GitHub zips the artifact once on download`
      );
    }
    if (!windows.includes('path: portable/${{ inputs.portable-dir }}')) {
      problems.push(
        `${WINDOWS_REUSABLE} must upload the assembled portable folder (path: portable/\${{ inputs.portable-dir }}) so the artifact download is one zip`
      );
    }
    if (/^\s+portable-zip:/m.test(windows)) {
      problems.push(`${WINDOWS_REUSABLE} must not keep the portable-zip input; the portable folder upload needs no inner zip`);
    }
    if (count(windows, 'WEBVIEW2_RUNTIME_URL:') !== 1) {
      problems.push(`${WINDOWS_REUSABLE} must have exactly one WebView2 pin block`);
    }
    if (!windows.includes('uses: ./.github/workflows/reusable-platform-setup.yml')) {
      problems.push(`${WINDOWS_REUSABLE} must call ./.github/workflows/reusable-platform-setup.yml`);
    }
    if (!windows.includes('cargo install tauri-cli --version "=2.13.1" --locked')) {
      problems.push(`${WINDOWS_REUSABLE} must pin the Tauri CLI to --version "${TAURI_CLI_VERSION}"`);
    }
    const emptyGuardAt = windows.indexOf('[string]::IsNullOrWhiteSpace($env:TAURI_CONFIG)');
    const removeConfigAt = windows.indexOf('Remove-Item Env:TAURI_CONFIG');
    const configBranchAt = windows.indexOf('if ($env:TAURI_CONFIG)');
    const configBuildAt = windows.indexOf('cargo tauri build --bundles nsis,msi --config $env:TAURI_CONFIG');
    const plainBuildAt = windows.indexOf('cargo tauri build --bundles nsis,msi\n');
    if (emptyGuardAt === -1 || removeConfigAt === -1) {
      problems.push(
        `${WINDOWS_REUSABLE} must unset an empty TAURI_CONFIG (IsNullOrWhiteSpace + Remove-Item Env:TAURI_CONFIG) before cargo tauri build`
      );
    } else if ((configBuildAt !== -1 && emptyGuardAt > configBuildAt) || emptyGuardAt > removeConfigAt) {
      problems.push(`${WINDOWS_REUSABLE} must remove an empty TAURI_CONFIG before cargo tauri build`);
    }
    if (configBranchAt === -1 || configBuildAt === -1 || plainBuildAt === -1) {
      problems.push(
        `${WINDOWS_REUSABLE} must pass --config $env:TAURI_CONFIG only when TAURI_CONFIG is non-empty`
      );
    } else if (configBranchAt > configBuildAt || configBranchAt > plainBuildAt) {
      problems.push(`${WINDOWS_REUSABLE} must branch on TAURI_CONFIG before cargo tauri build`);
    }
    if (windows.includes('cargo install tauri-cli --version "^2"')) {
      problems.push(`${WINDOWS_REUSABLE} must not use the moving Tauri CLI range "^2"`);
    }
    for (const artifact of KEEPER_ARTIFACTS) {
      if (!windows.includes(`default: "${artifact}"`)) {
        problems.push(`${WINDOWS_REUSABLE} must keep the keeper artifact default "${artifact}"`);
      }
    }
  }

  // 3. The admin-test caller differs only by its config, dev proof, portable names, artifacts and label.
  if (admin !== undefined) {
    const adminCode = stripComments(admin);
    if (!/^\s+dev-pages-repo:\s*AskKim\/A3-5\s*$/m.test(adminCode)) {
      problems.push(`${ADMIN_CALLER} must pass dev-pages-repo: AskKim/A3-5`);
    }
    if (!/^\s+tauri-config:\s*src-tauri\/tauri\.admin-test\.conf\.json\s*$/m.test(adminCode)) {
      problems.push(`${ADMIN_CALLER} must pass tauri-config: src-tauri/tauri.admin-test.conf.json`);
    }
    if (!/^\s+portable-dir:\s*pedigree-desktop-admin-test\s*$/m.test(adminCode)) {
      problems.push(`${ADMIN_CALLER} must keep portable-dir: pedigree-desktop-admin-test`);
    }
    if (/^\s+portable-zip:/m.test(adminCode)) {
      problems.push(`${ADMIN_CALLER} must not pass portable-zip; the shared workflow uploads the portable folder`);
    }
    for (const artifact of ADMIN_ARTIFACTS) {
      if (!new RegExp(`^\\s+[a-z-]+:\\s*${artifact}\\s*$`, 'm').test(adminCode)) {
        problems.push(`${ADMIN_CALLER} must name its distinct artifact "${artifact}"`);
      }
    }
    for (const artifact of KEEPER_ARTIFACTS) {
      if (adminCode.includes(artifact)) {
        problems.push(`${ADMIN_CALLER} must not use the keeper artifact name "${artifact}"`);
      }
    }
  }

  // 4. The keeper caller never carries the dev proof or the admin-test config.
  if (keeper !== undefined) {
    const keeperCode = stripComments(keeper);
    if (/DEV_PAGES_REPO|dev-pages-repo/.test(keeperCode)) {
      problems.push(`${KEEPER_CALLER} must not name DEV_PAGES_REPO or pass dev-pages-repo`);
    }
    if (keeperCode.includes('tauri.admin-test.conf.json')) {
      problems.push(`${KEEPER_CALLER} must not use the admin-test Tauri config`);
    }
    if (/^\s+tauri-config:/m.test(keeperCode)) {
      problems.push(
        `${KEEPER_CALLER} must not pass tauri-config; an empty TAURI_CONFIG reaches cargo and fails JSON parsing`
      );
    }
    for (const artifact of ADMIN_ARTIFACTS) {
      if (keeperCode.includes(artifact)) {
        problems.push(`${KEEPER_CALLER} must not use the admin-test artifact name "${artifact}"`);
      }
    }
  }

  // 5. The shared platform setup is used by Android and Windows and keeps the dev proof wiring.
  if (setup !== undefined) {
    if (!setup.includes('DEV_PAGES_REPO: ${{ inputs.dev-pages-repo }}')) {
      problems.push(`${PLATFORM_SETUP} must map inputs.dev-pages-repo to DEV_PAGES_REPO on the PWA build`);
    }
    if (!setup.includes('VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID: ${{ inputs.oauth-client-id }}')) {
      problems.push(`${PLATFORM_SETUP} must map inputs.oauth-client-id to VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`);
    }
    if (!setup.includes('npm run verify:gates')) {
      problems.push(`${PLATFORM_SETUP} must run npm run verify:gates`);
    }
    if (!setup.includes('npm run build -- --base=/')) {
      problems.push(`${PLATFORM_SETUP} must build the PWA at the root base`);
    }
  }
  if (android !== undefined) {
    if (!android.includes('uses: ./.github/workflows/reusable-platform-setup.yml')) {
      problems.push(`${ANDROID_CALLER} must call ./.github/workflows/reusable-platform-setup.yml`);
    }
    if (!android.includes('oauth-client-id: ${{ vars.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID }}')) {
      problems.push(`${ANDROID_CALLER} must pass the public OAuth client ID repo variable to the shared setup`);
    }
  }

  // 6. Every action in these build workflows is pinned to a commit SHA.
  for (const relPath of PINNED_ACTION_FILES) {
    const text = files.get(relPath);
    if (text !== undefined) problems.push(...unpinnedActions(relPath, text));
  }

  return {
    problems,
    summary:
      '[verify:windows-installer] PASS — both Windows callers use one shared workflow, the WebView2 159.0.4402.55 pin verifies SHA-256 before extraction and checks runtime version and Microsoft signature, the portable folder uploads as a folder so the artifact download is one zip, an empty TAURI_CONFIG is removed before the build, and Android and Windows share the platform setup.',
  };
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = checkWindowsInstallerWorkflows(process.cwd());
  if (report.problems.length > 0) {
    console.error(`[verify:windows-installer] FAIL — ${report.problems.length} problem(s):`);
    for (const problem of report.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(report.summary);
}
