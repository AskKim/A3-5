/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Improvement id allocator (`scripts/improvement-id.ts`).
 *
 * PART 1 — FOR HUMANS: run `npm run improvements:id -- claim` before you write a new registry
 * entry. It prints the id to use and writes a claim file; push that file to `main` first, so the
 * merge you eventually land cannot make you renumber the entry.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Allocation reads three sources: the local registry, the base branch (`origin/main`, else the last
 * fetch), and the claims already on disk or on that branch. A claim is one small JSON file under
 * `src/domain/improvements/claims/`; because it lands on `main` before the entry does, the next
 * chat's `next` call sees the number as taken and moves on, instead of both writing the same id and
 * one of them renumbering after a fetch-merge-rebuild round.
 *
 * `nextFreeImprovementId` (pure, tested) does the arithmetic; this file only gathers inputs and
 * writes/removes claim files. Commands: `next`, `claim`, `list`, `prune`, `reconcile`.
 *
 * `reconcile` is the other half of the collision the claim rule cannot prevent: an id is a claim file
 * and an entry that repeats its token, so a merge can keep one side of each and the token drifts.
 * It rewrites the claim from the landed entry (`claimReconcilePlan`, the entry wins) and reports the
 * pairs a person still has to fix; `scripts/post-git-merge.sh` runs it after every merge.
 */

import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { claimReconcilePlan } from '../src/domain/improvementClaims';
import { IMPROVEMENTS_REGISTRY, nextFreeImprovementId } from '../src/domain/improvementRegistry';

const ROOT = process.cwd();
const CLAIMS_DIR = 'src/domain/improvements/claims';
const ENTRIES_DIR = 'src/domain/improvements/entries';
/** The first id allocated under the claim rule; older entries never had a claim file. */
const CLAIMED_ID_FLOOR = 322;
const ENTRY_FILE_RE = /^imp-(\d{3,})\.ts$/;
const ENTRY_TOKEN_RE = /^\s*claimToken:\s*'([^']+)',?\s*$/m;
const CLAIM_FILE_RE = /^IMP-\d{3,}\.json$/;
const ENTRY_ID_RE = /id:\s*'(IMP-\d{3,})'/g;
const LEDGER_HEADING_RE = /^### (IMP-\d{3,}):/gm;

function runGit(args: string[]): string | null {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  } catch {
    return null;
  }
}

function collect(text: string, pattern: RegExp): string[] {
  const ids: string[] = [];
  pattern.lastIndex = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) ids.push(match[1]);
  return ids;
}

function claimIdsOnDisk(): string[] {
  const dir = join(ROOT, CLAIMS_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => CLAIM_FILE_RE.test(name))
    .map((name) => name.replace(/\.json$/, ''));
}

function entryFilesOnDisk(): { id: string; number: number; claimToken: string | null }[] {
  const dir = join(ROOT, ENTRIES_DIR);
  if (!existsSync(dir)) return [];
  const entries: { id: string; number: number; claimToken: string | null }[] = [];
  for (const name of readdirSync(dir)) {
    const match = ENTRY_FILE_RE.exec(name);
    if (!match) continue;
    const number = Number(match[1]);
    const text = readFileSync(join(dir, name), 'utf8');
    entries.push({
      id: `IMP-${String(number).padStart(3, '0')}`,
      number,
      claimToken: ENTRY_TOKEN_RE.exec(text)?.[1] ?? null,
    });
  }
  return entries;
}

function localIds(): string[] {
  return [...IMPROVEMENTS_REGISTRY.map((entry) => entry.id), ...claimIdsOnDisk()];
}

function idsAtRef(ref: string): string[] {
  const listing = runGit([
    'ls-tree',
    '-r',
    '--name-only',
    ref,
    '--',
    'src/domain/improvements',
    'IMPROVEMENTS.md',
  ]);
  if (listing === null) return [];

  const ids: string[] = [];
  for (const path of listing.split('\n').filter(Boolean)) {
    if (path.startsWith(`${CLAIMS_DIR}/`)) {
      const name = path.split('/').pop() ?? '';
      if (CLAIM_FILE_RE.test(name)) ids.push(name.replace(/\.json$/, ''));
      continue;
    }
    const trackedEntryFile =
      path.startsWith('src/domain/improvements/entries/') ||
      /^src\/domain\/improvements\/registry-part-\d+\.ts$/.test(path) ||
      path === 'IMPROVEMENTS.md';
    if (!trackedEntryFile) continue;

    const text = runGit(['show', `${ref}:${path}`]);
    if (text === null) continue;
    ids.push(...collect(text, ENTRY_ID_RE), ...collect(text, LEDGER_HEADING_RE));
  }
  return ids;
}

function resolveBaseRef(explicit?: string): string | null {
  if (explicit) return explicit;
  for (const ref of ['origin/main', 'FETCH_HEAD']) {
    if (runGit(['rev-parse', '--verify', '--quiet', ref]) !== null) return ref;
  }
  return null;
}

