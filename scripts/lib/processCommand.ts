/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One place that knows how to start npm and a package's own command on
 * Windows and Linux, so gates do not fail with `spawn ENOENT` on `windows-latest`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Windows cannot start `npm` or a `.bin` shim without a shell: `npm` is `npm.cmd`, and
 * `node_modules/.bin/<tool>` is a shell script rather than an executable. `buildNpmCommand()`
 * returns `npm.cmd` with `shell: true` on win32 and bare `npm` without a shell on POSIX.
 * `buildNodeCliCommand()` runs a package's declared bin JavaScript file with `process.execPath`, so
 * it needs no shell or shim on any platform.
 */
import fs from 'node:fs';
import path from 'node:path';

/** Shared stdout/stderr buffer cap for child processes run by gate scripts. */
export const CHILD_PROCESS_MAX_BUFFER_BYTES = 64 * 1024 * 1024;

export interface ProcessCommand {
  command: string;
  args: string[];
  shell: boolean;
}

/** npm invocation that Node can start on every platform. */
export function buildNpmCommand(
  args: readonly string[],
  platform: NodeJS.Platform = process.platform
): ProcessCommand {
  if (platform === 'win32') return { command: 'npm.cmd', args: [...args], shell: true };
  return { command: 'npm', args: [...args], shell: false };
}

/** Resolve a package's declared bin script from `node_modules/<package>/package.json`. */
export function resolvePackageBin(root: string, packageName: string, binName: string): string {
  const packageJson = path.join(root, 'node_modules', packageName, 'package.json');
  const parsed = JSON.parse(fs.readFileSync(packageJson, 'utf8')) as {
    bin?: string | Record<string, string>;
  };
  const declared = typeof parsed.bin === 'string' ? parsed.bin : parsed.bin?.[binName];
  if (!declared) {
    throw new Error(`package ${packageName} declares no "${binName}" bin in ${packageJson}`);
  }
  return path.resolve(root, 'node_modules', packageName, declared);
}

/** Run a package's bin script through the current Node executable, with no shell or .bin shim. */
export function buildNodeCliCommand(
  root: string,
  packageName: string,
  binName: string,
  args: readonly string[]
): ProcessCommand {
  return {
    command: process.execPath,
    args: [resolvePackageBin(root, packageName, binName), ...args],
    shell: false,
  };
}
