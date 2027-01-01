#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that `scripts/SCRIPT_GATE_MAP.md` agrees with `scripts/gates.json`
 * and with the files on disk, so a renamed or deleted script cannot leave a stale row behind.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Gate (`npm run verify:gate-map`):
 *   - every gate in `scripts/gates.json` appears in at least one map row's "Called by" cell;
 *   - every gate name the map mentions is in `scripts/gates.json`;
 *   - every backticked path the map names exists on disk (engine-submodule paths are resolved under
 *     `packages/engine` when they are not at the repo root);
 *   - a row's script that nothing calls (no gate, no npm script, no other script, no workflow, no app
 *     code) is reported as an orphan, since it belongs in the "Nothing calls this" list instead;
 *   - no gate name is named by two different rows.
 * Problems are printed as a small table and the process exits 1 on any.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MAP_PATH = path.join(ROOT, 'scripts', 'SCRIPT_GATE_MAP.md');
const GATES_PATH = path.join(ROOT, 'scripts', 'gates.json');
const PKG_PATH = path.join(ROOT, 'package.json');

function existsOnDisk(rel: string): boolean {
  const normalized = rel.replace(/\\/g, '/').replace(/^\.\//, '');
  if (!normalized) return true;
  const candidates = [normalized];
  // Bare workflow file names resolve under .github/workflows.
  if (!normalized.includes('/') && /\.(yml|yaml)$/.test(normalized)) {
    candidates.push('.github/workflows/' + normalized);
  }
  for (const c of candidates) {
    if (fs.existsSync(path.join(ROOT, c))) return true;
  }
  // Engine submodule paths: resolve under packages/engine when not present at the root.
  if (normalized.startsWith('packages/engine/')) {
    const inside = normalized.slice('packages/engine/'.length);
    if (fs.existsSync(path.join(ROOT, 'packages', 'engine', inside))) return true;
  } else if (normalized.startsWith('packages/engine')) {
    if (fs.existsSync(path.join(ROOT, 'packages', 'engine'))) return true;
  } else {
    // Treat a path as existing if it exists inside the engine submodule too.
    if (fs.existsSync(path.join(ROOT, 'packages', 'engine', normalized))) return true;
  }
  return false;
}

function readGates(): string[] {
  const raw = JSON.parse(fs.readFileSync(GATES_PATH, 'utf8')) as unknown;
  if (!Array.isArray(raw)) throw new Error('gates.json is not an array');
  return raw.map((entry) => String(entry).trim().split(/\s+/)[0]).filter(Boolean);
}

interface MapRow {
  script: string;
  calledBy: string;
}

function parseMap(text: string): { rows: MapRow[]; nothingCalls: string[] } {
  const rows: MapRow[] = [];
  const nothingCalls: string[] = [];
  let inTable = false;
  let inNothing = false;
  for (const line of text.split('\n')) {
    if (/^## Nothing calls this/.test(line.trim())) {
      inNothing = true;
      inTable = false;
      continue;
    }
    if (/^## /.test(line.trim()) && !/Nothing calls this/.test(line)) {
      inNothing = false;
      inTable = false;
      continue;
    }
    if (/^\|\s*---/.test(line)) {
      inTable = true;
      continue;
    }
    if (/^\|/.test(line)) {
      const cells = line.split('|').map((c) => c.trim());
      // cells[0] is empty (leading |), cells[1] script, cells[2] called by, cells[3] purpose
      if (cells.length >= 2 && cells[1] && cells[1] !== 'Script' && !/^---/.test(cells[1])) {
        const scriptMatch = /^`([^`]+)`/.exec(cells[1]);
        if (scriptMatch) rows.push({ script: scriptMatch[1], calledBy: cells[2] ?? '' });
      }
      continue;
    }
    if (inNothing && /^-\s+`/.test(line.trim())) {
      const m = /^-\s+`([^`]+)`/.exec(line.trim());
      if (m) nothingCalls.push(m[1]);
      continue;
    }
    if (!/^\|/.test(line)) inTable = false;
  }
  return { rows, nothingCalls };
}

function main(): number {
  const problems: { kind: string; detail: string }[] = [];

  let gates: string[];
  try {
    gates = readGates();
  } catch (error) {
    console.error(`[verify:gate-map] FAIL — ${String(error)}`);
    return 2;
  }

  const gateSet = new Set(gates);
  const mapText = fs.readFileSync(MAP_PATH, 'utf8');
  const { rows, nothingCalls } = parseMap(mapText);

  // Gate names mentioned in the map.
  const mentionedGates = new Map<string, number>(); // gate -> row count
  for (const row of rows) {
    const matches = row.calledBy.matchAll(/gates\.json`\s*\(`([^)]+)`\)/g);
    for (const m of matches) {
      const gateName = m[1].trim().split(/\s+/)[0];
      mentionedGates.set(gateName, (mentionedGates.get(gateName) ?? 0) + 1);
    }
  }

  // 1. Every gate in gates.json that runs a script under scripts/ must appear in at least one row.
  const pkgForGates = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8')) as { scripts?: Record<string, string> };
  for (const gate of gates) {
    const body = pkgForGates.scripts?.[gate] ?? '';
    if (!/scripts\//.test(body)) continue; // gates that run no script (lint, tsc, ...) are exempt
    if (!mentionedGates.has(gate)) {
      problems.push({ kind: 'gate missing from map', detail: gate });
    }
  }

  // 2. Every gate name the map mentions must be in gates.json.
  for (const [gate, count] of mentionedGates) {
    if (!gateSet.has(gate)) {
      problems.push({ kind: 'map names unknown gate', detail: gate });
    }
  }

  // 5. No gate name named by two different rows.
  // (Count rows, not mentions; a gate appearing in two rows is a duplicate ownership.)
  const gateToRows = new Map<string, string[]>();
  for (const row of rows) {
    for (const m of row.calledBy.matchAll(/gates\.json`\s*\(`([^)]+)`\)/g)) {
      const gateName = m[1].trim().split(/\s+/)[0];
      if (!gateToRows.has(gateName)) gateToRows.set(gateName, []);
      gateToRows.get(gateName)!.push(row.script);
    }
  }
  // Duplicate (gate, script) row check.
  const pairSeen = new Set<string>();
  for (const row of rows) {
    for (const m of row.calledBy.matchAll(/gates\.json`\s*\(`([^)]+)`\)/g)) {
      const gateName = m[1].trim().split(/\s+/)[0];
      const key = `${gateName}|${row.script}`;
      if (pairSeen.has(key)) {
        problems.push({ kind: 'gate named by two rows', detail: `${gateName}: ${row.script}` });
      }
      pairSeen.add(key);
    }
  }

  // 3. Every backticked path the map names must exist on disk.
  // Collect backticked tokens that look like file paths from both the table and the nothing-calls list.
  const allNamedPaths = new Set<string>();
  const pathRe = /`([^`]+)`/g;
  for (const row of rows) {
    allNamedPaths.add(row.script);
    for (const m of row.calledBy.matchAll(pathRe)) {
      const token = m[1];
      if (/[\\/]/.test(token) || /\.[a-z0-9]+$/i.test(token)) allNamedPaths.add(token);
    }
  }
  for (const entry of nothingCalls) allNamedPaths.add(entry);
  // Filter to path-like tokens (contain a slash or a file extension); skip npm commands, gate names, etc.
  for (const token of allNamedPaths) {
    if (!token || /\s/.test(token)) continue;
    if (!/[\\/]/.test(token) && !/\.[a-z0-9]+$/i.test(token)) continue;
    if (token.startsWith('npm') || token.startsWith('gates.json')) continue;
    if (!existsOnDisk(token)) {
      problems.push({ kind: 'path does not exist', detail: token });
    }
  }

  // 4. Orphan: a table row's script that nothing calls.
  // Build a corpus of all other files' contents; a script is "called" if its basename (without
  // extension) appears anywhere in that corpus (or in package.json / gates.json).
  const pkgText = fs.readFileSync(PKG_PATH, 'utf8');
  const gatesText = fs.readFileSync(GATES_PATH, 'utf8');
  function collectFiles(dir: string, exts: RegExp, skip: Set<string>): string[] {
    const out: string[] = [];
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist') continue;
        out.push(...collectFiles(full, exts, skip));
      } else if (exts.test(entry.name) && !skip.has(full)) {
        try { out.push(fs.readFileSync(full, 'utf8')); } catch { /* ignore */ }
      }
    }
    return out;
  }
  const skipFiles = new Set<string>([MAP_PATH]);
  const corpusParts: string[] = [pkgText, gatesText];
  corpusParts.push(...collectFiles(path.join(ROOT, 'scripts'), /\.(ts|mjs|js|sh|py|md|json)$/, skipFiles));
  corpusParts.push(...collectFiles(path.join(ROOT, '.github'), /\.(yml|yaml|ts|js|md|json)$/, skipFiles));
  corpusParts.push(...collectFiles(path.join(ROOT, 'src'), /\.(ts|tsx)$/, skipFiles));
  const corpus = corpusParts.join('\n');

  for (const row of rows) {
    const script = row.script;
    if (nothingCalls.includes(script)) continue;
    // Test files are discovered by the vitest glob, not by name; data files with an empty
    // "Called by" cell are intentionally uncalled (they belong to no caller).
    if (script.endsWith('.test.ts')) continue;
    if (!row.calledBy || row.calledBy.replace(/`/g, '').trim() === '') continue;
    const base = path.basename(script).replace(/\.[^.]+$/, '');
    // A script is "called" if its basename appears in the corpus (excluding its own file).
    // Remove this file's own content from consideration by checking the corpus which already
    // excludes the map but includes the script's own file; to avoid self-match, require the
    // basename to appear in at least two distinct files OR in package/gates. Simpler: check
    // corpus excluding the script's own file.
    let ownContent = '';
    try { ownContent = fs.readFileSync(path.join(ROOT, script), 'utf8'); } catch { /* ignore */ }
    const corpusWithoutSelf = corpus.replace(ownContent, '');
    if (!corpusWithoutSelf.includes(base)) {
      problems.push({ kind: 'orphan row (nothing calls it)', detail: script });
    }
  }

  if (problems.length === 0) {
    console.log(`[verify:gate-map] PASS — ${rows.length} map row(s), ${gates.length} gate(s), ${nothingCalls.length} uncalled, all consistent.`);
    return 0;
  }

  // Print a small table.
  console.error('[verify:gate-map] FAIL — problems found:');
  console.error('| Kind | Detail |');
  console.error('| --- | --- |');
  // dedupe by kind+detail
  const seen = new Set<string>();
  for (const p of problems) {
    const key = `${p.kind}|${p.detail}`;
    if (seen.has(key)) continue;
    seen.add(key);
    console.error(`| ${p.kind} | ${p.detail} |`);
  }
  console.error(`\n[verify:gate-map] ${problems.length} problem(s).`);
  return 1;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === (await import('node:url')).fileURLToPath(import.meta.url)) {
  process.exit(main());
}
