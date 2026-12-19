/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Plan claim CLI (`scripts/plan-claim.ts`).
 *
 * PART 1 — FOR HUMANS: run `npm run plans:claim -- claim --plan workorder-<topic> --mine <label>` when
 * you start on a work order, `touch --mine <label>` on later runs, and `release --mine <label>` when you
 * finish, abandon or hand it off. The `claimed_by:` key and the claim file are written together so they
 * cannot disagree. A claim reads the freshly fetched main first — resolved through `FETCH_HEAD`, so
 * a clone with no tracking refspec cannot measure against a frozen `origin/main` — and a live claim
 * there is refused, while one that has gone quiet is adopted instead of staying free-but-unclaimable. `touch` and `release` only act on a
 * claim whose label matches `--mine`, so a mistyped plan name cannot free someone else's work.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `claimed_by:` is a marker a chat can forget to drop; the claim beside it carries a heartbeat, so
 * `verify:plans` can tell a live claim from one whose chat went quiet. Dependency-free fs work: the
 * classification lives in `src/domain/planClaims.ts`, and this file only edits YAML markers and
 * claim JSON. Commands: `claim`, `touch`, `release`, `reconcile`, `list`. The base ref is the commit
 * `git fetch origin main` wrote to `FETCH_HEAD` (falling back to `origin/main` when it does not
 * resolve), the same choice `scripts/plans-sync.ts` makes for the same reason: this clone has no
 * `remote.origin.fetch` refspec, so its `origin/main` ref never advances.
 *
 * `reconcile` exists because the marker and the claim are two files: a merge between two chats can
 * take one side's `claimed_by:` line and the other side's claim JSON without git reporting a conflict,
 * which leaves the pair disagreeing until `verify:plans` fails. The claim wins — it is machine-written
 * and carries the heartbeat — so the marker is rewritten from it, the same repair-after-merge rule
 * `merge=ours` uses for the rendered ledgers. `scripts/post-git-merge.sh` runs it after every merge.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  PLAN_CHAT_LABEL,
  PLAN_CLAIM_LABEL,
  PLAN_CLAIM_QUIET_HOURS,
  chatLabelFromBranch,
  planLabelKind,
  PLAN_NAME,
  claimMarkerRepair,
  claimHolderProblem,
  parsePlanClaim,
  planClaimAgeHours,
  planClaimState,
  planWorkedByAnother,
  refreshedQuietParent,
  resolveClaim,
} from '../src/domain/planClaims';
import type { PlanClaim } from '../src/domain/planClaims';
import { formatTouchedAge, planTouches } from './plan-activity';
import { NO_PLANS_NOTE, findPlansRoot, plansClaimsDir } from './lib/plans-root';

const REPO_ROOT = process.cwd();
const plansRoot = findPlansRoot(REPO_ROOT);
const CLAIMS_DIR = plansClaimsDir(REPO_ROOT);
const PLAN_FILE = /^(?:workorder|handoff|plan)(?:-[^/]*)?\.yaml$/;
const CLAIMED_BY_LINE = /^claimed_by:[ \t]*[^\r\n]*$/m;
const BASE_REF = 'origin/main';
const RELEASE_REASONS = ['finished', 'abandoned', 'handed-off'] as const;
/** Resolved commit a claim is measured and read against; null means the fetch gave us nothing. */
let baseRef: string | null = null;
let baseNote = 'the local copy only';

const args = process.argv.slice(2);
const flagValue = (flag: string): string | undefined => {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
};

function fail(message: string): never {
  console.error(`[plans:claim] ${message}`);
  process.exit(1);
}

