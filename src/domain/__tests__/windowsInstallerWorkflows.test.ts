/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the Windows installer workflow guard. It proves the guard passes
 *   on the real workflows and fails when the WebView2 pin, hash-before-extract order, runtime
 *   version check, signature check, single shared source, admin-test split or action pins break.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused suite for `scripts/verify-windows-installer.ts`. Each case copies the real workflow
 * files into a throwaway directory, mutates one rule, and calls the exported pure function
 * `checkWindowsInstallerWorkflows(root)` in this process.
 */

import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkWindowsInstallerWorkflows } from '../../../scripts/verify-windows-installer';

const ROOT = process.cwd();
const FILES = [
  '.github/workflows/build-windows-installer.yml',
  '.github/workflows/build-windows-admin-test.yml',
  '.github/workflows/reusable-windows-installer.yml',
  '.github/workflows/reusable-platform-setup.yml',
  '.github/workflows/build-android-apk.yml',
];

function fixture(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'windows-installer-guard-'));
  for (const relPath of FILES) {
    const target = path.join(dir, relPath);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(ROOT, relPath), target);
  }
  return dir;
}

function mutate(dir: string, relPath: string, change: (text: string) => string): void {
  const file = path.join(dir, relPath);
  writeFileSync(file, change(readFileSync(file, 'utf8')));
}

function problems(dir: string): string {
  return checkWindowsInstallerWorkflows(dir).problems.join('\n');
}

describe('verify:windows-installer guard', () => {
  it('passes on the real workflows', () => {
    const report = checkWindowsInstallerWorkflows(ROOT);
    expect(report.problems).toEqual([]);
    expect(report.summary).toContain('[verify:windows-installer] PASS');
  });

  it('fails when a moving WebView2 latest URL returns', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/reusable-windows-installer.yml', (text) =>
      text.replace(
        'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/23187849-6448-4ddb-a795-f73e2e5381e5/Microsoft.WebView2.FixedVersionRuntime.159.0.4402.55.x64.cab',
        'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/latest/Microsoft.WebView2.FixedVersionRuntime.x64.cab'
      )
    );
    expect(problems(dir)).toContain('latest');
  });

  it('fails when the SHA-256 check runs after extraction', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/reusable-windows-installer.yml', (text) => {
      const hashLine = '          $actualHash = (Get-FileHash -Path $cab -Algorithm SHA256).Hash.ToLowerInvariant()\n';
      const extractLine = '          expand.exe $cab -F:* $extractDir | Out-Null\n';
      return text.replace(hashLine, '').replace(extractLine, `${extractLine}${hashLine}`);
    });
    expect(problems(dir)).toContain('before expand.exe');
  });

  it('fails when the runtime version check is missing', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/reusable-windows-installer.yml', (text) =>
      text.replace('$exe.VersionInfo.ProductVersion -notlike "$env:WEBVIEW2_RUNTIME_VERSION*"', '$exe.VersionInfo.ProductVersion -notlike "*"')
    );
    expect(problems(dir)).toContain('ProductVersion');
  });

  it('fails when the Microsoft signature check is missing', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/reusable-windows-installer.yml', (text) =>
      text.replace('$sig = Get-AuthenticodeSignature -FilePath $exe.FullName', '$sig = $null')
    );
    expect(problems(dir)).toContain('Authenticode');
  });

  it('fails when a Windows caller stops using the one shared workflow', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/build-windows-admin-test.yml', (text) =>
      text.replace('uses: ./.github/workflows/reusable-windows-installer.yml', 'uses: ./.github/workflows/other.yml')
    );
    expect(problems(dir)).toContain('one source');
  });

  it('fails when the admin-test caller loses its dev proof or the keeper caller gains one', () => {
    const adminDir = fixture();
    mutate(adminDir, '.github/workflows/build-windows-admin-test.yml', (text) =>
      text.replace('\n      dev-pages-repo: AskKim/A3-5', '\n      dev-pages-repo: ""')
    );
    expect(problems(adminDir)).toContain('dev-pages-repo: AskKim/A3-5');

    const keeperDir = fixture();
    mutate(keeperDir, '.github/workflows/build-windows-installer.yml', (text) =>
      text.replace(
        'uses: ./.github/workflows/reusable-windows-installer.yml',
        'uses: ./.github/workflows/reusable-windows-installer.yml\n    with:\n      dev-pages-repo: AskKim/A3-5'
      )
    );
    expect(problems(keeperDir)).toContain('must not name DEV_PAGES_REPO');
  });

  it('fails when an action is pinned to a moving tag instead of a commit SHA', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/reusable-windows-installer.yml', (text) =>
      text.replace(
        'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7',
        'uses: actions/checkout@v7'
      )
    );
    expect(problems(dir)).toContain('not pinned to a 40-character commit SHA');
  });

  it('WINDOWS-PORTABLE-DOUBLE-ZIP-1 fails when the portable folder is zipped before upload', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/reusable-windows-installer.yml', (text) =>
      text
        .replace(
          '      - name: Upload portable folder artifact',
          '          Compress-Archive -Path "portable/$env:PORTABLE_DIR" -DestinationPath "portable/$env:PORTABLE_ZIP" -Force\n\n      - name: Upload portable folder artifact'
        )
        .replace('path: portable/${{ inputs.portable-dir }}', 'path: portable/${{ inputs.portable-zip }}')
    );
    const found = problems(dir);
    expect(found).toContain('Compress-Archive');
    expect(found).toContain('portable folder');
  });

  it('WINDOWS-PORTABLE-DOUBLE-ZIP-1 fails when a caller still passes portable-zip', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/build-windows-admin-test.yml', (text) =>
      text.replace(
        '      portable-dir: pedigree-desktop-admin-test',
        '      portable-dir: pedigree-desktop-admin-test\n      portable-zip: pedigree-desktop-windows-admin-test.zip'
      )
    );
    expect(problems(dir)).toContain('must not pass portable-zip');
  });

  it('WIN-INSTALLER-EMPTY-TAURI-CONFIG-1 fails when the keeper caller passes tauri-config', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/build-windows-installer.yml', (text) =>
      text.replace(
        'uses: ./.github/workflows/reusable-windows-installer.yml',
        'uses: ./.github/workflows/reusable-windows-installer.yml\n    with:\n      tauri-config: ""'
      )
    );
    expect(problems(dir)).toContain('must not pass tauri-config');
  });

  it('WIN-INSTALLER-EMPTY-TAURI-CONFIG-1 fails on the old build step that leaves TAURI_CONFIG empty', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/reusable-windows-installer.yml', (text) =>
      text.replace(
        '          if ([string]::IsNullOrWhiteSpace($env:TAURI_CONFIG)) {\n            Remove-Item Env:TAURI_CONFIG -ErrorAction SilentlyContinue\n          }\n',
        ''
      )
    );
    const found = problems(dir);
    expect(found).toContain('IsNullOrWhiteSpace');
    expect(found).toContain('empty TAURI_CONFIG');
  });

  it('fails when Android stops calling the shared platform setup', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/build-android-apk.yml', (text) =>
      text.replace('uses: ./.github/workflows/reusable-platform-setup.yml', 'uses: ./.github/workflows/other.yml')
    );
    expect(problems(dir)).toContain('build-android-apk.yml must call');
  });
});
