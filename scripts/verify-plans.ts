/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when a finished handoff or plan file was left behind in docs/plans.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Finished-plan gate.
 *
 * `GEMINI.md` says a handoff/plan file is deleted in the run that finishes it, and one found already
 * finished at startup is deleted then. Nothing enforced that, so a completed handoff could sit in
 * `docs/plans/` and reappear on every startup as a standing `EXISTING INCOMPLETE:` notice. This gate
 * fails on any `handoff-*.yaml` / `plan-*.yaml` that has no `[WIP]`/`[TODO]` step left and prints the
 * one-line fix.
 *
 * It also owns the hold marker: a top-level `held_by: <label>` says a chat is actively working that
 * plan, which moves it off the `PENDING:` line at startup and onto `HELD:`. The gate keeps the label
 * machine-readable (short kebab slug) and refuses a hold on a file with nothing left to do.
 *
 * It also refuses two status rows for the same step. Rebasing a plan over another chat's entry keeps
 * both copies, and a stale row left in front of the current one reads as the live measurement — the
 * coverage handoff carried a 70.27% importer row next to its 85.61% successor and a 33.57% store row
 * next to 45.60%. A row's label is everything before the first ` | `, and one label may appear once.
 */
import fs from 'node:fs';
import path from 'node:path';

const PLANS_DIR = path.join(process.cwd(), 'docs/plans');
const PLAN_FILE = /^(?:handoff|plan)(?:-[^/]*)?\.yaml$/;
const OPEN_STEP = /^\s*-\s*\[(?:WIP|TODO)\]/m;
const HELD_BY = /^held_by:[ \t]*([^\r\n]*?)[ \t]*$/m;
const HELD_LABEL = /^[a-z0-9][a-z0-9-]{1,23}$/;
const STEP_ROW = /^\s*-\s*\[(?:DONE|WIP|TODO)\]\s*(.+)$/;
const STEP_LABEL = (row: string) => row.split(' | ')[0].trim();

const args = process.argv.slice(2);
const flagValue = (flag: string): string | undefined => {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
};
const MINE_LABEL = flagValue('--mine');
const VERBOSE = args.includes('--verbose');
const slug = (file: string) =>
  file.replace(/^handoff-/, '').replace(/^plan-/, '').replace(/\.yaml$/, '');

const problems: string[] = [];
const open: string[] = [];
const held: { file: string; label: string }[] = [];

if (!fs.existsSync(PLANS_DIR)) {
  problems.push('missing directory: docs/plans');
} else {
  const files = fs
    .readdirSync(PLANS_DIR)
    .filter((file) => PLAN_FILE.test(file))
    .sort();

  for (const file of files) {
    const text = fs.readFileSync(path.join(PLANS_DIR, file), 'utf8');
    const isOpen = OPEN_STEP.test(text);
    const hold = text.match(HELD_BY);
    if (!isOpen) {
      problems.push(`${file} has no open steps — finished files are deleted: git rm docs/plans/${file}`);
      if (hold) problems.push(`${file} is still held_by: ${hold[1]} but has nothing left to do — delete it`);
      continue;
    }
    open.push(file);
    const firstSeen = new Map<string, number>();
    const rows = text.split(/\r?\n/);
    for (let index = 0; index < rows.length; index += 1) {
      const row = STEP_ROW.exec(rows[index]);
      if (!row) continue;
      const label = STEP_LABEL(row[1]);
      if (!label) continue;
      const first = firstSeen.get(label);
      if (first === undefined) {
        firstSeen.set(label, index + 1);
        continue;
      }
      problems.push(
        `${file}:${index + 1} repeats the step "${label}" from line ${first} — a merge left two rows for one step; keep the current row and delete the stale one`
      );
    }
    if (!hold) continue;
    if (!HELD_LABEL.test(hold[1])) {
      problems.push(
        hold[1]
          ? `${file} held_by: "${hold[1]}" is not a short kebab slug (a-z, 0-9, dash, 2-24 chars)`
          : `${file} has held_by: with no label — name the holding chat, or drop the key`
      );
      continue;
    }
    held.push({ file, label: hold[1] });
  }
}

if (problems.length > 0) {
  console.error(`[verify:plans] FAIL — ${problems.length} plan file problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

// One line, because this runs on every verify: widening it back into a filename list costs tokens
// on every turn and tells the owner nothing they cannot ask for with --verbose.
if (open.length === 0) {
  console.log('[verify:plans] PASS — no open plan files.');
} else {
  const mineFile = MINE_LABEL ? held.find((entry) => entry.label === MINE_LABEL) : undefined;
  const line = `[verify:plans] PLANS mine=${mineFile ? slug(mineFile.file) : 'none'} held=${held.length} open=${open.length}`;
  console.log(VERBOSE ? `${line} :: ${open.map(slug).join(', ')}` : line);
}
