/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the owner's open rows when a release runs, split into hard and soft,
 * and never stops the build. It replaces the retired `human-ack --check` checklist.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owner queue printout (`npm run owner:queue`, also `-- --check`).
 *
 * Reads `@domain/humanAttentionRegister`, which is the only owner queue, and prints every row it
 * holds — the queue is open-only, so nothing here is finished work — first the `hard` rows, then the
 * `soft` ones. It writes the same table to
 * `$GITHUB_STEP_SUMMARY` when GitHub sets it, and it always exits 0 — the list is a record for the
 * owner, never a gate on the release (see `.github/workflows/release.yml`).
 */
import fs from 'node:fs';
import {
  HUMAN_REGISTER_HARD_ITEM_IDS,
  HUMAN_REGISTER_OPEN_ITEMS,
  HUMAN_REGISTER_ITEMS,
  HUMAN_REGISTER_SECTIONS,
} from '../src/domain/humanAttentionRegister';

const open = HUMAN_REGISTER_OPEN_ITEMS;
const hard = open.filter((item) => item.tier === 'hard');
const soft = open.filter((item) => item.tier === 'soft');
const sectionOf = new Map(
  HUMAN_REGISTER_SECTIONS.flatMap((section) => section.items.map((item) => [item.id, section.title]))
);

const lines: string[] = [
  `[owner:queue] ${open.length} open of ${HUMAN_REGISTER_ITEMS.length} rows — ` +
    `${hard.length} hard, ${soft.length} soft, ${HUMAN_REGISTER_HARD_ITEM_IDS.length} hard rows in total.`,
];

for (const group of [
  { tier: 'hard', items: hard },
  { tier: 'soft', items: soft },
] as const) {
  if (group.items.length === 0) continue;
  lines.push(`${group.tier.toUpperCase()} — ${group.items.length} open`);
  for (const item of group.items) {
    lines.push(`  ${item.id}  [${sectionOf.get(item.id) ?? 'register'}]  ${item.title}`);
  }
}

lines.push('This list is advisory: the release continues with these rows open. See the Admin page.');
for (const line of lines) console.log(line);

const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) {
  const table = [
    `## Owner rows still open (${open.length}: ${hard.length} hard, ${soft.length} soft)`,
    '',
    'Advisory: the release continues with these rows open.',
    '',
    '| Tier | Row | Check |',
    '| --- | --- | --- |',
    ...open.map((item) => `| ${item.tier} | \`${item.id}\` | ${item.title} |`),
    '',
  ].join('\n');
  fs.appendFileSync(summary, `${table}\n`);
}
