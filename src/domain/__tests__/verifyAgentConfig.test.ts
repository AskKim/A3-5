/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rule-file gate checks that generated primers match their sources, the
 * plan claim protocol is taught, cited commands exist, the Aider read list fits its budget, the
 * merge hook still runs its renders, and the scoped rule table names real files.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/verify-agent-config.ts` against a throwaway tree holding only the generator's
 * inputs, so no test touches the real primers or rule files.
 */

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AGENT_PRIMERS,
  FINDINGS_PATH,
  FINDINGS_SCOPED,
  SCOPED_RULES,
  run as writePrimers,
} from '../../../scripts/regen-agent-config';
import {
  AGENTS_BUDGET_BYTES,
  aiderReadProblems,
  agentConfigProblems,
  digestClaimProblems,
} from '../../../scripts/verify-agent-config';

const CLAIM_LINE =
  '- Plan claims: plans and claims live in `AskKim/staging` (`plans/` and `claims/`); claim the whole plan on the wire before starting, keep the claim heartbeated, and release it when the work lands.';

const DIGEST = `# Engine digest\n\n## PART 1 — FOR HUMANS\n\nHuman half.\n\n## PART 2 — FOR AI / DEVELOPERS\n\n- **Digest rule:** one.\n${CLAIM_LINE}\n`;

const FINDINGS = `# Findings

Since the
2026-12-04 restructure \`AGENTS.md\` is **22,156 bytes** — under both measured caps for the first time,
   with 1,844 bytes of headroom on the tighter one.

Ten primers, **50,057 bytes** in total.

| Primer | Bytes | Read by |
| --- | --- | --- |
| \`AGENTS.md\` | 22,156 | all tools |
| \`GEMINI.md\` | 3,901 | Gemini |
| \`FREEBUFF.md\` | 4,651 | Freebuff |
| \`CLAUDE.md\` | 3,120 | Claude |
| \`.github/copilot-instructions.md\` | 3,305 | Copilot |
| \`.roorules\` | 3,039 | Roo |
| \`.roo/rules/project.md\` | 3,039 | Roo |
| \`.clinerules\` | 2,914 | Cline |
| \`.cursor/rules/project.mdc\` | 930 | Cursor |
| \`.windsurfrules\` | 3,002 | Windsurf |

Four more files are path-scoped: each carries one directory's rules rather than the whole set, so they
are not copies and are counted apart. **4,826 bytes**, which makes **54,883 bytes across fourteen
instruction files** in the tree:

| Path-scoped rule file | Bytes | Read by |
| --- | --- | --- |
| \`.cursor/rules/engine-and-features.mdc\` | 1,396 | Cursor |
| \`.github/instructions/engine-and-features.instructions.md\` | 1,258 | Copilot |
| \`.cursor/rules/android-wrapper.mdc\` | 1,180 | Cursor |
| \`.github/instructions/android-wrapper.instructions.md\` | 992 | Copilot |

A count of "ten primers" means the full copies above; a count of instruction files
means fourteen.

\`AGENTS.md\` fits its
   file cap with 1,844 B to spare, and \`AGENTS.md\` + \`GEMINI.md\` = 26,057 B, less than half the floor.

\`prompts/master_system_prompt.md\` (13,476 bytes) is binding but is not a primer: no platform loads it
by itself. The standard three-file route is \`AGENTS.md\` + \`GEMINI.md\` + that prompt = **39,533 bytes**
(≈10k tokens); a Freebuff session that also opens \`FREEBUFF.md\` spends **44,184 bytes**.

| Cut today? | No — the file is 22,156 B, and with \`GEMINI.md\` the pair is 26,057 B, far under the floor |

(22,156 B since the restructure, so this one is clear today)

A full read returns all 22,156 bytes, so a session can quote any part of it — whether the injection carried it all cannot be seen, though at 22,156 B against a 32 KiB default it now should.

\`AGENTS.md\` is 22,156 B, so the gate stays green.

\`AGENTS.md\` is 22,156 bytes but 22,053 characters, so a character count understates.
`;

function put(root: string, rel: string, text: string): void {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
}

function platformPage(name: string): string {
  return `# ${name}\n\n## PART 1 — FOR HUMANS\n\nHuman.\n\n## PART 2 — FOR AI / DEVELOPERS\n\n- **${name} delta:** only here.\n`;
}

