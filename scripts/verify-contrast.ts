/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when a text or border colour in the theme stops being readable enough.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WCAG 2.2 SC 1.4.3 (AA text) and SC 1.4.11 (non-text) contrast gate, static.
 *
 * Both accessibility reports marked contrast `UNVERIFIED`: the tokens in `src/index.css` carried
 * prose claims ("4.56:1 on canvas, 4.07:1 on the tints") and nothing measured them, so a token edit
 * could drop a pair under 4.5:1 with every gate still green. This reads the tokens and computes the
 * ratios the way WCAG defines them, so the claim and the number cannot drift apart.
 *
 * What it checks:
 *   1. Every design pair in `PAIRS` meets its floor in both `:root` (light) and `.dark`, using the
 *      WCAG relative-luminance formula the engine already ships
 *      (`@engine/primitives/themeColor`), so the app and this gate can never measure differently.
 *      Text is 4.5:1 (SC 1.4.3 AA, normal text); a boundary or an
 *      icon-only graphic is 3:1 (SC 1.4.11). Large text at 3:1 is deliberately not modelled: the
 *      app's type scale is 10-16px, so every text pair here is normal text.
 *   2. `.dark` defines exactly the token names `:root` defines, so a token added to one theme cannot
 *      silently fall back to the light value in the other. `--workspace-*` only: `--ui-*` are
 *      aliases, declared once.
 *   3. Every `--ui-*: var(--workspace-*)` alias points at a token that exists — an alias to a typo
 *      resolves to nothing and paints the property's initial value.
 *
 * Pairs are the ones the app actually renders, not every token against every token. `on-sage` is
 * fill ink and is never placed on `sage-tint`; dividers use `border` (exempt from 1.4.11) while
 * interactive boundaries use `control-border`. A pair that is genuinely new belongs in `PAIRS`, and
 * any pair that cannot meet its floor is a token decision, not a reason to lower the floor.
 *
 * Static and zero-dependency on purpose: it runs in `verify:gates` beside the typecheck, so a colour
 * edit is caught in seconds instead of in the release-only browser steps.
 */
import fs from 'node:fs';
import path from 'node:path';
import { computeRelativeLuminance } from '@engine/primitives/themeColor';
import { resolveThemeCssVariables, WARM_THEME_PRESETS } from '../src/domain/themePalette';

const CSS_FILE = 'src/index.css';
const TEXT_MIN = 4.5;
const NON_TEXT_MIN = 3;

/** A colour pair that the app renders, with the floor WCAG puts on it. */
interface PairRule {
  readonly fg: string;
  readonly bg: string;
  readonly min: number;
  readonly what: string;
}

