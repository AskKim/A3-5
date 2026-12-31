// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests build real throwaway git repositories and run the secret scan
 * against copies of a few tracked source files. They prove the scan fails on a planted fake secret
 * and names the file and line without printing the value, fails when the skip list hides the tree,
 * flags an unallowlisted personal email and real-form US phone number, and ignores versions, dates,
 * hashes and 555 test numbers.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Spawns `scripts/verify-secret-scan.ts` with tsx in temporary git repositories. Copied source files
 * carry the real repo's allowlisted contact addresses and a sample file with a 555 phone number, so
 * a pass also proves the exact-string allowlist and the tight patterns hold.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const SCANNER = path.join(ROOT, 'scripts', 'verify-secret-scan.ts');
const ALLOWLIST = path.join(ROOT, 'scripts', 'secret-scan-allowlist.json');
const COPIED_FILES = [
  'package.json',
  'proof/keeper-messy.csv',
  'prompts/preflight/uni/reports/engine-hygiene.md',
  'prompts/preflight/uni/run/engine-hygiene.md',
  'src/components/settings-sync/IdentitySection.tsx',
  'src/components/shows/ShowsScreenModals.tsx',
  'src/domain/developmentGuardrails.ts',
];

const repos: string[] = [];
const GIT_HERMETIC_ENV: Record<string, string> = {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
};
const savedGitEnv: Record<string, string | undefined> = {};
beforeAll(() => {
  for (const [key, value] of Object.entries(GIT_HERMETIC_ENV)) {
    savedGitEnv[key] = process.env[key];
    process.env[key] = value;
  }
});
afterAll(() => {
  for (const [key, value] of Object.entries(savedGitEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});
afterEach(() => {
  for (const dir of repos.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function git(dir: string, args: string[]): void {
  const run = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  if ((run.status ?? 1) !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${(run.stderr ?? '').trim()}`);
  }
}

function write(dir: string, file: string, body: string): void {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), body);
}

/** A temp git repo with the allowlist and the stable tracked files copied from this tree. */
function probeRepo(files: string[] = COPIED_FILES): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-scan-'));
  repos.push(dir);
  const emptyTemplate = path.join(dir, '.empty-template');
  const work = path.join(dir, 'repo');
  fs.mkdirSync(emptyTemplate);
  fs.mkdirSync(work);
  git(work, ['init', '-q', '-b', 'main', `--template=${emptyTemplate}`, '.']);
  git(work, ['config', 'user.email', 'probe@example.com']);
  git(work, ['config', 'user.name', 'Probe']);
  git(work, ['config', 'commit.gpgsign', 'false']);
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(work, file));
  }
  fs.mkdirSync(path.join(work, 'scripts'), { recursive: true });
  fs.copyFileSync(ALLOWLIST, path.join(work, 'scripts', 'secret-scan-allowlist.json'));
  git(work, ['add', '-A']);
  git(work, ['commit', '-qm', 'probe base']);
  return work;
}

function scan(repo: string): { status: number | null; output: string } {
  const run = spawnSync(TSX, [SCANNER], { cwd: repo, encoding: 'utf8' });
  return { status: run.status, output: `${run.stdout ?? ''}\n${run.stderr ?? ''}` };
}

describe('secret scan self-test', () => {
  it('fails on a planted fake secret in a source path, names the file and line, and prints no value', () => {
    const repo = probeRepo();
    const fakeKey = `AIza${'Q'.repeat(35)}`;
    write(repo, 'src/probeModule.ts', `// planted probe\nexport const probeKey = '${fakeKey}';\n`);
    git(repo, ['add', '-A']);
    git(repo, ['commit', '-qm', 'plant fake secret']);

    const { status, output } = scan(repo);

    expect(status).toBe(1);
    expect(output).toContain('src/probeModule.ts:2 — matches Google API key');
    expect(output).not.toContain(fakeKey);
    expect(output).not.toContain('AIza');
    // The copied files hold allowlisted contact addresses and 555 sample numbers; none may fail.
    expect(output).not.toContain('developmentGuardrails.ts');
    expect(output).not.toContain('identitySection');
    expect(output).not.toContain('keeper-messy.csv');
  });

  it('fails when a skip rule matches a whole top-level folder', () => {
    const repo = probeRepo([]);
    write(repo, 'fixtures/secret-probe.ts', 'export const value = 1;\n');
    git(repo, ['add', '-A']);
    git(repo, ['commit', '-qm', 'fixture-only tree']);

    const { status, output } = scan(repo);

    expect(status).toBe(1);
    expect(output).toContain('skip rule(s) matched every tracked file in top-level folder "fixtures/"');
    expect(output).toContain('a skip rule must not swallow a whole top-level folder');
  });

  it('fails when no source file is scanned', () => {
    const repo = probeRepo([]);
    write(repo, 'package-lock.json', '{}\n');
    git(repo, ['add', '-A']);
    git(repo, ['commit', '-qm', 'lockfile-only tree']);

    const { status, output } = scan(repo);

    expect(status).toBe(1);
    expect(output).toContain('no tracked source file was scanned');
  });

  it('flags an unallowlisted email and a real-form US phone number but ignores versions, dates, hashes and 555 test numbers', () => {
    const repo = probeRepo();
    write(
      repo,
      'src/personalProbe.ts',
      [
        'export const version = "pkg@1.2.3 cli@0.14.x offline-pwa-engine@0.1.0-alpha.5";',
        'export const when = "2024-03-14 2026-12-31 09:40:12";',
        'export const hash = "a2072345678b9c0d1e2f3a4b5c6d7e8f9a0b1c2d";',
        'export const testPhone = "(555) 234-5678 (512) 555-0199 207-555-0134";',
        'export const email = "real.person@private-mail.example";',
        'export const phone = "207-234-5678";',
      ].join('\n') + '\n'
    );
    git(repo, ['add', '-A']);
    git(repo, ['commit', '-qm', 'plant personal data']);

    const { status, output } = scan(repo);

    expect(status).toBe(1);
    expect(output).toContain('src/personalProbe.ts:5 — matches personal email address');
    expect(output).toContain('src/personalProbe.ts:6 — matches US phone number');
    expect(output).not.toContain('personalProbe.ts:1');
    expect(output).not.toContain('personalProbe.ts:2');
    expect(output).not.toContain('personalProbe.ts:3');
    expect(output).not.toContain('personalProbe.ts:4');
    expect(output).not.toContain('real.person@private-mail.example');
    expect(output).not.toContain('207-234-5678');
  });

  it('still flags a second, non-allowlisted address on a line that also carries an allowlisted one', () => {
    const repo = probeRepo();
    write(
      repo,
      'src/mixedProbe.ts',
      'export const contacts = "support@example.org other.person@private-mail.example";\n'
    );
    git(repo, ['add', '-A']);
    git(repo, ['commit', '-qm', 'mixed contacts']);

    const { status, output } = scan(repo);

    expect(status).toBe(1);
    expect(output).toContain('src/mixedProbe.ts:1 — matches personal email address');
    expect(output).not.toContain('other.person@private-mail.example');
  });
});
