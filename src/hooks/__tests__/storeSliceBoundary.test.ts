/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store split is finished, so this test keeps it finished: no hook body in
 * `useWorkspaceStore.ts` may grow past 80 lines again. New behaviour goes in a slice, not in the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The boundary that stays is named here: the `sliceCorePorts` bundle (spread by every wiring call)
 * and the final return literal. Everything else — effects, memos, callbacks — is measured from its
 * declaration line to its balanced close, so a slice that creeps back in fails with its line range.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const STORE = 'src/hooks/useWorkspaceStore.ts';
const MAX_INLINE_LINES = 80;
/** The one block the plan keeps inline: every wiring call spreads it, so it cannot move into a slice. */
const BOUNDARY_BLOCKS = new Set(['sliceCorePorts']);
/**
 * Blocks that must stay in the store: the port bundle every wiring call spreads. The persistence
 * primitives now live in `useStorePersistence.ts`; naming what stays guards this scanner better
 * than a count, while a broken pattern can no longer pass by measuring nothing.
 */
const REQUIRED_INLINE_BLOCKS = ['sliceCorePorts'];
const HOOK_CALL = /^\s*(?:const\s+(\w+)\s*=\s*)?(useEffect|useMemo|useCallback)\s*(?:<[^<>]*>)?\s*\(/;

interface HookBlock {
  name: string;
  start: number;
  end: number;
  length: number;
}

const stripLiterals = (line: string): string =>
  line.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''").replace(/\/\/.*$/, '');

/** Every `useEffect` / `useMemo` / `useCallback` body, measured to its balanced closing paren. */
function hookBlocks(text: string): HookBlock[] {
  const lines = text.split('\n');
  const blocks: HookBlock[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const match = HOOK_CALL.exec(lines[index]);
    if (!match) continue;
    let depth = 0;
    let closed = -1;
    for (let cursor = index; cursor < lines.length && closed === -1; cursor += 1) {
      for (const char of stripLiterals(lines[cursor])) {
        if (char === '(') depth += 1;
        else if (char === ')') {
          depth -= 1;
          if (depth === 0) {
            closed = cursor;
            break;
          }
        }
      }
    }
    if (closed === -1) continue;
    blocks.push({
      name: match[1] ?? `${match[2]} at line ${index + 1}`,
      start: index + 1,
      end: closed + 1,
      length: closed - index + 1,
    });
  }
  return blocks;
}

describe('workspace store slice boundary', () => {
  const text = fs.readFileSync(path.join(process.cwd(), STORE), 'utf8');

  it('keeps every hook body at or under 80 lines, except the slice-core port bundle', () => {
    const blocks = hookBlocks(text);
    // Guard the scanner itself: an empty list would make the ceiling below vacuous.
    expect(blocks.map((block) => block.name)).toEqual(expect.arrayContaining(REQUIRED_INLINE_BLOCKS));
    const oversized = blocks
      .filter((block) => !BOUNDARY_BLOCKS.has(block.name) && block.length > MAX_INLINE_LINES)
      .map((block) => `${block.name} (lines ${block.start}-${block.end}, ${block.length} lines)`);
    expect(oversized).toEqual([]);
  });

  it('keeps the wiring shape: every slice call is handed the shared ports', () => {
    const wiringSources = [
      STORE,
      'src/hooks/workspaceStore/useAnimalAndBreedingActions.ts',
      'src/hooks/workspaceStore/useMemoAndTaskActions.ts',
    ];
    const wiringCount = wiringSources.reduce((total, source) => {
      const wiringText = fs.readFileSync(path.join(process.cwd(), source), 'utf8');
      return total + (wiringText.match(/\.\.\.sliceCorePorts,/g)?.length ?? 0);
    }, 0);
    expect(wiringCount).toBeGreaterThanOrEqual(20);
    expect(text).toContain('const sliceCorePorts = useMemo<SliceCorePorts>(');
  });
});
