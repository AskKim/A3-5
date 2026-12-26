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

/**
 * Fixed colour literals used outside CSS theme variables (audit 141). Values match the former
 * inline literals: print papers and presets, chart series, brand logo paths and canvas fallbacks.
 */
export const P_GROWTH_SAGE = '#2d5a3d';
export const P_GROWTH_TERRA = '#b85d3b';
export const P_GROWTH_SLATE = '#2e5c78';
export const P_GROWTH_CHESTNUT = '#8c6239';
export const P_GROWTH_PLUM = '#6a4c93';
export const P_GROWTH_TEAL = '#198276';
export const P_GROWTH_CRIMSON = '#a63d40';
export const P_GROWTH_OLIVE = '#526a40';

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

// Derived tones for Accessible High Contrast: ink, muted, subtle, border, terracotta text,
// sage/terracotta/slate tints, placeholder and danger, in the order of the token list below.
const ACCESSIBLE_HIGH_CONTRAST_DERIVED: Record<'light' | 'dark', readonly string[]> = {
  light: ['#241E18', '#65605A', '#E8E2D7', '#807A74', '#8A2F12', '#DBE1D5', '#EFDED4', '#DFE3E1', '#716B65', '#B1372A'],
  dark: ['#EFECE4', '#A4A69E', '#242C26', '#84877F', '#C28066', '#2C3D31', '#352316', '#2A3939', '#82857D', '#F28B82'],
};

const ACCESSIBLE_HIGH_CONTRAST_TOKENS = [
  'ink',
  'muted',
  'subtle',
  'border',
  'terracotta',
  'sage-tint',
  'terracotta-tint',
  'slate-tint',
  'placeholder',
  'danger',
];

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
 * Returns the preset whose ten colours match the stored custom colours, case-insensitively.
 * Empty stored colours mean the default preset. A hand-edited colour returns undefined.
 */
export function resolveActiveThemePreset(custom?: CustomThemeColors): ThemePresetOption | undefined {
  const keys = Object.keys(DEFAULT_WARM_THEME_COLORS) as (keyof CustomThemeColors)[];
  const hasStoredColor = keys.some((key) => Boolean(custom?.[key]));
  return WARM_THEME_PRESETS.find((preset) =>
    keys.every((key) => {
      const stored = (hasStoredColor ? custom?.[key] : undefined) || DEFAULT_WARM_THEME_COLORS[key];
      const target = preset.colors[key] || DEFAULT_WARM_THEME_COLORS[key];
      return stored.toUpperCase() === target.toUpperCase();
    })
  );
}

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

/**
 * True only when the stored colours match the Accessible High Contrast preset exactly (all ten hex
 * values, case-insensitive). No settings field marks the preset: hand-editing any colour leaves it
 * and falls back to the normal alpha-1 formulas.
 */
function isAccessibleHighContrastColors(custom?: CustomThemeColors): boolean {
  if (!custom) return false;
  const preset = ACCESSIBLE_HIGH_CONTRAST_COLORS;
  return (Object.keys(preset) as (keyof CustomThemeColors)[]).every(
    (key) => custom[key]?.toUpperCase() === preset[key].toUpperCase()
  );
}

/** Contrast ratio (1..21) between two hex colours, lighter over darker. */
function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Nudges a text colour toward black or white until it clears 4.5:1 on every background given.
 * Custom and preset accent/danger tones are keeper-chosen, so the derived text tone — never the
 * chosen fill — absorbs the adjustment instead of shipping unreadable text.
 */
