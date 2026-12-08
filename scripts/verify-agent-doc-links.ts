/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The docs link to each other, and the agent pages are copied into generated
 * primers that run the platform (GEMINI.md at the repo root, .roo/rules/project.md two folders
 * down). A page under docs/agent resolves `./PLAN_LIFECYCLE.md` from its own folder, while the primer
 * carrying that sentence is read from a different depth — so a path that opens on one is a dead link
 * on the other. On 2026-12-08 four such links were broken and nothing caught them, because every gate
 * reads text and no gate resolves a path. This one resolves every Markdown link in the docs tree —
 * docs/agent, docs/knowledge, docs/decisions and the top-level docs pages — and in each generated
 * primer, against the folder of the file it appears in, and fails when the target is not there. A
 * `#section` that no heading in the target produces fails too: that link opens the file and lands
 * nowhere. Run it with `npm run verify:agent-doc-links`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Agent-doc link gate (`scripts/verify-agent-doc-links.ts`). Three failure classes, all silent in a
 * text-only check:
 *   1. a relative link whose target does not exist from that file's own folder — the page 404s for a
 *      reader browsing GitHub, the only way the owner reads these docs on a phone;
 *   2. a site-root path (`/docs/agent/x.md`), which GitHub resolves against github.com rather than
 *      the repository, so it can never open;
 *   3. a doc folder the gate reads (`docs/agent`, `docs/knowledge`, `docs/decisions`) that is missing,
 *      which would leave every link inside it silently unchecked;
 *   4. a `#fragment` that no heading in the target file produces — the page opens and lands nowhere,
 *      so a reader looking for the renamed section never finds it. GitHub's own slug rules are
 *      reproduced (lowercase, punctuation dropped, spaces to hyphens, and `-1`, `-2` on repeats),
 *      plus explicit `<a id>` / `<a name>` anchors. Only Markdown targets carry headings; a fragment
 *      on any other file is left alone, and an anchor-only link is resolved against its own file.
 * Fenced blocks and inline code spans are skipped: `@[label](path)` is written as an example, not as a
 * link, and treating it as one would fail the page that documents the syntax. External URLs, bare
 * fragments and `mailto:` are not repository paths and are not resolved.
 */
import fs from 'node:fs';
import path from 'node:path';
import { AGENT_PRIMERS } from './regen-agent-config';

const ROOT = process.cwd();
/** Every folder of hand-written docs the gate reads; the top-level `docs/*.md` pages join them. */
const DOC_ROOTS = ['docs/agent', 'docs/knowledge', 'docs/decisions'] as const;
const TOP_LEVEL_DOCS = 'docs';

interface BrokenLink {
  file: string;
  line: number;
  target: string;
  reason: string;
}

/**
 * Every Markdown file the gate checks: the doc folders recursively, the `docs/*.md` pages beside them
 * (not the folders under `docs/`, which the roots above already cover), then each generated primer.
 */
function docFiles(): string[] {
  const pages = fs
    .readdirSync(path.join(ROOT, TOP_LEVEL_DOCS), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => `${TOP_LEVEL_DOCS}/${entry.name}`)
    .sort((left, right) => left.localeCompare(right));
  return [...DOC_ROOTS.flatMap((root) => markdownUnder(root)), ...pages];
}

/** Every Markdown file under a repo-relative folder, sorted so the failure list reads the same twice. */
function markdownUnder(directory: string): string[] {
  const found: string[] = [];
  const walk = (relative: string): void => {
    const absolute = path.join(ROOT, relative);
    const entries = fs.readdirSync(absolute, { withFileTypes: true });
    for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
      const child = `${relative}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.name.endsWith('.md')) found.push(child);
    }
  };
  walk(directory);
  return found;
}

/** Link destinations in a file, ignoring anything inside a fence or an inline code span. */
function linksIn(text: string): { line: number; target: string }[] {
  const links: { line: number; target: string }[] = [];
  const lines = text.split(/\r?\n/);
  let fenced = false;
  for (let index = 0; index < lines.length; index += 1) {
    if (/^\s*(```|~~~)/.test(lines[index])) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const withoutCode = lines[index].replace(/`[^`]*`/g, '');
    for (const match of withoutCode.matchAll(/\[[^\]]*\]\(([^)\n]*)\)/g)) {
      links.push({ line: index + 1, target: destination(match[1]) });
    }
  }
  return links;
}

/** The path part of a link destination: `<angle brackets>` win, then everything before a title. */
function destination(raw: string): string {
  const angled = /^<([^>]*)>/.exec(raw.trim());
  if (angled !== null) return angled[1].trim();
  return raw.trim().split(/\s+/)[0] ?? '';
}

/**
 * GitHub's heading slug: markup and punctuation dropped, lowercased, spaces turned into hyphens. Two
 * headings with the same text become `slug`, `slug-1`, `slug-2`, so a link to the second one resolves
 * only when the suffix is there.
 */
function slugOf(raw: string): string {
  const text = raw
    .replace(/<[^>]*>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`]/g, '')
    .replace(/\s+#+\s*$/, '')
    .trim()
    .toLowerCase();
  return text.replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
}

