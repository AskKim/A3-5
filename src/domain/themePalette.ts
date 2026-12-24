/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The colour palette, and the maths behind the custom colour picker.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Theme Palette & Custom Color Picker Engine.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript color math with zero browser DOM (`window`, `document`) calls.
 * Computes full Light ("Warm Parchment & Copper") and Dark ("Original Woodland & Copper")
 * token sets, plus automatic WCAG contrast text and surface tints when users pick custom hex colors.
 */

import {
  computeRelativeLuminance,
  mixHexColor,
  pickReadableContrastInk,
  resolveSemanticThemeCssVariables,
  type SemanticCssVariableTokenNames,
} from '@engine/primitives/themeColor';

export interface CustomThemeColors {
  lightPrimary?: string;
  lightAccent?: string;
  lightMale?: string;
  lightCanvas?: string;
  lightSurface?: string;
  darkPrimary?: string;
  darkAccent?: string;
  darkMale?: string;
  darkCanvas?: string;
  darkSurface?: string;
}

interface ThemePresetOption {
  id: string;
  name: string;
  description: string;
  colors: CustomThemeColors;
}

export const DEFAULT_WARM_THEME_COLORS: Required<CustomThemeColors> = {
  // Warm Parchment & Copper (Light)
  lightPrimary: '#2D5E3F',
  lightAccent: '#8C3F20',
  lightMale: '#366685',
  lightCanvas: '#F2E9DA',
  lightSurface: '#FAF5EB',
  // Original Woodland & Copper (Dark — matched to original demo screenshots)
  darkPrimary: '#8DD6A3',
  darkAccent: '#783519',
  darkMale: '#88C0E6',
  darkCanvas: '#0F1611',
  darkSurface: '#172219',
};

const ACCESSIBLE_HIGH_CONTRAST_COLORS: Required<CustomThemeColors> = {
  // Warm High Contrast (Light)
  lightPrimary: '#1E5A34',
  lightAccent: '#8A2F12',
  lightMale: '#1C4D6B',
  lightCanvas: '#F7F1E5',
  lightSurface: '#FFFBF4',
  // High Contrast Woodland (Dark)
  darkPrimary: '#B4F0C6',
  darkAccent: '#8F3618',
  darkMale: '#A9D8F5',
  darkCanvas: '#0A110D',
  darkSurface: '#121B15',
};

const WORKSPACE_CSS_TOKEN_NAMES: SemanticCssVariableTokenNames = {
  canvas: '--workspace-canvas',
  surface: '--workspace-surface',
  subtle: '--workspace-subtle',
  border: '--workspace-border',
  controlBorder: '--workspace-control-border',
  ink: '--workspace-ink',
  muted: '--workspace-muted',
  primary: '--workspace-sage',
  onPrimary: '--workspace-on-sage',
  primaryTint: '--workspace-sage-tint',
  accentFill: '--workspace-accent-fill',
  accentOnFill: '--workspace-accent-on-fill',
  accentButton: '--workspace-terracotta-button',
  accentText: '--workspace-terracotta',
  accentTint: '--workspace-terracotta-tint',
  placeholder: '--workspace-placeholder',
  secondary: '--workspace-slate',
  secondaryTint: '--workspace-slate-tint',
  danger: '--workspace-danger',
  onDanger: '--workspace-on-danger',
};

export const WARM_THEME_PRESETS: ThemePresetOption[] = [
  {
    id: 'original-woodland',
    name: 'Original Woodland & Copper',
    description: 'Deep moss woodland dark mode and sun-warmed parchment light mode with copper accents.',
    colors: { ...DEFAULT_WARM_THEME_COLORS },
  },
  {
    id: 'nz-red-heritage',
    name: 'Heritage Red',
    description: 'Rich rufus-mahogany accents paired with warm cedar dark surfaces and cream linen.',
    colors: {
      lightPrimary: '#9E3D22',
      lightAccent: '#6E4B26',
      lightMale: '#35607A',
      lightCanvas: '#F4EAE0',
      lightSurface: '#FCF6F0',
      darkPrimary: '#F09A79',
      darkAccent: '#69321E',
      darkMale: '#88BBD9',
      darkCanvas: '#171210',
      darkSurface: '#231B18',
    },
  },
  {
    id: 'harvest-ochre',
    name: 'Harvest Meadow & Ochre',
    description: 'Warm golden-ochre active tabs with botanical olive-sage actions and oat surfaces.',
    colors: {
      lightPrimary: '#3A6338',
      lightAccent: '#9A601E',
      lightMale: '#3B6680',
      lightCanvas: '#F3EBDC',
      lightSurface: '#FBF7EE',
      darkPrimary: '#A4D88C',
      darkAccent: '#754A18',
      darkMale: '#8BC2DE',
      darkCanvas: '#121610',
      darkSurface: '#1B2117',
    },
  },
  {
    id: 'espresso-homestead',
    name: 'Homestead Espresso & Sage',
    description: 'Warm walnut-espresso dark canvas and honeyed parchment light mode.',
    colors: {
      lightPrimary: '#2F5D46',
      lightAccent: '#824328',
      lightMale: '#3B6582',
      lightCanvas: '#EFE5D6',
      lightSurface: '#F9F3EA',
      darkPrimary: '#88D1A8',
      darkAccent: '#703A22',
      darkMale: '#8BBEE0',
      darkCanvas: '#161310',
      darkSurface: '#211D18',
    },
  },
  {
    id: 'accessible-high-contrast',
    name: 'Accessible High Contrast',
    description: 'Light and dark colours tuned so every text pair reaches WCAG AA and control borders reach 3:1.',
    colors: { ...ACCESSIBLE_HIGH_CONTRAST_COLORS },
  },
];