/** A tree holding every input the gate reads, with all generated files current. */
function fixture(): string {
  const root = mkdtempSync(join(tmpdir(), 'verify-agent-config-'));
  put(root, 'AGENTS.md', 'a'.repeat(100));
  put(root, 'prompts/master_system_prompt.md', 'master');
  put(
    root,
    'package.json',
    JSON.stringify({ scripts: { test: 'vitest run', 'regen:agent-config': 'regen', 'rules:load': 'load' } })
  );
  put(root, 'docs/agent/rules/ENGINE_DIGEST.md', DIGEST);
  put(root, 'docs/agent/rules/AGENT_READING_MAP.md', '# Map\n\nBefore.\n\nAfter.\n');
  put(root, FINDINGS_PATH, FINDINGS);
  for (const source of new Set(AGENT_PRIMERS.map((primer) => primer.source))) {
    put(root, `docs/agent/platforms/${source}.md`, platformPage(source));
  }
  for (const rule of SCOPED_RULES) put(root, rule.path, `${rule.needles.join('\n')}\n${'s'.repeat(10)}\n`);
  put(root, '.aider.conf.yml', 'read:\n  - AGENTS.md\nauto-lint: false\n');
  put(
    root,
    'scripts/post-git-merge.sh',
    '#!/bin/sh\nmust x npm run -s knowledge:write\nmust x npm run -s regen:agent-config\nmust x npm run -s rules:load\n'
  );
  expect(writePrimers(root, 'write')).toBe(0);
  return root;
}

describe('verify:agent-config', () => {
  const roots: string[] = [];
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });
  const make = (): string => {
    const root = fixture();
    roots.push(root);
    return root;
  };

  it('passes on a tree with current primers, claim protocol, valid commands, Aider list, hook and scoped rows', () => {
    expect(agentConfigProblems(make())).toEqual([]);
  });

  it('fails a hand-edited generated primer', () => {
    const root = make();
    writeFileSync(join(root, 'CLAUDE.md'), `${readFileSync(join(root, 'CLAUDE.md'), 'utf8')}hand edit\n`);
    const problems = agentConfigProblems(root).join('\n');
    expect(problems).toContain('CLAUDE.md differs from its render');
  });

  it('fails a digest without the plan claim protocol', () => {
    expect(digestClaimProblems(DIGEST)).toEqual([]);
    const missing = DIGEST.replace(CLAIM_LINE, '- **Digest rule:** two.');
    const problems = digestClaimProblems(missing).join('\n');
    expect(problems).toContain('plan claim protocol');
    expect(problems).toContain('AskKim/staging');
  });

  it('fails a rule file that cites an npm run command package.json does not have', () => {
    const root = make();
    put(
      root,
      'docs/agent/platforms/gemini.md',
      `${platformPage('gemini')}- Run \`npm run missing-gate\` to check.\n`
    );
    const problems = agentConfigProblems(root).join('\n');
    expect(problems).toContain('cites `npm run missing-gate`');
  });

  it('fails an Aider read set over the 24,000 B budget or missing AGENTS.md', () => {
    const sizes: Record<string, number> = { 'AGENTS.md': 20_000 };
    expect(aiderReadProblems('read:\n  - AGENTS.md\nauto-lint: false\n', (rel) => sizes[rel])).toEqual([]);
    expect(AGENTS_BUDGET_BYTES).toBe(24_000);
    const over = aiderReadProblems('read:\n  - AGENTS.md\n  - GEMINI.md\n', (rel) =>
      rel === 'GEMINI.md' ? 5_000 : sizes[rel]
    ).join('\n');
    expect(over).toContain('25,000 B');
    expect(over).toContain('over the 24,000 B per-request budget');
    expect(aiderReadProblems('read:\n  - GEMINI.md\n', (rel) => sizes[rel]).join('\n')).toContain(
      'must read AGENTS.md'
    );
    expect(aiderReadProblems('read:\n  - GONE.md\n', () => undefined).join('\n')).toContain(
      'which is not in the tree'
    );
  });

  it('fails a merge hook that dropped a required render call', () => {
    const root = make();
    put(
      root,
      'scripts/post-git-merge.sh',
      '#!/bin/sh\nmust x npm run -s knowledge:write\nmust x npm run -s regen:agent-config\n'
    );
    const problems = agentConfigProblems(root).join('\n');
    expect(problems).toContain('no longer invokes `rules:load`');
  });

  it('fails a path-scoped table row naming a file not in the tree', () => {
    const root = make();
    const page = readFileSync(join(root, FINDINGS_PATH), 'utf8').replace(
      '| `.github/instructions/android-wrapper.instructions.md` |',
      '| `.cursor/rules/gone.mdc` | 4 | Cursor |\n| `.github/instructions/android-wrapper.instructions.md` |'
    );
    expect(FINDINGS_SCOPED).toContain('.cursor/rules/android-wrapper.mdc');
    put(root, FINDINGS_PATH, page);
    const problems = agentConfigProblems(root).join('\n');
    expect(problems).toContain('`.cursor/rules/gone.mdc`');
  });
});
