/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run build:audit` builds every hidden module on purpose. The flag is set
 * in JavaScript, not as a `VAR=1 command` shell prefix, because cmd.exe on Windows does not
 * understand that POSIX syntax and tries to run `PEDIGREE_HIDDEN_AUDIT` as a command.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `buildAuditEnv()` returns the caller's environment with `PEDIGREE_HIDDEN_AUDIT=1`, and
 * `buildAuditCommand()` starts Vite through its declared bin with the current Node executable, so
 * the script works the same on Windows and POSIX without a shell or a `.bin` shim.
 */
import type { ProcessCommand } from './processCommand';
import { buildNodeCliCommand } from './processCommand';

export const AUDIT_BUILD_FLAG = 'PEDIGREE_HIDDEN_AUDIT';

export function buildAuditEnv(base: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return { ...base, [AUDIT_BUILD_FLAG]: '1' };
}

export function buildAuditCommand(root: string, extraArgs: readonly string[] = []): ProcessCommand {
  return buildNodeCliCommand(root, 'vite', 'vite', ['build', ...extraArgs]);
}
