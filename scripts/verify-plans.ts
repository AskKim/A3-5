/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when a finished work-order or plan file was left behind in docs/plans.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Finished-plan gate.
 *
 * `GEMINI.md` says a work-order/plan file is deleted in the run that finishes it, and one found already
 * finished at startup is deleted then. Nothing enforced that, so a completed work order could sit in
 * `docs/plans/` and reappear on every startup as a standing `EXISTING INCOMPLETE:` notice. This gate
 * fails on any `workorder-*.yaml` / `handoff-*.yaml` / `plan-*.yaml` that has no `[WIP]`/`[TODO]` step left and prints the
 * one-line fix.
 *
 * It also owns the claim marker: a top-level `claimed_by: <label>` says a chat is working that plan. The
 * marker alone only proves someone wrote a line, so the claim is a pair: the marker plus
 * `docs/plans/claims/<plan>.json`, written together by `npm run plans:claim -- claim`. A claim carries
 * a heartbeat, and one whose heartbeat is older than `PLAN_CLAIM_QUIET_HOURS` is reported as quiet and
 * scored free instead of counted as claimed — so `claimed=` means someone is on it now, not that a line was
 * left behind. The gate keeps the label machine-readable and refuses a claim on a finished file.
 *
 * Plans that live in AskKim/staging are outside A3-5 and read-only: the claim file in
 * `docs/plans/claims/` is the claim, a `claimed_by:` marker there is reported once as a leftover
 * instead of failing the daily job, the retired-prefix rule and the legacy list cover A3-5's own
 * `docs/plans/` only, and every message names the plans folder the run actually read.
 *
 * It also owns the `[OWNER]` row: work only the owner can do must not be written as a `[TODO]`, because
 * the next agent reads a `[TODO]` as its own work and either starts it or re-describes it. An
 * `[OWNER]` row has to name the `humanAttentionRegister` row that owns it (`owner: <id>`), so the
 * register stays the single owner queue, and it never counts as an open step — a plan whose only
 * rows are `[OWNER]` is finished and is deleted, while the item lives on in the register.
 *
 * It also refuses two status rows for the same step. Rebasing a plan over another chat's entry keeps
 * both copies, and a stale row left in front of the current one reads as the live measurement — the
 * coverage handoff carried a 70.27% importer row next to its 85.61% successor and a 33.57% store row
 * next to 45.60%. A row's label is everything before the first ` | `, and one label may appear once.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  PLAN_CHAT_LABEL,
  PLAN_CLAIM_LABEL,
  PLAN_CLAIM_QUIET_HOURS,
  childClaimProblem,
  parsePlanClaim,
  planClaimExpiryHours,
  planClaimState,
  planWorkedByAnother,
  type PlanClaim,
} from '../src/domain/planClaims';
import { formatTouchedAge, planTouches } from './plan-activity';
import { HUMAN_REGISTER_ITEMS } from '../src/domain/humanAttentionRegister';
import { NO_PLANS_NOTE, findPlansRoot, plansClaimsDir } from './lib/plans-root';

const REPO_ROOT = process.cwd();
const plansRoot = findPlansRoot(REPO_ROOT);
const CLAIMS_DIR = plansClaimsDir(REPO_ROOT);
const PLAN_FILE = /^(?:workorder|handoff|plan)(?:-[^/]*)?\.yaml$/;
/**
 * The `handoff-`/`plan-` files that predate the `workorder-` rename and still sit inside A3-5's
 * `docs/plans/`. Only these may keep the old prefix: a new file with it fails this gate, so the
 * retired name cannot come back one file at a time. A finished file is deleted and its entry is
 * removed with it. The list is empty now that the plans moved to AskKim/staging: plans outside
 * A3-5 are read-only and are not tracked here.
 */
const LEGACY_LIST = path.join(process.cwd(), 'scripts', 'legacy-plan-files.json');

function readLegacyPlanFiles(): { names: Set<string>; problem: string | null } {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(LEGACY_LIST, 'utf8'));
    if (!Array.isArray(parsed) || parsed.some((name) => typeof name !== 'string')) {
      return { names: new Set(), problem: 'scripts/legacy-plan-files.json must be a JSON array of file names' };
    }
    return { names: new Set(parsed as string[]), problem: null };
  } catch (error) {
    // Reported, not swallowed: the problem string fails the gate, so an unreadable list cannot pass a legacy file.
    return { names: new Set(), problem: `scripts/legacy-plan-files.json cannot be read: ${String(error)}` };
  }
}

