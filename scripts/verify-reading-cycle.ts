#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `docs/agent/rules/READING_CYCLE.md` names every page the reading cycle reads.
 * A page that moves or is renamed leaves the cycle pointing at a file nobody can open, and no other
 * check reads this one page's path list. This gate opens every A3-5 path the cycle names and fails
 * when one does not exist. Run it with `npm run verify:reading-cycle`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reading-cycle path gate (`scripts/verify-reading-cycle.ts`).
 *
 * It reads `docs/agent/rules/READING_CYCLE.md` and checks every backticked path that belongs to this
 * repository: a token that looks like a path (`docs/...`, `scripts/...`, `src/...`, `prompts/...`,
 * `public/...`, `agent/...`, `ideas/...`) and is not a wildcard or placeholder. A path written after
 * `` `AskKim/buffy` `` is an external path and is skipped here, because the buffy repository is not in
 * this checkout; a path written after `` `AskKim/A3-5` `` or with no repository name is checked on
 * disk. `--file <path>` reads another copy instead of the real page, so a deliberate broken path can
 * be shown failing proof without touching the tracked page. Exit 0 only when every checked path
 * exists.
 */
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_FILE = 'docs/agent/rules/READING_CYCLE.md';
const REPO_PREFIXES = ['docs/', 'scripts/', 'src/', 'prompts/', 'public/', 'agent/', 'ideas/'];
const PATH_TOKEN = /`([^`]+)`/g;

/** A backticked token that looks like a repository path, not a command, name or placeholder. */
export function looksLikePath(token: string): boolean {
  if (token.includes('*') || token.includes('<') || token.includes(' ')) return false;
  return REPO_PREFIXES.some((prefix) => token.startsWith(prefix));
}

export interface PathFinding {
  line: number;
  token: string;
  reason: string;
}

/** Every A3-5 path the cycle names that does not exist, plus how many paths were checked. */
export function checkReadingCycle(
  root: string,
  file: string
): { checked: number; external: number; missing: PathFinding[] } {
  const absolute = path.resolve(root, file);
  const lines = fs.readFileSync(absolute, 'utf8').split(/\r?\n/);
  const missing: PathFinding[] = [];
  let checked = 0;
  let external = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index];
    const tokens = [...raw.matchAll(PATH_TOKEN)].map((match) => match[1]);
    let owner = '';
    for (const token of tokens) {
      if (token === 'AskKim/buffy' || token === 'AskKim/A3-5') {
        owner = token;
        continue;
      }
      if (!looksLikePath(token)) continue;
      if (owner === 'AskKim/buffy') {
        external += 1;
        owner = '';
        continue;
      }
      owner = '';
      checked += 1;
      if (!fs.existsSync(path.join(root, token))) {
        missing.push({
          line: index + 1,
          token,
          reason: `${token} does not exist on disk`,
        });
      }
    }
  }
  return { checked, external, missing };
}

function targetFile(): string {
  const index = process.argv.indexOf('--file');
  const named = index === -1 ? '' : (process.argv[index + 1] ?? '');
  return named === '' ? DEFAULT_FILE : named;
}

function main(): void {
  const file = targetFile();
  const relative = path.relative(process.cwd(), path.resolve(process.cwd(), file)) || file;
  if (!fs.existsSync(path.resolve(process.cwd(), file))) {
    console.error(`[verify:reading-cycle] FAIL — ${relative} is missing; the reading cycle has no rule page.`);
    process.exit(1);
  }
  const result = checkReadingCycle(process.cwd(), file);
  if (result.missing.length > 0) {
    console.error(
      `[verify:reading-cycle] FAIL — ${result.missing.length} path(s) named by ${relative} do not exist:`
    );
    for (const finding of result.missing) {
      console.error(`  - line ${finding.line}: ${finding.reason}`);
    }
    process.exit(1);
  }
  console.log(
    `[verify:reading-cycle] PASS — ${result.checked} A3-5 path(s) named by ${relative} exist; ` +
      `${result.external} AskKim/buffy path(s) skipped (external repo).`
  );
}

main();
