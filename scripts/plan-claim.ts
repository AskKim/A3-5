/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Plan claim CLI (`scripts/plan-claim.ts`).
 *
 * PART 1 — FOR HUMANS: run `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>` when
 * you start on a handoff, `touch` on later runs, and `release` when you finish, abandon or hand it
 * off. The `held_by:` key and the claim file are written together so they cannot disagree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `held_by:` is a marker a chat can forget to drop; the claim beside it carries a heartbeat, so
 * `verify:plans` can tell a live hold from one whose chat went quiet. Dependency-free fs work: the
 * classification lives in `src/domain/planClaims.ts`, and this file only edits YAML markers and
 * claim JSON. Commands: `claim`, `touch`, `release`, `list`.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  PLAN_HOLD_LABEL,
  PLAN_NAME,
  parsePlanClaim,
  planHoldAgeHours,
  planHoldState,
} from '../src/domain/planClaims';
import type { PlanClaim } from '../src/domain/planClaims';

const PLANS_DIR = path.join(process.cwd(), 'docs/plans');
const CLAIMS_DIR = path.join(PLANS_DIR, 'claims');
const PLAN_FILE = /^(?:handoff|plan)(?:-[^/]*)?\.yaml$/;
const HELD_BY_LINE = /^held_by:[ \t]*[^\r\n]*$/m;

const args = process.argv.slice(2);
const flagValue = (flag: string): string | undefined => {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
};

function fail(message: string): never {
  console.error(`[plans:claim] ${message}`);
  process.exit(1);
}

function planFile(plan: string): string {
  const file = path.join(PLANS_DIR, `${plan}.yaml`);
  if (!PLAN_FILE.test(path.basename(file)) || !fs.existsSync(file)) {
    fail(`no plan file named ${plan}.yaml in docs/plans — pass --plan with the file name minus .yaml`);
  }
  return file;
}

function claimPath(plan: string): string {
  return path.join(CLAIMS_DIR, `${plan}.json`);
}

function readClaim(plan: string): PlanClaim | null {
  const file = claimPath(plan);
  if (!fs.existsSync(file)) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    fail(`claims/${plan}.json is not valid JSON — fix or delete it`);
  }
  const parsed = parsePlanClaim(raw, plan);
  if (typeof parsed === 'string') fail(`claims/${plan}.json: ${parsed}`);
  return parsed;
}

