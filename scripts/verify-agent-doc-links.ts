/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The agent rule pages link to each other, and the same text is copied into the
 * generated primer that runs the platform (GEMINI.md at the repo root, .roo/rules/project.md two
 * folders down). A page under docs/agent resolves `./PLAN_LIFECYCLE.md` from its own folder, while
 * the primer carrying that sentence is read from a different depth — so a path that opens on one is
 * a dead link on the other. On 2026-12-08 four such links were broken and nothing caught them, because
 * every gate reads text and no gate resolves a path. This one resolves every Markdown link in
 * docs/agent and in each generated primer against the folder of the file it appears in, and fails when
 * the target is not there. Run it with `npm run verify:agent-doc-links`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Agent-doc link gate (`scripts/verify-agent-doc-links.ts`). Two failure classes, both silent in a
 * text-only check:
 *   1. a relative link whose target does not exist from that file's own folder — the page 404s for a
 *      reader browsing GitHub, the only way the owner reads these docs on a phone;
 *   2. a site-root path (`/docs/agent/x.md`), which GitHub resolves against github.com rather than
 *      the repository, so it can never open.
 * Fenced blocks and inline code spans are skipped: `@[label](path)` is written as an example, not as a
 * link, and treating it as one would fail the page that documents the syntax. External URLs, bare
 * fragments and `mailto:` are not repository paths and are not resolved.
 */
import fs from 'node:fs';
import path from 'node:path';
import { AGENT_PRIMERS } from './regen-agent-config';

const ROOT = process.cwd();
const DOCS_DIR = 'docs/agent';

interface BrokenLink {
  file: string;
  line: number;
  target: string;
  reason: string;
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
 * Why a destination does not open from `file`'s folder, or `null` when it does (or is not a repository
 * path at all). A directory counts as existing: these docs link folders as often as files.
 */
function brokenReason(file: string, target: string): string | null {
  if (target === '' || target.startsWith('#')) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) return null;
  if (target.startsWith('/')) {
    return 'site-root path — GitHub reads it from github.com, so link relative to this file';
  }
  let plain = target.split('#')[0].split('?')[0];
  try {
    plain = decodeURIComponent(plain);
  } catch {
    // A malformed escape is not a resolvable path either; the existence check below reports it.
  }
  if (plain === '') return null;
  const resolved = path.resolve(ROOT, path.dirname(file), plain);
  const relative = path.relative(ROOT, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return `leaves the repository (${relative})`;
  }
  if (!fs.existsSync(resolved)) return `no such file (${relative})`;
  return null;
}

const files = [...markdownUnder(DOCS_DIR), ...AGENT_PRIMERS.map((spec) => spec.path)];
const broken: BrokenLink[] = [];
let linkCount = 0;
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
  `[verify:agent-doc-links] PASS — ${linkCount} Markdown link(s) across ${fileCount} file(s) (${DOCS_DIR} plus ${AGENT_PRIMERS.length} generated primer(s)) resolve from the folder each is written in.`
);
