// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The version a keeper sees must never say "dirty". This suite proves the
 * stamp a build carries is the commit alone, and that a build still knows when the tree had
 * uncommitted changes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618, part C. Kim's dev site printed `8b6e4a3f+dirty`. A keeper cannot act on that word
 * and it is not part of a build's name. The commit rule is unchanged: `readBuildIdentity` still
 * reports `dirty` from `git status --porcelain`; only the label a deploy carries drops the suffix.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildIdentityLabel, readBuildIdentity } from '../../scripts/buildIdentity';

function git(cwd: string, args: readonly string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

describe('the build stamp a keeper sees (IMP-618 C)', () => {
  it('is the commit alone, never the word dirty', () => {
    expect(buildIdentityLabel({ commit: '8b6e4a3f', dirty: true })).toBe('8b6e4a3f');
    expect(buildIdentityLabel({ commit: '8b6e4a3f', dirty: false })).toBe('8b6e4a3f');
    expect(buildIdentityLabel({ commit: '8b6e4a3f', dirty: true })).not.toMatch(/dirty/i);
  });

  it('still reports an uncommitted tree from git', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'pedigree-identity-'));
    try {
      git(dir, ['init']);
      git(dir, ['config', 'user.email', 'test@example.com']);
      git(dir, ['config', 'user.name', 'Test']);
      writeFileSync(path.join(dir, 'a.txt'), 'a');
      git(dir, ['add', 'a.txt']);
      git(dir, ['commit', '-m', 'one']);

      expect(readBuildIdentity(dir).dirty).toBe(false);

      writeFileSync(path.join(dir, 'b.txt'), 'b');
      const dirty = readBuildIdentity(dir);
      expect(dirty.dirty).toBe(true);
      expect(dirty.commit).toMatch(/^[0-9a-f]{8}$/);
      expect(buildIdentityLabel(dirty)).toBe(dirty.commit);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