function readFlag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function printClaimInstructions(id: string, path: string, baseRef: string | null, token: string): void {
  console.log(`[improvement-id] Claimed ${id} in ${path}.`);
  console.log(
    '[improvement-id] NOT RESERVED YET — this file is local-only until it is on main. Push it on its own commit before writing the entry.'
  );
  console.log(
    baseRef
      ? `[improvement-id] Base: ${baseRef}.`
      : '[improvement-id] No base ref was found; the claim reflects this worktree only.'
  );
  console.log(
    '[improvement-id] A claim that never lands loses the id to the next chat that pushes it first; `verify:entries` now fails an entry whose claim is not on main.'
  );
  console.log('[improvement-id] If that push is rejected, fetch main and rerun `npm run improvements:id -- claim`.');
  console.log(`[improvement-id] Use \`id: '${id}'\` and \`claimToken: '${token}'\` in entries/${id.toLowerCase()}.ts.`);
}

function main(): void {
  const [command = 'next', ...args] = process.argv.slice(2);
  const baseRef = resolveBaseRef(readFlag(args, '--from'));
  const ids = [...localIds(), ...(baseRef ? idsAtRef(baseRef) : [])];
  const nextId = nextFreeImprovementId(ids);

  switch (command) {
    case 'next':
      console.log(nextId);
      return;

    case 'claim': {
      const path = join(CLAIMS_DIR, `${nextId}.json`);
      mkdirSync(join(ROOT, CLAIMS_DIR), { recursive: true });
      const branch = runGit(['rev-parse', '--abbrev-ref', 'HEAD'])?.trim() ?? 'unknown';
      const baseSha = baseRef ? runGit(['rev-parse', baseRef])?.trim() ?? null : null;
      const token = randomUUID();
      writeFileSync(
        join(ROOT, path),
        `${JSON.stringify(
          { id: nextId, token, branch, claimedAt: new Date().toISOString(), baseRef, baseSha },
          null,
          2
        )}\n`
      );
      printClaimInstructions(nextId, path, baseRef, token);
      return;
    }

    case 'reconcile': {
      const claims = claimIdsOnDisk().map((id) => {
        const path = join(CLAIMS_DIR, `${id}.json`);
        try {
          const claim = JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as { token?: string };
          return { id, path, token: claim.token ?? null };
        } catch {
          return { id, path, token: null };
        }
      });
      const entries = entryFilesOnDisk().filter((entry) => entry.number >= CLAIMED_ID_FLOOR);
      const plan = claimReconcilePlan({ claims, entries });

      for (const repair of plan.repairs) {
        const claim = claims.find((candidate) => candidate.id === repair.id);
        if (!claim) continue;
        const raw = JSON.parse(readFileSync(join(ROOT, claim.path), 'utf8')) as Record<string, unknown>;
        writeFileSync(join(ROOT, claim.path), `${JSON.stringify({ ...raw, token: repair.token }, null, 2)}\n`);
      }

      console.log(
        `[improvement-id] reconcile: aligned ${plan.repairs.length} claim token(s)` +
          (plan.repairs.length > 0 ? ` (${plan.repairs.map((repair) => repair.id).join(', ')})` : '') +
          '.'
      );
      for (const id of plan.entryWithoutClaim) {
        console.log(`[improvement-id] reconcile: ${id} has an entry but no claim file — run \`npm run improvements:id -- claim\` or renumber it.`);
      }
      for (const id of plan.entryWithoutToken) {
        console.log(`[improvement-id] reconcile: ${id} carries no claimToken, so its claim cannot be aligned — add the token claims/${id}.json holds.`);
      }
      return;
    }

    case 'list': {
      for (const id of claimIdsOnDisk().sort()) {
        const path = join(ROOT, CLAIMS_DIR, `${id}.json`);
        let detail = '';
        try {
          const claim = JSON.parse(readFileSync(path, 'utf8')) as { branch?: string; claimedAt?: string };
          detail = [claim.claimedAt, claim.branch].filter(Boolean).join(' · ');
        } catch {
          detail = 'unreadable claim file';
        }
        console.log(`${id}  ${detail}`);
      }
      return;
    }

    case 'prune': {
      const newestEntry = Math.max(
        0,
        ...IMPROVEMENTS_REGISTRY.map((entry) => Number(/^IMP-(\d{3,})$/.exec(entry.id)?.[1] ?? 0))
      );
      let removed = 0;
      for (const id of claimIdsOnDisk()) {
        const number = Number(/^IMP-(\d{3,})$/.exec(id)?.[1] ?? 0);
        if (number > 0 && number <= newestEntry) {
          rmSync(join(ROOT, CLAIMS_DIR, `${id}.json`));
          removed += 1;
        }
      }
      console.log(`[improvement-id] Pruned ${removed} claim(s) already covered by an entry.`);
      return;
    }

    default:
      console.error(
        `[improvement-id] Unknown command "${command}". Use next, claim, list, prune or reconcile.`
      );
      process.exitCode = 1;
  }
}

main();
