/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped asset and platform checks: image optimization spec ceilings and Windows installer icon.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  capCanvasDevicePixelRatio,
  clampCanvasDimensionsToAreaCeiling,
  computeScaledDimensions,
  getCanvasAreaCeiling,
  MAX_CANVAS_AREA_PX,
  MAX_CONSTRAINED_CANVAS_AREA_PX,
} from '../imageOptimizationSpec';

describe('imageOptimizationSpec canvas area ceilings & DPR caps', () => {
  it('defines 16M px standard ceiling and 3M px constrained ceiling', () => {
    expect(MAX_CANVAS_AREA_PX).toBe(16_000_000);
    expect(MAX_CONSTRAINED_CANVAS_AREA_PX).toBe(3_000_000);
    expect(getCanvasAreaCeiling(false)).toBe(16_000_000);
    expect(getCanvasAreaCeiling(true)).toBe(3_000_000);
  });

  it('clamps oversized canvas dimensions proportionally to stay within the area ceiling', () => {
    const ok = clampCanvasDimensionsToAreaCeiling(4000, 4000, MAX_CANVAS_AREA_PX);
    expect(ok).toEqual({ width: 4000, height: 4000, wasClamped: false });

    const ultraWide = clampCanvasDimensionsToAreaCeiling(10000, 3000, MAX_CANVAS_AREA_PX);
    expect(ultraWide.wasClamped).toBe(true);
    expect(ultraWide.width * ultraWide.height).toBeLessThanOrEqual(MAX_CANVAS_AREA_PX);
    expect(ultraWide.width).toBeGreaterThan(ultraWide.height);

    const constrained = clampCanvasDimensionsToAreaCeiling(
      3000,
      2000,
      MAX_CONSTRAINED_CANVAS_AREA_PX
    );
    expect(constrained.wasClamped).toBe(true);
    expect(constrained.width * constrained.height).toBeLessThanOrEqual(
      MAX_CONSTRAINED_CANVAS_AREA_PX
    );

    const edge = clampCanvasDimensionsToAreaCeiling(0, -10, 0);
    expect(edge.width).toBeGreaterThanOrEqual(1);
    expect(edge.height).toBeGreaterThanOrEqual(1);
  });

  it('applies area ceilings inside computeScaledDimensions when maxDimension alone exceeds ceiling', () => {
    const squareConstrained = computeScaledDimensions(
      4000,
      4000,
      2048,
      MAX_CONSTRAINED_CANVAS_AREA_PX
    );
    expect(squareConstrained.wasResized).toBe(true);
    expect(squareConstrained.width * squareConstrained.height).toBeLessThanOrEqual(
      MAX_CONSTRAINED_CANVAS_AREA_PX
    );
    expect(squareConstrained.width).toBe(squareConstrained.height);
  });

  it('caps devicePixelRatio at min(2, dpr || 1) and forces 1 when constrained', () => {
    expect(capCanvasDevicePixelRatio(3, false)).toBe(2);
    expect(capCanvasDevicePixelRatio(2, false)).toBe(2);
    expect(capCanvasDevicePixelRatio(1.5, false)).toBe(1.5);
    expect(capCanvasDevicePixelRatio(0, false)).toBe(1);
    expect(capCanvasDevicePixelRatio(undefined, false)).toBe(1);
    expect(capCanvasDevicePixelRatio(Number.NaN, false)).toBe(1);

    expect(capCanvasDevicePixelRatio(3, true)).toBe(1);
    expect(capCanvasDevicePixelRatio(2, true)).toBe(1);
  });
});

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

describe('WINDOWS-INSTALLER-ICON-1 installer wizard icon', () => {
  const ROOT = process.cwd();
  const SRC_TAURI = path.join(ROOT, 'desktop-wrapper/src-tauri');
  const APP_ICON = 'icons/icon.ico';

  function readConfig(relPath: string): TauriConfig {
    return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8')) as TauriConfig;
  }

  const KEEPER = readConfig('desktop-wrapper/src-tauri/tauri.conf.json');
  const ADMIN_TEST = readConfig('desktop-wrapper/src-tauri/tauri.admin-test.conf.json');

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
