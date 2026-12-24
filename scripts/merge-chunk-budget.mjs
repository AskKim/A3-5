#!/usr/bin/env node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Resolves a conflicted `scripts/chunk-budget.json` by keeping the larger
 * measurement for every budget, so two chats re-recording at the same time cannot land a loosened
 * ceiling or need a hand edit of a generated file.
 * PART 2 — FOR AI / DEVELOPERS: the `merge=budget` Git merge driver.
 *
 * Usage (what `.gitattributes` invokes, with the driver defined by `scripts/install-git-hooks.mjs`):
 *
 *   node scripts/merge-chunk-budget.mjs %O %A %B
 *
 * `%O` is the merge base, `%A` this branch's file (the driver's output path) and `%B` the other side.
 * Git only calls a driver when both sides changed the file, so this is the one conflict a budget can
 * have: two re-records of the same measurement.
 *
 * Max is the only safe resolution. Every budget in this file is a ceiling that a gate compares against
 * a fresh measurement, and a gate fails only when the measurement is *above* it — so keeping the
 * larger number can never hide a regression, while keeping the smaller one would fail the merge on a
 * chunk the losing side had already recorded. `--write-budget` re-records the true number afterwards,
 * which tightens the ceiling again; an inherited raise is recorded and explained, never hidden.
 *
 * Lists (`dataChunks`, `boot.chunks`) are unioned instead of chosen: a chunk missing from the
 * allowlist is a stale-entry failure, and neither side's addition is wrong. Keys the other side does
 * not carry are kept, so a field added in one lane survives the merge.
 */
import fs from 'node:fs';

const [, , , oursPath, theirsPath] = process.argv;

/** The larger ceiling for two numbers, the union of two lists, and a deep merge for two objects. */
function merge(ours, theirs) {
  if (typeof ours === 'number' && typeof theirs === 'number') return Math.max(ours, theirs);
  if (Array.isArray(ours) && Array.isArray(theirs)) return [...new Set([...ours, ...theirs])];
  if (
    ours &&
    theirs &&
    typeof ours === 'object' &&
    typeof theirs === 'object' &&
    !Array.isArray(ours) &&
    !Array.isArray(theirs)
  ) {
    const merged = { ...ours };
    for (const [key, value] of Object.entries(theirs)) {
      merged[key] = key in merged ? merge(merged[key], value) : value;
    }
    return merged;
  }
  return theirs ?? ours;
}

function read(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // Unreadable or malformed budget JSON: the caller reports it and keeps the tracked copy.
    return null;
  }
}

const ours = read(oursPath);
const theirs = read(theirsPath);

// A side that cannot be parsed is not a measurement to reconcile: keep the parseable one rather than
// inventing a number, and let the next gate run report the file. Both unreadable leaves the tracked
// copy in place and reports it.
if (!ours || !theirs) {
  if (!theirs) {
    console.error('[merge-chunk-budget] WARN — the incoming budget is not valid JSON; kept this branch\'s file.');
    process.exit(0);
  }
  fs.writeFileSync(oursPath, `${JSON.stringify(theirs, null, 2)}\n`);
  console.error('[merge-chunk-budget] WARN — this branch\'s budget was not valid JSON; took the incoming file.');
  process.exit(0);
}

const merged = merge(ours, theirs);
fs.writeFileSync(oursPath, `${JSON.stringify(merged, null, 2)}\n`);
console.error(
  '[merge-chunk-budget] resolved the budget conflict with the larger measurement per key; re-record with `npx tsx scripts/verify-chunk-graph.ts --write-budget` if a merge raised it.'
);
process.exit(0);
