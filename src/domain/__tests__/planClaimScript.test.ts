import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { normaliseMine } from '../../../scripts/plan-claim';

const REPO = process.cwd();
const TSX_BIN = path.join(REPO, 'node_modules', '.bin', 'tsx');
const SCRIPT = path.join(REPO, 'scripts', 'plan-claim.ts');
const scratchDirs: string[] = [];

function makeScratchRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-claim-'));
  scratchDirs.push(dir);
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
  fs.mkdirSync(path.join(dir, 'docs/plans/claims'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'docs/plans/handoff-sample.yaml'),
    'goal: sample\nstatus:\n  - [TODO] x | y\n'
  );
  execFileSync('git', ['add', '-A'], { cwd: dir });
  execFileSync('git', ['commit', '-qm', 'init'], { cwd: dir });
  return dir;
}

function runClaim(cwd: string, args: string[]): { code: number; output: string } {
  try {
    const output = execFileSync(TSX_BIN, [SCRIPT, ...args], {
      cwd,
      encoding: 'utf8',
      stdio: 'pipe',
    });
    return { code: 0, output };
  } catch (err) {
    const f = err as { status?: number; stdout?: string; stderr?: string };
    return { code: f.status ?? 1, output: `${f.stdout ?? ''}${f.stderr ?? ''}` };
  }
}

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('plan-claim', () => {
  it('normalises 32-hex and 6-hex chat ids to c<hex6> and leaves kebab slugs alone', () => {
    expect(normaliseMine('ABCDEF0123456789ABCDEF0123456789')).toBe('cabcdef');
    expect(normaliseMine('4A7E1A')).toBe('c4a7e1a');
    expect(normaliseMine('owner-laptop')).toBe('owner-laptop');
  });

  it('claims, touches, rejects a second holder, reconciles, and releases a plan', () => {
    const dir = makeScratchRepo();

    const claimed = runClaim(dir, [
      'claim',
      '--plan',
      'handoff-sample',
      '--mine',
      'owner-laptop',
      '--project-holder',
    ]);
    expect(claimed.code).toBe(0);
    expect(claimed.output).toContain('claimed by owner-laptop');
    expect(fs.readFileSync(path.join(dir, 'docs/plans/handoff-sample.yaml'), 'utf8')).toContain(
      'claimed_by: owner-laptop'
    );

    const conflict = runClaim(dir, [
      'claim',
      '--plan',
      'handoff-sample',
      '--mine',
      'other-box',
      '--project-holder',
    ]);
    expect(conflict.code).not.toBe(0);

    const touched = runClaim(dir, [
      'touch',
      '--plan',
      'handoff-sample',
      '--mine',
      'owner-laptop',
    ]);
    expect(touched.code).toBe(0);

    const listed = runClaim(dir, ['list']);
    expect(listed.code).toBe(0);
    expect(listed.output).toContain('handoff-sample');

    const released = runClaim(dir, [
      'release',
      '--plan',
      'handoff-sample',
      '--mine',
      'owner-laptop',
      '--reason',
      'finished',
    ]);
    expect(released.code).toBe(0);
    expect(fs.existsSync(path.join(dir, 'docs/plans/claims/handoff-sample.json'))).toBe(false);
  });
});

function makeRepoWithRemote(): { dir: string; remote: string; first: string; second: string } {
  const dir = makeScratchRepo();
  const remote = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-claim-remote-'));
  scratchDirs.push(remote);
  execFileSync('git', ['init', '-q', '--bare'], { cwd: remote });
  execFileSync('git', ['remote', 'add', 'origin', remote], { cwd: dir });
  execFileSync('git', ['push', '-q', 'origin', 'HEAD:main'], { cwd: dir });
  const first = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
  // A second commit on the remote, so the remote head moves past the first commit.
  fs.writeFileSync(path.join(dir, 'README.md'), 'second\n');
  execFileSync('git', ['add', '-A'], { cwd: dir });
  execFileSync('git', ['commit', '-qm', 'second'], { cwd: dir });
  execFileSync('git', ['push', '-q', 'origin', 'HEAD:main'], { cwd: dir });
  const second = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
  return { dir, remote, first, second };
}

describe('plan-claim base resolution', () => {
  it('claims on a branch that holds the fetched head while the local main ref is behind', () => {
    const { dir, first } = makeRepoWithRemote();
    execFileSync('git', ['checkout', '-q', '-b', 'feature'], { cwd: dir });
    fs.writeFileSync(path.join(dir, 'feature.txt'), 'x\n');
    execFileSync('git', ['add', '-A'], { cwd: dir });
    execFileSync('git', ['commit', '-qm', 'feature'], { cwd: dir });
    // The clone's own main ref is left behind, exactly as another worktree can leave it.
    execFileSync('git', ['branch', '-f', 'main', first], { cwd: dir });

    const claimed = runClaim(dir, [
      'claim',
      '--plan',
      'handoff-sample',
      '--mine',
      'owner-laptop',
      '--project-holder',
    ]);

    expect(claimed.output).not.toContain('past this branch');
    expect(claimed.code).toBe(0);
    expect(
      fs.readFileSync(path.join(dir, 'docs/plans/handoff-sample.yaml'), 'utf8')
    ).toContain('claimed_by: owner-laptop');
  });

  it('refuses a branch the fetched head has really moved past', () => {
    const { dir, second } = makeRepoWithRemote();
    // Branch from the first commit only, while the remote head is the second one.
    execFileSync('git', ['checkout', '-q', '-b', 'behind', `${second}^`], { cwd: dir });

    const refused = runClaim(dir, [
      'claim',
      '--plan',
      'handoff-sample',
      '--mine',
      'owner-laptop',
      '--project-holder',
    ]);

    expect(refused.code).not.toBe(0);
    expect(refused.output).toContain('past this branch');
  });
});
