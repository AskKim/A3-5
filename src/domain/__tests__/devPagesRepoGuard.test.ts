/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the dev Pages guard: the live repo is refused by name, a repo with no
 *   `DEV_PAGES_REPO` marker is refused, and a marker that names another repo is refused. The dev repo
 *   passes.
 * PART 2 — FOR AI / DEVELOPERS: Unit tests for `devPagesRepoVerdict` from
 * `scripts/assert-dev-pages-repo.ts`, which `.github/workflows/deploy-pages.yml` runs as its first
 * step. The workflow cannot be run against a renamed repo here, so the decision is tested directly.
 */

import { describe, expect, it } from 'vitest';
import { DEV_MARKER_VARIABLE, devPagesRepoVerdict } from '../../../scripts/assert-dev-pages-repo';

describe('dev Pages repo guard', () => {
  it('refuses the live repo, by name and in any case', () => {
    for (const repository of ['AskKim/Pedigree', 'askkim/pedigree', '  ASKKIM/PEDIGREE  ']) {
      const verdict = devPagesRepoVerdict({ repository, declaredDevRepo: 'AskKim/A3-5' });
      expect(verdict.ok).toBe(false);
      if (verdict.ok) continue;
      expect(verdict.message).toContain('AskKim/Pedigree');
      expect(verdict.message).toContain('release branch');
    }
  });

  it('refuses the live repo even when the marker names it, so a wrong setting cannot publish', () => {
    const verdict = devPagesRepoVerdict({
      repository: 'AskKim/Pedigree',
      declaredDevRepo: 'AskKim/Pedigree',
    });
    expect(verdict.ok).toBe(false);
  });

  it('refuses a repo with no marker and names the variable to set', () => {
    const verdict = devPagesRepoVerdict({ repository: 'AskKim/A3-5' });
    expect(verdict.ok).toBe(false);
    if (verdict.ok) return;
    expect(verdict.message).toContain(DEV_MARKER_VARIABLE);
    expect(verdict.message).toContain('AskKim/A3-5');
  });

  it('refuses a marker that names a different repository', () => {
    const verdict = devPagesRepoVerdict({
      repository: 'AskKim/A3-5',
      declaredDevRepo: 'AskKim/A3-6',
    });
    expect(verdict.ok).toBe(false);
    if (verdict.ok) return;
    expect(verdict.message).toContain('AskKim/A3-6');
  });

  it('refuses an empty repository rather than guessing', () => {
    expect(devPagesRepoVerdict({ repository: '', declaredDevRepo: 'AskKim/A3-5' }).ok).toBe(false);
  });

  it('passes the dev repo once its own marker names it, in any case', () => {
    for (const declaredDevRepo of ['AskKim/A3-5', 'askkim/a3-5', '  AskKim/A3-5  ']) {
      const verdict = devPagesRepoVerdict({ repository: 'AskKim/A3-5', declaredDevRepo });
      expect(verdict.ok).toBe(true);
    }
  });

  it('passes a renamed dev repo once the marker follows the new name', () => {
    const verdict = devPagesRepoVerdict({
      repository: 'AskKim/a3-5-preview',
      declaredDevRepo: 'AskKim/a3-5-preview',
    });
    expect(verdict.ok).toBe(true);
  });
});
