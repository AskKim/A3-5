/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cleans log text before it is shown or saved, shared by toasts, the ring buffer and the emergency trace.
 * PART 2 — FOR AI / DEVELOPERS: Log-string sanitization shared by toasts, the ring buffer and the emergency trace.
 */

export function sanitizeLogString(raw: unknown, maxLen: number): string {
  let str: string;
  if (typeof raw === 'string') {
    str = raw;
  } else if (raw instanceof Error) {
    str = `${raw.name}: ${raw.message}`;
  } else {
    try {
      str = JSON.stringify(raw);
    } catch {
      // Fallback: unserializable log value falls back to String() without logging.
      str = String(raw ?? '');
    }
  }
  // Scrub large base64 data URIs so logs never cause memory bloat
  str = str.replace(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]{80,}/g, '[image-data-uri omitted]');
  if (str.length > maxLen) {
    return `${str.slice(0, maxLen)}… [truncated]`;
  }
  return str;
}
