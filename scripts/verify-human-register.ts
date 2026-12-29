/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the owner's to-do page from going stale — if a plan finishes or a file
 * moves, this check goes red and names the row that needs updating.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Human Attention Register gate (`npm run verify:human-register`).
 *
 * The Admin page renders `@domain/humanAttentionRegister`, which claims things about the repo that
 * no type can hold: that a plan still has work left, that a workflow still defines a secret. Nothing
 * compared those claims with the tree, so the page would happily keep describing finished work.
 *
 * The gate fails on:
 *   1. a row with a missing id, title, summary, action, done-when or evidence;
 *   2. a duplicate row id (the checkbox key must stay unique);
 *   3. an `evidence` path that no longer exists, or no longer contains its anchor string;
 *   4. a `plan` that is gone, or has no open `[TODO]`/`[WIP]` step left — finishing a plan is the
 *      signal to rewrite the row, not to keep showing it;
 *   5. a `tier` that is not `hard` or `soft`;
 *   6. a backticked, uppercase name in a row that no workflow reads (`secrets.NAME`, or a step key
 *      such as `ANDROID_KEYSTORE_PATH`). Such a name sends the owner to a secret or variable that
 *      nothing consumes — the `ANDROID_KEYSTORE_PATH` row was exactly that dead end. That rule lives
 *      in `scripts/lib/workflow-names.ts` and is unit-tested on its own.
 *
 *  7. `HUMAN_QUEUE.md` and `src/domain/humanAttentionRegister.ts` disagree: a row exists in the
 *     markdown but not the code, a row exists in the code but not the markdown, a field or
 *     section differs, or Kim's warning rule is missing from the markdown. `HUMAN_QUEUE.md` is
 *     the source of truth; the code list mirrors it for the Admin page, `owner:queue` and the daily
 *     digest.
 *
 * The queue is open-only: a finished row is deleted in the run that finishes it, so there is no
 * `status` to validate and no sign-off history to keep in step.
 *
 * Nothing here compares the rows with a second checklist. The retired `human-ack` checklist and its
 * `HUMAN_ITEMS` prompt blocks are gone; `HUMAN_QUEUE.md` is the only owner queue, and an open row is
 * a record, never a build gate.
 *
 * Nothing here gates on a date: the reviewed-on value is a past-tense stamp a reader sees. It never
 * writes: fixing a failure means editing the markdown and the code list (or the plan it points at).
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  HUMAN_REGISTER_HARD_ITEM_IDS,
  HUMAN_REGISTER_ITEMS,
  HUMAN_REGISTER_REVIEWED_ON,
  HUMAN_REGISTER_SECTIONS,
  HUMAN_REGISTER_SOFT_ITEM_IDS,
} from '../src/domain/humanAttentionRegister';
import {
  HUMAN_QUEUE_QUOTE,
  HUMAN_QUEUE_RULE,
  compareHumanQueue,
  parseHumanQueueMarkdown,
} from './lib/human-queue-markdown';
import { collectWorkflowReadNames, rowNames } from './lib/workflow-names';
import { requireEngineSubmodule } from './lib/framework-paths';

const ROOT = path.resolve(import.meta.dirname, '..');
requireEngineSubmodule('[verify:human-register]', ROOT);
const OPEN_STEP_PATTERN = /\[(TODO|WIP)\]/;
const WORKFLOW_DIR = path.join(ROOT, '.github', 'workflows');
const HUMAN_QUEUE_PATH = path.join(ROOT, 'HUMAN_QUEUE.md');

const problems: string[] = [];

/**
 * One read per file per run: every evidence anchor and plan row shares the same text, and so do
 * the workflow name scan and any row that anchors to a workflow file.
 */
const fileTextCache = new Map<string, string | null>();
function readFileTextOnce(fullPath: string): string | null {
  if (fileTextCache.has(fullPath)) return fileTextCache.get(fullPath) ?? null;
  const text = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : null;
  fileTextCache.set(fullPath, text);
  return text;
}

/**
 * Every name the workflows can actually consume (see `scripts/lib/workflow-names.ts`). A name
 * outside this set is a dead end: GitHub stores the value, and no job ever reads it.
 */
function readWorkflowNames(): Set<string> {
  if (!fs.existsSync(WORKFLOW_DIR)) return new Set<string>();
  const sources: string[] = [];
  for (const file of fs.readdirSync(WORKFLOW_DIR)) {
    if (!file.endsWith('.yml') && !file.endsWith('.yaml')) continue;
    const text = readFileTextOnce(path.join(WORKFLOW_DIR, file));
    if (text !== null) sources.push(text);
  }
  return collectWorkflowReadNames(sources);
}

const workflowNames = readWorkflowNames();
let nameCount = 0;