const LEGACY_PLAN_FILES = readLegacyPlanFiles();
/**
 * A ceiling, not a target. It equals the list length, so the list may only shrink: a finished plan
 * lowers both in the same change, and adding a name fails until the ceiling is deliberately raised
 * here. Without it, one change could add its own `handoff-` name to the list and pass.
 */
const LEGACY_PLAN_FILE_LIMIT = 0;
const OPEN_STEP = /^\s*-\s*\[(?:WIP|TODO)\]/m;
const CLAIMED_BY = /^claimed_by:[ \t]*([^\r\n]*?)[ \t]*$/m;
const CLAIM_FILE = /^[^/]+\.json$/;
const STEP_ROW = /^\s*-\s*\[(?:DONE|WIP|TODO|OWNER)\]\s*(.+)$/;
const STEP_LABEL = (row: string) => row.split(' | ')[0].trim();
const OPEN_WIP_STEP = /^\s*-\s*\[WIP\]/m;
const OWNER_ROW = /^\s*-\s*\[OWNER\]\s*(.+)$/;
const OWNER_REFERENCE = /\bowner:\s*([a-z0-9]+(?:-[a-z0-9]+)*)/;
const OWNER_ONLY = /^\s*-\s*\[OWNER\]/m;
const REGISTER_IDS = new Set(HUMAN_REGISTER_ITEMS.map((item) => item.id));

const args = process.argv.slice(2);
const flagValue = (flag: string): string | undefined => {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
};
const MINE_LABEL = flagValue('--mine');
const VERBOSE = args.includes('--verbose');
const slug = (file: string) =>
  file.replace(/^(?:workorder|handoff)-/, '').replace(/^plan-/, '').replace(/\.yaml$/, '');

if (!plansRoot) {
  console.log(`[verify:plans] SKIP — ${NO_PLANS_NOTE}.`);
  process.exit(0);
}
const PLANS_DIR = plansRoot.root;
const PLANS_LABEL = plansRoot.relative;
const PLANS_SOURCE = plansRoot.source;
/**
 * True only when this run reads A3-5's own `docs/plans/`. Plans in staging are read-only copies:
 * a retired `handoff-`/`plan-` name there is history from before the rename and cannot be renamed
 * by this repo, so the retired-prefix rule and the legacy list are enforced for A3-5 alone.
 */
const IS_A3_5_PLANS = path.resolve(PLANS_DIR) === path.resolve(REPO_ROOT, 'docs', 'plans');

const NOW = Date.now();
const problems: string[] = [];
const open: string[] = [];
const claimed: { file: string; label: string }[] = [];
const expiring: { file: string; label: string; hoursLeft: number }[] = [];
const quiet: { file: string; label: string; ageHours: number }[] = [];
const workedUnclaimed: { file: string; touchedHoursAgo: number }[] = [];
const stagingMarkers: { file: string; label: string }[] = [];
const legacyLabels: { file: string; label: string }[] = [];
const quietParents: { child: string; parent: string; label: string; ageHours: number }[] = [];
const claims = new Map<string, PlanClaim>();
const openPlans = new Set<string>();

if (fs.existsSync(CLAIMS_DIR)) {
  for (const file of fs.readdirSync(CLAIMS_DIR).filter((name) => CLAIM_FILE.test(name)).sort()) {
    const plan = file.replace(/\.json$/, '');
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(CLAIMS_DIR, file), 'utf8'));
    } catch {
      // Reported via problems array for invalid claim JSON.
      problems.push(`claims/${file} is not valid JSON — fix it or delete it`);
      continue;
    }
    const parsed = parsePlanClaim(raw, plan);
    if (typeof parsed === 'string') {
      problems.push(`claims/${file}: ${parsed}`);
      continue;
    }
    claims.set(plan, parsed);
    if (!fs.existsSync(path.join(PLANS_DIR, `${plan}.yaml`))) {
      problems.push(`claims/${file} names no plan file in ${PLANS_LABEL} — a finished plan takes its claim with it`);
    }
  }
}

