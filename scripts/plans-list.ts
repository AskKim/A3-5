/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run plans:list` prints one block per open plan: what it is for, the next
 * action, the commit that last touched it and what is blocking it. Use it to pick up a plan without
 * reading every YAML in full.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Work-order index. `docs/plans/` holds plans that are long by design — a `next_action` can be a
 * paragraph, and reading eight of them costs a context window before any work starts. This prints
 * the four facts a run actually needs. It is read-only and never edits a plan; `verify:plans` still
 * owns "a finished file is deleted", and a file with no open step is marked so here too.
 *
 * Values are read as single-line YAML scalars (quoted or plain), which is the shape
 * `verify-plans.ts` already enforces for the keys it reads. A key a plan does not carry is shown as
 * `none`, so a missing blocker is visible instead of an empty line.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { NO_PLANS_NOTE, findPlansRoot } from './lib/plans-root';

const ROOT = path.resolve(import.meta.dirname, '..');
const plansRoot = findPlansRoot(ROOT);
if (!plansRoot) {
  console.log(`[plans:list] SKIP — ${NO_PLANS_NOTE}.`);
  process.exit(0);
}
const PLANS_DIR = plansRoot.root;
const PLANS_LABEL = plansRoot.relative;
const PLAN_FILE = /^(?:workorder|handoff|plan)(?:-[^/]*)?\.yaml$/;
const OPEN_STEP = /^\s*-\s*\[(?:WIP|TODO)\]/gm;
const BLOCKED_STEP = /\(blocked: ([^)]+)\)/g;

function scalar(text: string, key: string): string | undefined {
  const match = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(text);
  if (!match) return undefined;
  let value = match[1].trim();
  if (value.startsWith('"')) {
    const end = value.lastIndexOf('"');
    if (end > 0) value = value.slice(1, end).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return value || undefined;
}

function titleFor(goal: string | undefined, slug: string): string {
  if (!goal) return slug;
  const [firstSentence] = goal.split(/(?<=[.!?])\s+/);
  const title = firstSentence.length > 130 ? `${firstSentence.slice(0, 127)}…` : firstSentence;
  return title.replace(/\s+/g, ' ').trim();
}

function lastCommit(relPath: string): string {
  try {
    const line = execFileSync('git', ['log', '-1', '--format=%h %ad', '--date=short', '--', relPath], {
      cwd: plansRoot!.gitRoot,
      encoding: 'utf8',
    }).trim();
    return line || 'untracked';
  } catch {
    // Absence is the answer: a detached or non-git checkout reports 'unknown'.
    return 'unknown';
  }
}

const files = fs
  .readdirSync(PLANS_DIR)
  .filter((file) => PLAN_FILE.test(file))
  .sort();

const entries = files.map((file) => {
  const relPath = `${PLANS_LABEL}/${file}`;
  const gitPath = path.relative(plansRoot.gitRoot, path.join(PLANS_DIR, file)).split(path.sep).join('/');
  const text = fs.readFileSync(path.join(PLANS_DIR, file), 'utf8');
  const slug = file.replace(/^(?:workorder|handoff)-/, '').replace(/^plan-/, '').replace(/\.yaml$/, '');
  const blocked = new Set([...text.matchAll(BLOCKED_STEP)].map((match) => match[1].trim()));
  return {
    relPath,
    slug,
    openSteps: text.match(OPEN_STEP)?.length ?? 0,
    claimedBy: scalar(text, 'claimed_by'),
    title: titleFor(scalar(text, 'goal'), slug),
    nextAction: scalar(text, 'next_action') ?? 'none recorded',
    blocker: scalar(text, 'blocker') ?? (blocked.size > 0 ? [...blocked].join(', ') : 'none'),
    last: lastCommit(gitPath),
  };
});

const open = entries.filter((entry) => entry.openSteps > 0);
const finished = entries.filter((entry) => entry.openSteps === 0);
const claimed = open.filter((entry) => entry.claimedBy);

console.log(
  `[plans:list] ${open.length} open plan(s), ${claimed.length} claimed, ${finished.length} finished-but-not-deleted.`
);

for (const entry of open) {
  console.log('');
  console.log(`${entry.slug}${entry.claimedBy ? `  · claimed by ${entry.claimedBy}` : ''}  · ${entry.openSteps} open step(s)`);
  console.log(`  title:   ${entry.title}`);
  console.log(`  next:    ${entry.nextAction}`);
  console.log(`  last:    ${entry.last}  ${entry.relPath}`);
  console.log(`  blocker: ${entry.blocker}`);
}

for (const entry of finished) {
  console.log('');
  console.log(`${entry.slug}  · FINISHED — git rm ${entry.relPath} (verify:plans fails until it is gone)`);
}
