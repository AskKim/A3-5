#!/usr/bin/env node
// PART 1 — FOR HUMANS: The tree facts the preflight state writer and reader both read, so the two
// never disagree about what a phase covers.
// PART 2 — FOR AI / DEVELOPERS: Shared pure helpers for `preflight-log.mjs` and `preflight-state.mjs`.
// prompts/preflight/uni/scripts/state-facts.mjs — Tree facts shared by the state writer and reader
//
// The writer (preflight-log.mjs) and the reader (preflight-state.mjs) must agree on what
// "Phase A scope" and "the improvement-log anchor" mean. They used to compute these separately,
// which is how a runner could finish Phase A and still be read as unfinished: only the reader
// knew the fields existed.
//
// The launcher never rewrites itself, so there is no retired-step fact to read: completed steps
// live only in `docs/preflight-state.json`.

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
let scopeHashComputed = false;
let cachedScopeHash = null;

export function phaseAScopeHash() {
  // Resolve the tracked tree once per script run: the state reader and writer may each ask for the
  // same HEAD tree more than once, and the answer cannot change inside one process.
  if (scopeHashComputed) return cachedScopeHash;
  scopeHashComputed = true;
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
  cachedScopeHash = createHash('sha256').update(lines.join('\n')).digest('hex');
  return cachedScopeHash;
}

/** Top heading and line count of the improvement log, stored as `improvement_log_anchor`. */
export function anchorSummary(file) {
  if (!existsSync(file)) return null;
  const lines = readFileSync(file, 'utf8').split('\n');
  const heading = lines.find((line) => /^#{1,2}\s+/.test(line));
  return { file, top_heading: heading ? heading.trim() : '', line_count: lines.length };
}

