#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Typechecks the engine in isolation with `tsconfig.engine.json`. On a fresh
 * clone, when the `packages/engine` submodule is not checked out, it stops with one clear line that
 * names the submodule and the command to fetch it, instead of `TS18003: No inputs were found`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Engine typecheck gate (`npm run verify:engine`). Runs `tsc -p tsconfig.engine.json --noEmit`
 * after confirming the engine submodule holds source, so an empty submodule is reported as a
 * missing checkout rather than an empty compiler config.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { requireEngineSubmodule } from './lib/framework-paths';
import { buildNodeCliCommand } from './lib/processCommand';

const ROOT = path.resolve(import.meta.dirname, '..');
requireEngineSubmodule('[verify:engine]', ROOT);

try {
  const tsc = buildNodeCliCommand(ROOT, 'typescript', 'tsc', [
    '-p',
    'tsconfig.engine.json',
    '--noEmit',
  ]);
  execFileSync(tsc.command, tsc.args, { cwd: ROOT, stdio: 'inherit' });
} catch (error) {
  // tsc already reported its own output; exit non-zero with its status, or 1 when it was signalled.
  const status = (error as { status?: number }).status;
  process.exit(typeof status === 'number' && status !== 0 ? status : 1);
}
