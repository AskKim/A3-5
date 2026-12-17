#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the all-modules audit bundle (`npm run build:audit`) on any OS. The
 * old `PEDIGREE_HIDDEN_AUDIT=1 vite build` script worked only in a POSIX shell; on Windows
 * cmd.exe tried to run `PEDIGREE_HIDDEN_AUDIT` as a command and the build failed.
 * PART 2 — FOR AI / DEVELOPERS: `package.json#scripts["build:audit"]` is
 * `tsx scripts/build-audit.ts`. It sets `PEDIGREE_HIDDEN_AUDIT=1` in the child process environment
 * and runs Vite's declared bin through the current Node executable, with no shell or `.bin` shim.
 */
import { spawnSync } from 'node:child_process';
import { buildAuditCommand, buildAuditEnv } from './lib/buildAudit';

const root = process.cwd();
const vite = buildAuditCommand(root, process.argv.slice(2));
const result = spawnSync(vite.command, vite.args, {
  cwd: root,
  stdio: 'inherit',
  env: buildAuditEnv(),
});
if (result.error) {
  console.error(`[build:audit] FAIL — could not start Vite: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
