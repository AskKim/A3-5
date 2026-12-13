/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when the browser versions the app builds for, warns about and can actually style drift apart.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Browser-floor consistency gate, static.
 *
 * The repo stated three different browser floors and compared none of them:
 *   1. the syntax floor — `build.target` / `cssTarget` in `vite.config.ts`, currently
 *      `es2018, chrome68, safari12, firefox63, edge79`;
 *   2. the warning floor — the version comparisons in `assessGenericBrowserCompatibility()`
 *      (`safariMajor < 15`, `chromeMajor < 95`, `firefoxMajor < 102`, `androidMajor < 10`,
 *      `iosMajor < 15`), which is what the in-app banner and the capability card call "older";
 *   3. the CSS baseline — Tailwind CSS 4 needs `@property` and `color-mix()`, so Safari 16.4 /
 *      Chrome 111 / Firefox 128 is the oldest engine its utilities are known to style correctly.
 *
 * A user on Safari 15 is therefore once again past the warning floor (15 is not `< 15`) while being
 * below the CSS baseline, and nothing said so. This gate does not silently pick a winner: it makes
 * all three declarations one auditable table, asserts the two machine-readable ones still match
 * their owners, asserts the syntax floor never sits above the warning floor (a bundle whose syntax
 * the app itself calls too old would fail hard rather than degrade), and requires any remaining gap
 * between the warning floor and the CSS baseline to carry a written, dated acknowledgement. When the
 * gap is closed, a leftover acknowledgement fails as stale instead of hiding a different gap later.
 *
 * Fixed by raising the warning floors to the baseline, never by lowering the CSS baseline here: the
 * baseline is a fact about the stylesheet's dependencies, not a knob this repo owns.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE_DIR } from './lib/framework-paths';

const VITE_CONFIG = 'vite.config.ts';
const CAPABILITY_PROFILE = `${ENGINE_DIR}/primitives/deviceCapabilityProfile.ts`;

/** Floor 1 — what the bundle is compiled to. Must match `build.target` exactly. */
const SYNTAX_FLOOR = ['es2018', 'chrome68', 'safari12', 'firefox63', 'edge79'] as const;

/** Floor 2 — what the app calls "older". Must match the comparisons in the capability profile. */
const WARN_FLOOR: Readonly<Record<string, number>> = {
  ios: 15,
  safari: 15,
  chrome: 95,
  firefox: 102,
  android: 10,
};

/** Floor 3 — the oldest engine Tailwind CSS 4's utilities are known to style correctly. */
const CSS_BASELINE = {
  feature: '@property and color-mix()',
  source: 'https://tailwindcss.com/docs/compatibility',
  engines: { safari: 16.4, chrome: 111, firefox: 128 } as Readonly<Record<string, number>>,
} as const;

/**
 * A syntax engine with no warning threshold of its own still has to be judged by some engine's
 * version, or a user on it is never told anything. Edge reports its own major inside the Chromium
 * token, so the Chrome threshold covers it.
 */
const WARN_ENGINE_FOR_SYNTAX: Readonly<Record<string, string>> = {
  chrome: 'chrome',
  safari: 'safari',
  firefox: 'firefox',
  edge: 'chrome',
};

/**
 * The measured gap between floors 2 and 3, written down so it cannot be silent. Remove this when the
 * warning floors reach the baseline: a leftover acknowledgement fails as stale.
 */
const ACKNOWLEDGED_GAP = {
  checkedOn: '2026-12-02',
  reason:
    "The in-app outdated-browser warning fires below Safari 15 / Chrome 95 / Firefox 102, while Tailwind CSS 4's @property and color-mix() utilities are only known to style correctly from Safari 16.4 / Chrome 111 / Firefox 128. Between the two, a browser is told it is current while the generated utilities may not register custom properties or interpolate colours; the app's own tokens, the vh fallbacks for dvh and the forced-colors block still apply, so the app stays usable rather than blank. Raising the warning floors to the baseline is a product decision about which browsers are still called supported, so it is recorded here instead of being changed by this gate.",
  ownerDecision: 'decided 2026-12-03 — keep the degraded band: the warning floors stay below the CSS baseline and are not raised, because that raise would drop the older browsers the app still supports to "outdated"',
} as const;

const problems: string[] = [];
const warnings: string[] = [];

function fail(message: string): void {
  problems.push(message);
}

function read(file: string): string {
  const absolute = path.resolve(file);
  if (!fs.existsSync(absolute)) {
    fail(`${file} is missing, so its browser floor cannot be read.`);
    return '';
  }
  return fs.readFileSync(absolute, 'utf8');
}

/** `chrome68` -> `{ name: 'chrome', major: 68 }`. */
function parseFloorToken(token: string): { name: string; major: number } | null {
  const match = /^([a-z]+)(\d+(?:\.\d+)?)$/.exec(token.trim());
  return match ? { name: match[1], major: Number(match[2]) } : null;
}

function stringList(text: string, key: string): string[] {
  const match = new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`).exec(text);
  if (!match) return [];
  return [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((entry) => entry[1]);
}

/* ------------------------------------------------------- floor 1: the build target */

const vite = read(VITE_CONFIG);
const declaredTarget = stringList(vite, 'target');
const declaredCssTarget = stringList(vite, 'cssTarget');

if (declaredTarget.length === 0) {
  fail(`${VITE_CONFIG} declares no \`build.target\` — the syntax floor is unreadable.`);
} else {
  const expected: string[] = [...SYNTAX_FLOOR];
  const missing = expected.filter((token) => !declaredTarget.includes(token));
  const extra = declaredTarget.filter((token) => !expected.includes(token));
  if (missing.length > 0 || extra.length > 0) {
    fail(
      `\`build.target\` is [${declaredTarget.join(', ')}] but the recorded syntax floor is [${expected.join(', ')}]${
        missing.length > 0 ? ` — missing ${missing.join(', ')}` : ''
      }${extra.length > 0 ? ` — unexpected ${extra.join(', ')}` : ''}. Change both in the same commit.`
    );
  }
}

