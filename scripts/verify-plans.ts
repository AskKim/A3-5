/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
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
 */
import fs from 'node:fs';
import path from 'node:path';

const PLANS_DIR = path.join(process.cwd(), 'docs/plans');
const PLAN_FILE = /^(?:handoff|plan)(?:-[^/]*)?\.yaml$/;
const OPEN_STEP = /^\s*-\s*\[(?:WIP|TODO)\]/m;
const HELD_BY = /^held_by:[ \t]*([^\r\n]*?)[ \t]*$/m;
const HELD_LABEL = /^[a-z0-9][a-z0-9-]{1,23}$/;

const problems: string[] = [];
const open: string[] = [];
const held: string[] = [];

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
    if (!hold) continue;
    if (!HELD_LABEL.test(hold[1])) {
      problems.push(
        hold[1]
          ? `${file} held_by: "${hold[1]}" is not a short kebab slug (a-z, 0-9, dash, 2-24 chars)`
          : `${file} has held_by: with no label — name the holding chat, or drop the key`
      );
      continue;
    }
    held.push(`${file} (${hold[1]})`);
  }
}

if (problems.length > 0) {
  console.error(`[verify:plans] FAIL — ${problems.length} plan file problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  open.length > 0
    ? `[verify:plans] PASS — ${open.length} open plan file(s)${held.length > 0 ? `, held: ${held.join(', ')}` : ''}: ${open.join(', ')}.`
    : '[verify:plans] PASS — docs/plans holds no handoff or plan files.'
);
