#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A landing must not carry a file that a test or a browser run made. This check
 * looks at the tree and at the commits this branch adds, and refuses a stray download, a demo archive,
 * a screenshot a harness wrote, a browser recording or an exported backup. Every refusal names the path
 * and says what it looks like, so the fix is one delete.
 *
 * Why it exists: a browser test that downloaded a demo ZIP swept it into a commit, and a second landing
 * had to take it out. `npm run land` pushes a branch straight to the Merge Train and never goes through
 * a pull request, so the repo guard's wildcard ban on `.zip` files is not in that path. An ignore line is not enough
 * either: a file can be present in the tree and still land from an earlier commit. This is the check
 * that runs where the landing happens.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Two legs, both read-only:
 *   1. the tree — `git status --porcelain=v1 -uall --ignored=matching`, so an untracked file and an
 *      ignored-but-present file (a downloaded backup, a `shots/` folder) are both seen;
 *   2. the branch — `git diff --name-status --diff-filter=A <merge-base origin/main HEAD>..HEAD`, so an
 *      artifact already committed on this branch is named too. If `origin/main` is missing (a shallow
 *      CI checkout), the check fetches main and HEAD once at depth 200 and tries again; if that fails,
 *      the leg prints that it was skipped and the tree leg still runs. A skipped leg is never counted as a pass.
 *
 * The patterns are about what a test or browser run makes, not about whole folders. An exemption is a
 * path prefix with a reason a reader can decide on, in the same spirit as the boot-entry allowlist: a
 * legitimate folder keeps working, and the reason is on the record next to it. Nothing under
 * `node_modules/`, `dist/`, `build/` or `coverage/` is scanned: those are rebuilt, never landed.
 *
 * `scripts/land.ts` calls this before it queues, so the refusal names the file at queue time as well as
 * in CI. Exit codes: 0 pass (or a clean skip of the history leg), 1 a test-made file was found, 2 the
 * check could not be evaluated (git failed) — exit 2 is never a pass.
 */

import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();

/** Folders that are rebuilt or installed, never landed. */
const SKIP_PREFIXES = ['node_modules/', 'dist/', 'build/', 'coverage/', '.git/', '.vite/'];

interface Exemption {
  /** Repo-relative folder or file this exempts, with its trailing slash when it is a folder. */
  readonly path: string;
  /** Why this path may hold a file the patterns would otherwise refuse. */
  readonly reason: string;
}

/**
 * Named exemptions. Each one is a path some workflow legitimately fills, and the reason is what a
 * reader needs to decide whether the exemption still holds.
 */
const EXEMPTIONS: readonly Exemption[] = [
  {
    path: 'public/assets/aistudio/',
    reason:
      'AI Studio export bundles are gitignored on purpose and used only by the AI Studio import flow; nothing here is part of a build or a landing.',
  },
  {
    path: 'aistudio-io/',
    reason:
      'Owner-curated two-way handoff folder for AI Studio (ai-studio-1-launch-dev-repo.yml / ai-studio-2-sync-back-pr.yml); files here are chosen by a person, not test output.',
  },
  {
    path: 'import/',
    reason: 'The keeper drops files here for a deliberate import; they are the owner’s data, not test output.',
  },
  {
    path: 'export/',
    reason: 'The keeper’s own export folder, gitignored beside it; a file here is chosen by a person.',
  },
  {
    path: 'upload/',
    reason: 'The keeper’s own upload staging folder, gitignored beside it; a file here is chosen by a person.',
  },
  {
    path: 'old/',
    reason: 'The keeper’s archive of older copies, gitignored beside it; a file here is chosen by a person.',
  },
  {
    path: 'docs/screenshots/',
    reason: 'Reviewed capture sets that a page links to; a person looks at each one before it is committed.',
  },
  {
    path: 'docs/agent/findings/messy-imports-2026-12-21/inputs/',
    reason:
      'Hand-written wrong-on-purpose import input files attached to MESSY_IMPORTS_2026-12-21.md so each defect can be reproduced; fake names and tags only, no real herd data, committed on purpose.',
  },
];

interface Rule {
  /** What the file looks like, in the words the refusal prints. */
  readonly looks: string;
  /** True when this relative path matches. */
  readonly match: (rel: string) => boolean;
}

const under = (rel: string, folder: string) => rel.startsWith(folder);

const RULES: readonly Rule[] = [
  {
    looks: 'a demo archive or a download',
    match: (rel) => /\.(zip|7z|tar|tgz|gz|rar)$/i.test(rel),
  },
  {
    looks: 'a browser run recording',
    match: (rel) => /\.(har|webm)$/i.test(rel),
  },
  {
    looks: 'a downloaded file a test did not clean up',
    match: (rel) => /(^|\/)(download|downloads)$/i.test(rel) || /(^|\/)[^/]*-download\.[a-z0-9]+$/i.test(rel),
  },
  {
    looks: 'a screenshot a harness wrote',
    match: (rel) =>
      /\.(png|jpe?g|webp)$/i.test(rel) &&
      (!rel.includes('/') ||
        ['shots/', 'test-results/', 'playwright-report/', 'blob-report/', 'screenshots/', 'artifacts/'].some((folder) =>
          under(rel, folder)
        )),
  },
  {
    looks: 'an exported backup or database copy',
    match: (rel) =>
      /\.(sqlite3?|db)$/i.test(rel) ||
      /(^|\/)([^/]*(backup|archive)[^/]*\.json|[^/]*\.vault\.json)$/i.test(rel),
  },
];