function stamp(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function setHeldBy(plan: string, label: string | null): void {
  const file = planFile(plan);
  const text = fs.readFileSync(file, 'utf8');
  let next: string;
  if (label === null) {
    next = text.replace(/^held_by:[ \t]*[^\r\n]*\r?\n/m, '');
  } else if (HELD_BY_LINE.test(text)) {
    next = text.replace(HELD_BY_LINE, `held_by: ${label}`);
  } else {
    const lines = text.split(/\r?\n/);
    lines.splice(1, 0, `held_by: ${label}`);
    next = lines.join('\n');
  }
  if (next !== text) fs.writeFileSync(file, next);
}

function allClaims(): PlanClaim[] {
  if (!fs.existsSync(CLAIMS_DIR)) return [];
  return fs
    .readdirSync(CLAIMS_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => readClaim(file.replace(/\.json$/, '')))
    .filter((claim): claim is PlanClaim => claim !== null);
}

function writeClaim(plan: string, claim: PlanClaim): void {
  fs.mkdirSync(CLAIMS_DIR, { recursive: true });
  fs.writeFileSync(claimPath(plan), `${JSON.stringify(claim, null, 2)}\n`);
}

function branch(): string | undefined {
  try {
    const head = fs.readFileSync(path.join(process.cwd(), '.git/HEAD'), 'utf8').trim();
    return head.startsWith('ref: ') ? head.slice(5).replace(/^refs\/heads\//, '') : 'detached';
  } catch {
    return undefined;
  }
}

function main(): void {
  const [command = 'list'] = args;
  const plan = flagValue('--plan');
  const mine = flagValue('--mine');

  switch (command) {
    case 'claim': {
      if (!plan) fail('claim needs --plan <handoff-topic>');
      if (!mine || !PLAN_HOLD_LABEL.test(mine)) {
        fail('claim needs --mine <label>: c + six hex of the chat id, or a kebab slug (a-z, 0-9, dash, 2-24 chars)');
      }
      planFile(plan);
      const existing = readClaim(plan);
      if (existing && existing.label !== mine) {
        fail(`${plan} is claimed by ${existing.label} — release it first, or pick another plan`);
      }
      const parent = flagValue('--parent');
      if (parent) {
        if (!PLAN_NAME.test(parent)) fail(`--parent expects a plan name (handoff-<topic>), got "${parent}"`);
        if (parent === plan) fail('a plan cannot be its own parent');
        planFile(parent);
        const parentClaim = readClaim(parent);
        if (parentClaim && parentClaim.label !== mine) {
          fail(`${parent} is held by ${parentClaim.label} — one chat holds a parent and its secondary plans`);
        }
        const now = stamp();
        writeClaim(parent, {
          plan: parent,
          label: mine,
          claimedAt: parentClaim?.claimedAt ?? now,
          heartbeatAt: now,
          ...(branch() ? { branch: branch() as string } : {}),
        });
        setHeldBy(parent, mine);
        console.log(
          parentClaim
            ? `[plans:claim] ${parent} re-affirmed by ${mine}; heartbeat ${now}.`
            : `[plans:claim] ${parent} claimed by ${mine} as the parent of ${plan}.`
        );
      }
      const now = stamp();
      const claim: PlanClaim = {
        plan,
        label: mine,
        claimedAt: existing?.claimedAt ?? now,
        heartbeatAt: now,
        ...(branch() ? { branch: branch() as string } : {}),
        ...(parent ? { parent } : {}),
      };
      writeClaim(plan, claim);
      setHeldBy(plan, mine);
      console.log(
        parent
          ? `[plans:claim] ${plan} held by ${mine} alongside its parent ${parent}; heartbeat ${now}.`
          : `[plans:claim] ${plan} held by ${mine}; heartbeat ${now}.`
      );
      console.log('[plans:claim] Run `touch` on later runs and `release` when the plan finishes.');
      return;
    }

    case 'touch': {
      if (!plan) fail('touch needs --plan <handoff-topic>');
      const existing = readClaim(plan);
      if (!existing) fail(`${plan} has no claim — run claim --mine <label> first`);
      const now = stamp();
      writeClaim(plan, { ...existing, heartbeatAt: now });
      setHeldBy(plan, existing.label);
      if (existing.parent) {
        const parentClaim = readClaim(existing.parent);
        if (!parentClaim) {
          fail(`${existing.parent} is this plan's parent but is not claimed — run claim --plan ${existing.parent} --mine ${existing.label}`);
        }
        if (parentClaim.label !== existing.label) {
          fail(`${existing.parent} is held by ${parentClaim.label}, not ${existing.label} — one chat holds a parent and its child`);
        }
        writeClaim(existing.parent, { ...parentClaim, heartbeatAt: now });
        setHeldBy(existing.parent, parentClaim.label);
        console.log(`[plans:claim] ${existing.parent} refreshed with its child ${plan} (${existing.label}).`);
      }
      console.log(`[plans:claim] ${plan} heartbeat ${now} (${existing.label}).`);
      return;
    }

    case 'release': {
      if (!plan) fail('release needs --plan <handoff-topic>');
      const children = allClaims().filter((claim) => claim.parent === plan);
      if (children.length > 0 && !args.includes('--with-children')) {
        fail(
          `${plan} still parents ${children.map((child) => child.plan).join(', ')} — one chat holds a parent and its secondary plans; release the child first, or pass --with-children`
        );
      }
      for (const child of children) {
        fs.rmSync(claimPath(child.plan), { force: true });
        setHeldBy(child.plan, null);
        console.log(`[plans:claim] ${child.plan} released with its parent (${child.label}).`);
      }
      const existing = readClaim(plan);
      if (fs.existsSync(claimPath(plan))) fs.rmSync(claimPath(plan));
      setHeldBy(plan, null);
      console.log(
        existing
          ? `[plans:claim] ${plan} released from ${existing.label}.`
          : `[plans:claim] ${plan} had no claim; its held_by marker is gone.`
      );
      return;
    }

    case 'list': {
      if (!fs.existsSync(CLAIMS_DIR)) {
        console.log('[plans:claim] no claims yet.');
        return;
      }
      const now = Date.now();
      const files = fs.readdirSync(CLAIMS_DIR).filter((file) => file.endsWith('.json')).sort();
      if (files.length === 0) console.log('[plans:claim] no claims yet.');
      for (const file of files) {
        const name = file.replace(/\.json$/, '');
        const claim = readClaim(name);
        if (!claim) continue;
        const verdict = planHoldState(claim.label, claim, now);
        console.log(
          `${name}  ${claim.label}  ${verdict.state}  ${planHoldAgeHours(claim, now).toFixed(1)}h`
        );
      }
      return;
    }

    default:
      fail(`unknown command "${command}" — use claim, touch, release or list`);
  }
}

main();
