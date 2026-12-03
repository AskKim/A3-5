#!/usr/bin/env node
// PART 1 — FOR HUMANS: The tree facts the preflight state writer and reader both read, so the two
// never disagree about what a phase covers or which step is already retired.
// PART 2 — FOR AI / DEVELOPERS: Shared pure helpers for `preflight-log.mjs` and `preflight-state.mjs`.
// prompts/preflight/uni/scripts/state-facts.mjs — Tree facts shared by the state writer and reader
//
// The writer (preflight-log.mjs) and the reader (preflight-state.mjs) must agree on what
// "Phase A scope" and "the improvement-log anchor" mean, and on which single-use steps the launcher
// has already retired. They used to compute these separately, which is how a runner could finish
// Phase A and still be read as unfinished: only the reader knew the fields existed.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

/** Run git, returning null instead of throwing when it is unavailable or the command fails. */
function git(argv) {
  try {
    return execFileSync('git', argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

/**
 * SHA-256 over the tracked tree, used as `phase_a_scope_hash`.
 *
 * Independent of the working tree on purpose: the sandbox runner's file drop is committed (or
 * hashed with --write-hash) before this is read, so an uncommitted edit cannot masquerade as a
 * reviewed Phase A.
 */
export function phaseAScopeHash() {
  const tree = git(['ls-tree', '-r', 'HEAD']);
  if (tree === null) return null;
  const lines = tree
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [meta, filePath] = line.split('\t');
      const sha = meta.split(/\s+/)[2] ?? '';
      return `${sha} ${filePath}`;
    })
    .sort();
  return createHash('sha256').update(lines.join('\n')).digest('hex');
}

/** Top heading and line count of the improvement log, stored as `improvement_log_anchor`. */
export function anchorSummary(file) {
  if (!existsSync(file)) return null;
  const lines = readFileSync(file, 'utf8').split('\n');
  const heading = lines.find((line) => /^#{1,2}\s+/.test(line));
  return { file, top_heading: heading ? heading.trim() : '', line_count: lines.length };
}

/**
 * Step ids the launcher has already retired with `AGENT_SKIP_LINE`.
 *
 * A retired FIRST_TIME step cannot be run again and has no `history` entry on a fresh branch, so
 * counting it as missing would leave a sweep permanently unfinished on every new branch. The
 * launcher is the render, so it is also the record: one line per step carries both the step id and
 * the retirement marker.
 */
export function retiredStepIds(launcherPath) {
  const ids = new Set();
  if (!existsSync(launcherPath)) return ids;
  for (const line of readFileSync(launcherPath, 'utf8').split('\n')) {
    // Only a line that IS the completed form retires a step. An active line ends with the
    // instruction "Rewrite to `[SINGLE-USE-COMPLETED: ... | AGENT_SKIP_LINE ...]`", so matching
    // the marker anywhere retired every first-time step of a freshly armed launcher.
    const match = /^\s*-\s*\[SINGLE-USE-COMPLETED:[^\]]*step_id:\s*([A-Za-z0-9-]+)/.exec(line);
    if (match) ids.add(match[1]);
  }
  return ids;
}