/**
 * Linearly mixes two `#RRGGBB` colors (`weight` 0 = `hexA`, 1 = `hexB`).
 */
export function mixHex(hexA: string, hexB: string, weight: number): string {
  return mixHexColor(hexA, hexB, weight);
}

/**
 * Computes WCAG relative luminance (0 = black, 1 = white) to pick readable foreground ink.
 */
export function relativeLuminance(hex: string): number {
  return computeRelativeLuminance(hex);
}

/**
 * Picks warm dark espresso or warm cream text for crisp contrast on any user-chosen button fill.
 */
function pickContrastInk(bgHex: string): string {
  return pickReadableContrastInk(bgHex, '#0D2616', '#FFF8F0');
}

function contrastRatioBetween(a: string, b: string): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * True only when the stored colours match the Accessible High Contrast preset exactly (all ten hex
 * values, case-insensitive). No settings field marks the preset: hand-editing any colour leaves it
 * and falls back to the normal alpha-1 formulas.
 */
function isAccessibleHighContrastColors(custom?: CustomThemeColors): boolean {
  if (!custom) return false;
  const keys: (keyof CustomThemeColors)[] = [
    'lightPrimary',
    'lightAccent',
    'lightMale',
    'lightCanvas',
    'lightSurface',
    'darkPrimary',
    'darkAccent',
    'darkMale',
    'darkCanvas',
    'darkSurface',
  ];
  return keys.every((key) => {
    const value = custom[key];
    return (
      typeof value === 'string' &&
      value.toUpperCase() === ACCESSIBLE_HIGH_CONTRAST_COLORS[key].toUpperCase()
    );
  });
}

/**
 * Smallest mix from `start` toward `end` that keeps `minRatio` against every background. Used only
 * by the Accessible High Contrast preset so its derived tones clear the WCAG floors with headroom.
 */
function mixMeetingContrast(
  start: string,
  end: string,
  backgrounds: readonly string[],
  minRatio: number
): string {
  const meets = (candidate: string): boolean =>
    backgrounds.every((bg) => contrastRatioBetween(candidate, bg) + 1e-9 >= minRatio);
  if (meets(start)) return start;
  if (!meets(end)) return end;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    if (meets(mixHexColor(start, end, mid))) {
      high = mid;
    } else {
      low = mid;
    }
  }
  return mixHexColor(start, end, high);
}

/**
 * Resolves the complete CSS variable map for the active `themeMode` and `customColors`.
 */
