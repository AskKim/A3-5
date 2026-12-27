/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the optional farm-name / year watermark label and its overlay markup for shared cards.
 * PART 2 — FOR AI / DEVELOPERS: Pure, deterministic photo-watermark text and HTML helpers (`src/domain/photoWatermark.ts`).
 *
 * Pure TypeScript, zero browser DOM (`window`, `document`) calls. The watermark is a text/CSS overlay only;
 * it never reads, rewrites or re-encodes stored photo bytes.
 */

import { escapeSafeHtml } from './inputSanitization';

export const PHOTO_WATERMARK_MAX_CHARS = 48;

export type PhotoWatermarkPosition = 'bottom-right' | 'bottom-left' | 'diagonal-subtle';

export interface PhotoWatermarkOptions {
  enabled: boolean;
  customText: string;
  includeYear: boolean;
  position: PhotoWatermarkPosition;
}

export interface WatermarkLabelInput {
  farmName?: string;
  includeYear?: boolean;
  year?: number | string;
  customText?: string;
}

export const DEFAULT_PHOTO_WATERMARK_OPTIONS: Readonly<PhotoWatermarkOptions> = Object.freeze({
  enabled: false,
  customText: '',
  includeYear: true,
  position: 'bottom-right',
});

export const PHOTO_WATERMARK_POSITIONS: readonly {
  readonly value: PhotoWatermarkPosition;
  readonly label: string;
}[] = Object.freeze([
  { value: 'bottom-right', label: 'Bottom Right' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'diagonal-subtle', label: 'Diagonal Subtle' },
]);

function sanitizeWithLimit(text: unknown, maxChars: number): string {
  const plain = String(text ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.slice(0, Math.max(0, maxChars)).trim();
}

/**
 * Trims, flattens, strips HTML tag syntax and caps text at 48 characters.
 * The result is plain text safe for text rendering and for HTML escaping.
 */
export function sanitizeWatermarkText(text: unknown): string {
  return sanitizeWithLimit(text, PHOTO_WATERMARK_MAX_CHARS);
}

function resolveWatermarkYear(year: number | string | undefined): string {
  const numeric = typeof year === 'string' ? Number(year.trim()) : year;
  if (typeof numeric === 'number' && Number.isFinite(numeric)) {
    const whole = Math.trunc(numeric);
    if (whole >= 1000 && whole <= 9999) return String(whole);
  }
  return String(new Date().getFullYear());
}

/**
 * Builds the watermark text: custom override first, then farm name, then the neutral fallback "Pedigree".
 * The optional year is appended inside the 48-character cap.
 */
export function buildWatermarkLabel(input: WatermarkLabelInput = {}): string {
  const custom = sanitizeWatermarkText(input.customText);
  const farm = sanitizeWatermarkText(input.farmName);
  const includeYear = input.includeYear !== false;
  const yearPart = includeYear ? resolveWatermarkYear(input.year) : '';
  const baseLimit = includeYear
    ? PHOTO_WATERMARK_MAX_CHARS - yearPart.length - 1
    : PHOTO_WATERMARK_MAX_CHARS;
  const base = sanitizeWithLimit(custom || farm || 'Pedigree', baseLimit);
  return includeYear ? sanitizeWatermarkText(`${base} ${yearPart}`) : base;
}

const OVERLAY_BASE_STYLE =
  'position:absolute;z-index:2;pointer-events:none;max-width:calc(100% - 12px);' +
  'font:700 10px/1.3 ui-monospace,monospace;letter-spacing:.05em;text-transform:uppercase;' +
  'color:#fff;background:rgba(0,0,0,.42);padding:2px 6px;border-radius:4px;' +
  'text-shadow:0 1px 2px rgba(0,0,0,.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' +
  'print-color-adjust:exact;-webkit-print-color-adjust:exact;';

const OVERLAY_POSITION_STYLE: Readonly<Record<PhotoWatermarkPosition, string>> = Object.freeze({
  'bottom-right': 'right:6px;bottom:6px;',
  'bottom-left': 'left:6px;bottom:6px;',
  'diagonal-subtle':
    'left:50%;top:50%;transform:translate(-50%,-50%) rotate(-22deg);max-width:95%;' +
    'background:transparent;color:rgba(255,255,255,.8);',
});

/**
 * Returns one decorative watermark overlay span. The caller wraps a positioned photo container
 * (`.photo-wrap` or the portrait wrapper); the stored image and its data URL are never changed.
 */
export function buildPhotoWatermarkOverlayHtml(
  label: string,
  position: PhotoWatermarkPosition = 'bottom-right'
): string {
  const safeLabel = sanitizeWatermarkText(label);
  if (!safeLabel) return '';
  const style = OVERLAY_BASE_STYLE + (OVERLAY_POSITION_STYLE[position] ?? OVERLAY_POSITION_STYLE['bottom-right']);
  return `<span class="photo-watermark" aria-hidden="true" style="${style}">${escapeSafeHtml(safeLabel)}</span>`;
}

/** Builds the card overlay from saved options; off or blank returns an empty string. */
export function buildCardWatermarkHtml(
  options: PhotoWatermarkOptions | null | undefined,
  farmName: string
): string {
  if (options?.enabled !== true) return '';
  const label = buildWatermarkLabel({
    farmName,
    customText: options.customText,
    includeYear: options.includeYear,
  });
  return buildPhotoWatermarkOverlayHtml(label, options.position);
}
