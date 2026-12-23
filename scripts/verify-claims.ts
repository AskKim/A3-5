#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the per-chat claim files in `AskKim/staging` `claims/` and fails when
 * two live files hold the same plan. It names both files. A hold must use `row: *`; rows are never
 * claimed one at a time. A work-chat claim holds for 8 hours after its heartbeat and a Buffy claim
 * holds for 1 hour; a claim past its own hold is printed as TAKEABLE and does not fail. Not in
 * `gates.json`: run it with `npm run verify:claims`, or
 * `npm run verify:claims -- --dir <folder>` to read another claims folder.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Staging claims check (`scripts/verify-claims.ts`, `npm run verify:claims`).
 *
 * Reads `--dir <folder>`, else `$STAGING_CLAIMS_DIR`, else `../staging/claims` beside this repo,
 * and passes it to `checkStagingClaims` (`scripts/lib/stagingClaims.ts`). `--now <UTC stamp>` fixes
 * the clock for a proof run. Exit 1 on any parse problem or live conflict, including a missing
 * claims folder; exit 0 otherwise. It never writes a file and is deliberately absent from
 * `scripts/gates.json` because the claims live in another repository.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkStagingClaims, takeableLine } from './lib/stagingClaims';

function flagValue(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return value === undefined || value.startsWith('--') ? null : value;
}

function main(): void {
  const root = process.cwd();
  const dirArgument = flagValue('--dir');
  const envDir = process.env.STAGING_CLAIMS_DIR?.trim();
  const claimsDir =
    dirArgument !== null
      ? path.resolve(root, dirArgument)
      : envDir !== undefined && envDir !== ''
        ? path.resolve(envDir)
        : path.resolve(root, '../staging/claims');

  if (!fs.existsSync(claimsDir) || !fs.statSync(claimsDir).isDirectory()) {
    console.error(
      `[verify:claims] FAIL — claims folder not found at ${claimsDir}. ` +
        'Clone AskKim/staging beside this repo (../staging) or pass --dir <folder>.'
    );
    process.exit(1);
  }

  const nowArgument = flagValue('--now');
  const nowMs = nowArgument === null ? Date.now() : Date.parse(nowArgument);
  if (!Number.isFinite(nowMs)) {
    console.error(`[verify:claims] FAIL — --now must be a UTC timestamp like 2026-12-21T12:00:00Z, got "${nowArgument ?? ''}".`);
    process.exit(1);
  }

  const result = checkStagingClaims(claimsDir, nowMs);
  for (const hold of result.takeable) console.log(takeableLine(hold));
  if (result.problems.length > 0) {
    console.error(
      `[verify:claims] FAIL — ${result.problems.length} problem(s) in ${result.filesRead} claim file(s) ` +
        `(${result.live.length} live hold(s), ${result.takeable.length} takeable):`
    );
    for (const problem of result.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(result.summary);
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
) {
  main();
}