export function resolveThemeCssVariables(
  themeMode: 'light' | 'dark',
  custom?: CustomThemeColors
): Record<string, string> {
  const vars = resolveSemanticThemeCssVariables(
    themeMode,
    custom
      ? {
          lightPrimary: custom.lightPrimary,
          lightAccent: custom.lightAccent,
          lightSecondary: custom.lightMale,
          lightCanvas: custom.lightCanvas,
          lightSurface: custom.lightSurface,
          darkPrimary: custom.darkPrimary,
          darkAccent: custom.darkAccent,
          darkSecondary: custom.darkMale,
          darkCanvas: custom.darkCanvas,
          darkSurface: custom.darkSurface,
        }
      : undefined,
    {
      defaults: {
        lightPrimary: DEFAULT_WARM_THEME_COLORS.lightPrimary,
        lightAccent: DEFAULT_WARM_THEME_COLORS.lightAccent,
        lightSecondary: DEFAULT_WARM_THEME_COLORS.lightMale,
        lightCanvas: DEFAULT_WARM_THEME_COLORS.lightCanvas,
        lightSurface: DEFAULT_WARM_THEME_COLORS.lightSurface,
        darkPrimary: DEFAULT_WARM_THEME_COLORS.darkPrimary,
        darkAccent: DEFAULT_WARM_THEME_COLORS.darkAccent,
        darkSecondary: DEFAULT_WARM_THEME_COLORS.darkMale,
        darkCanvas: DEFAULT_WARM_THEME_COLORS.darkCanvas,
        darkSurface: DEFAULT_WARM_THEME_COLORS.darkSurface,
      },
      tokenNames: WORKSPACE_CSS_TOKEN_NAMES,
    }
  );
  // Decision 2026-12-24-add-accessible-high-contrast-palette: the Accessible High Contrast preset
  // derives its own tones so every text pair clears 4.6:1 and every border clears 3.1:1 in both
  // modes. Every other palette keeps the alpha-1 branch below unchanged.
  if (isAccessibleHighContrastColors(custom)) {
    const canvas = vars['--workspace-canvas'];
    const surface = vars['--workspace-surface'];
    const primary = vars['--workspace-sage'];
    const accentFill = vars['--workspace-accent-fill'];
    const secondary = vars['--workspace-slate'];
    const isDarkMode = themeMode === 'dark';
    const ink = isDarkMode ? '#EFECE4' : '#241E18';
    const subtle = isDarkMode
      ? mixHexColor(surface, ink, 0.08)
      : mixHexColor(canvas, ink, 0.07);
    const sageTint = mixHexColor(surface, primary, 0.16);
    const terracottaTint = mixHexColor(surface, accentFill, isDarkMode ? 0.28 : 0.14);
    const slateTint = mixHexColor(surface, secondary, isDarkMode ? 0.16 : 0.14);
    const textBackgrounds = [canvas, surface, subtle, sageTint, terracottaTint, slateTint];
    const muted = mixMeetingContrast(surface, ink, textBackgrounds, 4.65);
    const placeholder = mixMeetingContrast(surface, ink, [canvas, surface], 4.65);
    const border = mixMeetingContrast(surface, ink, textBackgrounds, 3.15);
    const terracottaText = isDarkMode
      ? mixMeetingContrast(accentFill, '#FFD9C4', [canvas, surface, terracottaTint], 4.65)
      : mixMeetingContrast(accentFill, '#2B0D05', [canvas, surface, terracottaTint], 4.65);
    const danger = isDarkMode
      ? mixMeetingContrast(vars['--workspace-danger'], '#FFD4D0', [canvas, surface, terracottaTint], 4.65)
      : mixMeetingContrast(vars['--workspace-danger'], '#5A120B', [canvas, surface, terracottaTint], 4.65);
    vars['--workspace-ink'] = ink;
    vars['--workspace-muted'] = muted;
    vars['--workspace-subtle'] = subtle;
    vars['--workspace-border'] = border;
    vars['--workspace-control-border'] = border;
    vars['--workspace-terracotta'] = terracottaText;
    vars['--workspace-sage-tint'] = sageTint;
    vars['--workspace-terracotta-tint'] = terracottaTint;
    vars['--workspace-slate-tint'] = slateTint;
    vars['--workspace-placeholder'] = placeholder;
    vars['--workspace-terracotta-button'] = accentFill;
    vars['--workspace-danger'] = danger;
    return vars;
  }
  // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: restore the v0.1.0-alpha.1
  // derived tones (soft warm borders, muted text and terracotta text) in both themes.
  const canvas = vars['--workspace-canvas'];
  const surface = vars['--workspace-surface'];
  const primary = vars['--workspace-sage'];
  const accentFill = vars['--workspace-accent-fill'];
  const secondary = vars['--workspace-slate'];
  if (themeMode === 'dark') {
    const ink = relativeLuminance(canvas) > 0.45 ? '#231E18' : '#EFECE4';
    const terracottaText =
      relativeLuminance(accentFill) < 0.22 ? mixHexColor(accentFill, '#FFB899', 0.58) : accentFill;
    vars['--workspace-ink'] = ink;
    vars['--workspace-muted'] = mixHexColor(ink, surface, 0.38);
    vars['--workspace-subtle'] = mixHexColor(surface, ink, 0.08);
    vars['--workspace-border'] = mixHexColor(surface, ink, 0.16);
    vars['--workspace-terracotta'] = terracottaText;
    vars['--workspace-sage-tint'] = mixHexColor(surface, primary, 0.2);
    vars['--workspace-terracotta-tint'] = mixHexColor(surface, accentFill, 0.35);
    vars['--workspace-slate-tint'] = mixHexColor(surface, secondary, 0.22);
  } else {
    const ink = relativeLuminance(canvas) < 0.25 ? '#EFECE4' : '#241E18';
    const terracottaText =
      relativeLuminance(accentFill) > 0.45 ? mixHexColor(accentFill, '#5C220E', 0.45) : accentFill;
    vars['--workspace-ink'] = ink;
    vars['--workspace-muted'] = mixHexColor(ink, surface, 0.42);
    vars['--workspace-subtle'] = mixHexColor(canvas, ink, 0.07);
    vars['--workspace-border'] = mixHexColor(canvas, ink, 0.18);
    vars['--workspace-terracotta'] = terracottaText;
    vars['--workspace-sage-tint'] = mixHexColor(surface, primary, 0.16);
    vars['--workspace-terracotta-tint'] = mixHexColor(surface, accentFill, 0.16);
    vars['--workspace-slate-tint'] = mixHexColor(surface, secondary, 0.15);
  }
  // Alpha-1 had no separate control border; interactive controls use the soft border colour.
  vars['--workspace-control-border'] = vars['--workspace-border'];
  // Filled accent buttons use the accent fill itself.
  vars['--workspace-terracotta-button'] = accentFill;
  return vars;
}
