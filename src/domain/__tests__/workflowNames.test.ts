/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the check behind "a register row may not name a secret nothing reads".
 * One case names a secret a workflow reads, one names a secret no workflow reads (the failure the
 * `ANDROID_KEYSTORE_PATH` row caused), and one names a value a step sets itself, which is allowed.
 * PART 2 — FOR AI / DEVELOPERS: Tests `scripts/lib/workflow-names.ts`, the pure half of the sixth
 * `npm run verify:human-register` rule. No file system and no repo: the helper takes workflow text.
 */
import { describe, expect, it } from 'vitest';
import {
  collectWorkflowReadNames,
  findUnreadNames,
  rowNames,
} from '../../../scripts/lib/workflow-names';

const WORKFLOW = [
  'jobs:',
  '  build:',
  '    steps:',
  '      - name: Sign',
  '        env:',
  '          ANDROID_KEYSTORE_PATH: ${{ steps.keystore.outputs.path }}',
  '          SIGNING_KEY: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}',
  '        run: ./gradlew assembleRelease',
].join('\n');

describe('findUnreadNames — a row may not name a dead-end secret', () => {
  it('passes a name a workflow reads through `secrets.`', () => {
    const read = collectWorkflowReadNames([WORKFLOW]);
    expect(findUnreadNames('Set `ANDROID_KEYSTORE_BASE64` in the repository.', read)).toEqual([]);
  });

  it('fails a name no workflow reads', () => {
    const read = collectWorkflowReadNames([WORKFLOW]);
    expect(findUnreadNames('Add `ANDROID_KEYSTORE_FILE` as a secret.', read)).toEqual([
      'ANDROID_KEYSTORE_FILE',
    ]);
  });

  it('passes a name a step sets itself', () => {
    const read = collectWorkflowReadNames([WORKFLOW]);
    expect(read.has('ANDROID_KEYSTORE_PATH')).toBe(true);
    expect(rowNames('The step writes `ANDROID_KEYSTORE_PATH` before it signs.')).toEqual([
      'ANDROID_KEYSTORE_PATH',
    ]);
    expect(findUnreadNames('The step writes `ANDROID_KEYSTORE_PATH` before it signs.', read)).toEqual(
      []
    );
  });

  it('reports each unread name once, in row order', () => {
    const read = collectWorkflowReadNames([WORKFLOW]);
    const row = 'Add `DEAD_SECRET` and `ALSO_UNREAD`; never `DEAD_SECRET` again.';
    expect(findUnreadNames(row, read)).toEqual(['DEAD_SECRET', 'ALSO_UNREAD']);
  });

  it('accepts a name read by any one of several workflows', () => {
    const read = collectWorkflowReadNames([WORKFLOW, 'run: echo ${{ secrets.INDEXNOW_KEY }}']);
    expect(findUnreadNames('Add `INDEXNOW_KEY`.', read)).toEqual([]);
  });
});
