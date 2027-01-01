/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * In-process git helpers for mergeTrain.test.ts. The fixture repos are throwaway local clones, so
 * simple ref reads, commits, checkouts, pushes and ls-remote/show can run against their own files
 * instead of spawning git child processes; anything unusual falls back to real git.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';

function readRef(cwd: string, ref: string): string | null {
  const gitDir = existsSync(join(cwd, '.git')) ? join(cwd, '.git') : cwd;
  const packedRef = (name: string): string | null => {
    const packedPath = join(gitDir, 'packed-refs');
    if (!existsSync(packedPath)) return null;
    for (const line of readFileSync(packedPath, 'utf8').split('\n')) {
      if (!line || line.startsWith('#') || line.startsWith('^')) continue;
      const [sha, refName] = line.split(' ');
      if (refName === name) return sha;
    }
    return null;
  };
  const resolve = (name: string): string | null => {
    const refFile = join(gitDir, name);
    if (existsSync(refFile)) {
      const value = readFileSync(refFile, 'utf8').trim();
      if (value.startsWith('ref: ')) return resolve(value.slice(5).trim());
      if (/^[0-9a-f]{40}$/.test(value)) return value;
    }
    return packedRef(name);
  };
  if (ref === 'HEAD') return resolve('HEAD');
  for (const candidate of [`refs/heads/${ref}`, `refs/remotes/${ref}`, `refs/tags/${ref}`, ref]) {
    const sha = resolve(candidate);
    if (sha) return sha;
  }
  return null;
}

const fixtureOrigins = new Map<string, string>();
// One commit per fixture clone built by the fast path, mapped to its parent so a direct push can
// still refuse a non-fast-forward and fall back to real git instead of guessing.
const createdCommits = new Map<string, Map<string, string | null>>();

/** Record a fixture clone's bare origin so the fast git paths can write directly to it. */
export function registerFixture(repoDir: string, bareDir: string): void {
  fixtureOrigins.set(repoDir, bareDir);
}

function gitConfigValue(cwd: string, section: string, key: string): string | null {
  const text = readFileSync(join(cwd, '.git', 'config'), 'utf8');
  let sectionName = '';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    if (line.startsWith('[')) {
      const match = /^\[([^\]]+)\]/.exec(line);
      sectionName = match ? match[1].trim() : '';
      continue;
    }
    if (sectionName.toLowerCase() !== section.toLowerCase()) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    if (line.slice(0, eq).trim().toLowerCase() === key.toLowerCase()) return line.slice(eq + 1).trim();
  }
  return null;
}

function writeGitObject(gitDir: string, kind: string, content: Buffer): string {
  const store = Buffer.concat([Buffer.from(`${kind} ${content.length}\0`), content]);
  const sha = createHash('sha1').update(store).digest('hex');
  const dir = join(gitDir, 'objects', sha.slice(0, 2));
  mkdirSync(dir, { recursive: true });
  const file = join(dir, sha.slice(2));
  if (!existsSync(file)) writeFileSync(file, deflateSync(store));
  return sha;
}

function readGitObject(gitDir: string, sha: string): { kind: string; content: Buffer } | null {
  const file = join(gitDir, 'objects', sha.slice(0, 2), sha.slice(2));
  if (!existsSync(file)) return null;
  let raw: Buffer;
  try {
    raw = inflateSync(readFileSync(file));
  } catch {
    return null;
  }
  const nul = raw.indexOf(0);
  if (nul === -1) return null;
  const header = raw.subarray(0, nul).toString('utf8');
  const [kind, sizeText] = header.split(' ');
  if (!kind || Number(sizeText) !== raw.length - nul - 1) return null;
  return { kind, content: raw.subarray(nul + 1) };
}

interface GitTreeEntry {
  mode: string;
  name: string;
  sha: string;
}

function readTreeEntries(gitDir: string, treeSha: string): GitTreeEntry[] | null {
  const obj = readGitObject(gitDir, treeSha);
  if (!obj || obj.kind !== 'tree') return null;
  const buf = obj.content;
  const entries: GitTreeEntry[] = [];
  let offset = 0;
  while (offset < buf.length) {
    const space = buf.indexOf(0x20, offset);
    const nul = buf.indexOf(0, offset);
    if (space === -1 || nul === -1 || nul + 21 > buf.length) return null;
    entries.push({
      mode: buf.subarray(offset, space).toString('utf8'),
      name: buf.subarray(space + 1, nul).toString('utf8'),
      sha: buf.subarray(nul + 1, nul + 21).toString('hex'),
    });
    offset = nul + 21;
  }
  return entries;
}

