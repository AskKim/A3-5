// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the third-party notices gate catches a missing package, a wrong
 * version or licence, a disagreement between the two notices files, a wrong count or date stamp,
 * and ignores dev-only lockfile packages. The clean fixture passes, and `--write` rebuilds both
 * tables and the stamp from the lockfile.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/verify-notices.ts` against throwaway trees. The fixture lockfile has two
 * production packages (one transitive) and two dev-only packages; only the production tree belongs
 * in the tables.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  MD_PATH,
  TXT_PATH,
  checkNotices,
  noticesProblems,
  writeNotices,
} from '../../../scripts/verify-notices';

const REPO = process.cwd();
const TSX = path.join(REPO, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const roots: string[] = [];

const LOCK = {
  packages: {
    '': {
      dependencies: { alpha: '1.0.0' },
      devDependencies: { vite: '8.4.6', topdev: '1.0.0' },
    },
    'node_modules/alpha': {
      version: '1.0.0',
      license: 'MIT',
      dependencies: { beta: '^2.0.0' },
    },
    'node_modules/beta': { version: '2.0.0', license: 'Apache-2.0' },
    'node_modules/vite': { version: '8.4.6', license: 'MIT', dev: true },
    'node_modules/topdev': { version: '1.0.0', license: 'MIT', dev: true },
  },
};

const MD_SKELETON = [
  '# Third-Party Notices',
  '',
  'This file lists packages (0 packages on 2000-01-01) and the runtime assets distributed outside npm.',
  '',
  '## Third-Party Components',
  '',
  '| Package | Version | Licence |',
  '| --- | --- | --- |',
  '| old | 0.1.0 | MIT |',
  '',
  '## Non-NPM Runtime Assets',
  '',
  '- unchanged prose',
  '',
].join('\n');

const TXT_SKELETON = [
  'Third-Party Notices',
  '',
  'This file lists packages (0 packages on 2000-01-01) and the runtime assets distributed outside npm.',
  '',
  'Third-Party Components',
  '',
  'Package\tVersion\tLicence',
  'old\t0.1.0\tMIT',
  '',
  'Non-NPM Runtime Assets',
  '',
  '- unchanged prose',
  '',
].join('\n');

function fixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-notices-'));
  roots.push(root);
  fs.writeFileSync(path.join(root, 'package-lock.json'), `${JSON.stringify(LOCK, null, 2)}\n`, 'utf8');
  fs.mkdirSync(path.join(root, 'public'), { recursive: true });
  fs.writeFileSync(path.join(root, MD_PATH), MD_SKELETON, 'utf8');
  fs.writeFileSync(path.join(root, TXT_PATH), TXT_SKELETON, 'utf8');
  return root;
}

function cleanRoot(date = '2026-12-31'): string {
  const root = fixture();
  const result = writeNotices(root, date);
  expect(result.problems).toEqual([]);
  expect(result.count).toBe(2);
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('verify:notices', () => {
  it('writes both tables and the stamp from the production tree and ignores dev-only packages', () => {
    const root = fixture();
    const result = writeNotices(root, '2026-12-31');
    expect(result.problems).toEqual([]);
    expect(result.count).toBe(2);

    const md = fs.readFileSync(path.join(root, MD_PATH), 'utf8');
    const txt = fs.readFileSync(path.join(root, TXT_PATH), 'utf8');
    for (const text of [md, txt]) {
      expect(text).toContain('alpha');
      expect(text).toContain('beta');
      expect(text).not.toContain('vite');
      expect(text).not.toContain('topdev');
      expect(text).not.toContain('| old |');
      expect(text).toContain('(2 packages on 2026-12-31)');
    }
    expect(md).toContain('- unchanged prose');
    expect(txt).toContain('- unchanged prose');
    expect(noticesProblems(root)).toEqual([]);
  });

  it('fails a missing package, a wrong version, a wrong licence and a file disagreement', () => {
    const root = cleanRoot();
    const mdPath = path.join(root, MD_PATH);
    const txtPath = path.join(root, TXT_PATH);

    fs.writeFileSync(mdPath, fs.readFileSync(mdPath, 'utf8').replace('| alpha | 1.0.0 | MIT |\n', ''), 'utf8');
    let problems = noticesProblems(root).join('\n');
    expect(problems).toContain('missing package "alpha"');
    expect(problems).toContain('disagree: "alpha" is missing from ' + MD_PATH);

    const rebuilt = fixture();
    writeNotices(rebuilt, '2026-12-31');
    const rebuiltTxt = path.join(rebuilt, TXT_PATH);
    fs.writeFileSync(
      rebuiltTxt,
      fs.readFileSync(rebuiltTxt, 'utf8').replace('beta\t2.0.0\tApache-2.0', 'beta\t1.9.0\tGPL-3.0'),
      'utf8'
    );
    problems = noticesProblems(rebuilt).join('\n');
    expect(problems).toContain('"beta" version is 1.9.0, but package-lock.json has 2.0.0');
    expect(problems).toContain('"beta" licence is GPL-3.0, but package-lock.json has Apache-2.0');
    expect(problems).toContain('disagree on "beta"');
  });

  it('fails an extra package row, a dev-only row and a duplicate row', () => {
    const root = cleanRoot();
    const mdPath = path.join(root, MD_PATH);
    const md = fs.readFileSync(mdPath, 'utf8');
    fs.writeFileSync(
      mdPath,
      md.replace(
        '| beta | 2.0.0 | Apache-2.0 |',
        '| beta | 2.0.0 | Apache-2.0 |\n| ghost | 1.0.0 | MIT |\n| vite | 8.4.6 | MIT |'
      ),
      'utf8'
    );
    const problems = noticesProblems(root).join('\n');
    expect(problems).toContain('package "ghost" is not in the production dependency tree');
    expect(problems).toContain('package "vite" is not in the production dependency tree');
    expect(problems).toContain('disagree: "ghost" is missing from ' + TXT_PATH);

    const duplicateRoot = cleanRoot();
    const duplicatePath = path.join(duplicateRoot, MD_PATH);
    const duplicate = fs.readFileSync(duplicatePath, 'utf8');
    fs.writeFileSync(duplicatePath, duplicate.replace('| beta | 2.0.0 | Apache-2.0 |', '| alpha | 1.0.0 | MIT |\n| beta | 2.0.0 | Apache-2.0 |'), 'utf8');
    expect(noticesProblems(duplicateRoot).join('\n')).toContain('duplicate table row for "alpha"');
  });

  it('fails a count mismatch, a bad date, a missing stamp and a stamp disagreement', () => {
    const countRoot = cleanRoot();
    const countMd = path.join(countRoot, MD_PATH);
    fs.writeFileSync(
      countMd,
      fs.readFileSync(countMd, 'utf8').replace('(2 packages on 2026-12-31)', '(3 packages on 2026-12-31)'),
      'utf8'
    );
    expect(noticesProblems(countRoot).join('\n')).toContain('stamp says 3 package(s) but the table has 2 row(s)');

    const dateRoot = cleanRoot();
    const dateTxt = path.join(dateRoot, TXT_PATH);
    fs.writeFileSync(
      dateTxt,
      fs.readFileSync(dateTxt, 'utf8').replace('(2 packages on 2026-12-31)', '(2 packages on 2026-02-30)'),
      'utf8'
    );
    const dateProblems = noticesProblems(dateRoot).join('\n');
    expect(dateProblems).toContain('stamp date "2026-02-30" is not a real calendar date');
    expect(dateProblems).toContain('disagree on the stamp');

    const missingRoot = cleanRoot();
    const missingMd = path.join(missingRoot, MD_PATH);
    fs.writeFileSync(
      missingMd,
      fs.readFileSync(missingMd, 'utf8').replace(' (2 packages on 2026-12-31)', ''),
      'utf8'
    );
    expect(noticesProblems(missingRoot).join('\n')).toContain('no "(<count> packages on <date>)" stamp');
  });

  it('fails when the lockfile or a notices file has no readable table', () => {
    const root = fixture();
    fs.rmSync(path.join(root, 'package-lock.json'));
    expect(noticesProblems(root).join('\n')).toContain('package-lock.json is missing');

    const badRoot = fixture();
    fs.writeFileSync(path.join(badRoot, MD_PATH), '# No table here\n', 'utf8');
    expect(noticesProblems(badRoot).join('\n')).toContain('no "| Package | Version | Licence |" table header');
  });

  it('CLI exits 1 on a broken table in a scratch tree and 0 on the clean table', () => {
    const root = cleanRoot();
    const script = path.join(REPO, 'scripts', 'verify-notices.ts');
    const ok = spawnSync(TSX, [script], { cwd: root, encoding: 'utf8' });
    expect(ok.status).toBe(0);
    expect(ok.stdout).toContain('[verify:notices] PASS');
    expect(ok.stdout).toContain('2 production package(s)');

    const mdPath = path.join(root, MD_PATH);
    fs.writeFileSync(mdPath, fs.readFileSync(mdPath, 'utf8').replace('| alpha | 1.0.0 | MIT |\n', ''), 'utf8');
    const broken = spawnSync(TSX, [script], { cwd: root, encoding: 'utf8' });
    expect(broken.status).toBe(1);
    expect(broken.stderr).toContain('[verify:notices] FAIL');
    expect(broken.stderr).toContain('missing package "alpha"');

    const rewritten = spawnSync(TSX, [script, '--write'], { cwd: root, encoding: 'utf8' });
    expect(rewritten.status).toBe(0);
    expect(rewritten.stdout).toContain('[verify:notices] WROTE');
    expect(spawnSync(TSX, [script], { cwd: root, encoding: 'utf8' }).status).toBe(0);
  });
});
