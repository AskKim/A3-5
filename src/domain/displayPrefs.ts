/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saved display options — text-size presets (100% to 140%), the high-contrast
 * Barn Sunlight palette for reading outdoors, Calm Interface, and Privacy Blur (which masks private
 * text on screen for screenshots and screen shares without changing saved records).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Safe localStorage-backed display preferences plus the pure `maskIfPrivate` helper. Privacy Blur
 * is display-only: it sets `data-privacy-blur="true"` on `<html>` and never edits stored data.
 */

/** Supported root text-size presets. */
export type TextScalePreset = '100' | '112' | '125' | '140';

/** Ordered list of text-size presets for UI rendering and validation. */
export const TEXT_SCALE_PRESETS: readonly TextScalePreset[] = ['100', '112', '125', '140'] as const;

/** Saved display readability preferences. */
export interface DisplayAccessibilityPrefs {
  textScale: TextScalePreset;
  barnSunlight: boolean;
  calmInterface: boolean;
}

/** Combined display preferences: readability options plus Privacy Blur. */
export interface DisplayPrefs extends DisplayAccessibilityPrefs {
  readonly privacyBlur: boolean;
}

/** Unscoped localStorage key for display preferences. */
export const DISPLAY_PREFS_STORAGE_KEY = 'pedigree.displayPrefs.v1';

/** Default preferences — byte-identical to the app baseline (`100%`, sunlight OFF, calm OFF, blur OFF). */
export const DEFAULT_DISPLAY_PREFS: DisplayPrefs = {
  textScale: '100',
  barnSunlight: false,
  calmInterface: false,
  privacyBlur: false,
};

/** CSS root font-size multiplier per preset. */
export const TEXT_SCALE_MULTIPLIERS: Record<TextScalePreset, number> = {
  '100': 1,
  '112': 1.12,
  '125': 1.25,
  '140': 1.4,
};

/**
 * Barn Sunlight high-contrast palette tokens.
 * Every text, border, and focus colour clears WCAG AAA (>= 7:1) against white paper.
 */
export const BARN_SUNLIGHT_TOKENS = {
  canvas: '#FFFFFF',
  surface: '#FFFFFF',
  ink: '#111111',
  muted: '#2D2D2D',
  border: '#333333',
  primary: '#0B4F3A',
  accent: '#8A3B00',
  focus: '#003FCC',
} as const;

/**
 * Derived Barn Sunlight surfaces and state fills so every tint, button, and danger message
 * maintains >= 7:1 WCAG AAA contrast while high-contrast mode is active.
 */
export const BARN_SUNLIGHT_DERIVED_TOKENS = {
  subtle: '#F5F5F5',
  onPrimary: '#FFFFFF',
  primaryTint: '#EBF4F0',
  onAccent: '#FFFFFF',
  accentTint: '#FDF5EE',
  slateTint: '#EBF1FF',
  danger: '#990000',
  onDanger: '#FFFFFF',
} as const;

/** Type guard for valid text-size preset strings. */
function isTextScalePreset(value: unknown): value is TextScalePreset {
  return (
    value === '100' ||
    value === '112' ||
    value === '125' ||
    value === '140'
  );
}

/**
 * Validates and normalizes untrusted preference data.
 * Any missing, malformed, or unexpected values fall back silently to `DEFAULT_DISPLAY_PREFS`.
 */
export function normalizeDisplayPrefs(raw: unknown): DisplayPrefs {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_DISPLAY_PREFS };
  }
  const candidate = raw as Record<string, unknown>;
  return {
    textScale: isTextScalePreset(candidate.textScale)
      ? candidate.textScale
      : DEFAULT_DISPLAY_PREFS.textScale,
    barnSunlight:
      typeof candidate.barnSunlight === 'boolean'
        ? candidate.barnSunlight
        : DEFAULT_DISPLAY_PREFS.barnSunlight,
    calmInterface:
      typeof candidate.calmInterface === 'boolean'
        ? candidate.calmInterface
        : DEFAULT_DISPLAY_PREFS.calmInterface,
    privacyBlur: candidate.privacyBlur === true,
  };
}

/**
 * Safely parses a raw JSON string into normalized display preferences.
 * Invalid JSON or empty values fall back silently to `DEFAULT_DISPLAY_PREFS`.
 */
export function parseDisplayPrefsJson(raw: string | null | undefined): DisplayPrefs {
  if (typeof raw !== 'string' || raw.length === 0) {
    return { ...DEFAULT_DISPLAY_PREFS };
  }
  try {
    return normalizeDisplayPrefs(JSON.parse(raw));
  } catch {
    // Missing or corrupt saved data falls back to the empty/default value.
    return { ...DEFAULT_DISPLAY_PREFS };
  }
}

function getStorage(): Storage | null {
  const g = globalThis as unknown as { localStorage?: Storage };
  try {
    return g.localStorage || null;
  } catch {
    // Blocked storage access is a capability answer: no storage, so defaults apply.
    return null;
  }
}

export function loadDisplayPrefs(): DisplayPrefs {
  try {
    const st = getStorage();
    const raw = st && st.getItem(DISPLAY_PREFS_STORAGE_KEY);
    return raw ? normalizeDisplayPrefs(JSON.parse(raw)) : DEFAULT_DISPLAY_PREFS;
  } catch {
    // Unreadable or blocked prefs must not break the screen: defaults apply.
    return DEFAULT_DISPLAY_PREFS;
  }
}

export function saveDisplayPrefs(patch: Partial<DisplayPrefs>): DisplayPrefs {
  const current = loadDisplayPrefs();
  const next = normalizeDisplayPrefs({ ...current, ...patch });
  try {
    const st = getStorage();
    if (st) st.setItem(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Blocked storage keeps the pref in memory only.
  }
  return next;
}

export function applyPrivacyBlurToDocument(enabled: boolean, doc?: Document): void {
  const root = (doc ?? (globalThis as unknown as { document?: Document }).document)?.documentElement;
  if (!root) return;
  enabled ? root.setAttribute('data-privacy-blur', 'true') : root.removeAttribute('data-privacy-blur');
}

/** Masks a plain-text string with dots when Privacy Blur is on; empty text stays empty. */
export function maskIfPrivate(text: string, enabled: boolean): string {
  return enabled && text.trim() ? '••••' : text;
}
