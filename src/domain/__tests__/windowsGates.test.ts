/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * CI-WINDOWS-GATES-2: the Build Windows Installer `verify:gates` run exposed Windows-only
 * failures beyond the npm spawn fix: a CRLF checkout broke exact-byte hashes and line parsers,
 * `@app` resolved to `src/App.tsx` through the case-insensitive filesystem, and gate scripts
 * still spawned `.bin` shims or bare `npm`. These tests pin each root cause without a Windows
 * runner.
 *
 * CI-WINDOWS-GATES-3: run 49977755906 still failed two gates on windows-latest: the extraction
 * rehearsal embedded an absolute temp setup path that Windows short names turned into an
 * unresolvable `/@fs/C:/Users/RUNNER~1/...` module id, and `build:audit` used a POSIX `VAR=1`
 * prefix that cmd.exe tried to run as a command. These tests pin both fixes.
 *
 * CI-WINDOWS-GATES-4: run 49982338767 still failed `verify:extraction` on windows-latest with
 * three suites unable to resolve `@engine/*` under `/@fs/C:/Users/RUNNER~1/...`. The JS
 * `fs.realpathSync` keeps an 8.3 short spelling, while the native OS call expands it to the long
 * path Vite resolves. These tests pin the native canonicalization.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  buildNodeCliCommand,
  buildNpmCommand,
  resolvePackageBin,
} from '../../../scripts/lib/processCommand.ts';
import { parseAskEntries } from '../../../scripts/lib/teamAsk.ts';
import { parseEntries } from '../../../scripts/lib/teamWire.ts';
import { buildAuditCommand, buildAuditEnv } from '../../../scripts/lib/buildAudit.ts';
import { EXTRACTION_TREES } from '../../../scripts/lib/extraction-packages.ts';
import {
  buildRehearsalVitestSource,
  canonicalizeRehearsalRoot,
  createRehearsalTempRoot,
} from '../../../scripts/lib/extractionRehearsal.ts';
import { ENGINE_DIR, FEATURES_DIR, UTILS_DIR } from '../../../scripts/lib/framework-paths.ts';

const ROOT = process.cwd();

