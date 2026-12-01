/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A release in this project is the owner pressing a button, never a tag pushed
 * by hand. Two places in the app show release instructions — the Admin operator page and the prompt
 * directory — and both once told readers to push or pin the tag. This module is the rule those pages
 * are checked against: it reads the text and reports any line that tells someone to put the tag
 * there by hand, while letting a warning such as "do not push the tag" through. The docs audit runs
 * it over the real files; a unit test pins that it fails on an instruction and passes on a warning.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure scanner behind the rendered-copy section of `npm run audit:docs -- --check`. No `fs` and no
 * `process`: `scripts/audit-docs.ts` walks the tree and hands the text in, which is what makes the
 * rule testable (`src/domain/__tests__/releaseCopyAudit.test.ts`).
 *
 *   - Six instruction shapes are refused: `push … tag`, a `git push` of a tag ref, `git tag v…`,
 *     `pin … tag`, `tag the release`, and a tag paired with a push.
 *   - A line carrying a negation cue is the safeguard this repo keeps (`Do not push the tag
 *     yourself: the run creates it`), so it is skipped. The rule is line-scoped on purpose: a
 *     warning and an instruction should never share a line, and a mixed line is fixed by splitting
 *     it rather than judged here.
 */

/** One file's text, as the caller read it. `path` is only used to label the finding. */
export interface ReleaseCopySource {
  readonly path: string;
  readonly text: string;
}

/** One offending line: where it is, which shape it matched, and the first 120 characters of it. */
export interface PushTagFinding {
  readonly path: string;
  readonly line: number;
  readonly why: string;
  readonly excerpt: string;
}

/** Ways a page can tell a reader to put the tag there by hand. */
export const PUSH_TAG_INSTRUCTIONS: readonly { readonly pattern: RegExp; readonly why: string }[] = [
  {
    pattern: /\bpush(?:es|ing|ed)?\b[^\n]{0,48}\btags?\b/i,
    why: 'tells the reader to push a tag',
  },
  {
    pattern: /\bgit\s+push\b[^\n]{0,40}(?:--tags\b|refs\/tags|\bv\d+\.\d)/i,
    why: 'pushes the tag itself',
  },
  { pattern: /\bgit\s+tag\s+v?\d/i, why: 'creates the tag locally' },
  {
    pattern: /\bpin(?:s|ning)?\s+(?:the\s+|a\s+|new\s+|any\s+)*(?:release\s+|version\s+)?tag\b/i,
    why: 'pins the tag by hand',
  },
  {
    pattern: /\btag(?:s|ged|ging)?\s+(?:the|this)\s+(?:release|commit|build)\b/i,
    why: 'tags the release as a manual step',
  },
  { pattern: /\btag\b[^\n]{0,20}\bpush(?:es|ed|ing)?\b/i, why: 'pairs a tag with a push' },
];

/** A line that forbids the action is the safeguard, not the defect. */
export const PUSH_TAG_NEGATION =
  /\b(?:never|not|do not|don't|no agent|must not|avoid|instead of|rather than|retired)\b/i;

/**
 * Every offending line across the supplied sources, in file order then line order. A line matches at
 * most one shape: the first hit is reported so a single sentence cannot inflate the count.
 */
export const findPushTagInstructions = (
  sources: readonly ReleaseCopySource[]
): PushTagFinding[] => {
  const findings: PushTagFinding[] = [];
  for (const source of sources) {
    const lines = source.text.split('\n');
    lines.forEach((line, index) => {
      if (PUSH_TAG_NEGATION.test(line)) return;
      for (const instruction of PUSH_TAG_INSTRUCTIONS) {
        if (!instruction.pattern.test(line)) continue;
        findings.push({
          path: source.path,
          line: index + 1,
          why: instruction.why,
          excerpt: line.trim().slice(0, 120),
        });
        return;
      }
    });
  }
  return findings;
};
