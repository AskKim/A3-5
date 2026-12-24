/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store split is finished, so this test keeps it finished: no hook body in
 * the store modules may grow past 80 lines again. New behaviour goes in a slice, not in the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The boundary that stays is named here: the `sliceCorePorts` bundle (spread by every wiring call)
 * and the final return literal. Everything else — effects, memos, callbacks — is measured from its
 * declaration line to its balanced close, so a slice that creeps back in fails with its line range.
 * After the 2026-12-24 split the store hook lives in `useWorkspaceStore.ts` and its modules live in
 * `workspaceStore/`, so the scan covers both.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const STORE_FILES = [
  'src/hooks/useWorkspaceStore.ts',
  'src/hooks/workspaceStore/useStorePersistence.ts',
  'src/hooks/workspaceStore/useStoreLookupAndReload.ts',
  'src/hooks/workspaceStore/useSpeciesSliceWiring.ts',
  'src/hooks/workspaceStore/useHusbandrySliceWiring.ts',
  'src/hooks/workspaceStore/useCollectionSliceWiring.ts',
  'src/hooks/workspaceStore/useSyncSliceWiring.ts',
  'src/hooks/workspaceStore/useRecoverySliceWiring.ts',
  'src/hooks/workspaceStore/useStoreNotices.ts',
  'src/hooks/workspaceStore/useWorkspaceNavigation.ts',
  'src/hooks/workspaceStore/useWorkspaceHistory.ts',
  'src/hooks/workspaceStore/useStoreServices.ts',
  'src/hooks/workspaceStore/useStoreStartup.ts',
  'src/hooks/workspaceStore/useStoreShellState.ts',
  'src/hooks/workspaceStore/useStorePanelState.ts',
  'src/hooks/workspaceStore/useStoreRefs.ts',
  'src/hooks/workspaceStore/useStoreState.ts',
  'src/hooks/workspaceStore/useWorkspaceStoreRuntime.ts',
];
const MAX_INLINE_LINES = 80;
/** The one block the plan keeps inline: every wiring call spreads it, so it cannot move into a slice. */
const BOUNDARY_BLOCKS = new Set(['sliceCorePorts']);
/**
 * Blocks that must stay in the store modules (the port bundle and the persistence primitives beside it).
 * Naming them guards this scanner better than a count: a refactor that moves one of these out has to
 * say so here, while a broken pattern can no longer pass by measuring nothing.
 */
const REQUIRED_INLINE_BLOCKS = [
  'sliceCorePorts',
  'enqueueStoreMutation',
  'recordOutboxOps',
  'reportPersistenceFailure',
];
const HOOK_CALL = /^\s*(?:const\s+(\w+)\s*=\s*)?(useEffect|useMemo|useCallback)\s*(?:<[^<>]*>)?\s*\(/;

interface HookBlock {
  file: string;
  name: string;
  start: number;
  end: number;
  length: number;
}

const stripLiterals = (line: string): string =>
  line.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''").replace(/\/\/.*$/, '');

/** Every `useEffect` / `useMemo` / `useCallback` body, measured to its balanced closing paren. */
function hookBlocks(text: string): Omit<HookBlock, 'file'>[] {
  const lines = text.split('\n');
  const blocks: Omit<HookBlock, 'file'>[] = [];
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

const sources = STORE_FILES.map((file) => ({
  file,
  text: fs.readFileSync(path.join(process.cwd(), file), 'utf8'),
}));

describe('workspace store slice boundary', () => {
  it('keeps every hook body at or under 80 lines, except the slice-core port bundle', () => {
    const blocks = sources.flatMap(({ file, text }) =>
      hookBlocks(text).map((block) => ({ ...block, file }))
    );
    // Guard the scanner itself: an empty list would make the ceiling below vacuous.
    expect(blocks.map((block) => block.name)).toEqual(expect.arrayContaining(REQUIRED_INLINE_BLOCKS));
    const oversized = blocks
      .filter((block) => !BOUNDARY_BLOCKS.has(block.name) && block.length > MAX_INLINE_LINES)
      .map((block) => `${block.file}: ${block.name} (lines ${block.start}-${block.end}, ${block.length} lines)`);
    expect(oversized).toEqual([]);
  });

  it('keeps the wiring shape: every slice call is handed the shared ports', () => {
    const combined = sources.map((source) => source.text).join('\n');
    expect(combined.match(/\.\.\.sliceCorePorts,/g)?.length ?? 0).toBeGreaterThanOrEqual(20);
    expect(combined).toContain('const sliceCorePorts = useMemo<SliceCorePorts>(');
  });
});