describe('CI-WINDOWS-GATES-2 command spawning', () => {
  it('starts npm through npm.cmd with a shell on win32 and bare npm without a shell on POSIX', () => {
    expect(buildNpmCommand(['run', 'build:audit'], 'win32')).toEqual({
      command: 'npm.cmd',
      args: ['run', 'build:audit'],
      shell: true,
    });
    for (const platform of ['linux', 'darwin'] as const) {
      expect(buildNpmCommand(['run', 'build:audit'], platform)).toEqual({
        command: 'npm',
        args: ['run', 'build:audit'],
        shell: false,
      });
    }
  });

  it('runs tsc and vitest through Node and their declared bin scripts, not .bin shims', () => {
    expect(resolvePackageBin(ROOT, 'typescript', 'tsc')).toBe(
      path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')
    );
    expect(resolvePackageBin(ROOT, 'vitest', 'vitest')).toBe(
      path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs')
    );

    const tsc = buildNodeCliCommand(ROOT, 'typescript', 'tsc', [
      '-p',
      'tsconfig.engine.json',
      '--noEmit',
    ]);
    expect(tsc.command).toBe(process.execPath);
    expect(tsc.shell).toBe(false);
    expect(tsc.args).toEqual([
      path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'),
      '-p',
      'tsconfig.engine.json',
      '--noEmit',
    ]);
    expect(fs.existsSync(tsc.args[0])).toBe(true);

    const vitest = buildNodeCliCommand(ROOT, 'vitest', 'vitest', ['run', '--reporter=dot']);
    expect(vitest.args[0]).toBe(path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs'));
    expect(fs.existsSync(vitest.args[0])).toBe(true);
  });

  it('keeps gate scripts off bare npm and .bin shim paths', () => {
    const audit = fs.readFileSync(path.join(ROOT, 'scripts', 'verify-audit-budget.ts'), 'utf8');
    expect(audit).toMatch(/buildNpmCommand\(/);
    expect(audit).not.toMatch(/spawnSync\(\s*['"]npm['"]/);

    expect(audit).toMatch(/delete env\.DEV_PAGES_REPO;/);
    expect(audit).toMatch(/delete env\.PEDIGREE_HIDDEN_AUDIT;/);

    for (const script of ['rehearse-engine-extraction.ts', 'verify-memory-budget.ts']) {
      const source = fs.readFileSync(path.join(ROOT, 'scripts', script), 'utf8');
      expect(source).toMatch(/buildNodeCliCommand\(/);
      expect(source).not.toMatch(/['"]node_modules['"]\s*,\s*['"]\.bin['"]/);
    }
  });
});

describe('CI-WINDOWS-GATES-2 line endings and path aliases', () => {
  it('checks out every text file with LF through .gitattributes', () => {
    const attributes = fs.readFileSync(path.join(ROOT, '.gitattributes'), 'utf8');
    expect(attributes.split(/\r?\n/)).toContain('* text=auto eol=lf');
    expect(attributes).not.toMatch(/eol=crlf/);
  });

  it('maps @app to src/app/index.ts explicitly so Windows cannot resolve src/App.tsx', () => {
    const tsconfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'tsconfig.json'), 'utf8')) as {
      compilerOptions: { paths: Record<string, string[]> };
    };
    expect(tsconfig.compilerOptions.paths['@app']).toEqual(['./src/app/index.ts']);

    for (const configFile of ['vite.config.ts', 'vitest.config.ts']) {
      const source = fs.readFileSync(path.join(ROOT, configFile), 'utf8');
      expect(source).toMatch(/find:\s*\/\^@app\$\//);
      expect(source).toContain("path.resolve(import.meta.dirname, 'src/app/index.ts')");
      expect(source).not.toMatch(/'@app':\s*path\.resolve\(import\.meta\.dirname,\s*'src\/app'\)/);
    }
  });

  it('parses wire and ask entries from CRLF files the same as LF files', () => {
    const wireText = [
      '# The wire — bea',
      '',
      '### 2026-12-17 04:00 CST — bea',
      '',
      '- Did: fixed the Windows gates',
      '- Ref: run 49972546220',
      '- Do not repeat: spawn bare npm on Windows',
      '',
    ].join('\r\n');
    const wireEntries = parseEntries(wireText, 'docs/agent/team/wire/bea.md');
    expect(wireEntries).toHaveLength(1);
    expect(wireEntries[0].clock).toBe('2026-12-17 04:00 CST');
    expect(wireEntries[0].did).toBe('fixed the Windows gates');
    expect(wireEntries[0].ref).toBe('run 49972546220');
    expect(wireEntries[0].noRepeat).toBe('spawn bare npm on Windows');

    const askText = [
      '# The ask line — bo',
      '',
      '### 2026-12-17 04:00 CST — bo',
      '',
      '- Question: Does CRLF parse the same as LF?',
      '',
    ].join('\r\n');
    const askEntries = parseAskEntries(askText, 'docs/agent/team/ask/bo.md');
    expect(askEntries).toHaveLength(1);
    expect(askEntries[0].author).toBe('bo');
    expect(askEntries[0].question).toBe('Does CRLF parse the same as LF?');
  });
});

describe('CI-WINDOWS-GATES-3 audit build environment', () => {
  it('sets PEDIGREE_HIDDEN_AUDIT in Node, not as a POSIX prefix cmd.exe cannot run', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    const script = pkg.scripts['build:audit'];
    expect(script).toBe('tsx scripts/build-audit.ts');
    expect(script).not.toMatch(/^[A-Z_][A-Z0-9_]*=/);
    expect(fs.existsSync(path.join(ROOT, 'scripts', 'build-audit.ts'))).toBe(true);

    const env = buildAuditEnv({ KEEP_ME: 'yes', PEDIGREE_HIDDEN_AUDIT: '0' });
    expect(env.PEDIGREE_HIDDEN_AUDIT).toBe('1');
    expect(env.KEEP_ME).toBe('yes');

    const command = buildAuditCommand(ROOT, ['--mode', 'production']);
    expect(command.command).toBe(process.execPath);
    expect(command.shell).toBe(false);
    expect(command.args).toEqual([
      path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'),
      'build',
      '--mode',
      'production',
    ]);
    expect(fs.existsSync(command.args[0])).toBe(true);
  });
});

describe('CI-WINDOWS-GATES-3 extraction rehearsal paths', () => {
  it('names the jsdom setup file relative to the rehearsal root, never an absolute Windows path', () => {
    const source = buildRehearsalVitestSource({
      trees: EXTRACTION_TREES,
      engineDir: ENGINE_DIR,
      featuresDir: FEATURES_DIR,
      utilsDir: UTILS_DIR,
    });
    expect(source).toContain("setupFiles: ['./vitest.setup.jsdom.ts']");
    expect(source).not.toMatch(/setupFiles:\s*\[\s*path\.resolve\(/);

    const rehearsalScript = fs.readFileSync(
      path.join(ROOT, 'scripts', 'rehearse-engine-extraction.ts'),
      'utf8'
    );
    expect(rehearsalScript).toContain('createRehearsalTempRoot(');
    expect(rehearsalScript).toContain('buildRehearsalVitestSource(');
  });

  it('canonicalizes the rehearsal temp root so Windows short names do not reach Vite', () => {
    const shortPath = 'C:\\Users\\RUNNER~1\\AppData\\Local\\Temp\\rehearsal';
    const longPath = 'C:\\Users\\runneradmin\\AppData\\Local\\Temp\\rehearsal';
    expect(canonicalizeRehearsalRoot(shortPath, () => longPath)).toBe(longPath);

    const root = createRehearsalTempRoot('windows-gates-3-');
    try {
      expect(root).toBe(fs.realpathSync(root));
      expect(path.basename(root)).not.toMatch(/~\d/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('CI-WINDOWS-GATES-4 native extraction rehearsal root', () => {
  it('uses the OS native realpath so a Windows 8.3 short name expands before Vite sees it', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-gates-4-'));
    const longPath = path.join(dir, 'long-name');
    const native = vi.spyOn(fs.realpathSync, 'native').mockReturnValue(longPath);
    try {
      expect(canonicalizeRehearsalRoot(dir)).toBe(longPath);
      expect(native).toHaveBeenCalledWith(dir);
    } finally {
      native.mockRestore();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('returns a rehearsal root spelled the same way as the native long path', () => {
    const root = createRehearsalTempRoot('windows-gates-4-');
    try {
      expect(root).toBe(fs.realpathSync.native(root));
      expect(path.basename(root)).not.toMatch(/~\d/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
