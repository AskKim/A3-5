/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The colours, borders and layout presets used when a pedigree is printed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Pedigree Print Styling, Color, Border & Layout Presets (`src/domain/pedigreePrintStyles.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) calls so the exact same
 * print palettes and layout rules power HTML exports, native PDF 1.4 rendering, and React Native / Expo.
 * All paper backgrounds are strictly locked to `#FFFFFF` for printer ink safety.
 */

import {
  CustomThemeColors,
  DEFAULT_WARM_THEME_COLORS,
  mixHex,
  relativeLuminance,
} from './themePalette';
import {
  P_BLACK,
  P_INK_GREEN,
  P_PAPER,
  P_PRINT_BURG_ACCENT,
  P_PRINT_BURG_CELL,
  P_PRINT_BURG_DAM,
  P_PRINT_BURG_PRIMARY,
  P_PRINT_BURG_SIRE,
  P_PRINT_CELL,
  P_PRINT_CLASSIC_ACCENT,
  P_PRINT_CLASSIC_DAM,
  P_PRINT_CLASSIC_PRIMARY,
  P_PRINT_CLASSIC_SIRE,
  P_PRINT_INK,
  P_PRINT_INK_CELL,
  P_PRINT_INK_MIX,
  P_PRINT_MUTED_GREEN,
  P_PRINT_NAVY_ACCENT,
  P_PRINT_NAVY_CELL,
  P_PRINT_NAVY_DAM,
  P_PRINT_NAVY_PRIMARY,
  P_PRINT_NAVY_SIRE,
  P_ZINC700,
  P_ZINC900,
} from './themePalettePrint';

export type PedigreeColorPresetId =
  | 'classic_sage'
  | 'royal_navy'
  | 'heritage_burgundy'
  | 'workspace_palette'
  | 'monochrome_ink';

export type PedigreeBorderStyleId =
  | 'classic_rule'
  | 'double_frame'
  | 'modern_rounded'
  | 'minimal_lines';

export type PedigreeLayoutPresetId =
  | 'classic_standard'
  | 'show_certificate'
  | 'compact_ledger'
  | 'family_portrait'
  | 'iagarb_angora';

interface PedigreeColorPresetSpec {
  id: PedigreeColorPresetId;
  label: string;
  description: string;
  primaryHex: string;
  accentHex: string;
  sireHex: string;
  damHex: string;
  borderHex: string;
  cellBorderHex: string;
}

interface PedigreeBorderStyleSpec {
  id: PedigreeBorderStyleId;
  label: string;
  description: string;
}

interface PedigreeLayoutPresetSpec {
  id: PedigreeLayoutPresetId;
  label: string;
  description: string;
}

interface PedigreeQuickPresetSpec {
  id: string;
  label: string;
  description: string;
  colorPreset: PedigreeColorPresetId;
  borderStyle: PedigreeBorderStyleId;
  layoutPreset: PedigreeLayoutPresetId;
}

interface ResolvedPedigreePrintTheme {
  colorPreset: PedigreeColorPresetId;
  borderStyle: PedigreeBorderStyleId;
  layoutPreset: PedigreeLayoutPresetId;
  paperBg: typeof P_PAPER;
  inkHex: string;
  mutedInkHex: string;
  primaryHex: string;
  accentHex: string;
  sireHex: string;
  damHex: string;
  borderHex: string;
  cellBorderHex: string;
  isMonochrome: boolean;
}

export const PEDIGREE_COLOR_PRESETS: readonly PedigreeColorPresetSpec[] = [
  {
    id: 'classic_sage',
    label: 'Classic Sage',
    description: 'Traditional forest green header with slate sire & terracotta dam accents.',
    primaryHex: P_PRINT_CLASSIC_PRIMARY,
    accentHex: P_PRINT_CLASSIC_ACCENT,
    sireHex: P_PRINT_CLASSIC_SIRE,
    damHex: P_PRINT_CLASSIC_DAM,
    borderHex: P_PRINT_CLASSIC_ACCENT,
    cellBorderHex: P_PRINT_CELL,
  },
  {
    id: 'royal_navy',
    label: 'Registry Navy & Gold',
    description: 'Deep navy headers with muted brass borders and cobalt/burgundy parent bars.',
    primaryHex: P_PRINT_NAVY_PRIMARY,
    accentHex: P_PRINT_NAVY_ACCENT,
    sireHex: P_PRINT_NAVY_SIRE,
    damHex: P_PRINT_NAVY_DAM,
    borderHex: P_PRINT_NAVY_PRIMARY,
    cellBorderHex: P_PRINT_NAVY_CELL,
  },
  {
    id: 'heritage_burgundy',
    label: 'Heritage Burgundy',
    description: 'Warm burgundy headings with espresso rules.',
    primaryHex: P_PRINT_BURG_PRIMARY,
    accentHex: P_PRINT_BURG_ACCENT,
    sireHex: P_PRINT_BURG_SIRE,
    damHex: P_PRINT_BURG_DAM,
    borderHex: P_PRINT_BURG_PRIMARY,
    cellBorderHex: P_PRINT_BURG_CELL,
  },
  {
    id: 'workspace_palette',
    label: 'My Theme',
    description: 'Adapts your custom color picker palette safely for white-paper print.',
    primaryHex: DEFAULT_WARM_THEME_COLORS.lightPrimary,
    accentHex: DEFAULT_WARM_THEME_COLORS.lightAccent,
    sireHex: DEFAULT_WARM_THEME_COLORS.lightMale,
    damHex: DEFAULT_WARM_THEME_COLORS.lightAccent,
    borderHex: DEFAULT_WARM_THEME_COLORS.lightPrimary,
    cellBorderHex: P_PRINT_CELL,
  },
  {
    id: 'monochrome_ink',
    label: 'Ink Saver (B&W)',
    description: 'Pure black & charcoal lines optimized for monochrome laser or thermal print.',
    primaryHex: P_BLACK,
    accentHex: P_ZINC900,
    sireHex: P_ZINC900,
    damHex: P_ZINC700,
    borderHex: P_BLACK,
    cellBorderHex: P_PRINT_INK_CELL,
  },
];

export const PEDIGREE_BORDER_STYLES: readonly PedigreeBorderStyleSpec[] = [
  {
    id: 'classic_rule',
    label: 'Classic Rule',
    description: 'Crisp single grid lines with colored sire/dam accent bars.',
  },
  {
    id: 'double_frame',
    label: 'Certificate Double Frame',
    description: 'Formal double outer certificate border framing the pedigree.',
  },
  {
    id: 'modern_rounded',
    label: 'Modern Rounded',
    description: 'Subtle rounded outer subject & header framing with clean table grid.',
  },
  {
    id: 'minimal_lines',
    label: 'Minimal Hairline',
    description: 'Lightweight rules maximizing vertical room for 6–8 generation pedigrees.',
  },
];

export const PEDIGREE_LAYOUT_PRESETS: readonly PedigreeLayoutPresetSpec[] = [
  {
    id: 'classic_standard',
    label: 'Classic Full Tree',
    description: 'Classic full-width header, subject summary strip, and full rowspan matrix.',
  },
  {
    id: 'show_certificate',
    label: 'Show Certificate',
    description: 'Centered formal title banner with prominent registration & GC callouts.',
  },
  {
    id: 'compact_ledger',
    label: 'Compact Ledger',
    description: 'Tighter header & subject summary leaving maximum vertical space for deep trees.',
  },
  {
    id: 'family_portrait',
    label: 'Family Portrait (Photos)',
    description: 'Multi-photo pedigree displaying portrait thumbnails for subject, parents & grandparents.',
  },
  {
    id: 'iagarb_angora',
    label: 'IAGARB German Angora',
    description: 'Official 100-point wool judging breakdown, 325g/90d yield stats & ancestor fiber table.',
  },
];

export const PEDIGREE_QUICK_STYLE_PRESETS: readonly PedigreeQuickPresetSpec[] = [
  {
    id: 'classic-full',
    label: 'Classic Full Tree',
    description: 'Sage · Classic Rule · Classic Layout',
    colorPreset: 'classic_sage',
    borderStyle: 'classic_rule',
    layoutPreset: 'classic_standard',
  },
  {
    id: 'grand-champion',
    label: 'Grand Champion Cert',
    description: 'Registry Navy · Double Frame · Show Certificate',
    colorPreset: 'royal_navy',
    borderStyle: 'double_frame',
    layoutPreset: 'show_certificate',
  },
  {
    id: 'family-portrait',
    label: 'Family Photo Keepsake',
    description: 'Sage · Double Frame · Multi-Photo Portrait',
    colorPreset: 'classic_sage',
    borderStyle: 'double_frame',
    layoutPreset: 'family_portrait',
  },
  {
    id: 'iagarb-german-angora',
    label: 'IAGARB German Angora',
    description: 'Heritage Burgundy · Classic Rule · Wool Yield & 100-pt Scale',
    colorPreset: 'heritage_burgundy',
    borderStyle: 'classic_rule',
    layoutPreset: 'iagarb_angora',
  },
  {
    id: 'deep-archival',
    label: 'Deep 8-Gen Ledger',
    description: 'Sage · Minimal Hairline · Compact Ledger',
    colorPreset: 'classic_sage',
    borderStyle: 'minimal_lines',
    layoutPreset: 'compact_ledger',
  },
  {
    id: 'laser-ink-saver',
    label: 'Laser Ink Saver',
    description: 'Monochrome B&W · Classic Rule · Compact Ledger',
    colorPreset: 'monochrome_ink',
    borderStyle: 'classic_rule',
    layoutPreset: 'compact_ledger',
  },
];

export function ensurePrintInkHex(rawHex: string | undefined, fallbackHex: string): string {
  const trimmed = (rawHex || '').trim();
  const valid = /^#[0-9a-fA-F]{6}$/.test(trimmed)
    ? trimmed.toUpperCase()
    : fallbackHex.toUpperCase();
  const lum = relativeLuminance(valid);
  if (lum > 0.34) {
    return mixHex(valid, P_PRINT_INK_MIX, 0.56);
  }
  if (lum > 0.22) {
    return mixHex(valid, P_PRINT_INK_MIX, 0.3);
  }
  return valid;
}

function hexToPdfRgb(hex: string): [number, number, number] {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '1E3F2A';
  const num = parseInt(clean, 16);
  return [
    Number((((num >> 16) & 255) / 255).toFixed(3)),
    Number((((num >> 8) & 255) / 255).toFixed(3)),
    Number(((num & 255) / 255).toFixed(3)),
  ];
}

interface PdfThemeColors {
  primaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  sireRgb: [number, number, number];
  damRgb: [number, number, number];
  borderRgb: [number, number, number];
  cellBorderRgb: [number, number, number];
  inkRgb: [number, number, number];
  mutedInkRgb: [number, number, number];
}

/** Converts every hex colour in a resolved pedigree print theme to PDF RGB triples. */
export function pdfThemeColors(theme: {
  primaryHex: string;
  accentHex: string;
  sireHex: string;
  damHex: string;
  borderHex: string;
  cellBorderHex: string;
  inkHex: string;
  mutedInkHex: string;
}): PdfThemeColors {
  return {
    primaryRgb: hexToPdfRgb(theme.primaryHex),
    accentRgb: hexToPdfRgb(theme.accentHex),
    sireRgb: hexToPdfRgb(theme.sireHex),
    damRgb: hexToPdfRgb(theme.damHex),
    borderRgb: hexToPdfRgb(theme.borderHex),
    cellBorderRgb: hexToPdfRgb(theme.cellBorderHex),
    inkRgb: hexToPdfRgb(theme.inkHex),
    mutedInkRgb: hexToPdfRgb(theme.mutedInkHex),
  };
}

function normalizeColorPresetId(raw: unknown): PedigreeColorPresetId {
  if (
    raw === 'classic_sage' ||
    raw === 'royal_navy' ||
    raw === 'heritage_burgundy' ||
    raw === 'workspace_palette' ||
    raw === 'monochrome_ink'
  ) {
    return raw;
  }
  return 'classic_sage';
}

function normalizeBorderStyleId(raw: unknown): PedigreeBorderStyleId {
  if (
    raw === 'classic_rule' ||
    raw === 'double_frame' ||
    raw === 'modern_rounded' ||
    raw === 'minimal_lines'
  ) {
    return raw;
  }
  return 'classic_rule';
}

function normalizeLayoutPresetId(raw: unknown): PedigreeLayoutPresetId {
  if (
    raw === 'classic_standard' ||
    raw === 'show_certificate' ||
    raw === 'compact_ledger' ||
    raw === 'family_portrait' ||
    raw === 'iagarb_angora'
  ) {
    return raw;
  }
  return 'classic_standard';
}

export function resolvePedigreePrintTheme(
  options?: {
    colorPreset?: PedigreeColorPresetId;
    borderStyle?: PedigreeBorderStyleId;
    layoutPreset?: PedigreeLayoutPresetId;
  },
  customColors?: CustomThemeColors
): ResolvedPedigreePrintTheme {
  const colorPreset = normalizeColorPresetId(options?.colorPreset);
  const borderStyle = normalizeBorderStyleId(options?.borderStyle);
  const layoutPreset = normalizeLayoutPresetId(options?.layoutPreset);

  if (colorPreset === 'monochrome_ink') {
    return {
      colorPreset,
      borderStyle,
      layoutPreset,
      paperBg: P_PAPER,
      inkHex: P_BLACK,
      mutedInkHex: P_ZINC700,
      primaryHex: P_BLACK,
      accentHex: P_ZINC900,
      sireHex: P_ZINC900,
      damHex: P_ZINC700,
      borderHex: P_BLACK,
      cellBorderHex: P_PRINT_INK_CELL,
      isMonochrome: true,
    };
  }

  if (colorPreset === 'workspace_palette') {
    const primary = ensurePrintInkHex(
      customColors?.lightPrimary,
      DEFAULT_WARM_THEME_COLORS.lightPrimary
    );
    const accent = ensurePrintInkHex(
      customColors?.lightAccent,
      DEFAULT_WARM_THEME_COLORS.lightAccent
    );
    const sire = ensurePrintInkHex(
      customColors?.lightMale,
      DEFAULT_WARM_THEME_COLORS.lightMale
    );
    return {
      colorPreset,
      borderStyle,
      layoutPreset,
      paperBg: P_PAPER,
      inkHex: P_INK_GREEN,
      mutedInkHex: P_PRINT_MUTED_GREEN,
      primaryHex: primary,
      accentHex: accent,
      sireHex: sire,
      damHex: accent,
      borderHex: primary,
      cellBorderHex: P_PRINT_CELL,
      isMonochrome: false,
    };
  }

  const spec =
    PEDIGREE_COLOR_PRESETS.find((p) => p.id === colorPreset) ?? PEDIGREE_COLOR_PRESETS[0];

  return {
    colorPreset,
    borderStyle,
    layoutPreset,
    paperBg: P_PAPER,
    inkHex: P_PRINT_INK,
    mutedInkHex: P_PRINT_MUTED_GREEN,
    primaryHex: spec.primaryHex,
    accentHex: spec.accentHex,
    sireHex: spec.sireHex,
    damHex: spec.damHex,
    borderHex: spec.borderHex,
    cellBorderHex: spec.cellBorderHex,
    isMonochrome: false,
  };
}