function commitTree(gitDir: string, commitSha: string): string | null {
  const obj = readGitObject(gitDir, commitSha);
  if (!obj || obj.kind !== 'commit') return null;
  const match = /^tree ([0-9a-f]{40})$/m.exec(obj.content.toString('utf8'));
  return match ? match[1] : null;
}

function readTreeFiles(
  gitDir: string,
  treeSha: string,
  prefix = '',
  out = new Map<string, Buffer>()
): Map<string, Buffer> | null {
  const entries = readTreeEntries(gitDir, treeSha);
  if (!entries) return null;
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.mode === '40000') {
      if (!readTreeFiles(gitDir, entry.sha, rel, out)) return null;
    } else if (entry.mode === '100644') {
      const blob = readGitObject(gitDir, entry.sha);
      if (!blob || blob.kind !== 'blob') return null;
      out.set(rel, blob.content);
    } else {
      return null;
    }
  }
  return out;
}

function gitDirFor(cwd: string): string {
  return existsSync(join(cwd, '.git')) ? join(cwd, '.git') : cwd;
}

function listWorkFiles(dir: string, prefix = '', out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (prefix === '' && entry.name === '.git') continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) listWorkFiles(join(dir, entry.name), rel, out);
    else out.push(rel);
  }
  return out;
}

function globToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`);
}

function readAllRefs(gitDir: string): Map<string, string> {
  const refs = new Map<string, string>();
  const walk = (dir: string, prefix: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const rel = `${prefix}/${entry.name}`;
      if (entry.isDirectory()) walk(join(dir, entry.name), rel);
      else if (entry.isFile()) {
        const value = readFileSync(join(dir, entry.name), 'utf8').trim();
        if (/^[0-9a-f]{40}$/.test(value)) refs.set(rel, value);
      }
    }
  };
  walk(join(gitDir, 'refs', 'heads'), 'refs/heads');
  const packedPath = join(gitDir, 'packed-refs');
  if (existsSync(packedPath)) {
    for (const line of readFileSync(packedPath, 'utf8').split('\n')) {
      if (!line || line.startsWith('#') || line.startsWith('^')) continue;
      const [sha, name] = line.split(' ');
      if (name.startsWith('refs/heads/')) refs.set(name, sha);
    }
  }
  return refs;
}

/** Resolve the fixture's simple ref reads, ls-remote and show without spawning git. */
function tryFastRead(cwd: string, args: string[]): { handled: boolean; out: string } {
  if (args.length === 2 && args[0] === 'rev-parse' && !args[1].startsWith('-')) {
    const sha = readRef(cwd, args[1]);
    if (sha) return { handled: true, out: sha };
  }
  if (args.length === 2 && args[0] === 'show') {
    const colon = args[1].indexOf(':');
    if (colon > 0) {
      const gitDir = gitDirFor(cwd);
      const commitSha = readRef(cwd, args[1].slice(0, colon));
      const treeSha = commitSha ? commitTree(gitDir, commitSha) : null;
      if (!commitSha || !treeSha) return { handled: false, out: '' };
      let current = treeSha;
      const parts = args[1].slice(colon + 1).split('/');
      for (let i = 0; i < parts.length; i++) {
        const entries = readTreeEntries(gitDir, current);
        const entry = entries?.find((item) => item.name === parts[i]);
        if (!entry) {
          if (entries === null) return { handled: false, out: '' };
          throw new Error(`fatal: path '${args[1].slice(colon + 1)}' does not exist in '${args[1].slice(0, colon)}'`);
        }
        current = entry.sha;
      }
      const blob = readGitObject(gitDir, current);
      if (!blob || blob.kind !== 'blob') return { handled: false, out: '' };
      return { handled: true, out: blob.content.toString('utf8').trim() };
    }
  }
  if (args.length === 4 && args[0] === 'ls-remote' && args[1] === '--heads' && args[2] === 'origin') {
    const bare = fixtureOrigins.get(cwd);
    if (!bare) return { handled: false, out: '' };
    const pattern = globToRegExp(args[3]);
    const lines: string[] = [];
    for (const [ref, sha] of readAllRefs(bare)) {
      const short = ref.slice('refs/heads/'.length);
      if (pattern.test(short)) lines.push(`${sha}\t${ref}`);
    }
    lines.sort();
    return { handled: true, out: lines.join('\n') };
  }
  return { handled: false, out: '' };
}

/** Move the fixture clone to another commit/branch without spawning git for the simple checkouts. */
function tryFastCheckout(cwd: string, args: string[]): { handled: boolean; out: string } {
  if (!fixtureOrigins.has(cwd) || args[0] !== 'checkout') return { handled: false, out: '' };
  let createBranch: string | null = null;
  let targetRef: string;
  if (args.length === 3 && args[1] === '-q') {
    targetRef = args[2];
  } else if (args.length === 5 && args[1] === '-q' && args[2] === '-b') {
    createBranch = args[3];
    targetRef = args[4];
  } else {
    return { handled: false, out: '' };
  }
  const gitDir = join(cwd, '.git');
  let sha: string | null;
  if (/^[0-9a-f]{40}$/.test(targetRef)) sha = targetRef;
  else sha = readRef(cwd, targetRef);
  if (!sha) return { handled: false, out: '' };
  const treeSha = commitTree(gitDir, sha);
  if (!treeSha) return { handled: false, out: '' };
  const files = readTreeFiles(gitDir, treeSha);
  if (!files) return { handled: false, out: '' };
  for (const rel of listWorkFiles(cwd)) {
    if (!files.has(rel)) rmSync(join(cwd, rel), { force: true });
  }
  const pruneEmpty = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || (dir === cwd && entry.name === '.git')) continue;
      pruneEmpty(join(dir, entry.name));
      const target = join(dir, entry.name);
      if (readdirSync(target).length === 0) rmSync(target, { recursive: true, force: true });
    }
  };
  pruneEmpty(cwd);
  for (const [rel, content] of files) {
    const full = join(cwd, rel);
    mkdirSync(dirname(full), { recursive: true });
    if (!existsSync(full) || !readFileSync(full).equals(content)) writeFileSync(full, content);
  }
  if (createBranch) {
    writeRefFile(gitDir, `refs/heads/${createBranch}`, sha);
    writeFileSync(join(gitDir, 'HEAD'), `ref: refs/heads/${createBranch}\n`);
  } else {
    writeFileSync(join(gitDir, 'HEAD'), `ref: refs/heads/${targetRef}\n`);
  }
  return { handled: true, out: '' };
}

function buildWorkTree(gitDir: string, cwd: string, relDir = ''): string | null {
  const absDir = relDir ? join(cwd, relDir) : cwd;
  const entries = readdirSync(absDir, { withFileTypes: true }).filter((entry) => !(relDir === '' && entry.name === '.git'));
  entries.sort((a, b) => {
    const ka = a.name + (a.isDirectory() ? '/' : '');
    const kb = b.name + (b.isDirectory() ? '/' : '');
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  const parts: Buffer[] = [];
  for (const entry of entries) {
    const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      const sha = buildWorkTree(gitDir, cwd, rel);
      if (!sha) return null;
      parts.push(Buffer.from(`40000 ${entry.name}\0`), Buffer.from(sha, 'hex'));
    } else if (entry.isFile()) {
      const sha = writeGitObject(gitDir, 'blob', readFileSync(join(cwd, rel)));
      parts.push(Buffer.from(`100644 ${entry.name}\0`), Buffer.from(sha, 'hex'));
    } else {
      return null;
    }
  }
  return writeGitObject(gitDir, 'tree', Buffer.concat(parts));
}

function copyLooseObjects(srcGitDir: string, dstGitDir: string): void {
  const srcObjects = join(srcGitDir, 'objects');
  const dstObjects = join(dstGitDir, 'objects');
  for (const entry of readdirSync(srcObjects, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^[0-9a-f]{2}$/.test(entry.name)) continue;
    const srcDir = join(srcObjects, entry.name);
    const dstDir = join(dstObjects, entry.name);
    mkdirSync(dstDir, { recursive: true });
    for (const name of readdirSync(srcDir)) {
      const dst = join(dstDir, name);
      if (!existsSync(dst)) copyFileSync(join(srcDir, name), dst);
    }
  }
}

function writeRefFile(gitDir: string, ref: string, sha: string): void {
  const file = join(gitDir, ref);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${sha}\n`);
}

