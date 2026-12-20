/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps Merge Train branches to one shape and keeps tests and probes away from
 * the real GitHub remote. A queue branch is `queue-<digits>-<sha>`; a failed branch is
 * `failed-<digits>-<sha>`. A test or probe may push only to a local path or `file://` remote.
 * PART 2 — FOR AI / DEVELOPERS: Shared by `scripts/land.ts`, `scripts/merge-train.ts` and
 * `scripts/cleanup-failed-branches.ts`. The regex is the single definition of a valid name.
 */

export const QUEUE_BRANCH_PATTERN = /^queue-\d+-[0-9a-f]{7,40}$/;
export const FAILED_BRANCH_PATTERN = /^failed-\d+-[0-9a-f]{7,40}$/;
const SHA_PATTERN = /^[0-9a-f]{7,40}$/;

export function isValidQueueBranchName(name: string): boolean {
  return QUEUE_BRANCH_PATTERN.test(name);
}

export function isValidFailedBranchName(name: string): boolean {
  return FAILED_BRANCH_PATTERN.test(name);
}

/** Build the only queue branch name this repo creates: `queue-<unix_ms>-<shortsha>`. */
export function buildQueueBranchName(sha: string, now = Date.now()): string {
  const commit = sha.trim().toLowerCase();
  if (!SHA_PATTERN.test(commit)) {
    throw new Error(`cannot build a queue branch name: "${sha}" is not a 7-40 character hex sha`);
  }
  if (!Number.isSafeInteger(now) || now < 0) {
    throw new Error(`cannot build a queue branch name: timestamp ${now} is not a non-negative integer`);
  }
  const name = `queue-${now}-${commit.slice(0, 7)}`;
  if (!isValidQueueBranchName(name)) {
    throw new Error(`refusing malformed queue branch name "${name}"`);
  }
  return name;
}

/** Derive the quarantine name, but only from a valid `queue-<digits>-<sha>` name. */
export function failedBranchNameFor(queueBranch: string): string {
  if (!isValidQueueBranchName(queueBranch)) {
    throw new Error(`refusing to quarantine malformed queue branch name "${queueBranch}"`);
  }
  const name = queueBranch.replace(/^queue-/, 'failed-');
  if (!isValidFailedBranchName(name)) {
    throw new Error(`refusing malformed failed branch name "${name}"`);
  }
  return name;
}

/** True when the process looks like a vitest worker or a probe/test script run by one. */
export function isTestOrProbeRuntime(
  env: Record<string, string | undefined> = process.env,
  argv: readonly string[] = process.argv
): boolean {
  if (env.VITEST === 'true' || env.VITEST_WORKER_ID !== undefined || env.NODE_ENV === 'test') return true;
  return argv.some((arg) => /(?:^|[\\/])(?:vitest|.*probe[^\\/]*)(?:\.[cm]?[jt]s)?$/i.test(arg));
}

/** Refuse a write/fetch remote that is not local when a test or probe is running. */
export function assertPushAllowedInTestOrProbe(
  remoteUrl: string,
  env: Record<string, string | undefined> = process.env,
  argv: readonly string[] = process.argv
): void {
  if (!isTestOrProbeRuntime(env, argv)) return;
  const url = remoteUrl.trim();
  const local = /^(?:file:\/\/|\/|[A-Za-z]:[\\/]|\\\\)/.test(url) && !/github\.com/i.test(url);
  if (!local) {
    throw new Error(
      `refusing to push from a test or probe to non-local remote "${url || '(empty)'}"; use a temporary bare repo`
    );
  }
}

/** Resolve `origin` to its URL so the test guard can inspect it before any network write. */
export function remoteUrlForGuard(remote: string, originUrl: string): string {
  return remote === 'origin' ? originUrl : remote;
}