if (!fs.existsSync(PLANS_DIR)) {
  problems.push(
    `missing directory: ${PLANS_LABEL} (plans source: ${PLANS_SOURCE}) — this run resolves its plans to that folder and it does not exist`
  );
} else {
  const files = fs
    .readdirSync(PLANS_DIR)
    .filter((file) => PLAN_FILE.test(file))
    .sort();
  // One git pass for every plan file, so the report costs the same with ten plans or two.
  const touches = planTouches(
    files.map((file) => path.join(PLANS_DIR, file)),
    NOW,
    plansRoot.gitRoot
  );

  if (LEGACY_PLAN_FILES.problem) problems.push(LEGACY_PLAN_FILES.problem);
  const legacyCount = LEGACY_PLAN_FILES.names.size;
  if (legacyCount > LEGACY_PLAN_FILE_LIMIT) {
    problems.push(
      `scripts/legacy-plan-files.json lists ${legacyCount} names; the limit is ${LEGACY_PLAN_FILE_LIMIT} and the list may only shrink — finish a listed plan instead of adding a name`
    );
  } else if (legacyCount < LEGACY_PLAN_FILE_LIMIT) {
    problems.push(
      `scripts/legacy-plan-files.json lists ${legacyCount} names but the limit is ${LEGACY_PLAN_FILE_LIMIT} — lower LEGACY_PLAN_FILE_LIMIT in scripts/verify-plans.ts to ${legacyCount} in the same change, because the list may only shrink`
    );
  }
  for (const file of fs.readdirSync(PLANS_DIR).filter((name) => /\.yml$/i.test(name)).sort()) {
    problems.push(
      `${PLANS_LABEL}/${file} ends in .yml — the plan tools read .yaml only, so no gate, claim or list sees it; save plans as ${PLANS_LABEL}/workorder-<topic>.yaml`
    );
  }
  // The legacy list tracks names still inside A3-5's docs/plans only. Plans in staging are
  // read-only copies, so a listed name missing from staging says nothing about A3-5.
  if (IS_A3_5_PLANS) {
    for (const name of LEGACY_PLAN_FILES.names) {
      if (!fs.existsSync(path.join(PLANS_DIR, name))) {
        problems.push(
          `scripts/legacy-plan-files.json lists ${name}, but ${PLANS_LABEL}/${name} is gone — remove the line, because a listed name may keep the retired prefix`
        );
      }
    }
  }

  for (const file of files) {
    // Plans outside A3-5 are read-only: the old `handoff-`/`plan-` names in staging predate the
    // rename and cannot be renamed from this repo, so only A3-5's own docs/plans fails this rule.
    if (
      IS_A3_5_PLANS &&
      /^(?:handoff|plan)(?:-|$)/.test(file.replace(/\.yaml$/, '')) &&
      !LEGACY_PLAN_FILES.names.has(file)
    ) {
      problems.push(
        `${PLANS_LABEL}/${file} uses the retired \`handoff-\`/\`plan-\` prefix — save new plans as docs/plans/workorder-<topic>.yaml (the active folder is ${PLANS_LABEL}); only the names in scripts/legacy-plan-files.json may keep the old prefix`
      );
    }
    const text = fs.readFileSync(path.join(PLANS_DIR, file), 'utf8');
    const isOpen = OPEN_STEP.test(text);
    const claimedBy = text.match(CLAIMED_BY);
    const planName = file.replace(/\.yaml$/, '');
    const claim = claims.get(planName) ?? null;
    if (!isOpen) {
      problems.push(
        OWNER_ONLY.test(text)
          ? `${file} has no open agent step — its remaining work is [OWNER], which lives in src/domain/humanAttentionRegister.ts: git rm ${PLANS_LABEL}/${file}, and release any claim with it`
          : `${file} has no open steps — finished files are deleted: git rm ${PLANS_LABEL}/${file}`
      );
      if (claimedBy) problems.push(`${file} is still claimed_by: ${claimedBy[1]} but has nothing left to do — delete it`);
      if (claim) {
        problems.push(`${file} still has claims/${planName}.json — release it in the run that deletes the plan`);
      }
      continue;
    }
    open.push(file);
    openPlans.add(planName);
    const firstSeen = new Map<string, number>();
    const rows = text.split(/\r?\n/);
    for (let index = 0; index < rows.length; index += 1) {
      const owner = OWNER_ROW.exec(rows[index]);
      if (owner) {
        const reference = OWNER_REFERENCE.exec(owner[1]);
        if (!reference) {
          problems.push(
            `${file}:${index + 1} is an [OWNER] row with no owner: <register-id> — name the humanAttentionRegister row that owns it (that file is the only owner queue), or make it [TODO] if an agent can do it`
          );
        } else if (!REGISTER_IDS.has(reference[1])) {
          problems.push(
            `${file}:${index + 1} names owner: ${reference[1]}, which is no row in src/domain/humanAttentionRegister.ts — add the row there, or fix the id`
          );
        }
      }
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
    // A `[WIP]` row is a chat saying "I am on this step", so a plan can be free only while every
    // open row is `[TODO]`. Without this, the honest in-progress plan is the one the report hides.
    if (!claim && OPEN_WIP_STEP.test(text)) {
      problems.push(
        `${file} has a [WIP] step but no claim — a [WIP] row marks work in progress: run npm run plans:claim -- claim --plan ${planName} --mine <label>, or return the row to [TODO]`
      );
    }
    let holder: string | undefined;
    if (!IS_A3_5_PLANS) {
      // Plans outside A3-5 are read-only: the claim file in docs/plans/claims/ is the claim, and a
      // claimed_by: marker there is a leftover reported below, never trusted as the claim.
      if (claimedBy) stagingMarkers.push({ file, label: claimedBy[1] });
      holder = claim?.label;
      if (!holder) {
        // Free of a claim, but edited inside the claim window: report it instead of calling it free.
        const touch = touches.get(path.join(PLANS_DIR, file));
        if (planWorkedByAnother(touch?.hours ?? null, touch?.local ?? false)) {
          workedUnclaimed.push({ file, touchedHoursAgo: touch?.hours ?? 0 });
        }
        continue;
      }
    } else {
      holder = claimedBy?.[1];
      if (!claimedBy) {
        if (claim) {
          problems.push(
            `claims/${planName}.json claims ${PLANS_LABEL}/${file} but it has no claimed_by: — run npm run plans:claim -- reconcile, or release the claim`
          );
          continue;
        }
        // Free of a claim, but edited inside the claim window: report it instead of calling it free.
        // This worktree's own dirty edit or own commit is skipped: it is not a collision.
        const touch = touches.get(path.join(PLANS_DIR, file));
        if (planWorkedByAnother(touch?.hours ?? null, touch?.local ?? false)) {
          workedUnclaimed.push({ file, touchedHoursAgo: touch?.hours ?? 0 });
        }
        continue;
      }
    }
    if (!holder || !PLAN_CLAIM_LABEL.test(holder)) {
      problems.push(
        holder
          ? `${file} claimed_by: "${holder}" is not a short kebab slug (a-z, 0-9, dash, 2-24 chars)`
          : `${file} has claimed_by: with no label — name the claiming chat, or drop the key`
      );
      continue;
    }
    // A claim written before the c<hex6> rule keeps working: failing it would strand the chat that
    // still has to `touch` or `release` it. It is reported instead, so the source is not hidden.
    if (!PLAN_CHAT_LABEL.test(holder) && claim?.kind !== 'project') {
      legacyLabels.push({ file, label: holder });
    }
    const verdict = planClaimState(holder, claim, NOW);
    if (verdict.state === 'unclaimed') {
      problems.push(
        `${PLANS_LABEL}/${file} is claimed_by: ${holder} with no claim file in docs/plans/claims/ — run npm run plans:claim -- claim --plan ${planName} --mine ${holder}`
      );
      continue;
    }
    if (verdict.state === 'mismatch') {
      problems.push(
        `${PLANS_LABEL}/${file} claimed_by: ${holder} but claims/${planName}.json names ${claim?.label ?? 'nobody'} — one of the two is stale; run npm run plans:claim -- reconcile (the claim's heartbeat wins)`
      );
      continue;
    }
    if (verdict.state === 'quiet') {
      quiet.push({ file, label: holder, ageHours: verdict.ageHours });
      continue;
    }
    claimed.push({ file, label: holder });
    const hoursLeft = claim ? planClaimExpiryHours(claim, NOW) : null;
    if (hoursLeft !== null) expiring.push({ file, label: holder, hoursLeft });
  }
}

// A secondary work order does not hand the parent off: the same chat keeps both claims, so a parent
// cannot read free while the work it spawned is still open under another file. A quiet parent is
// reported, never failed: it is already scored free, and failing every landing on one abandoned
// claim pair blocked work that had nothing to do with it.
for (const [plan, claim] of claims) {
  if (!claim.parent) continue;
  const parentClaim = claims.get(claim.parent) ?? null;
  const parentVerdict = parentClaim ? planClaimState(parentClaim.label, parentClaim, NOW) : null;
  if (parentVerdict?.state === 'quiet' && parentClaim) {
    quietParents.push({
      child: plan,
      parent: claim.parent,
      label: parentClaim.label,
      ageHours: parentVerdict.ageHours,
    });
  }
  const problem = childClaimProblem({
    child: claim,
    parentClaim,
    parentHasOpenSteps: openPlans.has(claim.parent),
  });
  if (problem) problems.push(`claims/${plan}.json ${problem}`);

  const seen = new Set([plan]);
  let cursor: string | undefined = claim.parent;
  while (cursor) {
    if (seen.has(cursor)) {
      problems.push(`claims/${plan}.json: ${cursor} and ${plan} are in a parent cycle — break it`);
      break;
    }
    seen.add(cursor);
    cursor = claims.get(cursor)?.parent;
  }
}

// A claimed_by: marker in a staging plan is not the claim and must not stay: report it once per
// plan with the exact command that removes the line, and do not fail the daily read-only job for it.
const quotePath = (value: string) =>
  /^[A-Za-z0-9_./@:+-]+$/.test(value) ? value : `'${value.replace(/'/g, `'\\''`)}'`;
for (const entry of stagingMarkers) {
  console.log(
    `[verify:plans] STAGING-MARKER ${PLANS_LABEL}/${entry.file} carries claimed_by: ${entry.label} — the claim is the claim file in docs/plans/claims/, not a YAML marker; remove the line from the staging plan with: sed -i '/^claimed_by:/d' ${quotePath(path.join(PLANS_DIR, entry.file))}`
  );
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
  const mineFile = MINE_LABEL
    ? [...claimed, ...quiet].find((entry) => entry.label === MINE_LABEL)
    : undefined;
  const quietPart = quiet.length > 0 ? ` quiet=${quiet.length}` : '';
  const line = `[verify:plans] PLANS mine=${mineFile ? slug(mineFile.file) : 'none'} claimed=${claimed.length}${quietPart} open=${open.length}`;
  console.log(VERBOSE ? `${line} :: ${open.map(slug).join(', ')}` : line);
  if (quiet.length > 0) {
    console.log(
      `[verify:plans] QUIET ${quiet
        .map((entry) => `${slug(entry.file)} (${entry.label}, ${Math.round(entry.ageHours)}h)`)
        .join(', ')} — scored free; \`npm run plans:claim -- touch\` keeps a live claim alive`
    );
  }
  if (quietParents.length > 0) {
    console.log(
      `[verify:plans] QUIET-PARENT ${quietParents
        .map(
          (entry) =>
            `claims/${entry.child}.json → ${entry.parent} (${entry.label}, ${Math.round(entry.ageHours)}h)`
        )
        .join(', ')} — scored free, not a failure; the same chat touching the child refreshes the parent, and reconcile does it from a live child`
    );
  }
  if (expiring.length > 0) {
    console.log(
      `[verify:plans] EXPIRING ${expiring
        .map((entry) => `${slug(entry.file)} (${entry.label}, ${entry.hoursLeft.toFixed(1)}h left)`)
        .join(', ')} — touch before the ${PLAN_CLAIM_QUIET_HOURS}h window or the plan frees itself`
    );
  }
  if (workedUnclaimed.length > 0) {
    console.log(
      `[verify:plans] WORKED-UNCLAIMED ${workedUnclaimed
        .map(
          (entry) =>
            `${slug(entry.file)} (edited ${formatTouchedAge(entry.touchedHoursAgo)})`
        )
        .join(', ')} — no claim file, so the report calls it free: claim it, or confirm it is abandoned`
    );
  }
}

if (legacyLabels.length > 0) {
  console.log(
    `[verify:plans] LEGACY-LABEL ${legacyLabels
      .map((entry) => `${slug(entry.file)} (${entry.label})`)
      .join(', ')} — a claim from before the c<hex6> rule: it keeps working until released, and new claims must be c<first six hex of the chat id> or pass --project-holder`
  );
}
