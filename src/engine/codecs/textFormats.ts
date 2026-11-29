/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes small standard text formats correctly, such as iCalendar entries and spreadsheet rows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared Pure Text-Format Encoders (`@engine/codecs/textFormats`).
 *
 * Single source of truth for RFC-4180 CSV cell escaping and RFC-5545 iCalendar text/alarm
 * encoding, consumed by both `@features/*` modules and the Alpha 2 domain facades so the two
 * code paths can never drift. Zero domain terms, zero DOM dependencies.
 */

/**
 * CSV cell escaping lives in `./csvCells` so boot-reachable importers do not pull this module's
 * downstream sanitization graph (and its `fflate` import) into the boot closure.
 */
export {
  CSV_UTF8_BOM,
  DEFAULT_CSV_CELL_MAX_LENGTH,
  escapeCsvCell,
  escapeCsvCellWithLimit,
} from './csvCells';

/** Escapes RFC 5545 text values (backslashes, newlines, semicolons, commas). */
export function escapeIcsText(value: string): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/** Formats an RFC 5545 `VALARM` `TRIGGER` duration for `minutesBefore` >= 0. */
export function formatIcsAlarmTrigger(minutesBefore: number): string {
  const safeMinutes = Math.max(0, Math.round(Number(minutesBefore) || 0));
  if (safeMinutes === 0) return 'PT0S';
  if (safeMinutes % 1440 === 0) return `-P${safeMinutes / 1440}D`;
  if (safeMinutes % 60 === 0) return `-PT${safeMinutes / 60}H`;
  return `-PT${safeMinutes}M`;
}