function checkWorkflowNames(ownerId: string, text: string): void {
  for (const name of rowNames(text)) {
    nameCount += 1;
    if (workflowNames.has(name)) continue;
    problems.push(
      `${ownerId}: \`${name}\` is not read by any workflow in .github/workflows. Drop the name, or read it in the workflow that needs it.`
    );
  }
}

function checkEvidence(ownerId: string, relativePath: string, anchor: string): void {
  const text = readFileTextOnce(path.join(ROOT, relativePath));
  if (text === null) {
    problems.push(`${ownerId}: evidence file is gone — ${relativePath}. Update the row.`);
    return;
  }
  if (!text.includes(anchor)) {
    problems.push(
      `${ownerId}: ${relativePath} no longer contains ${JSON.stringify(anchor)}. Update the row or the anchor.`
    );
  }
}

function checkPlan(ownerId: string, relativePath: string): boolean {
  const text = readFileTextOnce(path.join(ROOT, relativePath));
  if (text === null) {
    problems.push(
      `${ownerId}: tracked plan is gone — ${relativePath}. It was probably finished; rewrite or remove the row.`
    );
    return true;
  }
  if (!OPEN_STEP_PATTERN.test(text)) {
    problems.push(
      `${ownerId}: ${relativePath} has no open [TODO]/[WIP] step left. The row is stale — update or remove it.`
    );
  }
  return true;
}

const seenIds = new Set<string>();
let evidenceCount = 0;
let planCount = 0;

for (const section of HUMAN_REGISTER_SECTIONS) {
  if (!section.id || !section.title || !section.intro) {
    problems.push(`Section "${section.id || '(no id)'}" is missing id, title or intro.`);
  }
  if (section.items.length === 0) {
    problems.push(`Section "${section.id}" has no rows.`);
  }
  for (const item of section.items) {
    const label = item.id || '(no id)';
    if (!item.id || !item.title || !item.summary || !item.action || !item.doneWhen) {
      problems.push(`${label}: id, title, summary, action and done-when are all required.`);
    }
    if (seenIds.has(item.id)) problems.push(`${label}: duplicate row id.`);
    seenIds.add(item.id);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) {
      problems.push(`${label}: id must be a lowercase slug (it is also the checkbox key).`);
    }
    if (item.tier !== 'hard' && item.tier !== 'soft') {
      problems.push(`${label}: tier must be "hard" or "soft", found ${String(item.tier)}.`);
    }
    if (item.evidence.length === 0) {
      problems.push(`${label}: at least one evidence file and anchor is required.`);
    }
    for (const evidence of item.evidence) {
      evidenceCount += 1;
      checkEvidence(label, evidence.path, evidence.contains);
    }
    if (item.plan) {
      if (checkPlan(label, item.plan)) planCount += 1;
    }
    checkWorkflowNames(
      label,
      [item.title, item.summary, item.action, item.doneWhen, item.note ?? ''].join('\n')
    );
  }
}

function checkHumanQueueMarkdown(): void {
  const text = readFileTextOnce(HUMAN_QUEUE_PATH);
  if (text === null) {
    problems.push('HUMAN_QUEUE.md is missing at the repo root. It is the source of truth for the owner queue.');
    return;
  }
  const flattened = text.replace(/\s+/g, ' ').trim();
  if (!flattened.includes(HUMAN_QUEUE_QUOTE)) {
    problems.push("HUMAN_QUEUE.md: Kim's warning quote is missing or changed. Restore it exactly.");
  }
  if (!flattened.includes(HUMAN_QUEUE_RULE)) {
    problems.push('HUMAN_QUEUE.md: the plain one-file rule under the warning is missing or changed.');
  }
  const parsed = parseHumanQueueMarkdown(text);
  for (const problem of parsed.problems) problems.push(problem);
  for (const problem of compareHumanQueue(parsed, HUMAN_REGISTER_SECTIONS, HUMAN_REGISTER_REVIEWED_ON)) {
    problems.push(problem);
  }
}

checkHumanQueueMarkdown();

if (HUMAN_REGISTER_HARD_ITEM_IDS.length === 0) {
  problems.push('Tiers: no hard row is declared; a queue with no hard row hides the structural work.');
}
if (HUMAN_REGISTER_SOFT_ITEM_IDS.length === 0) {
  problems.push('Tiers: no soft row is declared; every decision cannot be a hard blocker.');
}

if (problems.length > 0) {
  console.error(`[verify:human-register] FAIL — ${problems.length} problem(s) in the owner register:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `[verify:human-register] PASS — ${HUMAN_REGISTER_ITEMS.length} open rows across ${HUMAN_REGISTER_SECTIONS.length} sections ` +
    `(${HUMAN_REGISTER_HARD_ITEM_IDS.length} hard, ${HUMAN_REGISTER_SOFT_ITEM_IDS.length} soft), ` +
    `${evidenceCount} evidence anchors, ${planCount} tracked plans, ${nameCount} workflow-read names, ` +
    `reviewed ${HUMAN_REGISTER_REVIEWED_ON}.`
);
