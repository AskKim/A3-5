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
 *   5. a `tier` that is not `hard` or `soft`, a `status` that is not `open` or `signed-off`, or a
 *      signed row without its `signedOffAt` (UTC ISO) and `signedOffBy`.
 *
 * Nothing here compares the rows with a second checklist. The retired `human-ack` checklist and its
 * `HUMAN_ITEMS` prompt blocks are gone; this file is the only owner queue, and an open row is a
 * record, never a build gate.
 *
 * Nothing here gates on a date: the reviewed-on value is a past-tense stamp a reader sees. It never
 * writes: fixing a failure means editing the register (or the plan it points at).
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

const ROOT = path.resolve(import.meta.dirname, '..');
const OPEN_STEP_PATTERN = /\[(TODO|WIP)\]/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

const problems: string[] = [];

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
    if (item.status !== 'open' && item.status !== 'signed-off') {
      problems.push(`${label}: status must be "open" or "signed-off", found ${String(item.status)}.`);
    }
    if (item.status === 'signed-off') {
      if (!item.signedOffAt || !ISO_UTC.test(item.signedOffAt)) {
        problems.push(`${label}: a signed-off row needs signedOffAt as UTC ISO-8601.`);
      }
      if (!item.signedOffBy) {
        problems.push(`${label}: a signed-off row needs signedOffBy.`);
      }
    } else if (item.signedOffAt || item.signedOffBy) {
      problems.push(`${label}: an open row must not carry a sign-off stamp — set status to "signed-off".`);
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

const signedCount = HUMAN_REGISTER_ITEMS.filter((item) => item.status === 'signed-off').length;
console.log(
  `[verify:human-register] PASS — ${HUMAN_REGISTER_ITEMS.length} rows across ${HUMAN_REGISTER_SECTIONS.length} sections ` +
    `(${HUMAN_REGISTER_HARD_ITEM_IDS.length} hard, ${HUMAN_REGISTER_SOFT_ITEM_IDS.length} soft), ` +
    `${signedCount} signed off, ${evidenceCount} evidence anchors, ${planCount} tracked plans, ` +
    `reviewed ${HUMAN_REGISTER_REVIEWED_ON}.`
);
