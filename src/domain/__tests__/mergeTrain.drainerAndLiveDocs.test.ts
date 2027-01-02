/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Merge Train FIFO drainer tests, part 2, and LIVE_DOCS/docs-only lane tests.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { git } from './mergeTrainFixtures';
import { type CommitStatusUpdate, drainQueue, isNonBundlePath, needsExtractionCheck, retryTransient } from '../../../scripts/merge-train';
import { setupBareFixture, runDrain, writeFile } from './mergeTrain.helper';

describe('merge-train FIFO queue drainer', () => {
  it('skips build checks on strictly non-bundled docs diffs and runs them on src/ and prompts/ diffs', async () => {
    expect(isNonBundlePath('docs/user-terms/LANDING.md')).toBe(true);
    expect(isNonBundlePath('./docs/guide.md')).toBe(true);
    expect(isNonBundlePath('docs\\agent\\README.md')).toBe(true);
    expect(isNonBundlePath('README.md')).toBe(true);
    expect(isNonBundlePath('.github/copilot-instructions.md')).toBe(true);
    expect(isNonBundlePath('src/app/adminWorkflows.ts')).toBe(false);
    expect(isNonBundlePath('prompts/master_system_prompt.md')).toBe(false);
    expect(isNonBundlePath('scripts/merge-train.ts')).toBe(false);
    expect(isNonBundlePath('package.json')).toBe(false);
    expect(isNonBundlePath('vite.config.ts')).toBe(false);
    expect(isNonBundlePath('index.html')).toBe(false);
    expect(isNonBundlePath('public/manifest.json')).toBe(false);

    const fx = setupBareFixture();
    const initialMain = fx.baseSha;

    // Docs-only branch should skip runBuildChecks.
    git(fx.dev, ['checkout', '-q', '-b', 'docs-only', initialMain]);
    writeFile(fx.dev, 'docs/notes.md', '# Notes\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'docs only']);
    const docsSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${docsSha}:refs/heads/queue-1000-${docsSha.slice(0, 7)}`]);

    let buildCalls = 0;
    const docsSummary = await runDrain(fx, {
      runBuildChecks: () => {
        buildCalls += 1;
        return { ok: true, detail: 'ok' };
      },
    });
    expect(docsSummary.landed).toBe(1);
    expect(buildCalls).toBe(0);

    // Prompts branch MUST run runBuildChecks (prompts/ is bundled into prompts-prose).
    git(fx.dev, ['fetch', '-q', 'origin', 'main']);
    git(fx.dev, ['checkout', '-q', '-b', 'prompt-change', 'origin/main']);
    writeFile(fx.dev, 'prompts/sample.md', '# Prompt\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'prompt change']);
    const promptSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${promptSha}:refs/heads/queue-2000-${promptSha.slice(0, 7)}`]);

    const promptSummary = await runDrain(fx, {
      runBuildChecks: () => {
        buildCalls += 1;
        return { ok: true, detail: 'ok' };
      },
    });
    expect(promptSummary.landed).toBe(1);
    expect(buildCalls).toBe(1);
  });

  it('falls back one-by-one when batched fast gates fail so clean branches land and only the failing branch is quarantined', async () => {
    const fx = setupBareFixture();
    const initialMain = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'fg-good', initialMain]);
    writeFile(fx.dev, 'src/fg-good.ts', 'export const fgGood = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fg good']);
    const goodSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${goodSha}:refs/heads/queue-1000-${goodSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'fg-bad', initialMain]);
    writeFile(fx.dev, 'src/fg-bad.ts', 'export const fgBad = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fg bad']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-2000-${badSha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      runChecks: (cwd) => {
        if (existsSync(join(cwd, 'src/fg-bad.ts'))) {
          return { ok: false, detail: 'verify:gates: FAIL lint' };
        }
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed.map((p) => p.outcome)).toEqual(['landed', 'quarantined']);
    expect(git(fx.bare, ['show', 'main:src/fg-good.ts'])).toContain('fgGood = 1');
    expect(() => git(fx.bare, ['show', 'main:src/fg-bad.ts'])).toThrow();
  });

  it('retries transient network errors and fails immediately on non-transient errors', async () => {
    let attempts = 0;
    const okResult = await retryTransient(
      'fetch',
      () => {
        attempts += 1;
        if (attempts < 3) throw new Error('fetch failed');
        return 'ok';
      },
      3,
      1
    );
    expect(okResult).toBe('ok');
    expect(attempts).toBe(3);

    let nonTransientAttempts = 0;
    await expect(
      retryTransient(
        'push',
        () => {
          nonTransientAttempts += 1;
          throw new Error('non-fast-forward');
        },
        3,
        1
      )
    ).rejects.toThrow('non-fast-forward');
    expect(nonTransientAttempts).toBe(1);
  });

  it('bisects a failing 4-branch batch so clean halves land together', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    const files = ['src/bi-1.ts', 'src/bi-2.ts', 'src/bi-3-bad.ts', 'src/bi-4.ts'];
    files.forEach((file, idx) => {
      git(fx.dev, ['checkout', '-q', '-b', `bi-${idx}`, baseSha]);
      writeFileSync(join(fx.dev, file), `export const v${idx} = ${idx};\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', `bi ${idx}`]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${1000 + idx * 100}-${sha.slice(0, 7)}`]);
    });

    let checkRuns = 0;
    const summary = await runDrain(fx, {
      runChecks: (cwd) => {
        checkRuns += 1;
        if (existsSync(join(cwd, 'src/bi-3-bad.ts'))) {
          return { ok: false, detail: 'verify:gates: FAIL lint' };
        }
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(summary.landed).toBe(3);
    expect(summary.quarantined).toBe(1);
    // Initial 4-branch batch fails -> left half [0,1] passes (1 run) -> right half [2,3] fails (1 run) -> [2] fails, [3] passes = 5 runs
    expect(checkRuns).toBe(5);
    expect(git(fx.bare, ['show', 'main:src/bi-1.ts'])).toContain('v0 = 0');
    expect(git(fx.bare, ['show', 'main:src/bi-2.ts'])).toContain('v1 = 1');
    expect(git(fx.bare, ['show', 'main:src/bi-4.ts'])).toContain('v3 = 3');
    expect(() => git(fx.bare, ['show', 'main:src/bi-3-bad.ts'])).toThrow();
  });

  it('deduplicates queue branches pointing at the same commit SHA', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    git(fx.dev, ['checkout', '-q', '-b', 'dup-b', baseSha]);
    writeFileSync(join(fx.dev, 'src/dup.ts'), 'export const dup = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'dup commit']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-2000-${sha.slice(0, 7)}`]);

    let checkRuns = 0;
    const summary = await runDrain(fx, {
      runChecks: () => {
        checkRuns += 1;
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(checkRuns).toBe(1);
    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
  });

  it('resolves a regenerated file deleted on main without crashing git checkout --ours', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    // Branch modifies MODULES.md (a regeneratedPath in the fixture)
    git(fx.dev, ['checkout', '-q', '-b', 'del-regen', baseSha]);
    writeFileSync(join(fx.dev, 'MODULES.md'), '# branch modified\n');
    writeFileSync(join(fx.dev, 'src/keep.ts'), 'export const keep = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'modify regenerated file']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    // Meanwhile main deletes MODULES.md
    git(fx.dev, ['checkout', '-q', 'main']);
    git(fx.dev, ['rm', '-q', 'MODULES.md']);
    git(fx.dev, ['commit', '-q', '-m', 'retire regenerated file']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    const summary = await runDrain(fx, {
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(0);
    expect(git(fx.bare, ['show', 'main:src/keep.ts'])).toContain('keep = 1');
  });

  it('skips verify:extraction only when no extractable layer or config files changed', () => {
    expect(needsExtractionCheck(['src/components/HerdScreen.tsx', 'src/domain/models.ts', 'scripts/land.ts'])).toBe(false);
    expect(needsExtractionCheck(['src/hooks/useWorkspaceStore.ts', 'src/app/AppShell.tsx'])).toBe(false);
    expect(needsExtractionCheck(['src/engine/storage/adapter.ts'])).toBe(true);
    expect(needsExtractionCheck(['src/features/sync/peer.ts'])).toBe(true);
    expect(needsExtractionCheck(['src/utils/useKeyboardInset.ts'])).toBe(true);
    expect(needsExtractionCheck(['package.json'])).toBe(true);
    expect(needsExtractionCheck(['tsconfig.engine.json'])).toBe(true);
    expect(needsExtractionCheck(['scripts/rehearse-engine-extraction.ts'])).toBe(true);
    expect(needsExtractionCheck(['scripts/lib/extractionRehearsal.ts'])).toBe(true);
    expect(needsExtractionCheck(['scripts/lib/extraction-packages.ts'])).toBe(true);
    expect(needsExtractionCheck(['scripts/lib/framework-paths.ts'])).toBe(true);
    expect(needsExtractionCheck([])).toBe(true);
  });

  it('drains clean branches ahead of preflight-failing branches so clean batches land in one check', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'pf-bad', baseSha]);
    writeFileSync(join(fx.dev, 'src/pf-bad.ts'), 'export const bad = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'pf bad']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-1000-${badSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'pf-good-1', baseSha]);
    writeFileSync(join(fx.dev, 'src/pf-good-1.ts'), 'export const g1 = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'pf good 1']);
    const good1Sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${good1Sha}:refs/heads/queue-2000-${good1Sha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'pf-good-2', baseSha]);
    writeFileSync(join(fx.dev, 'src/pf-good-2.ts'), 'export const g2 = 2;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'pf good 2']);
    const good2Sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${good2Sha}:refs/heads/queue-3000-${good2Sha.slice(0, 7)}`]);

    let checkRuns = 0;
    const summary = await runDrain(fx, {
      getPreflightState: async (sha) => (sha === badSha ? 'failure' : 'success'),
      runChecks: (cwd) => {
        checkRuns += 1;
        if (existsSync(join(cwd, 'src/pf-bad.ts'))) {
          return { ok: false, detail: 'verify:gates: FAIL lint' };
        }
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
    });

    // Only 2 check runs total: 1 combined clean batch [good1, good2] + 1 isolated bad branch!
    expect(checkRuns).toBe(2);
    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/pf-good-1.ts'])).toContain('g1 = 1');
    expect(git(fx.bare, ['show', 'main:src/pf-good-2.ts'])).toContain('g2 = 2');
    expect(() => git(fx.bare, ['show', 'main:src/pf-bad.ts'])).toThrow();
  });

  it('holds the drain when main CI is red, leaving queue branches in place', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/held.ts', 'export const held = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'held']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      getMainCiRun: async () => ({ conclusion: 'failure', id: 42 }),
      runRedMainCheck: () => ({ ok: false, detail: 'still failing: src/held.test.ts > held case' }),
    });

    expect(summary.held).toBe(true);
    expect(summary.mainCiRunId).toBe(42);
    expect(summary.landed).toBe(0);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).not.toBe('');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).toBe('');
    const hold = fx.statuses.find((s) => s.sha === sha && s.context === 'merge-train');
    expect(hold?.description).toContain('held: main CI is red, run 42');
    expect(hold?.description).toContain('does not fix the red');
    expect(hold?.description).toContain('still failing');
  });

  it('lands a branch that clears the red tests on a red main and holds an unrelated branch', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'unrelated', baseSha]);
    writeFile(fx.dev, 'src/unrelated.ts', 'export const unrelated = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'unrelated']);
    const unrelatedSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${unrelatedSha}:refs/heads/queue-1000-${unrelatedSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'fix', baseSha]);
    writeFile(fx.dev, 'src/fix.ts', 'export const fix = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fix']);
    const fixSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${fixSha}:refs/heads/queue-2000-${fixSha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      getMainCiRun: async () => ({ conclusion: 'failure', id: 43 }),
      runRedMainCheck: (cwd) =>
        existsSync(join(cwd, 'src/fix.ts'))
          ? { ok: true, detail: 'unit suite baseline passed' }
          : { ok: false, detail: 'still failing: src/unrelated.test.ts > unrelated case' },
    });

    expect(summary.held).toBe(true);
    expect(summary.mainCiRunId).toBe(43);
    expect(summary.landed).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/fix.ts'])).toContain('fix = 1');
    expect(() => git(fx.bare, ['show', 'main:src/unrelated.ts'])).toThrow();
    const queueLeft = git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*']);
    expect(queueLeft).toContain(`queue-1000-${unrelatedSha.slice(0, 7)}`);
    expect(queueLeft).not.toContain(`queue-2000-${fixSha.slice(0, 7)}`);
    const unrelatedStatus = fx.statuses.find((s) => s.sha === unrelatedSha && s.context === 'merge-train');
    expect(unrelatedStatus?.description).toContain('does not fix the red');
    const fixStatus = fx.statuses.find((s) => s.sha === fixSha && s.state === 'success');
    expect(fixStatus).toBeDefined();
  });

  it('stops testing queue branches after 3 on a red main and holds the rest', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    const shas: string[] = [];

    for (const name of ['alpha', 'beta', 'gamma', 'delta']) {
      git(fx.dev, ['checkout', '-q', '-b', name, baseSha]);
      writeFile(fx.dev, `src/${name}.ts`, `export const ${name} = 1;\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', name]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      shas.push(sha);
      const stamp = 1000 + shas.length * 1000;
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${stamp}-${sha.slice(0, 7)}`]);
    }

    let redChecks = 0;
    const summary = await runDrain(fx, {
      getMainCiRun: async () => ({ conclusion: 'failure', id: 45 }),
      runRedMainCheck: () => {
        redChecks += 1;
        return { ok: false, detail: 'still failing: src/alpha.test.ts > alpha case' };
      },
    });

    expect(redChecks).toBe(3);
    expect(summary.held).toBe(true);
    expect(summary.mainCiRunId).toBe(45);
    expect(summary.landed).toBe(0);
    expect(summary.processed.filter((item) => item.outcome === 'held')).toHaveLength(4);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*']).split('\n')).toHaveLength(4);
    const deltaStatus = fx.statuses.find((s) => s.sha === shas[3] && s.context === 'merge-train');
    expect(deltaStatus?.description).toContain('held: main CI is red, run 45');
    expect(deltaStatus?.description).toContain('cap of 3 branches reached this pass');
  });

  it('rotates a branch the cap held behind branches already tested on a red main', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    const shas: string[] = [];

    for (const name of ['alpha', 'beta', 'gamma', 'delta']) {
      git(fx.dev, ['checkout', '-q', '-b', name, baseSha]);
      writeFile(fx.dev, `src/${name}.ts`, `export const ${name} = 1;\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', name]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      shas.push(sha);
      const stamp = 1000 + shas.length * 1000;
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${stamp}-${sha.slice(0, 7)}`]);
    }

    const baseRun = {
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u: CommitStatusUpdate) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'failure', id: 46 }),
      runRedMainCheck: () => ({ ok: false, detail: 'still failing: src/alpha.test.ts > alpha case' }),
    };
    await drainQueue(baseRun);
    expect(fx.statuses.find((s) => s.sha === shas[3])?.description).toContain('cap of 3 branches reached this pass');

    let redChecks = 0;
    const second = await runDrain(fx, {
      ...baseRun,
      getMergeTrainStatusDescription: async (sha) =>
        [...fx.statuses].reverse().find((s) => s.sha === sha && s.context === 'merge-train')?.description ?? '',
      runRedMainCheck: () => {
        redChecks += 1;
        return { ok: false, detail: 'still failing: src/alpha.test.ts > alpha case' };
      },
    });

    expect(redChecks).toBe(3);
    expect(second.held).toBe(true);
    expect(second.processed.some((item) => item.branch.includes(shas[3].slice(0, 7)))).toBe(true);
    const deltaStatus = [...fx.statuses].reverse().find((s) => s.sha === shas[3] && s.context === 'merge-train');
    expect(deltaStatus?.description).toContain('does not fix the red');
  });

  it('quarantines a red-main fix branch whose own gates fail', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'fix-bad-gate', baseSha]);
    writeFile(fx.dev, 'src/fix.ts', 'export const fix = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fix with a bad gate']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      runChecks: () => ({ ok: false, detail: 'verify:gates: FAIL lint' }),
      getMainCiRun: async () => ({ conclusion: 'failure', id: 44 }),
      runRedMainCheck: () => ({ ok: true, detail: 'unit suite baseline passed' }),
    });

    expect(summary.held).toBe(true);
    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(() => git(fx.bare, ['show', 'main:src/fix.ts'])).toThrow();
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).not.toBe('');
  });

  it('proceeds normally when main CI is green', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    let seenTip = '';

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/green.ts', 'export const green = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'green']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      getMainCiRun: async (tip) => {
        seenTip = tip ?? '';
        return { conclusion: 'success', id: 7 };
      },
    });

    expect(seenTip).toBe(baseSha);
    expect(summary.held).not.toBe(true);
    expect(summary.landed).toBe(1);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
  });

  it('proceeds when there is no completed CI run on main', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/none.ts', 'export const none = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'none']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      getMainCiRun: async () => ({ conclusion: null, id: null }),
    });

    expect(summary.held).not.toBe(true);
    expect(summary.landed).toBe(1);
  });
});

describe('merge-train LIVE_DOCS.txt and docs-only fast lane', () => {
  it('resolves simultaneous pure additions in docs/agent/LIVE_DOCS.txt alongside docs/README.md', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'seed live docs']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);
    const seededSha = git(fx.dev, ['rev-parse', 'HEAD']);

    // Main adds one doc path and README row.
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\ndocs/from-main.md\n');
    writeFile(
      fx.dev,
      'docs/README.md',
      [
        '# Documentation Index',
        '',
        '| Document | What it answers |',
        '| --- | --- |',
        '| [`existing.md`](./existing.md) | Existing page. |',
        '| [`from-main.md`](./from-main.md) | Main page. |',
        '',
      ].join('\n')
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'main doc']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    // Queue branch forked from seededSha adds another doc path + shared path + README row.
    git(fx.dev, ['checkout', '-q', '-b', 'doc-branch', seededSha]);
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\ndocs/from-branch.md\ndocs/from-main.md\n');
    writeFile(
      fx.dev,
      'docs/README.md',
      [
        '# Documentation Index',
        '',
        '| Document | What it answers |',
        '| --- | --- |',
        '| [`existing.md`](./existing.md) | Existing page. |',
        '| [`from-branch.md`](./from-branch.md) | Branch page. |',
        '',
      ].join('\n')
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'branch doc']);
    const branchSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${branchSha}:refs/heads/queue-1000-${branchSha.slice(0, 7)}`]);

    expect(baseSha).not.toBe(seededSha);
    const summary = await runDrain(fx, {
      getMainCiRun: async () => ({ conclusion: 'success', id: 1 }),
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(0);
    const mergedLiveDocs = readFileSync(join(fx.train, 'docs/agent/LIVE_DOCS.txt'), 'utf8');
    expect(mergedLiveDocs.match(/docs\/from-main\.md/g)?.length).toBe(1);
    expect(mergedLiveDocs).toContain('docs/from-branch.md');
    const mergedReadme = readFileSync(join(fx.train, 'docs/README.md'), 'utf8');
    expect(mergedReadme).toContain('from-main.md');
    expect(mergedReadme).toContain('from-branch.md');
  });

  it('quarantines non-additive edits to docs/agent/LIVE_DOCS.txt', async () => {
    const fx = setupBareFixture();
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'seed live docs']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);
    const seededSha = git(fx.dev, ['rev-parse', 'HEAD']);

    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing-renamed-main.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'main edit']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    git(fx.dev, ['checkout', '-q', '-b', 'edit-branch', seededSha]);
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing-renamed-branch.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'branch edit']);
    const branchSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${branchSha}:refs/heads/queue-1000-${branchSha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      getMainCiRun: async () => ({ conclusion: 'success', id: 1 }),
    });

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed[0]?.reason).toContain('docs/agent/LIVE_DOCS.txt');
  });

  it('splits docs-only branches into their own fast-lane batch ahead of code branches', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'code-b', baseSha]);
    writeFile(fx.dev, 'src/code.ts', 'export const code = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'code']);
    const codeSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${codeSha}:refs/heads/queue-1000-${codeSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'doc-b', baseSha]);
    writeFile(fx.dev, 'docs/note.md', '# Note\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'doc']);
    const docSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${docSha}:refs/heads/queue-2000-${docSha.slice(0, 7)}`]);

    const seenDocsOnly: boolean[] = [];
    const summary = await runDrain(fx, {
      runChecks: (_cwd, context) => {
        seenDocsOnly.push(Boolean(context?.docsOnly));
        return { ok: true, detail: 'ok' };
      },
      getMainCiRun: async () => ({ conclusion: 'success', id: 1 }),
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(seenDocsOnly).toEqual([true, false]);
  });
});
