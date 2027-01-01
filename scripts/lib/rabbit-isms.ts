/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds hardcoded rabbit-only words and defaults in app source. This is a
 * warn-only helper for IDEA-247; it never blocks a run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure scanner behind `scripts/check-rabbit-isms.ts`. Each rule matches one high-signal hardcoded
 * rabbit-ism in a single line. A line containing `rabbit-ism: allow` is skipped so an intentional
 * rabbit label (for example the Rabbit preset) can opt out with a reason.
 */

export interface RabbitIsmRule {
  name: string;
  pattern: RegExp;
}

export interface RabbitIsmHit {
  file: string;
  line: number;
  rule: string;
  text: string;
}

/** The one place the warn-only patterns live. */
export const RABBIT_ISM_RULES: readonly RabbitIsmRule[] = [
  { name: 'Rabbit fallback', pattern: /\|\|\s*['"]Rabbit['"]/ },
  { name: 'Rabbit-only species check', pattern: /isSameSpecies\([^)]*['"]Rabbit['"]/ },
  { name: 'Nestbox category', pattern: /['"]Nestbox['"]/ },
  { name: 'Rabbit age hint', pattern: /Auto \(rabbit/i },
  { name: 'Rabbit code placeholder', pattern: /placeholder=["']RAB["']/ },
];

const ALLOW_MARKER = 'rabbit-ism: allow';

/** Scan one file's text and return every matching line with its rule name. */
export function findRabbitIsms(file: string, source: string): RabbitIsmHit[] {
  const hits: RabbitIsmHit[] = [];
  const lines = source.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.includes(ALLOW_MARKER)) continue;
    for (const rule of RABBIT_ISM_RULES) {
      if (rule.pattern.test(line)) {
        hits.push({ file, line: index + 1, rule: rule.name, text: line.trim() });
      }
    }
  }
  return hits;
}