const expectedCssTarget = SYNTAX_FLOOR.filter((token) => token !== 'es2018');
if (declaredCssTarget.length === 0) {
  fail(`${VITE_CONFIG} declares no \`build.cssTarget\` — the CSS transform floor is unreadable.`);
} else if (declaredCssTarget.join(',') !== expectedCssTarget.join(',')) {
  fail(
    `\`build.cssTarget\` is [${declaredCssTarget.join(', ')}] but the syntax floor implies [${expectedCssTarget.join(', ')}] (the same list minus the ECMAScript-only \`es2018\`).`
  );
}

/* ------------------------------------------------- floor 2: the in-app warning floors */

const profile = read(CAPABILITY_PROFILE);
const declaredWarn: Record<string, number> = {};
for (const match of profile.matchAll(/if \((\w+)Major !== null && \1Major < (\d+)\)/g)) {
  declaredWarn[match[1]] = Number(match[2]);
}

for (const [engine, floor] of Object.entries(WARN_FLOOR)) {
  const declared = declaredWarn[engine];
  if (declared === undefined) {
    fail(
      `\`${CAPABILITY_PROFILE}\` no longer compares \`${engine}Major\` — the recorded warning floor for ${engine} ${floor} is unenforced.`
    );
  } else if (declared !== floor) {
    fail(
      `\`${CAPABILITY_PROFILE}\` warns below ${engine} ${declared}, but the recorded warning floor is ${engine} ${floor}. Change both in the same commit.`
    );
  }
}
for (const engine of Object.keys(declaredWarn)) {
  if (WARN_FLOOR[engine] === undefined) {
    fail(
      `\`${CAPABILITY_PROFILE}\` compares \`${engine}Major\` but the recorded warning floors do not list ${engine} — record the floor here.`
    );
  }
}

/* --------------------------------------------- the syntax floor must not exceed the warning floor */

for (const token of SYNTAX_FLOOR) {
  // `es2018` is an ECMAScript year, not a browser: it constrains syntax, and every browser above
  // carries it, so there is no version to warn at.
  if (/^es\d+$/.test(token)) continue;
  const parsed = parseFloorToken(token);
  if (!parsed) {
    fail(`the recorded syntax floor entry \`${token}\` is not a browser name plus a major version.`);
    continue;
  }
  const warnEngine = WARN_ENGINE_FOR_SYNTAX[parsed.name];
  if (!warnEngine) {
    fail(
      `the syntax floor targets \`${parsed.name}\` but no warning engine maps to it — a user on it would never be warned.`
    );
    continue;
  }
  const warnFloor = WARN_FLOOR[warnEngine];
  if (parsed.major > warnFloor) {
    fail(
      `the build targets ${parsed.name} ${parsed.major}, above the ${warnEngine} ${warnFloor} warning floor — the bundle would fail on a browser the app still calls current.`
    );
  }
}

/* --------------------------------------- floor 3: the CSS baseline and its acknowledged gap */

const gaps: string[] = [];
for (const [engine, baseline] of Object.entries(CSS_BASELINE.engines)) {
  const warnFloor = WARN_FLOOR[engine];
  if (warnFloor === undefined) continue;
  if (warnFloor < baseline) {
    gaps.push(`${engine}: warns below ${warnFloor}, baseline ${baseline}`);
  }
}

if (gaps.length > 0) {
  if (ACKNOWLEDGED_GAP.reason.trim() === '' || ACKNOWLEDGED_GAP.checkedOn.trim() === '') {
    fail(
      `the warning floor is below the CSS baseline (${gaps.join('; ')}) with no written acknowledgement — say what a browser in that band gets, and date it.`
    );
  }
  const checked = Date.parse(ACKNOWLEDGED_GAP.checkedOn);
  if (Number.isNaN(checked)) {
    fail(`ACKNOWLEDGED_GAP.checkedOn is not a date (\`${ACKNOWLEDGED_GAP.checkedOn}\`).`);
  } else {
    const days = Math.round((Date.now() - checked) / 86_400_000);
    if (days > 365) {
      fail(
        `the CSS baseline acknowledgement was checked ${days} days ago — re-check ${CSS_BASELINE.source} and update the date.`
      );
    }
  }
  warnings.push(
    `warning floors sit below the CSS baseline (${gaps.join('; ')}) — acknowledged ${ACKNOWLEDGED_GAP.checkedOn}: ${ACKNOWLEDGED_GAP.ownerDecision}`
  );
} else if (ACKNOWLEDGED_GAP.reason.trim() !== '') {
  fail(
    'the warning floors now meet the CSS baseline, so ACKNOWLEDGED_GAP is stale — delete it rather than leaving a note about a gap that no longer exists.'
  );
}

if (problems.length > 0) {
  console.error(`[verify:browser-floor] FAIL — ${problems.length} floor problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

for (const warning of warnings) console.warn(`[verify:browser-floor] WARNING — ${warning}`);
console.log(
  `[verify:browser-floor] PASS — syntax ${SYNTAX_FLOOR.join('/')} (${SYNTAX_FLOOR.length} engines), warning floors ${Object.entries(
    WARN_FLOOR
  )
    .map(([engine, floor]) => `${engine}${floor}`)
    .join('/')}, CSS baseline ${Object.entries(CSS_BASELINE.engines)
    .map(([engine, floor]) => `${engine}${floor}`)
    .join('/')} recorded.`
);
