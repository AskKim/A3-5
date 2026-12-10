/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: After `main` moves, `scripts/post-git-merge.sh` is the only thing that rebuilds
 * the ledgers and the reading map's byte figures. Nothing used to fail if a later edit deleted one of
 * those two calls: the hook's own warning banner still printed the command, so the renders would go
 * stale in silence. This module is the guard `verify:agent-config` runs over that hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `missingMergeHookCommands(hookText)` returns the required commands the hook no longer invokes.
 * Only executed lines count (`must …`, `npm …`, `npx …`, `node …`, `sh …`); comments and echoed
 * banner text are ignored, because the hook's `stale()` block echoes exactly the commands it is
 * supposed to run and a naive substring search would stay green after the real call was removed.
 */
/**
 * `rules:load` is required for the same reason: a merge that changes a binding rule file leaves every
 * session's receipt stale, so `verify:agent-config` failed on unrelated work until someone reloaded by
 * hand. The hook reloads it, and losing that call would restore the failure in silence.
 */
export const REQUIRED_MERGE_HOOK_COMMANDS = [
  'knowledge:write',
  'regen:agent-config',
  'rules:load',
] as const;

const INVOCATION_LINE = /^(?:must|npm|npx|node|sh)\b/;

export function missingMergeHookCommands(hookText: string): string[] {
  const invocations = hookText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#') && INVOCATION_LINE.test(line));
  return REQUIRED_MERGE_HOOK_COMMANDS.filter(
    (command) => !invocations.some((line) => line.includes(command))
  );
}
