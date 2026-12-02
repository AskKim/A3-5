/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the owner's to-do page from going stale — if a plan finishes, a
 * prompt changes or a file moves, this check goes red and names the row that needs updating.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Human Attention Register gate (`npm run verify:human-register`).
 *
 * The Admin page renders `@domain/humanAttentionRegister`, which claims things about the repo that
 * no type can hold: that a plan still has work left, that a workflow still defines a secret, that
 * the owner checks still say what the page says they say. Nothing compared those claims with the
 * tree, so the page would happily keep describing finished work.
 *
 * The gate fails on:
 *   1. a row with a missing id, title, summary, action, done-when or evidence;
 *   2. a duplicate row id (the checkbox key must stay unique);
 *   3. an evidence file that no longer exists, or no longer contains its anchor string;
 *   4. a `plan` that is gone, or has no open `[TODO]`/`[WIP]` step left — finishing a plan is the
 *      signal to rewrite the row, not to keep showing it;
 *   5. owner-check ids or labels that disagree with the `HUMAN_ITEMS` blocks in
 *      `prompts/preflight/uni/run/*.md` (the release workflow's own copy);
 *   6. a review date that is malformed, in the future, or older than `REVIEW_MAX_AGE_DAYS` — a queue
 *      nobody has re-read is how it goes stale while every anchor still happens to resolve.
 *
 * It never writes: fixing a failure means editing the register (or the plan it points at), which is
 * a deliberate act. Evidence anchors are plain substrings, so an anchor that survives a reworded
 * file is a weak anchor by construction — choose text that only exists while the claim holds.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  HUMAN_REGISTER_BYPASS,
  HUMAN_REGISTER_BYPASSED_ROW_IDS,
  HUMAN_REGISTER_ITEMS,
  HUMAN_REGISTER_OWNER_CHECKS,
  HUMAN_REGISTER_REVIEWED_ON,
  HUMAN_REGISTER_SECTIONS,
  HUMAN_REGISTER_TICKABLE_ITEM_IDS,
} from '../src/domain/humanAttentionRegister';
import { collectItems, renderOwnerChecksRegion } from '../prompts/preflight/uni/scripts/human-ack.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const RUN_PROMPTS_DIR = path.join(ROOT, 'prompts/preflight/uni/run');
const HUM_ITEM_PATTERN = /^- \[ \] (HUM-\d+) — (.+?)\s*$/gm;
const OPEN_STEP_PATTERN = /\[(TODO|WIP)\]/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/**
 * How long a review date may stand before the queue is re-read. The anchors catch a row whose evidence
 * moved; they cannot catch a row that was true in December and is merely unread in March. A quarter is
 * long enough not to tax throughput and short enough that a waived row cannot quietly outlive a pin.
 */
const REVIEW_MAX_AGE_DAYS = 90;

const problems: string[] = [];

/** Strips the incidental punctuation the prompt blocks and the page may format differently. */
function normalizeLabel(text: string): string {
  return text
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '');
}

/** Collects the owner checks from every prompt module that declares them. */
function readOwnerChecks(): Map<string, string> {
  const found = new Map<string, string>();
  if (!fs.existsSync(RUN_PROMPTS_DIR)) {
    problems.push(`Owner checks: ${path.relative(ROOT, RUN_PROMPTS_DIR)} does not exist.`);
    return found;
  }
  for (const entry of fs.readdirSync(RUN_PROMPTS_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const text = fs.readFileSync(path.join(RUN_PROMPTS_DIR, entry.name), 'utf8');
    for (const match of text.matchAll(HUM_ITEM_PATTERN)) {
      const [, id, label] = match;
      if (found.has(id)) {
        problems.push(`Owner checks: ${id} is declared twice (second copy in ${entry.name}).`);
        continue;
      }
      found.set(id, normalizeLabel(label));
    }
  }
  return found;
}

function checkEvidence(ownerId: string, relativePath: string, anchor: string): void {
  const full = path.join(ROOT, relativePath);
  if (!fs.existsSync(full)) {
    problems.push(`${ownerId}: evidence file is gone — ${relativePath}. Update the row.`);
    return;
  }
  const text = fs.readFileSync(full, 'utf8');
  if (!text.includes(anchor)) {
    problems.push(
      `${ownerId}: ${relativePath} no longer contains ${JSON.stringify(anchor)}. Update the row or the anchor.`
    );
  }
}

function checkPlan(ownerId: string, relativePath: string): void {
  const full = path.join(ROOT, relativePath);
  if (!fs.existsSync(full)) {
    problems.push(
      `${ownerId}: tracked plan is gone — ${relativePath}. It was probably finished; rewrite or remove the row.`
    );
    return;
  }
  const text = fs.readFileSync(full, 'utf8');
  if (!OPEN_STEP_PATTERN.test(text)) {
    problems.push(
      `${ownerId}: ${relativePath} has no open [TODO]/[WIP] step left. The row is stale — update or remove it.`
    );
  }
}

if (!DATE_PATTERN.test(HUMAN_REGISTER_REVIEWED_ON)) {
  problems.push(`Reviewed-on date is not YYYY-MM-DD: ${HUMAN_REGISTER_REVIEWED_ON}`);
} else if (HUMAN_REGISTER_REVIEWED_ON > new Date().toISOString().slice(0, 10)) {
  problems.push(`Reviewed-on date is in the future: ${HUMAN_REGISTER_REVIEWED_ON}`);
} else {
  const ageDays = Math.floor(
    (Date.now() - Date.parse(`${HUMAN_REGISTER_REVIEWED_ON}T00:00:00Z`)) / 86_400_000
  );
  if (ageDays > REVIEW_MAX_AGE_DAYS) {
    problems.push(
      `Reviewed-on date is ${ageDays} days old (max ${REVIEW_MAX_AGE_DAYS}) — re-read every row against the tree, fix what moved, then bump HUMAN_REGISTER_REVIEWED_ON`
    );
  }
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
    if (item.evidence.length === 0) {
      problems.push(`${label}: at least one evidence file and anchor is required.`);
    }
    for (const evidence of item.evidence) {
      evidenceCount += 1;
      checkEvidence(label, evidence.path, evidence.contains);
    }
    if (item.plan) {
      planCount += 1;
      checkPlan(label, item.plan);
    }
  }
}

