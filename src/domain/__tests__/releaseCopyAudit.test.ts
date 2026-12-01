/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the release-copy rule actually bites. Until now the only evidence was
 * a line dropped into `prompts/` by hand during a session, which nobody will repeat. These tests feed
 * the scanner an instruction and expect a failure, feed it a warning and expect silence, and finally
 * read the real Admin page and prompt corpus to prove the tree itself is clean.
 * PART 2 — FOR AI / DEVELOPERS: `findPushTagInstructions` is pure, so each case is a string. The
 * last case is the one that would have caught the copy before IMP-376: it walks the two rendered
 * surfaces from `process.cwd()` and requires zero findings, so a future edit that puts the
 * instruction back fails `npm test` even if `audit:docs` is not run.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findPushTagInstructions,
  PUSH_TAG_INSTRUCTIONS,
  PUSH_TAG_NEGATION,
  type ReleaseCopySource,
} from '../releaseCopyAudit';

const source = (text: string, sourcePath = 'prompts/example.md'): ReleaseCopySource => ({
  path: sourcePath,
  text,
});

const renderedFiles = (relative: string): string[] => {
  const absolute = path.join(process.cwd(), relative);
  if (!fs.existsSync(absolute)) return [];
  if (fs.statSync(absolute).isFile()) return relative.endsWith('.md') ? [relative] : [];
  return fs
    .readdirSync(absolute, { withFileTypes: true })
    .flatMap((entry) => renderedFiles(path.join(relative, entry.name)));
};

describe('findPushTagInstructions', () => {
  it('fails on each way a page can tell a reader to push the tag', () => {
    const instructions = [
      'Push the v0.1.0-alpha.3 tag to release it.',
      'Then run `git push origin v0.1.0-alpha.3`.',
      'Create it with `git tag v0.1.0-alpha.3` first.',
      'Pin the new version tag once the smoke test passes.',
      'Tag the release on the branch you promoted.',
      'Tag and push it from your laptop.',
    ];
    for (const instruction of instructions) {
      const findings = findPushTagInstructions([source(instruction)]);
      expect(findings, instruction).toHaveLength(1);
      expect(findings[0]).toMatchObject({ path: 'prompts/example.md', line: 1 });
      expect(findings[0].excerpt).toBe(instruction.slice(0, 120));
    }
  });

  it('passes on the warnings this repo keeps, because they forbid the action', () => {
    const warnings = [
      'Do not push the tag yourself: the run creates it.',
      'Never pin it with a pushed tag: `release.yml` also triggers on tag pushes.',
      'This guide used to offer `git tag v0.2.0 && git push origin v0.2.0`. That is retired.',
      'The tag comes from the dispatch rather than from `git push`.',
    ];
    for (const warning of warnings) {
      expect(findPushTagInstructions([source(warning)]), warning).toEqual([]);
    }
  });

  it('reports the line it found and scans every source it is given', () => {
    const findings = findPushTagInstructions([
      source('A clean paragraph.\nNothing to see here.\n'),
      source('# Release\n\nPush the tag when ready.\n', 'src/app/adminDocs/page.md'),
    ]);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ path: 'src/app/adminDocs/page.md', line: 3 });
  });

  it('keeps one finding per line even when several shapes match it', () => {
    const findings = findPushTagInstructions([
      source('Push the tag, then `git push origin --tags` to be safe.'),
    ]);
    expect(findings).toHaveLength(1);
    expect(PUSH_TAG_INSTRUCTIONS.length).toBeGreaterThan(1);
  });

  it('does not treat a tag name as an instruction on its own', () => {
    for (const line of [
      'Tag name is exactly `v<package.json version>`.',
      'The version tag appears under **Releases** once you press it.',
      'Every release is a manual dispatch.',
    ]) {
      expect(findPushTagInstructions([source(line)]), line).toEqual([]);
    }
    expect(PUSH_TAG_NEGATION.test('Every release is a manual dispatch.')).toBe(false);
  });

  it('finds nothing in the rendered Admin page and prompt corpus on this tree', () => {
    const files = ['prompts', 'src/app/adminDocs'].flatMap(renderedFiles);
    expect(files.length).toBeGreaterThan(50);
    const findings = findPushTagInstructions(
      files.map((file) => ({
        path: file,
        text: fs.readFileSync(path.join(process.cwd(), file), 'utf8'),
      }))
    );
    expect(findings.map((finding) => `${finding.path}:${finding.line}`)).toEqual([]);
  });
});
