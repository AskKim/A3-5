/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Local display preferences that change how screens look without changing
 * saved records. Privacy Blur masks private text on screen for screenshots and screen shares.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Safe localStorage-backed display preferences plus the pure `maskIfPrivate` helper. Privacy Blur
 * is display-only: it sets `data-privacy-blur="true"` on `<html>` and never edits stored data.
 */

export const DISPLAY_PREFS_STORAGE_KEY = 'pedigree.displayPrefs.v1';

export interface DisplayPrefs {
  readonly privacyBlur: boolean;
}

export const DEFAULT_DISPLAY_PREFS: DisplayPrefs = { privacyBlur: false };

export function normalizeDisplayPrefs(raw: unknown): DisplayPrefs {
  return { privacyBlur: !!raw && (raw as { privacyBlur?: unknown }).privacyBlur === true };
}

function getStorage(): Storage | null {
  const g = globalThis as unknown as { window?: { localStorage?: Storage }; localStorage?: Storage };
  try {
    const w = g.window;
    return (w && w.localStorage) || g.localStorage || null;
  } catch {
    // Blocked storage access is a capability answer: no storage, so defaults apply.
    return null;
  }
}

export function loadDisplayPrefs(): DisplayPrefs {
  try {
    const st = getStorage();
    const raw = st && st.getItem(DISPLAY_PREFS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return { privacyBlur: !!parsed && (parsed as { privacyBlur?: unknown }).privacyBlur === true };
  } catch {
    // Unreadable or blocked prefs must not break the screen: default Privacy Blur to off.
    return DEFAULT_DISPLAY_PREFS;
  }
}

export function saveDisplayPrefs(patch: Partial<DisplayPrefs>): DisplayPrefs {
  const prev = loadDisplayPrefs();
  const next: DisplayPrefs = {
    privacyBlur: patch.privacyBlur === undefined ? prev.privacyBlur : patch.privacyBlur === true,
  };
  try {
    const st = getStorage();
    if (st) st.setItem(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Blocked storage keeps the pref in memory only.
  }
  return next;
}

export function applyPrivacyBlurToDocument(enabled: boolean): void {
  const g = globalThis as unknown as { document?: { documentElement?: Element } };
  const d = g.document;
  const root = d && d.documentElement;
  if (!root) return;
  enabled ? root.setAttribute('data-privacy-blur', 'true') : root.removeAttribute('data-privacy-blur');
}

/** Masks a plain-text string with dots when Privacy Blur is on; empty text stays empty. */
export function maskIfPrivate(text: string, enabled: boolean): string {
  return enabled && text.trim().length > 0 ? '••••' : text;
}
