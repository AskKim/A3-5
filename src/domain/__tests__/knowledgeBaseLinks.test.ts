/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every relative link in the knowledge base opens a real file from the root.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * DEFECT "KNOWLEDGE_BASE LINK": the chapters are authored in `docs/knowledge/`, so a link such as
 * `../agent/LIVE_HOSTING_AND_TOPOLOGY.md` resolves there. The render writes them into
 * `KNOWLEDGE_BASE.md` at the repository root, where `../agent/` points outside the repository and
 * resolves nowhere. This check fails on any relative link in the rendered file that names no file
 * from the root, and the generator now lifts each link with the chapter's own depth.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const KNOWLEDGE_BASE = resolve(ROOT, 'KNOWLEDGE_BASE.md');

/** Every `[text](target)` target that is a repository path rather than a URL or an anchor. */
function relativeLinks(markdown: string): string[] {
  const links: string[] = [];
  for (const match of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
    links.push(target.split('#')[0]);
  }
  return [...new Set(links)].filter(Boolean);
}

describe('KNOWLEDGE_BASE.md links from the repository root', () => {
  it('resolves every relative link it carries', () => {
    const markdown = readFileSync(KNOWLEDGE_BASE, 'utf8');
    const broken = relativeLinks(markdown).filter(
      (target) => !existsSync(resolve(dirname(KNOWLEDGE_BASE), target))
    );

    expect(broken).toEqual([]);
  });

  it('carries no link that climbs out of the repository', () => {
    const markdown = readFileSync(KNOWLEDGE_BASE, 'utf8');
    expect(relativeLinks(markdown).filter((target) => target.startsWith('..'))).toEqual([]);
  });
});
