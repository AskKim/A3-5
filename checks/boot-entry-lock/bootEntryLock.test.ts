/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Check for defect BOOT-ENTRY-LOCK-STALE-1. It hashes `src/main.tsx`,
 * `src/App.tsx` and `index.html` and compares each SHA-256 with `BOOT_ENTRY_LOCK_CHECKSUMS` in
 * `src/domain/bootEntryLocks.ts` — the same rule as the modularLayerArchitecture boot-lock test. It
 * fails when a boot file changed and the lock was not re-pinned. Run it with
 * `npm run check:boot-entry-lock`. Set BOOT_LOCK_CHECK_REPO to a repo copy to check another tree.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 * STATUS: PASSING on main; the defect is fixed by d15e4f5de, merged as 2e1d6672b. Nothing gates
 * this check yet: it is not in scripts/gates.json, not in the Merge Train preflight and not in CI
 * before the merge. The rule mirrors src/domain/__tests__/modularLayerArchitecture.test.ts
 * (`Modularity baseline: Boot-Entry Lock, Inventory Coverage & Shared Primitive Boundaries`):
 * every `relPath: expectedSha256` in BOOT_ENTRY_LOCK_CHECKSUMS must match the SHA-256 of that file.
 * Evidence: docs/agent/findings/BOOT-ENTRY-LOCK-STALE-1-2026-12-23.md.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DEFECT_ID = 'BOOT-ENTRY-LOCK-STALE-1';
const ROOT = path.resolve(import.meta.dirname, '../..');
const REPO = process.env.BOOT_LOCK_CHECK_REPO ? path.resolve(process.env.BOOT_LOCK_CHECK_REPO) : ROOT;
const LOCKS_FILE = 'src/domain/bootEntryLocks.ts';

function readRegisteredLocks(): Array<[relPath: string, expectedSha256: string]> {
  const text = fs.readFileSync(path.join(REPO, LOCKS_FILE), 'utf8');
  const start = text.indexOf('export const BOOT_ENTRY_LOCK_CHECKSUMS');
  const end = start === -1 ? -1 : text.indexOf('};', start);
  if (start === -1 || end === -1) {
    throw new Error(`${DEFECT_ID}: cannot find BOOT_ENTRY_LOCK_CHECKSUMS in ${LOCKS_FILE}`);
  }
  const body = text.slice(start, end + 2);
  const entries = [...body.matchAll(/'([^']+)':\s*'([0-9a-f]{64})'/g)].map(
    (match) => [match[1], match[2]] as [string, string]
  );
  if (entries.length < 3) {
    throw new Error(`${DEFECT_ID}: expected at least 3 locked entries in ${LOCKS_FILE}, got ${entries.length}`);
  }
  return entries;
}

describe('BOOT-ENTRY-LOCK-STALE-1', () => {
  it('requires every boot file to match its registered SHA-256 lock', () => {
    const entries = readRegisteredLocks();
    const stale = entries.flatMap(([relPath, expectedSha256]) => {
      const absPath = path.join(REPO, relPath);
      if (!fs.existsSync(absPath)) {
        return [`${relPath} expected ${expectedSha256.slice(0, 12)} missing`];
      }
      const actualSha256 = createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
      return actualSha256 === expectedSha256
        ? []
        : [`${relPath} expected ${expectedSha256.slice(0, 12)} received ${actualSha256.slice(0, 12)}`];
    });
    const verdict = stale.length > 0 ? 'FAIL' : 'PASS';
    const staleList = stale.length > 0 ? ` (${stale.join('; ')})` : '';
    const line = `${DEFECT_ID}: lockedFiles=${entries.length}; stale=${stale.length}${staleList}; verdict=${verdict}`;
    console.log(line);
    expect(stale, line).toEqual([]);
  });
});
