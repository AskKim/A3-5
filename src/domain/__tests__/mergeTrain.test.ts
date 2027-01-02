/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Merge Train FIFO drainer tests, part 1, and CI health helper tests.
 */
import { describe, expect, it } from 'vitest';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { git } from './mergeTrainFixtures';
import { type PagesPublishUpdate, buildCheckSteps, drainQueue, fastCheckSteps, selectMainCiRun, summariseRun, summariseTestBaselineFailure } from '../../../scripts/merge-train';
import { setupBareFixture, runDrain, writeFile } from './mergeTrain.helper';

describe('merge-train FIFO queue drainer', () => {
  it('drains two non-conflicting queue-* branches in FIFO order onto main', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/one.ts', 'export const one = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'one']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'b2', baseSha]);
    writeFile(fx.dev, 'src/two.ts', 'export const two = 2;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'two']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    const summary = await runDrain(fx);

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(summary.processed.map((p) => p.branch)).toEqual([
      `queue-1000-${sha1.slice(0, 7)}`,
      `queue-2000-${sha2.slice(0, 7)}`,
    ]);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(existsSync(join(fx.train, 'src/one.ts'))).toBe(true);
    expect(existsSync(join(fx.train, 'src/two.ts'))).toBe(true);
    expect(fx.statuses.every((s) => s.state === 'success')).toBe(true);
  });

  it('asks for one dev Pages publish per drain, on the commit main now holds', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/published.ts', 'export const published = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'published']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const publishes: PagesPublishUpdate[] = [];
    const summary = await runDrain(fx, {
      setCommitStatus: async () => {},
      publishPages: async (update) => {
        publishes.push(update);
      },
    });

    expect(summary.landed).toBe(1);
    expect(publishes).toHaveLength(1);
    expect(publishes[0].sha).toBe(git(fx.bare, ['rev-parse', 'main']));
  });

  it('asks for one publish for two landings in one drain, on the tip main ends at', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    for (const name of ['first', 'second']) {
      git(fx.dev, ['checkout', '-q', '-b', name, baseSha]);
      writeFile(fx.dev, `src/${name}.ts`, `export const ${name} = 1;\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', name]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${name === 'first' ? '1000' : '2000'}-${sha.slice(0, 7)}`]);
    }

    const publishes: PagesPublishUpdate[] = [];
    const summary = await runDrain(fx, {
      setCommitStatus: async () => {},
      publishPages: async (update) => {
        publishes.push(update);
      },
    });

    // Two landings, one request: the second landing's own build would cancel the first's.
    expect(summary.landed).toBe(2);
    expect(publishes).toHaveLength(1);
    expect(publishes[0].sha).toBe(git(fx.bare, ['rev-parse', 'main']));
  });

  it('keeps the landing and marks the commit when the dev Pages publish is refused', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'p1', baseSha]);
    writeFile(fx.dev, 'src/refused.ts', 'export const refused = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'refused']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      publishPages: async () => {
        throw new Error('the "run workflow" request for deploy-pages.yml was refused (HTTP 403)');
      },
    });

    expect(summary.landed).toBe(1);
    const publishStatus = fx.statuses.find((s) => s.context === 'merge-train-pages');
    expect(publishStatus?.state).toBe('error');
    expect(publishStatus?.sha).toBe(git(fx.bare, ['rev-parse', 'main']));
  });

  it('lands a branch whose only conflict is a regenerated render, keeping the merged copy', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'r1', baseSha]);
    writeFile(fx.dev, 'src/alpha.ts', 'export const alpha = 1;\n');
    writeFile(fx.dev, 'MODULES.md', '# Modules\n- alpha\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'alpha and its render']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'r2', baseSha]);
    writeFile(fx.dev, 'src/beta.ts', 'export const beta = 2;\n');
    writeFile(fx.dev, 'MODULES.md', '# Modules\n- beta\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'beta and its render']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    const summary = await runDrain(fx);

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(existsSync(join(fx.train, 'src/alpha.ts'))).toBe(true);
    expect(existsSync(join(fx.train, 'src/beta.ts'))).toBe(true);
    // The render is rebuilt from the registry, so the merged side's copy wins over the incoming one.
    const render = readFileSync(join(fx.train, 'MODULES.md'), 'utf8');
    expect(render).toContain('alpha');
    expect(render).not.toContain('beta');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses.every((s) => s.state === 'success')).toBe(true);
  });

  it('quarantines a real source conflict to failed-* and still lands the clean branch behind it', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'k1', baseSha]);
    writeFile(fx.dev, 'src/base.ts', 'export const base = 100;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'k1']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'k2', baseSha]);
    writeFile(fx.dev, 'src/base.ts', 'export const base = 200;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'k2 conflict']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'k3', baseSha]);
    writeFile(fx.dev, 'src/clean.ts', 'export const clean = true;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'k3 clean']);
    const sha3 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha3}:refs/heads/queue-3000-${sha3.slice(0, 7)}`]);

    const summary = await runDrain(fx);

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed[1].outcome).toBe('quarantined');
    expect(summary.processed[1].reason).toContain('src/base.ts');
    expect(summary.processed[1].failedBranch).toBe(`failed-2000-${sha2.slice(0, 7)}`);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-2000-${sha2.slice(0, 7)}`])).toContain(sha2);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(existsSync(join(fx.train, 'src/clean.ts'))).toBe(true);
    expect(fx.statuses.find((s) => s.sha === sha2)?.state).toBe('failure');
  });

  it('lands a retried commit that main already holds as already-landed, never as a failed commit', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'retry', baseSha]);
    writeFile(fx.dev, 'src/retry.ts', 'export const retry = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'retried landing']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);

    // An earlier run already merged this exact commit, so the branch cut before it has nothing to
    // merge: `git merge --no-ff --no-commit` answers "Already up to date" with no MERGE_HEAD, and
    // the commit after it used to fail with "nothing to commit, working tree clean".
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/main`]);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1797176974420-${sha.slice(0, 7)}`]);

    const summary = await runDrain(fx);

    expect(summary.quarantined).toBe(0);
    expect(summary.lost).toEqual([]);
    expect(summary.landed).toBe(1);
    expect(summary.processed[0].outcome).toBe('already-landed');
    expect(summary.processed[0].landedSha).toBe(sha);
    // Nothing was quarantined and nothing failed: the branch is gone and main did not move.
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).toBe('');
    expect(git(fx.bare, ['rev-parse', 'main'])).toBe(sha);
    expect(fx.statuses.find((s) => s.state === 'success')?.description).toContain('Already on main');
    expect(summariseRun(summary).exitCode).toBe(0);
  });

  it('writes no success status when the origin/main proof cannot be fetched, and ends non-green', async () => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'proof', baseSha]);
    writeFile(fx.dev, 'src/proof.ts', 'export const proof = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'proof']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    const branch = `queue-1000-${sha.slice(0, 7)}`;
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/${branch}`]);

    // The train's push lands, then its own proof fetch fails: the lost network read that the old
    // HEAD fallback turned into a "Landed on main" claim. A locked remote-tracking ref reproduces
    // it, and the hook only fires on the train's push to `main`, so the drain's own first fetch is
    // unaffected.
    const hookPath = join(fx.bare, 'hooks', 'post-receive');
    writeFileSync(
      hookPath,
      [
        '#!/bin/sh',
        'while read -r _old new ref; do',
        '  if [ "$ref" = "refs/heads/main" ]; then',
        `    touch "${join(fx.train, '.git', 'refs', 'remotes', 'origin', 'main.lock')}"`,
        '  fi',
        'done',
        'exit 0',
        '',
      ].join('\n'),
      'utf8'
    );
    chmodSync(hookPath, 0o755);

    // The failed proof retries `git fetch` with `sleep 2` between attempts; a no-op sleep on PATH
    // exercises the same retries without waiting four real seconds.
    const fakeBin = mkdtempSync(join(tmpdir(), 'merge-train-bin-'));
    writeFileSync(join(fakeBin, 'sleep'), '#!/bin/sh\nexit 0\n', 'utf8');
    chmodSync(join(fakeBin, 'sleep'), 0o755);
    const originalPath = process.env.PATH;
    process.env.PATH = `${fakeBin}${delimiter}${originalPath ?? ''}`;
    let summary: Awaited<ReturnType<typeof drainQueue>>;
    try {
      summary = await runDrain(fx);
    } finally {
      process.env.PATH = originalPath;
      rmSync(fakeBin, { recursive: true, force: true });
    }

    expect(summary.landed).toBe(0);
    expect(summary.processed.some((item) => item.outcome === 'landed')).toBe(false);
    expect(summary.lost.map((item) => item.branch)).toEqual([branch]);
    // No success status at all: the commit was pushed, but nothing proved it on `main`.
    expect(fx.statuses.some((s) => s.state === 'success')).toBe(false);
    expect(fx.statuses.find((s) => s.state === 'error')?.description).toContain('not proved on main');
    // The branch is kept, so the next run re-drains it and reports it already landed.
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', branch])).toContain(sha);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).toBe('');
    const verdict = summariseRun(summary);
    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain(branch);
  }, 20_000);

  it('reports a run that quarantined a branch as non-green, naming the branch and why', () => {
    const verdict = summariseRun({
      processed: [
        {
          branch: 'queue-1000-aaaaaaaa',
          incomingSha: 'aaaaaaaa',
          outcome: 'quarantined',
          failedBranch: 'failed-1000-aaaaaaaa',
          reason: 'lint: error TS1234',
        },
      ],
      landed: 0,
      quarantined: 1,
      lost: [],
    });

    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain('queue-1000-aaaaaaaa');
    expect(verdict.lines.join('\n')).toContain('lint: error TS1234');
  });

  it('reports a run that left a queue branch unlanded as non-green, naming the branch', () => {
    const branch = 'queue-1797177655275-4355cad';
    const lost = {
      branch,
      incomingSha: '4355cad',
      outcome: 'unverified' as const,
      reason: 'still waiting on the queue when the drain ended: not landed, not quarantined',
    };
    const verdict = summariseRun({ processed: [lost], landed: 0, quarantined: 0, lost: [lost] });

    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain(branch);
    expect(verdict.lines.join('\n')).toContain('not landed, not quarantined');
  });

  it('keeps a drain that landed every branch green', () => {
    const verdict = summariseRun({
      processed: [{ branch: 'queue-1000-bbbbbbbb', incomingSha: 'bbbbbbbb', outcome: 'landed', landedSha: 'cccccccc' }],
      landed: 1,
      quarantined: 0,
      lost: [],
    });

    expect(verdict.exitCode).toBe(0);
    expect(verdict.lines[0]).toBe('[merge-train] Done — 1 landed, 0 quarantined.');
    expect(verdict.lines.join('\n')).not.toContain('NOT GREEN');
  });

  it('marks a drain that held every branch as not green and names the held branch', () => {
    const heldItem = {
      branch: 'queue-1000-held',
      incomingSha: '11111111',
      outcome: 'held' as const,
      reason: 'held: main CI is red',
    };
    const verdict = summariseRun({
      processed: [heldItem],
      landed: 0,
      quarantined: 0,
      lost: [],
      held: true,
    });

    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain('held 1 branch(es) while main CI is red: queue-1000-held');
  });

  it.each([
    {
      relPath: 'docs/README.md',
      rowA: '| [`a.md`](./a.md) | Row A from queue. |',
      rowB: '| [`b.md`](./b.md) | Row B from queue. |',
      existing: '| [`existing.md`](./existing.md) | Existing page. |',
    },
    {
      relPath: 'docs/agent/README.md',
      rowA: '| [`a.md`](./state/a.md) | Row A from queue. |',
      rowB: '| [`b.md`](./state/b.md) | Row B from queue. |',
      existing: '| [`existing.md`](./state/existing.md) | Existing state page. |',
    },
  ])('lands additive rows in $relPath from two queued branches', async ({ relPath, rowA, rowB, existing }) => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    const original = readFileSync(join(fx.dev, relPath), 'utf8');
    const addRow = (row: string): string =>
      original.replace('| --- | --- |\n', `| --- | --- |\n${row}\n`);

    git(fx.dev, ['checkout', '-q', '-b', 'row-a', baseSha]);
    writeFile(fx.dev, relPath, addRow(rowA));
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'queue row A']);
    const shaA = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${shaA}:refs/heads/queue-1000-${shaA.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'row-b', baseSha]);
    writeFile(fx.dev, relPath, addRow(rowB));
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'queue row B']);
    const shaB = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${shaB}:refs/heads/queue-2000-${shaB.slice(0, 7)}`]);

    const summary = await runDrain(fx);

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(summary.lost).toEqual([]);
    const merged = git(fx.bare, ['show', `main:${relPath}`]);
    expect(merged).toContain(rowA);
    expect(merged).toContain(rowB);
    expect(merged).toContain(existing);
    expect(merged).not.toContain('<<<<<<<');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses.every((s) => s.state === 'success')).toBe(true);
  });

  it.each([
    {
      label: 'edit',
      rows: '| [`b.md`](./b.md) | Row B. |\n| [`existing.md`](./existing.md) | Edited existing page. |',
      why: 'edit an existing line',
    },
    {
      label: 'delete',
      rows: '| [`b.md`](./b.md) | Row B. |',
      why: 'delete an existing line',
    },
  ])('quarantines an additive-row conflict that tries to $why', async ({ rows, why }) => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    const original = readFileSync(join(fx.dev, 'docs/README.md'), 'utf8');

    git(fx.dev, ['checkout', '-q', 'main']);
    const mainContent = original.replace(
      '| --- | --- |\n',
      '| --- | --- |\n| [`a.md`](./a.md) | Row A from main. |\n'
    );
    writeFile(fx.dev, 'docs/README.md', mainContent);
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'main adds row A']);
    const mainSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    git(fx.dev, ['checkout', '-q', '-b', 'bad-row', baseSha]);
    writeFile(
      fx.dev,
      'docs/README.md',
      original.replace('| --- | --- |\n| [`existing.md`](./existing.md) | Existing page. |', `| --- | --- |\n${rows}`)
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', `branch tries to ${why}`]);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const branch = `queue-1000-${badSha.slice(0, 7)}`;
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/${branch}`]);

    const summary = await runDrain(fx);

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    const result = summary.processed[0];
    expect(result.outcome).toBe('quarantined');
    expect(result.reason).toContain('conflict in docs/README.md');
    expect(result.reason).not.toContain('<<<<<<<');
    expect(git(fx.bare, ['rev-parse', 'main'])).toBe(mainSha);
    expect(git(fx.bare, ['show', 'main:docs/README.md'])).toContain('Row A from main.');
    expect(git(fx.bare, ['show', 'main:docs/README.md'])).not.toContain('Row B.');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-1000-${badSha.slice(0, 7)}`])).toContain(badSha);
    expect(fx.statuses.find((s) => s.sha === badSha)?.state).toBe('failure');
  });

  it.each([
    {
      label: 'non-row text',
      addition: 'This is prose, not a table row.',
    },
    {
      label: 'a malformed row',
      addition: '| [`b.md`](./b.md) | missing the closing pipe',
    },
  ])('quarantines a README conflict that adds $label', async ({ addition }) => {
    const fx = setupBareFixture();
    const baseSha = fx.baseSha;
    const original = readFileSync(join(fx.dev, 'docs/README.md'), 'utf8');

    git(fx.dev, ['checkout', '-q', 'main']);
    writeFile(
      fx.dev,
      'docs/README.md',
      original.replace('| --- | --- |\n', '| --- | --- |\n| [`a.md`](./a.md) | Row A from main. |\n')
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'main adds row A']);
    const mainSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    git(fx.dev, ['checkout', '-q', '-b', 'bad-addition', baseSha]);
    writeFile(fx.dev, 'docs/README.md', original.replace('| --- | --- |\n', `| --- | --- |\n${addition}\n`));
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'branch adds invalid content']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-1000-${badSha.slice(0, 7)}`]);

    const summary = await runDrain(fx);

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed[0].reason).toContain('conflict in docs/README.md');
    expect(git(fx.bare, ['rev-parse', 'main'])).toBe(mainSha);
  });

  it('leaves main untouched and quarantines a branch that fails a gate', async () => {
    const fx = setupBareFixture();
    const initialMain = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'g1', initialMain]);
    writeFile(fx.dev, 'src/bad.ts', 'export const bad = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'bad gate']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      runChecks: () => ({ ok: false, detail: 'lint: error TS1234' }),
    });

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(git(fx.train, ['rev-parse', 'origin/main'])).toBe(initialMain);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-1000-${sha1.slice(0, 7)}`])).toContain(sha1);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses[0]?.state).toBe('failure');
    expect(fx.statuses[0]?.description).toContain('lint: error TS1234');
  });

  it('runs build checks once across multiple clean branches in a single pass and lands all of them', async () => {
    const fx = setupBareFixture();
    const initialMain = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'b1', initialMain]);
    writeFile(fx.dev, 'src/one.ts', 'export const one = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add one']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'b2', initialMain]);
    writeFile(fx.dev, 'src/two.ts', 'export const two = 2;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add two']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    let fastCalls = 0;
    let buildCalls = 0;
    const summary = await runDrain(fx, {
      runChecks: () => {
        fastCalls += 1;
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => {
        buildCalls += 1;
        return { ok: true, detail: 'ok' };
      },
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(fastCalls).toBe(1);
    expect(buildCalls).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/one.ts'])).toContain('one = 1');
    expect(git(fx.bare, ['show', 'main:src/two.ts'])).toContain('two = 2');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
  });

  it('falls back one-by-one when combined build checks fail so clean branches land and only the failing branch is quarantined', async () => {
    const fx = setupBareFixture();
    const initialMain = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'good', initialMain]);
    writeFile(fx.dev, 'src/good.ts', 'export const good = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'good branch']);
    const goodSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${goodSha}:refs/heads/queue-1000-${goodSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'over-budget', initialMain]);
    writeFile(fx.dev, 'src/bloated.ts', 'export const bloated = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'bloated branch']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-2000-${badSha.slice(0, 7)}`]);

    const summary = await runDrain(fx, {
      runBuildChecks: (cwd) => {
        if (existsSync(join(cwd, 'src/bloated.ts'))) {
          return { ok: false, detail: 'keeper (base /): largestChunk exceeds ceiling' };
        }
        return { ok: true, detail: 'ok' };
      },
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/good.ts'])).toContain('good = 1');
    expect(() => git(fx.bare, ['show', 'main:src/bloated.ts'])).toThrow();
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-2000-${badSha.slice(0, 7)}`])).toContain(badSha);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses.find((s) => s.sha === goodSha)?.state).toBe('success');
    expect(fx.statuses.find((s) => s.sha === badSha)?.state).toBe('failure');
  });

  it('names a test-baseline offender with the failing test files and lands the clean branches together', async () => {
    const fx = setupBareFixture();
    const initialMain = fx.baseSha;

    git(fx.dev, ['checkout', '-q', '-b', 'good', initialMain]);
    writeFile(fx.dev, 'src/good.ts', 'export const good = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'good branch']);
    const goodSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${goodSha}:refs/heads/queue-1000-${goodSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'bad-test', initialMain]);
    writeFile(fx.dev, 'src/bad.ts', 'export const bad = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'bad test branch']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-2000-${badSha.slice(0, 7)}`]);

    let buildCalls = 0;
    const focusedCalls: string[][] = [];
    const summary = await runDrain(fx, {
      runBuildChecks: (cwd) => {
        buildCalls += 1;
        if (existsSync(join(cwd, 'src/bad.ts')) && existsSync(join(cwd, 'src/good.ts'))) {
          return {
            ok: false,
            detail: 'verify:test-baseline: not on known-red list: src/bad.test.ts > bad breaks',
            failedTestFiles: ['src/bad.test.ts'],
          };
        }
        return { ok: true, detail: 'ok' };
      },
      runTestBaselineFiles: (_cwd, files) => {
        focusedCalls.push([...files]);
        return existsSync(join(fx.train, 'src/bad.ts'))
          ? { ok: false, detail: 'bad breaks' }
          : { ok: true, detail: 'ok' };
      },
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(1);
    expect(buildCalls).toBe(2);
    expect(focusedCalls.length).toBe(3);
    expect(focusedCalls.every((files) => files.length === 1 && files[0] === 'src/bad.test.ts')).toBe(true);
    expect(git(fx.bare, ['show', 'main:src/good.ts'])).toContain('good = 1');
    expect(() => git(fx.bare, ['show', 'main:src/bad.ts'])).toThrow();
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-2000-${badSha.slice(0, 7)}`])).toContain(badSha);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses.find((s) => s.sha === goodSha)?.state).toBe('success');
    expect(fx.statuses.find((s) => s.sha === badSha)?.state).toBe('failure');
  });
});

describe('CI health helpers', () => {
  it('keeps fastCheckSteps strictly static and runs build/budget checks before verify:test-baseline', () => {
    expect(fastCheckSteps().map((step) => step.label)).toEqual([
      'verify:gates',
      'preflight:lint',
      'gen-preflight',
    ]);
    expect(fastCheckSteps({ docsOnly: true }).map((step) => step.label)).toEqual([
      'verify:gates',
      'preflight:lint',
      'gen-preflight',
    ]);
    expect(buildCheckSteps().map((step) => step.label)).toEqual([
      'verify:audit-budget',
      'verify:syntax-floor',
      'verify:bundle-budget',
      'verify:test-baseline',
    ]);
  });

  it('reads the CI run for the current main tip, not an older red or cancelled run', () => {
    const runs = [
      { name: 'CI', status: 'completed', conclusion: 'cancelled', id: 1, head_sha: 'oldtip' },
      { name: 'CI', status: 'in_progress', conclusion: null, id: 2, head_sha: 'newtip' },
      { name: 'deploy-pages', status: 'completed', conclusion: 'failure', id: 3, head_sha: 'newtip' },
    ];
    expect(selectMainCiRun(runs, 'newtip')).toEqual({ conclusion: null, id: null });
    expect(
      selectMainCiRun(
        [...runs, { name: 'CI', status: 'completed', conclusion: 'failure', id: 4, head_sha: 'newtip' }],
        'newtip'
      )
    ).toEqual({ conclusion: 'failure', id: 4 });
  });

  it('names the failing test id in the train failure line instead of only the count', () => {
    const line = summariseTestBaselineFailure(
      '[verify:test-baseline] FAIL — 1 failing test(s) are not on docs/agent/known-red-tests.json:\n  x src/example.test.ts > clear all asks once\n'
    );
    expect(line).toContain('src/example.test.ts > clear all asks once');
    expect(summariseTestBaselineFailure('[verify:test-baseline] BLOCKED — the vitest JSON report has no testResults')).toContain(
      'has no testResults'
    );
  });
});