const tickableIds = new Set<string>(HUMAN_REGISTER_TICKABLE_ITEM_IDS);
for (const section of HUMAN_REGISTER_SECTIONS) {
  for (const item of section.items) {
    if (section.tickable && !tickableIds.has(item.id)) {
      problems.push(`${item.id}: tickable row is missing from HUMAN_REGISTER_TICKABLE_ITEM_IDS.`);
    }
    if (!section.tickable && tickableIds.has(item.id)) {
      problems.push(`${item.id}: read-only row must not appear in HUMAN_REGISTER_TICKABLE_ITEM_IDS.`);
    }
  }
}

if (!HUMAN_REGISTER_BYPASS.release || !HUMAN_REGISTER_BYPASS.carriedTo) {
  problems.push('Bypass: release and carriedTo are both required — a waiver must name where it goes.');
}
if (HUMAN_REGISTER_BYPASS.release === HUMAN_REGISTER_BYPASS.carriedTo) {
  problems.push(
    `Bypass: release and carriedTo are both ${HUMAN_REGISTER_BYPASS.release}; carrying a waived row forward needs the next version.`
  );
}
if (!DATE_PATTERN.test(HUMAN_REGISTER_BYPASS.decidedOn)) {
  problems.push(`Bypass: decidedOn is not YYYY-MM-DD: ${HUMAN_REGISTER_BYPASS.decidedOn}`);
} else if (HUMAN_REGISTER_BYPASS.decidedOn > new Date().toISOString().slice(0, 10)) {
  problems.push(`Bypass: decidedOn is in the future: ${HUMAN_REGISTER_BYPASS.decidedOn}`);
}
if (!HUMAN_REGISTER_BYPASS.reason.trim()) {
  problems.push('Bypass: reason is empty; a reader must see why the rows were waived.');
}
for (const id of HUMAN_REGISTER_BYPASS.except) {
  if (!tickableIds.has(id)) {
    problems.push(`Bypass: except names ${id}, which is not a tickable row — it would waive nothing.`);
  }
}
if (HUMAN_REGISTER_BYPASSED_ROW_IDS.length === 0) {
  problems.push('Bypass: no row is waived, so the entry is dead — name the rows or remove it.');
}

const declaredChecks = readOwnerChecks();
for (const check of HUMAN_REGISTER_OWNER_CHECKS) {
  if (!declaredChecks.has(check.id)) {
    problems.push(`Owner checks: ${check.id} is listed here but not declared in any prompt module.`);
  }
}
for (const id of declaredChecks.keys()) {
  if (!HUMAN_REGISTER_OWNER_CHECKS.some((check) => check.id === id)) {
    problems.push(
      `Owner checks: ${id} is declared in a prompt module but missing from the register; run npm run human-ack -- --render.`
    );
  }
}
const registerPath = path.join(ROOT, 'src/domain/humanAttentionRegister.ts');
const registerText = fs.existsSync(registerPath) ? fs.readFileSync(registerPath, 'utf8') : '';
if (!registerText.includes(renderOwnerChecksRegion(collectItems()))) {
  problems.push(
    'Owner checks: the generated region in src/domain/humanAttentionRegister.ts is stale; run npm run human-ack -- --render and commit the result. Never edit that region by hand.'
  );
}

if (problems.length > 0) {
  console.error(`[verify:human-register] FAIL — ${problems.length} problem(s) in the owner register:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `[verify:human-register] PASS — ${HUMAN_REGISTER_ITEMS.length} rows across ${HUMAN_REGISTER_SECTIONS.length} sections, ` +
    `${evidenceCount} evidence anchors, ${planCount} tracked plans, ${declaredChecks.size} owner checks, ` +
    `${HUMAN_REGISTER_BYPASSED_ROW_IDS.length} waived for ${HUMAN_REGISTER_BYPASS.release}, reviewed ${HUMAN_REGISTER_REVIEWED_ON}.`
);