/** A ref's commit, or undefined when it does not resolve. */
function revParse(ref: string): string | undefined {
  try {
    const sha = execFileSync('git', ['rev-parse', '--verify', '--quiet', ref], {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return sha.length > 0 ? sha : undefined;
  } catch {
    // Absence is the answer: unresolved git ref returns undefined.
    return undefined;
  }
}

/** The commit a claim is measured against: the freshly fetched main when it resolved. */
function claimRef(): string {
  return baseRef ?? BASE_REF;
}

function planFile(plan: string): string {
  if (!plansRoot) fail(`no plan file named ${plan}.yaml — ${NO_PLANS_NOTE}`);
  const file = path.join(plansRoot.root, `${plan}.yaml`);
  if (!PLAN_FILE.test(path.basename(file)) || !fs.existsSync(file)) {
    fail(`no plan file named ${plan}.yaml in ${plansRoot.relative} — pass --plan with the file name minus .yaml`);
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
    // Reported via fail() helper, which prints and exits non-zero.
    fail(`claims/${plan}.json is not valid JSON — fix or delete it`);
  }
  const parsed = parsePlanClaim(raw, plan);
  if (typeof parsed === 'string') fail(`claims/${plan}.json: ${parsed}`);
  return parsed;
}

function stamp(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Refresh the base first, so a claim already visible on main is not overwritten from a stale tree.
 * The fetch is resolved through `FETCH_HEAD`, exactly as `plans-sync.ts` does: a clone with no
 * tracking refspec leaves `origin/main` frozen at the commit it was cloned at, so measuring against
 * it reported "0 behind" on a branch main had already moved past, and "188 unlanded" for commits
 * main already had. `origin/main` stays the fallback for a clone whose fetch did not resolve.
 */
function fetchBase(): void {
  if (args.includes('--no-fetch')) {
    baseNote = 'the local copy only (--no-fetch)';
    return;
  }
  try {
    // Fetch the remote head into a scratch ref and read that. `FETCH_HEAD` is left stale by a
    // refused fetch (another worktree can own `refs/heads/main`), and a frozen `origin/main` in a
    // clone without the tracking refspec never advances, so neither is the remote's real head.
    const scratch = 'refs/claim/base';
    try {
      execFileSync('git', ['fetch', '--quiet', 'origin', `main:${scratch}`], {
        cwd: process.cwd(),
        stdio: 'ignore',
        timeout: 20_000,
      });
      baseRef = revParse(`${scratch}^{commit}`) ?? revParse('FETCH_HEAD^{commit}') ?? revParse(BASE_REF) ?? null;
    } finally {
      try {
        execFileSync('git', ['update-ref', '-d', scratch], { cwd: process.cwd(), stdio: 'ignore' });
      } catch {
        // Leaving the scratch ref behind changes nothing this check reads; a later fetch resets it.
      }
    }
    baseNote = baseRef ? `the fetched ${BASE_REF}` : 'the local copy only (origin/main unavailable)';
  } catch {
    // Capability probe: offline or missing origin/main falls back to local copy.
    baseRef = null;
    baseNote = 'the local copy only (origin/main unavailable)';
  }
}

function remoteClaim(plan: string): PlanClaim | null {
  let text: string;
  try {
    text = execFileSync('git', ['show', `${claimRef()}:docs/plans/claims/${plan}.json`], {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    // Absence is the answer: claim file does not exist on BASE_REF.
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    // Reported via fail() helper, which prints and exits non-zero.
    fail(`claims/${plan}.json on ${BASE_REF} is not valid JSON — fix it on main first`);
  }
  const parsed = parsePlanClaim(raw, plan);
  if (typeof parsed === 'string') fail(`claims/${plan}.json on ${BASE_REF}: ${parsed}`);
  return parsed;
}

/** The newest of the local and base-branch claims: a claim another chat pushed is the live one. */
function newestClaim(plan: string): PlanClaim | null {
  const local = readClaim(plan);
  const remote = remoteClaim(plan);
  if (!local) return remote;
  if (!remote) return local;
  return Date.parse(remote.heartbeatAt) > Date.parse(local.heartbeatAt) ? remote : local;
}

function setClaimedBy(plan: string, label: string | null): void {
  // A3-5-side plan tools never write plan YAML outside A3-5 docs/plans. When the plans live in
  // staging or another PLANS_ROOT, the claim file is the only claim record.
  if (!plansRoot || plansRoot.source !== 'docs') return;
  const file = planFile(plan);
  const text = fs.readFileSync(file, 'utf8');
  let next: string;
  if (label === null) {
    next = text.replace(/^claimed_by:[ \t]*[^\r\n]*\r?\n/m, '');
  } else if (CLAIMED_BY_LINE.test(text)) {
    next = text.replace(CLAIMED_BY_LINE, `claimed_by: ${label}`);
  } else {
    const lines = text.split(/\r?\n/);
    lines.splice(1, 0, `claimed_by: ${label}`);
    next = lines.join('\n');
  }
  if (next !== text) fs.writeFileSync(file, next);
}

/** Marker text of one plan file, or undefined when the plan carries no claim. */
function claimedByMarker(plan: string): string | undefined {
  return CLAIMED_BY_LINE.test(fs.readFileSync(planFile(plan), 'utf8'))
    ? CLAIMED_BY_LINE.exec(fs.readFileSync(planFile(plan), 'utf8'))![0].replace(/^claimed_by:[ \t]*/, '')
    : undefined;
}

function allPlans(): string[] {
  if (!plansRoot) return [];
  return fs
    .readdirSync(plansRoot.root)
    .filter((file) => PLAN_FILE.test(file))
    .map((file) => file.replace(/\.yaml$/, ''))
    .sort();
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

/** `HEAD` at claim time, so `plans:sync` can tell later how far main has moved past this claim. */
function headSha(): string | undefined {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    // Absence is the answer: unresolvable commit timestamp returns undefined.
    return undefined;
  }
}

/**
 * Refuse a claim taken on a tree `origin/main` has moved past. A plan claimed from a stale branch is
 * the duplicate-work case this project keeps hitting: the steps describe code main already changed.
 * Unlanded commits are only a warning — they may be this very handoff's own first work — but the
 * claim records the base they were built on so `plans:sync` can report the drift later.
 */
function syncBeforeClaim(): void {
  if (baseRef === null) {
    console.log('[plans:claim] WARN — origin/main unreachable, so the sync check ran against the local copy only.');
    return;
  }
  const count = (range: string): number => {
    try {
      return Number.parseInt(
        execFileSync('git', ['rev-list', '--count', range], {
          cwd: process.cwd(),
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim(),
        10
      );
    } catch {
      // Absence is the answer: missing ref treats rev-list count as 0.
      return 0;
    }
  };
  const behind = count(`HEAD..${claimRef()}`);
  if (behind > 0) {
    fail(
      `${BASE_REF} is ${behind} commit(s) past this branch — merge it in first (git fetch origin main && git merge origin/main), run the gates, then claim: a plan claimed from a stale tree describes code main already changed`
    );
  }
  const ahead = count(`${claimRef()}..HEAD`);
  if (ahead > 0) {
    console.log(
      `[plans:claim] WARN — ${ahead} unlanded commit(s) on ${branch() ?? 'this branch'}; land them (AGENTS.md §8) or confirm they are this work order's own first work before claiming another.`
    );
  }
}

/**
 * `--mine` in any form a person types, as the label the claim stores: a full chat id or its six hex
 * become `c<hex6>`, so a chat that pastes its id and one that types its label agree.
 */
export function normaliseMine(raw: string): string {
  if (/^[0-9a-f]{32}$/i.test(raw)) return `c${raw.slice(0, 6).toLowerCase()}`;
  if (/^[0-9a-f]{6}$/i.test(raw)) return `c${raw.toLowerCase()}`;
  return raw;
}

/**
 * The current branch, through git rather than `.git/HEAD`: in a linked worktree `.git` is a file, so
 * the old read failed silently and every claim there recorded no branch at all — which is also why
 * a claim could not be checked against the chat it names.
 */
function branch(): string | undefined {
  try {
    const head = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: process.cwd(),
      encoding: 'utf8',
    }).trim();
    return head && head !== 'HEAD' ? head : undefined;
  } catch {
    // Absence is the answer: detached HEAD or non-git dir returns undefined.
    return undefined;
  }
}

function main(): void {
  const [command = 'list'] = args;
  const plan = flagValue('--plan');
  const mine = normaliseMine(flagValue('--mine') ?? '');

  switch (command) {
    case 'claim': {
      if (!plan) fail('claim needs --plan <plan-name>, e.g. workorder-<topic>');
      if (!mine || !PLAN_CLAIM_LABEL.test(mine)) {
        fail('claim needs --mine <label>: c + six hex of the chat id, or a kebab slug (a-z, 0-9, dash, 2-24 chars)');
      }
      planFile(plan);
      fetchBase();
      syncBeforeClaim();
      const parent = flagValue('--parent');
      const existing = newestClaim(plan);
      // A label that names a chat must be this chat's, so the claim traces to one branch. A slug is
      // only for a project-level holder, or for renewing a claim that predates the rule: refusing
      // those would strand another chat mid-run on a label its own `touch` still needs.
      const legacyHolder = existing?.label === mine && !PLAN_CHAT_LABEL.test(mine);
      if (PLAN_CHAT_LABEL.test(mine)) {
        const expected = chatLabelFromBranch(branch());
        if (expected && expected !== mine) {
          fail(
            `--mine ${mine} is not this chat: ${branch()} is ${expected}. A chat claims as c<first six hex of its chat id>, so the claim maps to one branch`
          );
        }
      } else if (!args.includes('--project-holder') && !legacyHolder) {
        fail(
          '--mine must be c<first six hex of the chat id> (the six hex in this chat\u2019s freebuff/<chat id> branch); a project-level holder passes --project-holder with a kebab slug'
        );
      }
      const kind = legacyHolder ? (existing?.kind ?? 'legacy') : planLabelKind(mine);
      const verdict = resolveClaim(existing, mine, Date.now());
      if (verdict.action === 'refuse') {
        fail(
          `${plan} is claimed by ${verdict.holder}, heartbeat ${verdict.ageHours.toFixed(1)}h ago — a live claim is not adoptable; wait for it to pass ${PLAN_CLAIM_QUIET_HOURS}h or ask ${verdict.holder} to release it`
        );
      }
      if (verdict.action === 'renew') {
        console.log(`[plans:claim] ${plan} already claimed by ${mine}; heartbeat refreshed.`);
      }
      if (verdict.action === 'adopt') {
        console.log(
          `[plans:claim] ${plan} was quiet under ${verdict.replaced} (${verdict.ageHours.toFixed(1)}h) — adopting it as ${mine}.`
        );
      }
      if (!parent && existing?.parent) {
        console.log(
          `[plans:claim] Note: the previous claim was secondary to ${existing.parent}; pass --parent if that is still true.`
        );
      }
      if (verdict.action === 'new') {
        const file = planFile(plan);
        const touch = planTouches([file], Date.now(), plansRoot?.gitRoot ?? REPO_ROOT).get(file);
        if (planWorkedByAnother(touch?.hours ?? null, touch?.local ?? false)) {
          console.log(
            `[plans:claim] Note: ${plan} was edited ${formatTouchedAge(touch?.hours ?? 0)} with no claim on it — if another chat is already on that plan, compare notes before landing.`
          );
        }
      }
      if (parent) {
        if (!PLAN_NAME.test(parent)) fail(`--parent expects a plan name (workorder-<topic>, handoff-<topic> or plan-<topic>), got "${parent}"`);
        if (parent === plan) fail('a plan cannot be its own parent');
        planFile(parent);
        const parentExisting = newestClaim(parent);
        const parentVerdict = resolveClaim(parentExisting, mine, Date.now());
        if (parentVerdict.action === 'refuse') {
          fail(
            `${parent} is claimed by ${parentVerdict.holder}, heartbeat ${parentVerdict.ageHours.toFixed(1)}h ago — one chat claims a parent and its secondary plans; wait for quiet or ask that chat`
          );
        }
        const now = stamp();
        writeClaim(parent, {
          plan: parent,
          label: mine,
          kind,
          claimedAt: parentVerdict.action === 'renew' && parentExisting ? parentExisting.claimedAt : now,
          heartbeatAt: now,
          ...(branch() ? { branch: branch() as string } : {}),
          ...(headSha() ? { baseSha: headSha() as string } : {}),
        });
        setClaimedBy(parent, mine);
        console.log(
          parentVerdict.action === 'renew'
            ? `[plans:claim] ${parent} re-affirmed by ${mine}; heartbeat ${now}.`
            : parentVerdict.action === 'adopt'
              ? `[plans:claim] ${parent} adopted from ${parentVerdict.replaced} as ${mine}; heartbeat ${now}.`
              : `[plans:claim] ${parent} claimed by ${mine} as the parent of ${plan}.`
        );
      }
      const now = stamp();
      const claim: PlanClaim = {
        plan,
        label: mine,
        kind,
        claimedAt: verdict.action === 'renew' && existing ? existing.claimedAt : now,
        heartbeatAt: now,
        ...(branch() ? { branch: branch() as string } : {}),
        ...(headSha() ? { baseSha: headSha() as string } : {}),
        ...(parent ? { parent } : {}),
      };
      writeClaim(plan, claim);
      setClaimedBy(plan, mine);
      console.log(
        parent
          ? `[plans:claim] ${plan} claimed by ${mine} alongside its parent ${parent}; heartbeat ${now}.`
          : `[plans:claim] ${plan} claimed by ${mine}; heartbeat ${now} (checked ${baseNote}).`
      );
      console.log('[plans:claim] Run `touch` on later runs and `release` when the plan finishes.');
      return;
    }

    case 'touch': {
      if (!plan) fail('touch needs --plan <plan-name>, e.g. workorder-<topic>');
      const existing = readClaim(plan);
      if (!existing) fail(`${plan} has no claim — run claim --mine <label> first`);
      const problem = claimHolderProblem(existing, mine, args.includes('--force'), 'touch');
      if (problem) fail(problem);
      if (args.includes('--force') && existing.label !== mine) {
        console.log(`[plans:claim] --force: refreshing ${plan} without changing its claimer ${existing.label}.`);
      }
      const now = stamp();
      writeClaim(plan, { ...existing, heartbeatAt: now });
      setClaimedBy(plan, existing.label);
      if (existing.parent) {
        const parentClaim = readClaim(existing.parent);
        if (!parentClaim) {
          fail(`${existing.parent} is this plan's parent but is not claimed — run claim --plan ${existing.parent} --mine ${existing.label}`);
        }
        if (parentClaim.label !== existing.label) {
          fail(`${existing.parent} is claimed by ${parentClaim.label}, not ${existing.label} — one chat claims a parent and its child`);
        }
        writeClaim(existing.parent, { ...parentClaim, heartbeatAt: now });
        setClaimedBy(existing.parent, parentClaim.label);
        console.log(`[plans:claim] ${existing.parent} refreshed with its child ${plan} (${existing.label}).`);
      }
      console.log(`[plans:claim] ${plan} heartbeat ${now} (${existing.label}).`);
      return;
    }

    case 'release': {
      if (!plan) fail('release needs --plan <plan-name>, e.g. workorder-<topic>');
      const reason = flagValue('--reason');
      if (reason !== undefined && !(RELEASE_REASONS as readonly string[]).includes(reason)) {
        fail(`--reason expects ${RELEASE_REASONS.join(', ')}; got "${reason}"`);
      }
      fetchBase();
      const existing = newestClaim(plan);
      const force = args.includes('--force');
      const problem = claimHolderProblem(existing, mine, force, 'release');
      if (problem) fail(problem);
      const children = allClaims().filter((claim) => claim.parent === plan);
      if (children.length > 0 && !args.includes('--with-children')) {
        fail(
          `${plan} still parents ${children.map((child) => child.plan).join(', ')} — one chat claims a parent and its secondary plans; release the child first, or pass --with-children`
        );
      }
      const claimer = existing?.label ?? mine;
      for (const child of children) {
        if (child.label !== claimer) {
          fail(`${child.plan} is claimed by ${child.label}, not ${claimer} — release it in its own run, not with this parent`);
        }
        fs.rmSync(claimPath(child.plan), { force: true });
        setClaimedBy(child.plan, null);
        console.log(`[plans:claim] ${child.plan} released with its parent (${child.label}).`);
      }
      if (fs.existsSync(claimPath(plan))) fs.rmSync(claimPath(plan));
      // An orphan claim — the plan file was finished and deleted, the claim was left behind — is
      // exactly what its claimer has to be able to clear. Writing the marker needs the file, so a
      // missing one is reported instead of thrown: the claim is gone either way, and a failed exit
      // here told the claimer a working release had not happened.
      if (plansRoot && fs.existsSync(path.join(plansRoot.root, `${plan}.yaml`))) {
        setClaimedBy(plan, null);
      } else {
        console.log(`[plans:claim] ${plan}.yaml is already gone — the claim was all that was left.`);
      }
      console.log(
        existing
          ? `[plans:claim] ${plan} released from ${existing.label}${reason ? ` (${reason})` : ''}.`
          : `[plans:claim] ${plan} had no claim; its claimed_by marker is gone.`
      );
      console.log(
        '[plans:claim] A local release is not a landing — push the plan\'s deletion and this claim to main before calling it done.'
      );
      return;
    }

    case 'reconcile': {
      // Local files only: after a merge the working tree already holds the newest claim, and a
      // fetch here would let an older push on origin/main overwrite a marker this branch just fixed.
      if (plansRoot?.source === 'docs') {
        let repaired = 0;
        for (const name of allPlans()) {
          const claim = readClaim(name);
          const repair = claimMarkerRepair(claimedByMarker(name), claim);
          if (!repair || !claim) continue;
          setClaimedBy(name, repair.label);
          repaired += 1;
          console.log(
            repair.reason === 'stale'
              ? `[plans:claim] ${name} claimed_by: ${repair.replaced} is stale — claims/${name}.json is ${repair.label} (newer heartbeat); marker rewritten.`
              : `[plans:claim] ${name} lost its claimed_by marker — rewritten as ${repair.label} from claims/${name}.json.`
          );
        }
        console.log(
          repaired === 0
            ? '[plans:claim] reconcile: every claim marker already matches its claim.'
            : `[plans:claim] reconcile: ${repaired} stale claim marker(s) rebuilt from their claim. Commit the result.`
        );
      } else {
        console.log(
          '[plans:claim] reconcile: plan YAML is read-only outside A3-5 docs/plans; only claim heartbeats are reconciled.'
        );
      }
      // A quiet parent of a live child is repaired here, not left for a gate to fail an unrelated
      // landing on: the two are touched together, so the child's heartbeat is the missing evidence.
      const now = Date.now();
      let refreshed = 0;
      for (const child of allClaims()) {
        if (!child.parent) continue;
        const parent = readClaim(child.parent);
        if (!parent) continue;
        const repair = refreshedQuietParent(parent, child, now);
        if (!repair) continue;
        writeClaim(child.parent, repair);
        refreshed += 1;
        console.log(
          `[plans:claim] ${child.parent} was quiet under ${parent.label} — heartbeat ${repair.heartbeatAt} copied from its live child ${child.plan}.`
        );
      }
      if (refreshed > 0) {
        console.log(`[plans:claim] reconcile: ${refreshed} quiet parent claim(s) refreshed from a live child. Commit the result.`);
      }
      return;
    }

    case 'list': {
      if (!plansRoot) {
        console.log(`[plans:claim] SKIP — ${NO_PLANS_NOTE}.`);
        return;
      }
      // Every open plan is listed, not only the claims: a plan another chat is working without a
      // claim has no row at all in a claims-only list, which is how a busy plan read as free.
      const now = Date.now();
      const plans = allPlans();
      const claims = new Map(allClaims().map((claim) => [claim.plan, claim]));
      if (plans.length === 0 && claims.size === 0) {
        console.log('[plans:claim] no plan files and no claims.');
        return;
      }
      const touches = planTouches(
        plans.map((name) => path.join(plansRoot.root, `${name}.yaml`)),
        now,
        plansRoot.gitRoot
      );
      console.log(`[plans:claim] ${plans.length} open plan(s), ${claims.size} claim(s):`);
      for (const name of plans) {
        const claim = claims.get(name) ?? null;
        const marker = claimedByMarker(name);
        const holder = marker ?? (plansRoot.source !== 'docs' ? claim?.label : undefined);
        const verdict = planClaimState(holder, claim, now);
        const parts = [name, claim?.label ?? '-', verdict.state];
        if (claim) {
          parts.push(`${planClaimAgeHours(claim, now).toFixed(1)}h`);
        } else {
          const touch = touches.get(path.join(plansRoot.root, `${name}.yaml`));
          if (planWorkedByAnother(touch?.hours ?? null, touch?.local ?? false)) {
            parts.push(`edited ${formatTouchedAge(touch?.hours ?? 0)}, no claim`);
          }
        }
        console.log(parts.join('  '));
      }
      const orphans = [...claims.keys()].filter((name) => !plans.includes(name));
      if (orphans.length > 0) {
        console.log(
          `[plans:claim] claims with no open plan: ${orphans.join(', ')} — verify:plans fails on these`
        );
      }
      return;
    }

    default:
      fail(`unknown command "${command}" — use claim, touch, release, reconcile or list`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
