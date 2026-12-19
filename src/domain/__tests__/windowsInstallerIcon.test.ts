/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Windows installer icon guards (`src/domain/__tests__/windowsInstallerIcon.test.ts`).
 *
 * PART 1 — FOR HUMANS: Pins the Windows installer icon to the app's own multi-size `icon.ico`
 * so the NSIS setup/uninstaller and the MSI/app icon cannot silently fall back to the default
 * generic installer icon.
 *
 * PART 2 — FOR AI / DEVELOPERS: Reads the Tauri v2 configs on disk. Tauri v2 has
 * `bundle.windows.nsis.installerIcon` / `uninstallerIcon`; its WiX/MSI config has no icon key
 * and uses the `.ico` from `bundle.icon` (which already includes `icons/icon.ico`). The admin-test
 * config only overrides `productName` and `identifier`, so it inherits the base bundle config.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SRC_TAURI = path.join(ROOT, 'desktop-wrapper/src-tauri');
const APP_ICON = 'icons/icon.ico';

interface TauriConfig {
  bundle?: {
    icon?: string[];
    targets?: string[];
    windows?: {
      nsis?: {
        installerIcon?: string;
        uninstallerIcon?: string;
      };
      wix?: Record<string, unknown>;
    };
  };
}

function readConfig(relPath: string): TauriConfig {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8')) as TauriConfig;
}

const KEEPER = readConfig('desktop-wrapper/src-tauri/tauri.conf.json');
const ADMIN_TEST = readConfig('desktop-wrapper/src-tauri/tauri.admin-test.conf.json');

describe('WINDOWS-INSTALLER-ICON-1 installer wizard icon', () => {
  it('WINDOWS-INSTALLER-ICON-1 points the NSIS installer and uninstaller icons at the app icon', () => {
    const nsis = KEEPER.bundle?.windows?.nsis;
    expect(nsis?.installerIcon).toBe(APP_ICON);
    expect(nsis?.uninstallerIcon).toBe(APP_ICON);
    expect(
      fs.statSync(path.join(SRC_TAURI, nsis!.installerIcon!)).isFile()
    ).toBe(true);
    expect(fs.statSync(path.join(SRC_TAURI, nsis!.uninstallerIcon!)).isFile()).toBe(true);
  });

  it('WINDOWS-INSTALLER-ICON-1 keeps the admin-test build on the same installer icon', () => {
    const adminNsis = ADMIN_TEST.bundle?.windows?.nsis;
    const keeperNsis = KEEPER.bundle?.windows?.nsis;
    expect(adminNsis?.installerIcon ?? keeperNsis?.installerIcon).toBe(APP_ICON);
    expect(adminNsis?.uninstallerIcon ?? keeperNsis?.uninstallerIcon).toBe(APP_ICON);
    const effectiveIcons = ADMIN_TEST.bundle?.icon ?? KEEPER.bundle?.icon;
    expect(effectiveIcons).toContain(APP_ICON);
  });

  it('WINDOWS-INSTALLER-ICON-1 uses the app multi-size icon.ico for MSI and the installed app', () => {
    expect(KEEPER.bundle?.targets).toEqual(expect.arrayContaining(['nsis', 'msi']));
    // Tauri v2 WiX config has no installer icon field; MSI ProductIcon comes from bundle.icon's .ico.
    expect(KEEPER.bundle?.icon).toContain(APP_ICON);
    expect(KEEPER.bundle?.windows?.wix).not.toHaveProperty('installerIcon');
    expect(KEEPER.bundle?.windows?.wix).not.toHaveProperty('iconPath');

    const icon = fs.readFileSync(path.join(SRC_TAURI, APP_ICON));
    const favicon = fs.readFileSync(path.join(ROOT, 'public/favicon.ico'));
    // Same bytes as the app's public favicon, not Tauri's generic red-black arc icon.
    expect(icon.equals(favicon)).toBe(true);
    expect(icon.readUInt16LE(0)).toBe(0);
    expect(icon.readUInt16LE(2)).toBe(1);
    const count = icon.readUInt16LE(4);
    expect(count).toBeGreaterThanOrEqual(3);
    const sizes: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const width = icon[entry] || 256;
      const height = icon[entry + 1] || 256;
      const bytes = icon.readUInt32LE(entry + 8);
      const offset = icon.readUInt32LE(entry + 12);
      expect(width).toBe(height);
      expect(offset + bytes).toBeLessThanOrEqual(icon.length);
      // Each entry is a PNG image inside the ICO container.
      expect(icon.subarray(offset, offset + 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
        true
      );
      sizes.push(width);
    }
    expect(sizes).toEqual(expect.arrayContaining([16, 32, 48]));
  });
});