const exempt = (rel: string): Exemption | undefined =>
  EXEMPTIONS.find((entry) => (entry.path.endsWith('/') ? under(rel, entry.path) : rel === entry.path));

const skipped = (rel: string) => SKIP_PREFIXES.some((prefix) => under(rel, prefix));

const git = (args: string[]): string => {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const detail = (error as { stderr?: Buffer | string }).stderr;
    throw new Error(typeof detail === 'string' ? detail : detail?.toString() ?? String(error));
  }
};

/** Unquote a porcelain path; git quotes a path with a space or a non-ASCII byte. */
function unquote(raw: string): string {
  const text = raw.trim();
  if (!text.startsWith('"')) return text;
  const inner = text.slice(1, text.endsWith('"') ? -1 : undefined);
  try {
    return JSON.parse(`"${inner}"`) as string;
  } catch {
    // A path git quoted but JSON cannot parse is still a path: the unescaped text is the best reading,
    // and a wrong reading can only add a refusal, never hide one.
    return inner;
  }
}

interface Finding {
  readonly where: 'tree' | 'branch';
  readonly relativePath: string;
  readonly looks: string;
}

/** Leg 1: every path the tree holds that git does not consider part of a clean commit. */
function treeCandidates(): string[] {
  const out = git(['status', '--porcelain=v1', '-uall', '--ignored=matching']);
  const paths: string[] = [];
  for (const line of out.split('\n')) {
    if (line.trim().length < 4) continue;
    const code = line.slice(0, 2);
    if (!['??', '!!', 'A ', 'AM', 'M ', ' M'].includes(code) && !code.includes('A')) continue;
    const raw = line.slice(3).includes(' -> ') ? line.slice(3).split(' -> ')[1] : line.slice(3);
    paths.push(unquote(raw));
  }
  return paths;
}

/** Leg 2: files this branch adds, which a landing would carry even when the tree is clean. */
function branchCandidates(): { paths: string[]; skippedReason?: string } {
  const mergeBase = (): string | null => {
    try {
      return git(['merge-base', 'origin/main', 'HEAD']).trim();
    } catch {
      // Absence is the answer: no merge base means the caller tries the fetch, then prints the skip.
      return null;
    }
  };
  let base = mergeBase();
  if (!base) {
    try {
      // CI checks out a depth-1 branch without an origin/main ref. Fetch main to create the ref and
      // HEAD to deepen the branch tip; one fetch at depth 200 lets the merge-base run.
      const head = git(['rev-parse', 'HEAD']).trim();
      git(['fetch', '--no-tags', '--depth=200', 'origin', '+refs/heads/main:refs/remotes/origin/main', head]);
    } catch {
      // Best-effort fetch: the caller prints the existing failure message with the commands to run.
    }
    base = mergeBase();
  }
  if (!base) {
    // No merge base means no comparison is possible; the caller prints the skip, so this is not silent.
    return { paths: [], skippedReason: 'shallow clone or no origin/main: the branch leg cannot run — fetch deeper (git fetch --unshallow, or git fetch --depth=200 origin) and re-run' };
  }
  const out = git(['diff', '--name-status', '--diff-filter=A', `${base}..HEAD`]);
  const paths = out
    .split('\n')
    .filter((line) => line.trim().length > 2 && line.startsWith('A'))
    .map((line) => unquote(line.split('\t').slice(1).join('\t')));
  return { paths };
}

function main(): number {
  let tree: string[];
  try {
    git(['rev-parse', '--git-dir']);
    tree = treeCandidates();
  } catch (error) {
    console.error(`[verify:landing-tree] UNKNOWN — git could not read this tree: ${(error as Error).message.trim()}`);
    return 2;
  }

  const findings: Finding[] = [];
  for (const relativePath of tree) {
    const rel = relativePath.replace(/^\.\//, '');
    if (skipped(rel) || exempt(rel)) continue;
    const rule = RULES.find((candidate) => candidate.match(rel));
    if (rule) findings.push({ where: 'tree', relativePath: rel, looks: rule.looks });
  }

  try {
    const branch = branchCandidates();
    if (branch.skippedReason) {
      console.error(`[verify:landing-tree] FAIL — ${branch.skippedReason}`);
      return 1;
    }
    for (const relativePath of branch.paths) {
      const rel = relativePath.replace(/^\.\//, '');
      if (skipped(rel) || exempt(rel)) continue;
      const rule = RULES.find((candidate) => candidate.match(rel));
      if (rule) findings.push({ where: 'branch', relativePath: rel, looks: rule.looks });
    }
  } catch (error) {
    console.error(`[verify:landing-tree] UNKNOWN — git could not compare the branch: ${(error as Error).message.trim()}`);
    return 2;
  }

  if (findings.length === 0) {
    console.log(
      `[verify:landing-tree] PASS — no test-made file in the tree or in this branch's commits; ` +
        `${tree.length} path(s) read, ${EXEMPTIONS.length} named exemption(s) with a reason.`
    );
    return 0;
  }

  console.error(`[verify:landing-tree] FAIL — ${findings.length} file(s) a test or a browser run made:`);
  for (const finding of findings) {
    console.error(
      `  - ${finding.relativePath} — looks like ${finding.looks} (${finding.where === 'tree' ? 'in the working tree' : 'added by this branch'}). Delete it; it is not part of a landing.`
    );
  }
  console.error(
    '  A path that belongs in the repo needs an exemption with a reason in scripts/verify-landing-tree.ts, ' +
      'the way public/assets/aistudio/ has one.'
  );
  return 1;
}

process.exit(main());