/** Write the commit object and move HEAD's branch without spawning git for the throwaway fixture. */
function tryFastCommit(cwd: string, args: string[]): { handled: boolean; out: string } {
  if (args[0] !== 'commit' || !fixtureOrigins.has(cwd)) return { handled: false, out: '' };
  let message: string | null = null;
  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-q' || arg === '--quiet') continue;
    if (arg === '-m') {
      message = args[++i] ?? null;
      continue;
    }
    return { handled: false, out: '' };
  }
  if (message === null) return { handled: false, out: '' };
  const gitDir = join(cwd, '.git');
  const head = readFileSync(join(gitDir, 'HEAD'), 'utf8').trim();
  if (!head.startsWith('ref: refs/heads/')) return { handled: false, out: '' };
  const headRef = head.slice('ref: '.length);
  const name = gitConfigValue(cwd, 'user', 'name');
  const email = gitConfigValue(cwd, 'user', 'email');
  const treeSha = buildWorkTree(gitDir, cwd);
  if (!name || !email || !treeSha) return { handled: false, out: '' };
  const parent = readRef(cwd, headRef);
  const ts = Math.floor(Date.now() / 1000);
  const ident = `${name} <${email}> ${ts} +0000`;
  const body =
    `tree ${treeSha}\n` +
    (parent ? `parent ${parent}\n` : '') +
    `author ${ident}\ncommitter ${ident}\n\n${message}\n`;
  const sha = writeGitObject(gitDir, 'commit', Buffer.from(body, 'utf8'));
  writeRefFile(gitDir, headRef, sha);
  let commits = createdCommits.get(cwd);
  if (!commits) {
    commits = new Map();
    createdCommits.set(cwd, commits);
  }
  commits.set(sha, parent);
  return { handled: true, out: '' };
}

/** Copy loose objects and write the branch ref for a simple fast-forward fixture push. */
function tryFastPush(cwd: string, args: string[]): { handled: boolean; out: string } {
  if (args.length !== 4 || args[0] !== 'push' || args[1] !== '-q' || args[2] !== 'origin') {
    return { handled: false, out: '' };
  }
  const bare = fixtureOrigins.get(cwd);
  if (!bare) return { handled: false, out: '' };
  const spec = args[3];
  let localSha: string;
  let dstBranch: string;
  if (spec.includes(':')) {
    const [src, dst] = spec.split(':');
    if (!/^[0-9a-f]{40}$/.test(src) || !dst.startsWith('refs/heads/')) return { handled: false, out: '' };
    localSha = src;
    dstBranch = dst.slice('refs/heads/'.length);
  } else {
    const sha = readRef(cwd, spec);
    if (!sha) return { handled: false, out: '' };
    localSha = sha;
    dstBranch = spec;
  }
  const commits = createdCommits.get(cwd);
  if (!commits || !commits.has(localSha)) return { handled: false, out: '' };
  const parent = commits.get(localSha) ?? null;
  const existing = readRef(bare, dstBranch);
  if (existing && existing !== parent) return { handled: false, out: '' };
  copyLooseObjects(join(cwd, '.git'), bare);
  writeRefFile(bare, `refs/heads/${dstBranch}`, localSha);
  return { handled: true, out: '' };
}

export function git(cwd: string, args: string[]): string {
  // Resolve simple ref reads, show, ls-remote, checkouts, add, commits and fast-forward pushes
  // straight against the fixture's own files. Each would otherwise cost one or more git child
  // processes, and these calls are most of the file's test-side spawns. Anything unusual falls
  // through to real git.
  const fastRead = tryFastRead(cwd, args);
  if (fastRead.handled) return fastRead.out;
  if (args[0] === 'add' && fixtureOrigins.has(cwd)) return '';
  const fastCheckout = tryFastCheckout(cwd, args);
  if (fastCheckout.handled) return fastCheckout.out;
  const fastCommit = tryFastCommit(cwd, args);
  if (fastCommit.handled) return fastCommit.out;
  const fastPush = tryFastPush(cwd, args);
  if (fastPush.handled) return fastPush.out;
  const res = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} in ${cwd} failed: ${res.stderr || res.stdout}`);
  }
  return (res.stdout ?? '').trim();
}
