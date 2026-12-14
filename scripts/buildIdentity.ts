/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one place that says which commit a build came from, so every version label in the app and in `/build.json` names the same thing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build identity (`scripts/buildIdentity.ts`), read by `vite.config.ts`.
 *
 * Both surfaces that can show a version — the emitted `/build.json` of a production build and the
 * `/build.json` the dev server answers with — are stamped from here, so the stamp never has to fall
 * back to a placeholder like "dev": a dev server names the commit it is serving and says plainly
 * that it is not a deployed build.
 *
 * `git` is optional at build time (a tarball or a CI image without history), so a failure returns
 * `unknown` rather than throwing: the label then reads `unknown` instead of inventing a build.
 */

import { execFileSync } from 'node:child_process';

export interface BuildIdentity {
  /** Short commit hash of the checked-out tree, or `unknown` when git cannot answer. */
  readonly commit: string;
  /** True when the working tree has uncommitted changes, so the commit alone is not the build. */
  readonly dirty: boolean;
}

function git(cwd: string, args: readonly string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

export function readBuildIdentity(cwd: string = process.cwd()): BuildIdentity {
  try {
    const commit = git(cwd, ['rev-parse', '--short=8', 'HEAD']);
    const dirty = git(cwd, ['status', '--porcelain']).length > 0;
    return { commit: commit || 'unknown', dirty };
  } catch {
    // git can be absent (tarball, slim CI image): report `unknown` rather than invent a build.
    return { commit: 'unknown', dirty: false };
  }
}

/**
 * The label a surface shows for this identity: the commit, always.
 *
 * IMP-618 C: a keeper build printed `8b6e4a3f+dirty`. "Dirty" is not part of a build's name and a
 * keeper cannot act on it, so the suffix is dropped from every stamp a deploy carries. The commit
 * rule itself is unchanged — `readBuildIdentity` still reports `dirty`, and a dev server still
 * tells its own console when the tree moved on.
 */
export function buildIdentityLabel(identity: BuildIdentity): string {
  return identity.commit;
}