function ensureTextContrast(text: string, backgrounds: readonly string[], toward: string): string {
  let current = text;
  for (let step = 0; step < 24; step++) {
    if (backgrounds.every((bg) => contrastRatio(current, bg) >= 4.5)) return current;
    current = mixHexColor(current, toward, 0.08);
  }
  return current;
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
  // overrides its derived tones so every text pair clears 4.6:1 and every border clears 3.1:1 in
  // both modes. Every other palette keeps the alpha-1 branch below unchanged.
  if (isAccessibleHighContrastColors(custom)) {
    ACCESSIBLE_HIGH_CONTRAST_TOKENS.forEach((name, index) => {
      vars[`--workspace-${name}`] = ACCESSIBLE_HIGH_CONTRAST_DERIVED[themeMode][index];
    });
    vars['--workspace-control-border'] = vars['--workspace-border'];
    vars['--workspace-terracotta-button'] = vars['--workspace-accent-fill'];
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
    // 0.30 (was 0.38): runtime muted must clear 4.5:1 on tints too, not only on canvas.
    vars['--workspace-muted'] = mixHexColor(ink, surface, 0.3);
    vars['--workspace-subtle'] = mixHexColor(surface, ink, 0.08);
    vars['--workspace-border'] = mixHexColor(surface, ink, 0.16);
    vars['--workspace-control-border'] = mixHexColor(surface, ink, 0.54);
    vars['--workspace-terracotta'] = terracottaText;
    vars['--workspace-sage-tint'] = mixHexColor(surface, primary, 0.2);
    vars['--workspace-terracotta-tint'] = mixHexColor(surface, accentFill, 0.35);
    vars['--workspace-slate-tint'] = mixHexColor(surface, secondary, 0.22);
    vars['--workspace-terracotta'] = ensureTextContrast(terracottaText, [canvas, surface], '#FFFFFF');
    vars['--workspace-danger'] = ensureTextContrast(
      vars['--workspace-danger'],
      [canvas, surface, vars['--workspace-terracotta-tint']],
      '#FFFFFF'
    );
  } else {
    const ink = relativeLuminance(canvas) < 0.25 ? '#EFECE4' : '#241E18';
    const terracottaText =
      relativeLuminance(accentFill) > 0.45 ? mixHexColor(accentFill, '#5C220E', 0.45) : accentFill;
    vars['--workspace-ink'] = ink;
    // 0.30 (was 0.42, measured 3.14-4.02:1): light secondary text clears 4.5:1 on every background.
    vars['--workspace-muted'] = mixHexColor(ink, surface, 0.3);
    vars['--workspace-subtle'] = mixHexColor(canvas, ink, 0.07);
    vars['--workspace-border'] = mixHexColor(canvas, ink, 0.18);
    // Light control boundary clears 3:1 on canvas, surface, subtle and sage-tint; border stays soft.
    vars['--workspace-control-border'] = mixHexColor(canvas, ink, 0.55);
    vars['--workspace-terracotta'] = terracottaText;
    vars['--workspace-sage-tint'] = mixHexColor(surface, primary, 0.16);
    vars['--workspace-terracotta-tint'] = mixHexColor(surface, accentFill, 0.16);
    vars['--workspace-slate-tint'] = mixHexColor(surface, secondary, 0.15);
    vars['--workspace-terracotta'] = ensureTextContrast(terracottaText, [canvas, surface], '#000000');
    vars['--workspace-danger'] = ensureTextContrast(
      vars['--workspace-danger'],
      [canvas, surface, vars['--workspace-terracotta-tint']],
      '#000000'
    );
  }
  // Filled accent buttons use the accent fill itself.
  vars['--workspace-terracotta-button'] = accentFill;
  return vars;
}

/**
 * Plain names of text/background pairs under 4.5:1 for a keeper's custom colours, both modes.
 * Presets are gate-checked; hand-picked colours get this warning in Settings instead of silence.
 */
export function lowContrastThemePairs(custom?: CustomThemeColors): string[] {
  const pairs: ReadonlyArray<readonly [string, string, string]> = [
    ['ink', 'canvas', 'main text on the page'],
    ['ink', 'surface', 'main text on cards'],
    ['muted', 'canvas', 'small text on the page'],
    ['muted', 'surface', 'small text on cards'],
    ['sage', 'canvas', 'primary colour text'],
    ['slate', 'canvas', 'secondary colour text'],
    ['terracotta', 'canvas', 'accent text'],
    ['danger', 'canvas', 'error text'],
    ['placeholder', 'surface', 'placeholder text'],
    ['on-sage', 'sage', 'text on primary buttons'],
    ['accent-on-fill', 'accent-fill', 'text on accent buttons'],
  ];
  const warnings: string[] = [];
  for (const mode of ['light', 'dark'] as const) {
    const vars = resolveThemeCssVariables(mode, custom);
    for (const [fg, bg, label] of pairs) {
      if (contrastRatio(vars[`--workspace-${fg}`], vars[`--workspace-${bg}`]) < 4.5) {
        warnings.push(`${label} (${mode})`);
      }
    }
  }
  return warnings;
}
