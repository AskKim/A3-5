/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Creates QR codes offline and builds the links inside them, so a printed card can open a record. It does not transfer records between phones — that feature is not built.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript ISO/IEC 18004 QR Code Generator & Deep-Link Builder (`src/domain/qrCode.ts`).
 *
 * Generates 100% offline, zero-dependency scannable QR codes (Versions 1–14, Byte mode,
 * EC Level M with automatic EC-L fallback for long URLs) as crisp single-path inline `<svg>`
 * strings suitable for 4"x2.25" thermal cage labels, 8-up US Letter cage card sheets,
 * and on-screen previews.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) or Node imports.
 */

import type { Animal, CageLocation } from './models';
import {
  buildQueryDeepLink,
  computeReedSolomonRemainder,
  encodeQrMatrix,
  normalizeAppBaseUrl as normalizeEngineAppBaseUrl,
  renderQrSvg as renderEngineQrSvg,
  type QrSvgOptions,
} from '@engine/primitives/qrCodec';

export { computeReedSolomonRemainder, encodeQrMatrix, type QrSvgOptions };

/**
 * App-side guard until the engine codec validates schemes itself (batch 12): only http(s)
 * or scheme-relative/relative bases may enter a printed QR link.
 */
export function normalizeAppBaseUrl(appBaseUrl: string | undefined): string {
  const base = normalizeEngineAppBaseUrl(appBaseUrl);
  if (!base) return '';
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(base);
  if (scheme && !/^https?$/i.test(scheme[1])) return '';
  return base;
}

/** Finite, clamped QR geometry: NaN/Infinity from a caller must not reach the SVG. */
export function renderQrSvg(text: string, options?: QrSvgOptions): string {
  const quietZone = Number.isFinite(options?.quietZone)
    ? Math.min(16, Math.max(2, Math.round(options?.quietZone as number)))
    : 4;
  const sizePx = Number.isFinite(options?.sizePx)
    ? Math.min(2048, Math.max(32, Math.round(options?.sizePx as number)))
    : 96;
  return renderEngineQrSvg(text, { ...options, quietZone, sizePx });
}

/**
 * Builds a scannable local PWA deep link pointing straight to an animal's profile inside Herd.
 */
export function buildAnimalProfileDeepLink(
  appBaseUrl: string | undefined,
  animal: Pick<Animal, 'id' | 'species'>
): string {
  const id = (animal.id || '').trim();
  if (!id) return '';
  return buildQueryDeepLink(normalizeAppBaseUrl(appBaseUrl), [
    ['route', 'herd'],
    ['species', animal.species],
    ['animalId', id],
  ]);
}

/**
 * Builds a scannable local PWA deep link pointing straight to a cage/pen card on the Facility Board.
 */
export function buildCageBoardDeepLink(
  appBaseUrl: string | undefined,
  cage: Pick<CageLocation, 'id' | 'species'>
): string {
  const id = (cage.id || '').trim();
  if (!id) return '';
  return buildQueryDeepLink(normalizeAppBaseUrl(appBaseUrl), [
    ['route', 'dashboard'],
    ['species', cage.species],
    ['cageId', id],
  ]);
}

export { parseAppDeepLinkParams, type AppDeepLinkTarget } from './deepLinkRoutes';