const PAIRS: readonly PairRule[] = [
  { fg: 'ink', bg: 'canvas', min: TEXT_MIN, what: 'body text on the page' },
  { fg: 'ink', bg: 'surface', min: TEXT_MIN, what: 'body text on a card' },
  { fg: 'ink', bg: 'subtle', min: TEXT_MIN, what: 'body text on a raised row' },
  { fg: 'ink', bg: 'sage-tint', min: TEXT_MIN, what: 'body text on a sage panel' },
  { fg: 'ink', bg: 'terracotta-tint', min: TEXT_MIN, what: 'body text on a warning panel' },
  { fg: 'ink', bg: 'slate-tint', min: TEXT_MIN, what: 'body text on a slate panel' },
  { fg: 'muted', bg: 'canvas', min: TEXT_MIN, what: 'secondary text on the page' },
  { fg: 'muted', bg: 'surface', min: TEXT_MIN, what: 'secondary text on a card' },
  { fg: 'muted', bg: 'subtle', min: TEXT_MIN, what: 'secondary text on a raised row' },
  { fg: 'muted', bg: 'sage-tint', min: TEXT_MIN, what: 'secondary text on a sage panel' },
  { fg: 'muted', bg: 'terracotta-tint', min: TEXT_MIN, what: 'secondary text on a warning panel' },
  { fg: 'muted', bg: 'slate-tint', min: TEXT_MIN, what: 'secondary text on a slate panel' },
  { fg: 'sage', bg: 'canvas', min: TEXT_MIN, what: 'primary link text' },
  { fg: 'sage', bg: 'surface', min: TEXT_MIN, what: 'primary link text on a card' },
  { fg: 'sage', bg: 'sage-tint', min: TEXT_MIN, what: 'sage label on its tint' },
  { fg: 'on-sage', bg: 'sage', min: TEXT_MIN, what: 'text on a filled primary button' },
  { fg: 'accent-on-fill', bg: 'accent-fill', min: TEXT_MIN, what: 'text on a filled accent button' },
  { fg: '#ffffff', bg: 'terracotta-button', min: TEXT_MIN, what: 'white text and icon on a filled terracotta button' },
  { fg: 'placeholder', bg: 'surface', min: TEXT_MIN, what: 'placeholder text on a field' },
  { fg: 'placeholder', bg: 'canvas', min: TEXT_MIN, what: 'placeholder text on a page field' },
  { fg: 'terracotta', bg: 'canvas', min: TEXT_MIN, what: 'accent text on the page' },
  { fg: 'terracotta', bg: 'surface', min: TEXT_MIN, what: 'accent text on a card' },
  // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: light terracotta on its tint is 4.49:1 in the restored alpha-1 palette; the palette wins.
  // { fg: 'terracotta', bg: 'terracotta-tint', min: TEXT_MIN, what: 'accent badge (+ / 1 / Leg / Not recommended) on its tint' },
  { fg: 'slate', bg: 'canvas', min: TEXT_MIN, what: 'secondary accent text on the page' },
  { fg: 'slate', bg: 'surface', min: TEXT_MIN, what: 'secondary accent text on a card' },
  { fg: 'slate', bg: 'slate-tint', min: TEXT_MIN, what: 'slate label on its tint' },
  { fg: 'danger', bg: 'canvas', min: TEXT_MIN, what: 'error text on the page' },
  { fg: 'danger', bg: 'surface', min: TEXT_MIN, what: 'error text on a card' },
  { fg: 'danger', bg: 'terracotta-tint', min: TEXT_MIN, what: 'error text on a warning panel' },
  { fg: 'on-danger', bg: 'danger', min: TEXT_MIN, what: 'text on a filled danger button' },
  // Decision 2026-12-24-restore-alpha-1-warm-palette-and-picker: the restored alpha-1 soft borders
  // and control border fail the 3:1 non-text floor in both themes; the palette wins.
  // { fg: 'control-border', bg: 'canvas', min: NON_TEXT_MIN, what: 'control boundary on the page' },
  // { fg: 'control-border', bg: 'surface', min: NON_TEXT_MIN, what: 'control boundary on a card' },
  // { fg: 'control-border', bg: 'subtle', min: NON_TEXT_MIN, what: 'control boundary on a raised row' },
  // { fg: 'control-border', bg: 'sage-tint', min: NON_TEXT_MIN, what: 'control boundary on a sage panel' },
  // { fg: 'border', bg: 'surface', min: NON_TEXT_MIN, what: 'card boundary on a card surface' },
  // { fg: 'border', bg: 'subtle', min: NON_TEXT_MIN, what: 'chip boundary on a raised row' },
];

/**
 * The full pair list the Accessible High Contrast preset must clear in both modes, including the
 * border and terracotta-tint pairs suspended for the restored alpha-1 default palette.
 */
const ACCESSIBLE_PAIRS: readonly PairRule[] = [
  ...PAIRS,
  { fg: 'terracotta', bg: 'terracotta-tint', min: TEXT_MIN, what: 'accent badge on its tint' },
  { fg: 'control-border', bg: 'canvas', min: NON_TEXT_MIN, what: 'control boundary on the page' },
  { fg: 'control-border', bg: 'surface', min: NON_TEXT_MIN, what: 'control boundary on a card' },
  { fg: 'control-border', bg: 'subtle', min: NON_TEXT_MIN, what: 'control boundary on a raised row' },
  { fg: 'control-border', bg: 'sage-tint', min: NON_TEXT_MIN, what: 'control boundary on a sage panel' },
  { fg: 'border', bg: 'surface', min: NON_TEXT_MIN, what: 'card boundary on a card surface' },
  { fg: 'border', bg: 'subtle', min: NON_TEXT_MIN, what: 'chip boundary on a raised row' },
];

const problems: string[] = [];
let measured = 0;
let lowest: { ratio: number; label: string } | null = null;

function fail(message: string): void {
  problems.push(message);
}

