/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: prints the one command that produces a number the team quotes, so nobody builds
 * a number out of a measurement plus a memory. It never measures anything itself: the build commands
 * are expensive and the gates already print the number, so this script's job is to name the command,
 * the base it must be built at and the direction it belongs to.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run measure -- <name>` prints one number's command, base, direction and landing file.
 * `npm run measure -- --list` prints the names. `npm run measure -- --all` prints the whole table as
 * Markdown, which is the table in `docs/agent/rules/MEASURING.md` — run it there when the two drift.
 *
 * Why this exists: on 2026-12-13 two chats measured "boot" as 1,213 KiB and 1,214 KiB on the same
 * night and both were right, because one built the keeper tree at base `/` and the other the dev
 * preview at base `/<repo>/`, and the Admin cluster changes both the chunk count and the boot set.
 * A number quoted without its direction and base cannot be compared with a ceiling, and
 * `scripts/chunk-budget.json` holds a different block for each direction.
 *
 * Read-only. It parses no source and decides nothing: a wrong row here is a wrong page, which is why
 * every row carries the command that proves it.
 */

export interface MeasureRow {
  /** The name you pass: `npm run measure -- <name>`. */
  name: string;
  /** What the number is called in a report. */
  title: string;
  /** The exact command sequence, run in this repository, in this order. */
  command: string;
  /** The base path the build must use. `—` for a command that builds nothing. */
  base: string;
  /** Which build the number belongs to. */
  direction: string;
  /** The file the number lands in, so a later chat can compare without re-measuring. */
  lands: string;
  /** Why the direction changes the number, in one sentence. */
  why: string;
  /** A caveat worth reading before the command is trusted. */
  note?: string;
}

export const MEASURE_ROWS: readonly MeasureRow[] = [
  {
    name: 'keeper-entry-chunk',
    title: 'Keeper entry chunk (largest code chunk)',
    command: 'npm run build && npm run verify:chunks',
    base: '/',
    direction: 'keeper',
    lands: 'scripts/chunk-budget.json → largestChunkKiB',
    why: 'The dev preview build also carries the Admin cluster, so one of its chunks can be larger than the keeper’s; the two ceilings are recorded separately for that reason.',
  },
  {
    name: 'boot',
    title: 'Boot chunks and boot KiB',
    command: 'npm run build && npm run verify:chunks',
    base: '/',
    direction: 'keeper',
    lands: 'scripts/chunk-budget.json → boot.maxChunks, boot.maxKiB',
    why: 'Boot is the set of chunks fetched before first paint, so hiding or adding a module changes it: the dev preview adds the Admin screens’ icons and their lazy route entries.',
  },
  {
    name: 'precache',
    title: 'Precache entries and precache KiB',
    command: 'npm run build && npm run verify:chunks',
    base: '/',
    direction: 'keeper',
    lands: 'scripts/chunk-budget.json → precacheEntries, precacheKiB',
    why: 'The dev preview ships the Admin cluster that the keeper build never writes (Admin is hidden there), so the same tree has two different precache sets; since Kim’s 2026-12-17 ruling the six Admin and Developer rescue chunks are precached in the directions that emit them.',
  },
  {
    name: 'static-edges',
    title: 'Static edges (and the chunk count)',
    command: 'npm run build && npm run verify:chunks',
    base: '/',
    direction: 'keeper',
    lands: 'scripts/chunk-budget.json → staticEdges, chunkCount',
    why: 'An edge is an import the browser must start next, so a build with more screens eager has more of them; the dev preview’s Admin routes add theirs.',
  },
  {
    name: 'dev-preview',
    title: 'Every keeper number, measured on the dev preview build',
    command: 'npm run verify:bundle-budget',
    base: '/<repo>/',
    direction: 'dev preview',
    lands: 'scripts/chunk-budget.json → devPreview.*',
    why: 'This is the direction the Merge Train builds before it pushes, so it is the one that can stop a landing; the keeper numbers are what a keeper actually downloads.',
    note: 'The command prints the ceilings first and the measurements second, and both lines say “budget”. A ceiling line beginning “dev preview budget — 118 chunks” is the block in `scripts/chunk-budget.json`; the measured line is the one beginning “budget — ” with your build’s own numbers.',
  },
  {
    name: 'all-modules-total',
    title: 'All-modules total JavaScript',
    command: 'npm run verify:audit-budget -- --build',
    base: '/',
    direction: 'all modules (audit build)',
    lands: 'scripts/chunk-budget.json → auditBuild.totalJsKiB, releaseTotalJsKiB, chunkCount, largestChunkKiB',
    why: 'The audit build ships every module the keeper build hides, so its total is always the larger number; it is the build the hidden-build scenarios and the audit reflow read. Its total ceiling is derived from the release total plus the stated allowance, so this command builds both.',
    note: 'The gate owns both builds because one `dist/` cannot hold them, and it leaves the release build in place. `auditBuild.totalJsKiB` in `scripts/chunk-budget.json` is the record of the last measurement, not the ceiling; the ceiling is the release total plus `AUDIT_ALLOWANCE_KIB` in `scripts/verify-audit-budget.ts`, and the PASS line prints both.',
  },
  {
    name: 'test-count',
    title: 'Test count',
    command: 'npm run verify:coverage',
    base: '—',
    direction: 'no build',
    lands: 'coverage/vitest-report.json',
    why: 'A test count does not depend on a build, so the base and direction are not part of it; what changes it is the tree, which is why a plan quoting a count goes stale and a plan quoting this command does not.',
    note: 'This is the slow one — the whole suite, once. The summary line it prints is the same count. Do not quote the total in a plan; quote the command.',
  },
  {
    name: 'heap',
    title: 'Heap at each step of use (the memory map)',
    command: 'npm run build && node docs/agent/memory-map/measure.mjs 390\nnpm run build && node docs/agent/memory-map/measure.mjs 1280',
    base: '/',
    direction: 'keeper',
    lands: 'docs/agent/memory-map/measure-390.json, measure-1280.json',
    why: 'Heap is read from a keeper build served as static files, because the dev preview’s Admin screens would be loaded and counted as if a keeper had opened them.',
    note: 'Builds its own seed and starts its own server: `seed-backup.ts` writes the 427-animal herd as one backup `.JSON` with no browser, `seed.mjs` writes that JSON into the app\'s own IndexedDB fallback record on the app origin before the first boot, and the keeper build\'s own boot recovery builds its SQLite image from it, so the run needs no click and no app seam. `measure.mjs` serves the keeper build on 127.0.0.1:3001. The numbers in `docs/agent/state/MEMORY_MAP.md` are keeper-build readings; re-run the command after a change that touches boot or a measured screen, and update that page in the same change.',
  },
];

const args = process.argv.slice(2);
const names = MEASURE_ROWS.map((row) => row.name);

if (args.length === 0 || args.includes('--list') || args.includes('--help')) {
  console.log('[measure] pick a number:');
  for (const row of MEASURE_ROWS) console.log(`  ${row.name.padEnd(20)} ${row.title}`);
  console.log('\n[measure] npm run measure -- <name>   one number, with its command');
  console.log('[measure] npm run measure -- --all       every row as a Markdown table');
  console.log('[measure] npm run measure -- --headroom  how to read a ceiling against your build');
  process.exit(0);
}

if (args.includes('--headroom')) {
  // A pointer, never a number: headroom is measured against the build in front of you, and a stored
  // figure would be the stale number this whole page exists to stop.
  console.log('[measure] headroom is measured, not remembered — each line below prints a ceiling and the');
  console.log('[measure] build it was measured against, in that order.');
  console.log('');
  console.log('  keeper (base `/`)');
  console.log('    ceilings: scripts/chunk-budget.json top-level keys (largestChunkKiB, boot.maxKiB,');
  console.log('              boot.maxChunks, precacheKiB, precacheEntries, staticEdges, chunkCount)');
  console.log('    command:  npm run build && npm run verify:chunks');
  console.log('    read:     the "budget —" line is your build; a slack ceiling says so in words,');
  console.log('              and a breach prints how far over it is before the FAIL line.');
  console.log('');
  console.log('  dev preview (base `/<repo>/`)');
  console.log('    ceilings: scripts/chunk-budget.json devPreview.*');
  console.log('    command:  npm run verify:bundle-budget');
  console.log('    read:     the first "dev preview budget —" line is the ceiling block; the second');
  console.log('              "budget —" line is the build. Compare like with like.');
  console.log('');
  console.log('  all modules (base `/`)');
  console.log('    ceilings: scripts/chunk-budget.json auditBuild.* plus the release total + AUDIT_ALLOWANCE_KIB');
  console.log('    command:  npm run verify:audit-budget -- --build');
  console.log('');
  console.log('[measure] what is allowed when one is red: docs/agent/rules/MEASURING.md, "When a ceiling is red".');
  process.exit(0);
}

if (args.includes('--all')) {
  console.log('| Number | Command | Base | Direction | Lands in | Why the direction changes it |');
  console.log('| --- | --- | --- | --- | --- | --- |');
  for (const row of MEASURE_ROWS) {
    const command = row.command.split('\n').map((line) => `\`${line}\``).join('<br>');
    // The landing cell names a file and the keys inside it; the page wraps both halves, so this prints
    // the same shape and a pasted `--all` output is the page rather than a near-miss of it.
    const lands = row.lands
      .split(' → ')
      .map((part, index) =>
        index === 0 || !part.includes(', ')
          ? `\`${part}\``
          : part
              .split(', ')
              .map((key) => `\`${key}\``)
              .join(', ')
      )
      .join(' → ');
    const base = row.base === '—' ? '—' : `\`${row.base}\``;
    console.log(`| ${row.title} | ${command} | ${base} | ${row.direction} | ${lands} | ${row.why} |`);
  }
  process.exit(0);
}

const asked = args.filter((arg) => !arg.startsWith('--'));
const unknown = asked.filter((name) => !names.includes(name));
if (unknown.length > 0) {
  console.error(`[measure] no such number: ${unknown.join(', ')} — try --list`);
  process.exit(1);
}

for (const name of asked) {
  const row = MEASURE_ROWS.find((entry) => entry.name === name) as MeasureRow;
  console.log(`[measure] ${row.title}`);
  console.log(`  command:   ${row.command.split('\n').join('\n             ')}`);
  console.log(`  base:      ${row.base}`);
  console.log(`  direction: ${row.direction}`);
  console.log(`  lands in:  ${row.lands}`);
  console.log(`  why:       ${row.why}`);
  if (row.note) console.log(`  note:      ${row.note}`);
  console.log('');
}
