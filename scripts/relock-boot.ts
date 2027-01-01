/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Run `npm run relock:boot` after a sanctioned edit to `src/main.tsx`,
 * `src/App.tsx` or `index.html`. It names the file whose bytes changed, prints the old and new
 * SHA-256, and with `--write` pins the new hash in `BOOT_ENTRY_LOCK_CHECKSUMS` and in the inventory.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Boot-lock relock tool. `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts` is
 * enforced by `src/domain/__tests__/modularLayerArchitecture.test.ts`, but nothing computed the
 * replacement hash: every sanctioned boot edit meant reading the file, hashing it by hand and
 * retyping 64 hex characters in two places. A wrong paste is indistinguishable from a real drift
 * until the suite runs, and the copy in `EXTRACTION_INVENTORY.md` §0.2 drifted silently because no
 * gate reads it.
 *
 * Default mode is read-only and exits 1 while anything is stale. `--write` rewrites only the hash
 * literals (the registry map and the inventory's `SHA-256:` lines), never the surrounding prose.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BOOT_ENTRY_LOCK_CHECKSUMS } from '../src/domain/bootEntryLocks';

const ROOT = path.resolve(import.meta.dirname, '..');
const LOCKS_PATH = path.join(ROOT, 'src/domain/bootEntryLocks.ts');
const INVENTORY_PATH = path.join(ROOT, 'EXTRACTION_INVENTORY.md');
const WRITE = process.argv.includes('--write') && process.env.A35_BASELINE_WRITE === '1';
if (process.argv.includes('--write') && process.env.A35_BASELINE_WRITE !== '1') {
  console.error('[relock:boot] FAIL — baseline was not rewritten: --write requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
  process.exit(1);
}

interface BootLockRow {
  relPath: string;
  registered: string;
  actual: string | null;
}

function sha256For(relPath: string): string {
  return createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
}

const rows: BootLockRow[] = Object.entries(BOOT_ENTRY_LOCK_CHECKSUMS).map(
  ([relPath, registered]) => {
    const absolute = path.join(ROOT, relPath);
    return { relPath, registered, actual: fs.existsSync(absolute) ? sha256For(relPath) : null };
  }
);

const missing = rows.filter((row) => row.actual === null);
const changed = rows.filter((row) => row.actual !== null && row.actual !== row.registered);

for (const row of rows) {
  const state = row.actual === null ? 'MISSING' : row.actual === row.registered ? 'ok' : 'CHANGED';
  console.log(`[relock:boot] ${row.relPath.padEnd(14)} ${state}`);
  if (state === 'CHANGED') {
    console.log(`  registered ${row.registered}`);
    console.log(`  actual     ${row.actual}`);
  }
}

if (missing.length > 0) {
  console.error(
    `[relock:boot] FAIL — ${missing.length} locked file(s) do not exist: ${missing
      .map((row) => row.relPath)
      .join(', ')}`
  );
  process.exit(1);
}

const inventoryText = fs.existsSync(INVENTORY_PATH)
  ? fs.readFileSync(INVENTORY_PATH, 'utf8')
  : null;
const inventoryStale = inventoryText
  ? rows.filter(
      (row) =>
        row.actual !== null &&
        !inventoryText.includes(`\`${row.relPath}\` — SHA-256: \`${row.actual}\``)
    )
  : [];

if (inventoryText === null) {
  console.log('[relock:boot] EXTRACTION_INVENTORY.md not found — skipping the §0.2 hash check.');
} else if (inventoryStale.length > 0) {
  console.log(
    `[relock:boot] EXTRACTION_INVENTORY.md §0.2 is stale for: ${inventoryStale
      .map((row) => row.relPath)
      .join(', ')}`
  );
}

if (!WRITE) {
  if (changed.length === 0 && inventoryStale.length === 0) {
    console.log(`[relock:boot] PASS — ${rows.length} locked file(s) match their registered SHA-256.`);
    process.exit(0);
  }
  console.log('[relock:boot] Re-run as `npm run relock:boot -- --write` to pin the hashes above.');
  process.exit(1);
}

let registryText = fs.readFileSync(LOCKS_PATH, 'utf8');
for (const row of changed) {
  const from = `'${row.relPath}': '${row.registered}'`;
  const to = `'${row.relPath}': '${row.actual}'`;
  if (!registryText.includes(from)) {
    console.error(`[relock:boot] FAIL — could not find the entry ${from} in ${LOCKS_PATH}`);
    process.exit(1);
  }
  registryText = registryText.replace(from, to);
}
fs.writeFileSync(LOCKS_PATH, registryText, 'utf8');

if (inventoryText !== null && inventoryStale.length > 0) {
  let nextInventory = inventoryText;
  for (const row of inventoryStale) {
    const escaped = row.relPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const linePattern = new RegExp(`(\`${escaped}\` — SHA-256: \`)[0-9a-f]{64}(\`)`);
    nextInventory = nextInventory.replace(linePattern, `$1${row.actual}$2`);
  }
  fs.writeFileSync(INVENTORY_PATH, nextInventory, 'utf8');
}

console.log(
  `[relock:boot] Wrote ${changed.length} registry hash(es) and ${inventoryStale.length} inventory line(s); re-run without --write to confirm.`
);