const anchorCache = new Map<string, Set<string>>();

/** Every anchor a Markdown file offers, from its headings and from explicit `<a id>`/`<a name>` tags. */
function anchorsOf(absolute: string): Set<string> {
  const cached = anchorCache.get(absolute);
  if (cached !== undefined) return cached;
  const anchors = new Set<string>();
  const seen = new Map<string, number>();
  let fenced = false;
  for (const line of fs.readFileSync(absolute, 'utf8').split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    for (const explicit of line.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) anchors.add(explicit[1]);
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading === null) continue;
    const slug = slugOf(heading[1]);
    if (slug === '') continue;
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    anchors.add(count === 0 ? slug : `${slug}-${count}`);
  }
  anchorCache.set(absolute, anchors);
  return anchors;
}

/** A `%20`-style fragment is the same anchor; a malformed escape is kept as written and fails. */
function decoded(fragment: string): string {
  try {
    return decodeURIComponent(fragment);
  } catch {
    // A malformed %-escape is not an anchor either: keep it as written so the lookup fails loudly.
    return fragment;
  }
}

/**
 * Why a destination does not open from `file`'s folder, or `null` when it does (or is not a repository
 * path at all). A directory counts as existing: these docs link folders as often as files.
 */
function brokenReason(file: string, target: string): string | null {
  if (target === '') return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) return null;
  const hash = target.indexOf('#');
  const fragment = hash >= 0 ? decoded(target.slice(hash + 1)) : '';
  let plain = (hash >= 0 ? target.slice(0, hash) : target).split('?')[0];
  if (plain.startsWith('/')) {
    return 'site-root path — GitHub reads it from github.com, so link relative to this file';
  }
  plain = decoded(plain);
  const resolved =
    plain === '' ? path.resolve(ROOT, file) : path.resolve(ROOT, path.dirname(file), plain);
  const relative = path.relative(ROOT, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return `leaves the repository (${relative})`;
  }
  if (!fs.existsSync(resolved)) return `no such file (${relative})`;
  // Only Markdown carries headings; GitHub's line anchors on source files are not headings.
  if (fragment === '' || !resolved.endsWith('.md') || !fs.statSync(resolved).isFile()) return null;
  if (!anchorsOf(resolved).has(fragment)) {
    return `no heading \`#${fragment}\` in ${relative}`;
  }
  return null;
}

const missingRoots = DOC_ROOTS.filter((root) => !fs.existsSync(path.join(ROOT, root)));
if (missingRoots.length > 0) {
  console.error(
    `[verify:agent-doc-links] FAIL — ${missingRoots.length} doc folder(s) missing, so their links are unchecked: ${missingRoots.join(', ')}`
  );
  process.exit(1);
}

const files = [...docFiles(), ...AGENT_PRIMERS.map((spec) => spec.path)];
const broken: BrokenLink[] = [];
let linkCount = 0;
let fragmentCount = 0;
let fileCount = 0;

for (const file of files) {
  const absolute = path.join(ROOT, file);
  if (!fs.existsSync(absolute)) {
    broken.push({ file, line: 1, target: file, reason: 'the primer this gate reads is missing' });
    continue;
  }
  fileCount += 1;
  for (const link of linksIn(fs.readFileSync(absolute, 'utf8'))) {
    linkCount += 1;
    if (link.target.includes('#')) fragmentCount += 1;
    const reason = brokenReason(file, link.target);
    if (reason !== null) broken.push({ file, line: link.line, target: link.target, reason });
  }
}

if (broken.length > 0) {
  console.error(`[verify:agent-doc-links] FAIL — ${broken.length} link(s) do not resolve:`);
  for (const link of broken) {
    console.error(`  - ${link.file}:${link.line} -> ${link.target} — ${link.reason}`);
  }
  process.exit(1);
}

console.log(
  `[verify:agent-doc-links] PASS — ${linkCount} Markdown link(s) across ${fileCount} file(s) (${DOC_ROOTS.join(', ')} and the top-level ${TOP_LEVEL_DOCS}/*.md pages, plus ${AGENT_PRIMERS.length} generated primer(s)) resolve from the folder each is written in, and ${fragmentCount} \`#fragment\`(s) match a heading in the file they open.`
);
