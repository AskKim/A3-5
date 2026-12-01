/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two places in this app show release instructions: the Admin operator page
 * and the prompt directory the app lists. Both used to say a version tag gets pushed or pinned by
 * hand, which is exactly what the owner asked to stop. The copy is fixed now, and three invariants
 * pin three sentences — but nothing watched the rest of those two surfaces, so the next edit could
 * put the instruction back anywhere. This gate reads every prompt file and both Admin documents and
 * fails when a line tells a reader to push, pin or tag the release. A line that forbids it ("do not
 * push the tag", "never pin it") is the fix itself and passes. Run it with
 * `npm run verify:release-copy`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Release-copy gate (`scripts/verify-release-copy.ts`).
 *
 * Scope is exactly the copy the app renders, not the whole repo: `prompts/**` (built into
 * `dist/prompts-manifest.json` and listed by the Prompts screen) and `src/app/adminDocs/*.md`
 * (imported with `?raw` into the Admin chunk and read in MarkdownLite). Repo-level release docs are
 * covered by their registry invariants instead.
 *
 * Fails on a line that matches an instruction pattern and carries no negation cue. The negation rule
 * is line-scoped on purpose: the warnings this repo keeps are one sentence each ("Do not push the tag
 * yourself: the run creates it"), so a warning and an instruction never share a line, and a mixed line
 * is a false positive the author fixes by splitting it rather than a silent pass.
 *
 * No dependencies and no network: this runs in the same sandbox as `preflight:lint`.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

/** The rendered surfaces. `prompts/` is walked recursively; the Admin folder is flat. */
const SCOPES: readonly string[] = ['prompts', 'src/app/adminDocs'];

interface Instruction {
  pattern: RegExp;
  why: string;
}

/**
 * Ways a page can tell a reader to put the tag there by hand. `publish a release` is deliberately
 * absent: the owner's whole point is that the dispatch publishes, so only tag-shaped actions fail.
 */
const INSTRUCTIONS: readonly Instruction[] = [
  {
    pattern: /\bpush(?:es|ing|ed)?\b[^\n]{0,48}\btags?\b/i,
    why: 'tells the reader to push a tag; the release dispatch creates it',
  },
  {
    pattern: /\bgit\s+push\b[^\n]{0,40}(?:--tags\b|refs\/tags|\bv\d+\.\d)/i,
    why: 'a `git push` of the tag itself; `release.yml` triggers on that push',
  },
  {
    pattern: /\bgit\s+tag\s+v?\d/i,
    why: 'creates the tag locally; the release run is what should create it',
  },
  {
    pattern: /\bpin(?:s|ning)?\s+(?:the\s+|a\s+|new\s+|any\s+)*(?:release\s+|version\s+)?tag\b/i,
    why: 'tells the reader to pin the tag by hand',
  },
  {
    pattern: /\btag(?:s|ged|ging)?\s+(?:the|this)\s+(?:release|commit|build)\b/i,
    why: 'tags the release as a manual step',
  },
  {
    pattern: /\btag\b[^\n]{0,20}\bpush(?:es|ed|ing)?\b/i,
    why: 'pairs a tag with a push',
  },
];

/** A line that forbids the action is the safeguard this repo wants, not the defect. */
const NEGATION =
  /\b(?:never|not|do not|don't|no agent|must not|avoid|instead of|rather than|retired)\b/i;

const problems: string[] = [];
let filesScanned = 0;

const walk = (relative: string): string[] => {
  const absolute = path.join(ROOT, relative);
  if (!fs.existsSync(absolute)) {
    problems.push(`${relative} is missing; the gate has nothing to read`);
    return [];
  }
  const stats = fs.statSync(absolute);
  if (stats.isFile()) return relative.endsWith('.md') ? [relative] : [];
  return fs
    .readdirSync(absolute, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => walk(path.join(relative, entry.name)));
};

for (const scope of SCOPES) {
  for (const file of walk(scope)) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    filesScanned += 1;
    const lines = text.split('\n');
    lines.forEach((line, index) => {
      if (NEGATION.test(line)) return;
      for (const instruction of INSTRUCTIONS) {
        if (!instruction.pattern.test(line)) continue;
        problems.push(
          `${file}:${index + 1} — ${instruction.why}: "${line.trim().slice(0, 140)}"`
        );
        break;
      }
    });
  }
}

if (problems.length > 0) {
  console.error(`[verify:release-copy] FAIL — ${problems.length} push-a-tag instruction(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    '  Replace it with the owner decision: press Actions → Release PWA & Android Bundle → Run workflow, tick "Also create an official GitHub Release & tag", and never push the tag.'
  );
  process.exit(1);
}

console.log(
  `[verify:release-copy] PASS — ${filesScanned} rendered files scanned (${SCOPES.join(', ')}); ${INSTRUCTIONS.length} instruction shapes refused, no match outside a negation.`
);