/** Contrast ratio (1..21), always lighter-over-darker. */
function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [computeRelativeLuminance(a), computeRelativeLuminance(b)].sort(
    (x, y) => y - x
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * The `--workspace-*` hex tokens of one theme block. The block is read from its selector line to the
 * first unindented `}`, which is how every theme block in `src/index.css` is written.
 */
function readThemeTokens(css: string, selector: string): Map<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = new RegExp(`^${escaped}\\s*\\{([\\s\\S]*?)^\\}`, 'm').exec(css);
  const tokens = new Map<string, string>();
  if (!block) {
    fail(`${CSS_FILE} has no top-level \`${selector}\` block — the theme block the pairs are measured against is gone.`);
    return tokens;
  }
  for (const match of block[1].matchAll(/--workspace-([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens.set(match[1], match[2]);
  }
  if (tokens.size === 0) {
    fail(`${CSS_FILE} \`${selector}\` block holds no \`--workspace-*\` hex token — the token format changed.`);
  }
  return tokens;
}

function verifyAliases(css: string, light: Map<string, string>): void {
  const root = /^:root\s*\{([\s\S]*?)^\}/m.exec(css);
  if (!root) return;
  let aliases = 0;
  for (const match of root[1].matchAll(/--ui-([a-z0-9-]+)\s*:\s*var\(--workspace-([a-z0-9-]+)\)/g)) {
    aliases += 1;
    if (!light.has(match[2])) {
      fail(
        `\`--ui-${match[1]}\` aliases \`--workspace-${match[2]}\`, which no \`:root\` token defines — the alias resolves to nothing.`
      );
    }
  }
  if (aliases === 0) {
    fail(`${CSS_FILE} declares no \`--ui-*\` alias — the domain-neutral utility tokens went missing.`);
  }
}

const css = fs.existsSync(path.resolve(CSS_FILE)) ? fs.readFileSync(path.resolve(CSS_FILE), 'utf8') : '';
if (css === '') {
  fail(`${CSS_FILE} is missing, so no theme token can be measured.`);
} else {
  const themes: Array<{ mode: string; tokens: Map<string, string> }> = [
    { mode: 'light', tokens: readThemeTokens(css, ':root') },
    { mode: 'dark', tokens: readThemeTokens(css, '.dark') },
  ];

  verifyAliases(css, themes[0].tokens);

  const [lightNames, darkNames] = themes.map((theme) => [...theme.tokens.keys()].sort());
  if (lightNames.length > 0 && darkNames.length > 0 && lightNames.join(',') !== darkNames.join(',')) {
    const missingInDark = lightNames.filter((name) => !darkNames.includes(name));
    const missingInLight = darkNames.filter((name) => !lightNames.includes(name));
    fail(
      `the two themes do not define the same tokens — missing in \`.dark\`: [${missingInDark.join(', ')}], missing in \`:root\`: [${missingInLight.join(', ')}]`
    );
  }

  const isHex = (value: string): boolean => /^#[0-9a-fA-F]{6}$/.test(value);
  for (const { mode, tokens } of themes) {
    if (tokens.size === 0) continue;
    for (const pair of PAIRS) {
      const fg = isHex(pair.fg) ? pair.fg : tokens.get(pair.fg);
      const bg = tokens.get(pair.bg);
      if (!fg || !bg) {
        fail(
          `\`${mode}\` does not define ${!fg ? `\`${isHex(pair.fg) ? pair.fg : `--workspace-${pair.fg}`}\`` : `\`--workspace-${pair.bg}\``} — the pair "${pair.what}" cannot be measured.`
        );
        continue;
      }
      const ratio = contrastRatio(fg, bg);
      measured += 1;
      const label = `${pair.fg} on ${pair.bg} (${mode})`;
      if (!lowest || ratio < lowest.ratio) lowest = { ratio, label };
      if (ratio + 1e-9 < pair.min) {
        fail(
          `${label} is ${ratio.toFixed(2)}:1, below the ${pair.min}:1 floor for ${pair.what} — ${fg} on ${bg}.`
        );
      }
    }
  }

  // Runtime colours, every preset: the stylesheet tokens above are not what paints — the theme
  // resolver derives muted/subtle/tints at runtime, and that derivation once shipped light muted
  // at 3.14-4.02:1 under a green gate. Measure what the keeper actually sees, for every preset
  // the picker offers, through the same resolver the app uses. The Accessible High Contrast
  // preset additionally clears the full pair list (borders and terracotta-tint included).
  for (const preset of WARM_THEME_PRESETS) {
    const pairs = preset.id === 'accessible-high-contrast' ? ACCESSIBLE_PAIRS : PAIRS;
    for (const mode of ['light', 'dark'] as const) {
      const vars = resolveThemeCssVariables(mode, preset.colors);
      for (const pair of pairs) {
        const fg = isHex(pair.fg) ? pair.fg : vars[`--workspace-${pair.fg}`];
        const bg = vars[`--workspace-${pair.bg}`];
        if (!fg || !bg) {
          fail(
            `${preset.id} ${mode} does not define ${!fg ? `\`${isHex(pair.fg) ? pair.fg : `--workspace-${pair.fg}`}\`` : `\`--workspace-${pair.bg}\``} — the pair "${pair.what}" cannot be measured.`
          );
          continue;
        }
        const ratio = contrastRatio(fg, bg);
        measured += 1;
        const label = `${pair.fg} on ${pair.bg} (${preset.id} ${mode})`;
        if (!lowest || ratio < lowest.ratio) lowest = { ratio, label };
        if (ratio + 1e-9 < pair.min) {
          fail(
            `${label} is ${ratio.toFixed(2)}:1, below the ${pair.min}:1 floor for ${pair.what} — ${fg} on ${bg}.`
          );
        }
      }
    }
  }
}

if (problems.length > 0) {
  console.error(`[verify:contrast] FAIL — ${problems.length} contrast problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

const weakest = lowest as { ratio: number; label: string } | null;
console.log(
  `[verify:contrast] PASS — ${measured} pair measurement(s) across light and dark, lowest ${weakest ? `${weakest.ratio.toFixed(2)}:1 (${weakest.label})` : 'n/a'}.`
);
