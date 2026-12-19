/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds the folder that holds the work-order plans. It checks `PLANS_ROOT`,
 * then a staging checkout at `../staging/plans`, then `docs/plans`. If none exists, callers skip
 * cleanly instead of failing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared plans-root resolver for every plan reader. Claims stay in A3-5 at `docs/plans/claims/`,
 * so `plansClaimsDir()` is separate from the plans root. `gitRoot` is the repository that owns the
 * plans folder, so git-backed readers (`planTouches`, first-commit checks) run in the right repo.
 */
import fs from 'node:fs';
import path from 'node:path';

export interface PlansRoot {
  readonly root: string;
  readonly relative: string;
  readonly source: 'env' | 'staging' | 'docs';
  readonly gitRoot: string;
}

export const NO_PLANS_NOTE =
  'no plans folder found (checked PLANS_ROOT, ../staging/plans, docs/plans)';

function isDirectory(candidate: string): boolean {
  try {
    return fs.statSync(candidate).isDirectory();
  } catch {
    // Absence is the answer: a missing or unreadable path is not a plans folder.
    return false;
  }
}

function findGitRoot(start: string): string {
  let current = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(current, '.git'))) return current;
    const parent = path.dirname(current);
    if (parent === current) return path.resolve(start);
    current = parent;
  }
}

/** The active plans folder, or null when neither staging nor A3-5 has one. */
export function findPlansRoot(repoRoot: string = process.cwd()): PlansRoot | null {
  const root = path.resolve(repoRoot);
  const env = process.env.PLANS_ROOT?.trim();
  if (env) {
    const candidate = path.resolve(root, env);
    if (isDirectory(candidate)) {
      return { root: candidate, relative: env, source: 'env', gitRoot: findGitRoot(candidate) };
    }
  }
  const staging = path.resolve(root, '..', 'staging', 'plans');
  if (isDirectory(staging)) {
    return {
      root: staging,
      relative: 'AskKim/staging/plans',
      source: 'staging',
      gitRoot: findGitRoot(staging),
    };
  }
  const docs = path.join(root, 'docs', 'plans');
  if (isDirectory(docs)) {
    return { root: docs, relative: 'docs/plans', source: 'docs', gitRoot: findGitRoot(docs) };
  }
  return null;
}

/** Claims stay in A3-5, whatever folder the plan YAML files currently live in. */
export function plansClaimsDir(repoRoot: string = process.cwd()): string {
  return path.join(path.resolve(repoRoot), 'docs', 'plans', 'claims');
}
