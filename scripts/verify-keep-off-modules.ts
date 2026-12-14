/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Some modules are switched off for a reason, and one of them came back on by
 * itself. This check reads the keep-off list on `docs/agent/state/MODULE_KEEP_OFF.md`, then reads the
 * module switch, and fails when a module that must stay off is on in the keeper build. The failure
 * names the module and its reason, so the next run knows what it is about to undo. It runs with the
 * normal gates, so a landing cannot slip past it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Keep-off verifier (`scripts/verify-keep-off-modules.ts`) — proves defect KOFF-1: a hidden module
 * came back `active` with no decision behind it. The list and its reasons live in the Markdown page,
 * not in code, so the notice outlives the module being off and a plain reader can find it.
 *
 * One status source only: `moduleStatusForBuild(false)` in `src/app/moduleHiderIds.ts`, the keeper
 * word, is what the check compares against. The page is the declaration of which modules are held
 * off and why; it is not a status list, so the two cannot disagree about a module that is not listed.
 *
 * Fails on: a listed module that is not `hidden` in the keeper build; a listed id that is not
 * registered; the same id twice; an empty list. Exit 1 with the module and the reason named.
 */

import { readFileSync } from 'node:fs';
import { MODULE_STATUS, moduleStatusForBuild, type AppModuleId } from '../src/app/moduleHiderIds';

const LIST_PATH = 'docs/agent/state/MODULE_KEEP_OFF.md';

/** One `| \`module-id\` | reason |` row from the page's table; every other line is prose. */
const TABLE_ROW = /^\|\s*`([A-Za-z0-9-]+)`\s*\|\s*(.+?)\s*\|\s*$/;

interface KeepOffRow {
  readonly id: string;
  readonly why: string;
}

function readKeepOffList(): KeepOffRow[] {
  const text = readFileSync(LIST_PATH, 'utf8');
  const rows: KeepOffRow[] = [];
  for (const line of text.split('\n')) {
    const match = TABLE_ROW.exec(line.trim());
    if (match) rows.push({ id: match[1], why: match[2] });
  }
  return rows;
}

const failures: string[] = [];
const rows = readKeepOffList();

if (rows.length === 0) {
  failures.push(
    `${LIST_PATH}: the keep-off list is empty. The barrier must name at least the module it was written for.`
  );
}

const seen = new Set<string>();
const keeperStatus = moduleStatusForBuild(false);

for (const row of rows) {
  if (seen.has(row.id)) {
    failures.push(`${row.id}: listed twice in ${LIST_PATH}. Keep one row with one reason.`);
    continue;
  }
  seen.add(row.id);

  if (!Object.prototype.hasOwnProperty.call(MODULE_STATUS, row.id)) {
    failures.push(
      `${row.id}: not a registered module, so the row guards nothing. Fix the id in ${LIST_PATH} or remove the row.`
    );
    continue;
  }

  const status = keeperStatus[row.id as AppModuleId];
  if (status !== 'hidden') {
    failures.push(
      `${row.id} — ${row.why}\n    It is \`${status}\` in the keeper build. Set \`${row.id}: 'hidden'\` in ` +
        `src/app/moduleHiderIds.ts, or, if Kim has ruled it back on, record that decision and remove ` +
        `its row from ${LIST_PATH} in the same change.`
    );
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[verify:keep-off] FAIL ${failure}`);
  console.error(
    `[verify:keep-off] FAIL — ${failures.length} keep-off problem(s). The list is ${LIST_PATH}; the switch is src/app/moduleHiderIds.ts.`
  );
  process.exit(1);
}

console.log(
  `[verify:keep-off] PASS — ${rows.length} module(s) on the keep-off list stay \`hidden\` in the keeper build: ${rows
    .map((row) => row.id)
    .join(', ')}.`
);
