SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Measuring — one command per number

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Two chats quoted "boot" as 1,213 KiB and 1,214 KiB on the same night and both were right. One built the
keeper tree at base `/`; the other built the dev preview at base `/A3-5/`, which also carries the Admin
screens. The number was never wrong. What was missing was the command, the base and the direction
beside it.

This page is the fix. Every number we quote has exactly one command, one base, one direction and one
file it lands in. If a sentence quotes a number without those, the number is not evidence yet.

Run `npm run measure -- --list` to pick a number, or `npm run measure -- boot` to print that number's
command. The same table is on this page, and `npm run measure -- --all` prints it as Markdown, so you
can see when the script and the page have drifted apart.

**The five rules a reader needs:**

1. A number is only evidence with its base and its direction beside it.
2. The keeper build (`npm run build`, base `/`) is what a keeper downloads. The dev preview build
   (base `/<repo>/`) is the other build the Merge Train checks before it pushes. The Merge Train
   checks both ceilings, keeper and dev preview, and either one can stop a landing.
3. The three directions have separate ceilings in `scripts/chunk-budget.json`: top-level keeper
   keys, `devPreview.*` and `auditBuild.*`. Comparing a keeper measurement with a dev-preview
   ceiling is how a "regression" that is not one gets chased.
4. When `npm run verify:bundle-budget` prints its ceiling and measurements, the `dev preview budget —`
   line is the ceiling; the first `budget —` line is the dev-preview build, and the next is the keeper build.
5. Never type a number into a plan or a wire entry. Quote the command and let the reader run it.

## PART 2 — FOR AI / DEVELOPERS

### The table

The script `scripts/measure.ts` is the source of these rows: `npm run measure -- --all` prints this
table, and a difference between the two means one of them is stale.

| Number | Command | Base | Direction | Lands in | Why the direction changes it |
| --- | --- | --- | --- | --- | --- |
| Keeper entry chunk (largest code chunk) | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `largestChunkKiB` | The dev preview build also carries the Admin cluster, so one of its chunks can be larger than the keeper’s; the two ceilings are recorded separately for that reason. |
| Boot chunks and boot KiB | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `boot.maxChunks`, `boot.maxKiB` | Boot is the set of chunks fetched before first paint, so hiding or adding a module changes it: the dev preview adds the Admin screens’ icons and their lazy route entries. |
| Precache entries and precache KiB | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `precacheEntries`, `precacheKiB` | The dev preview ships six Admin-only files that the keeper build never writes, and `globIgnores` keeps them out of its precache, so the same tree has two different precache sets. |
| Static edges (and the chunk count) | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `staticEdges`, `chunkCount` | An edge is an import the browser must start next, so a build with more screens eager has more of them; the dev preview’s Admin routes add theirs. |
| Every keeper number, measured on the dev preview build | `npm run verify:bundle-budget` | `/<repo>/` | dev preview | `scripts/chunk-budget.json` → `devPreview.*` | The Merge Train builds and checks both directions before it pushes, keeper and dev preview, and either ceiling can stop a landing; the keeper numbers are what a keeper actually downloads. |
| All-modules total JavaScript | `npm run verify:audit-budget -- --build` | `/` | all modules (audit build) | `scripts/chunk-budget.json` → `auditBuild.totalJsKiB`, `releaseTotalJsKiB`, `chunkCount`, `largestChunkKiB` | The audit build ships every module the keeper build hides, so its total is always the larger number; it is the build the hidden-build scenarios and the audit reflow read. Its total ceiling is derived from the release total plus the stated allowance, so this command builds both. |
| Test count | `npm run verify:coverage` | — | no build | `coverage/vitest-report.json` | A test count does not depend on a build, so the base and direction are not part of it; what changes it is the tree, which is why a plan quoting a count goes stale and a plan quoting this command does not. |
| Heap at each step of use (the memory map) | `npm run build && node docs/agent/memory-map/measure.mjs 390`<br>`npm run build && node docs/agent/memory-map/measure.mjs 1280` | `/` | keeper | `docs/agent/memory-map/measure-390.json, measure-1280.json` | Heap is read from a keeper build served as static files, because the dev preview’s Admin screens would be loaded and counted as if a keeper had opened them. |

**Which gate owns a hidden module in boot.** `npm run verify:hidden-boot` reads the keeper build at
base `/` and fails when a module whose status is `hidden` puts a chunk into the boot closure. It names
the module, its owner, the chunk and the chunk's size. It runs in CI after `npm run build` on the
keeper build, which hides 28 modules at rest (27 explicit hidden module ids plus `admin`, hidden by default in the keeper build), and on every flipped hidden build inside
`npm run verify:hidden-builds` (three scenarios). The all-modules build is `npm run build:audit`,
which the audit-budget gate builds; it is not `npm run build`. The rule is re-tested without a production build by
`src/domain/__tests__/verifyHiddenBoot.test.ts` on `scripts/fixtures/hidden-boot-eager/`: an eager
import of a hidden screen must produce the boot-closure line, and the same screen behind a dynamic
`import()` must not.

### Two ways to get one number, and which one is true

The same tree gives two different answers for the same number, and both are true of their own build:

- `npm run build && npm run verify:chunks` — the keeper build, base `/`. This is the number a keeper
  pays. It is the one to quote in a size report, a plan row or a wire entry about what ships.
- `npm run verify:bundle-budget` — builds both directions and checks each against its own block.
  Either the keeper line or the dev-preview line can stop a landing. Quote the line for the build
  the question is about.

When the two disagree, that is expected and not a regression: the dev preview carries the Admin
cluster. What is not allowed is quoting one and comparing it with the other's ceiling. The ceilings
are in `scripts/chunk-budget.json`: top-level keys are the keeper's, `devPreview.*` is the dev
preview's, `auditBuild.*` is the all-modules build's.

**A trap in the output itself.** `npm run verify:bundle-budget` prints a `dev preview budget —`
ceiling line, a `dev preview margin —` line, a `budget —` line for the dev preview, and later a
second `budget —` line for the keeper build. The ceiling and both measurements say "budget"; the
line between them says "margin".

As printed on 2026-12-17 (the numbers and reason text move; the shape does not):

```
[verify:chunks] dev preview budget — 116 chunks, 674 edges, 131 precache entries / 4439 KiB; boot stays 29 chunks and 1213 KiB + 4 KiB allowance: The owner's dev preview build ships the Admin cluster...
[verify:chunks] dev preview margin — This block is at its edge on purpose...
[verify:chunks] budget — 115 chunks, 673 static edges, largest code chunk 371 KiB (index-BRTzHraR.js), precache 130 entries / 4403 KiB, data prompts-prose 308 KiB of 352 KiB derived ceiling / 308 KiB precached, boot 25 chunks / 1217 KiB
[verify:bundle-budget] built the keeper (base /) tree.
[verify:chunks] budget — 108 chunks, 630 static edges, largest code chunk 370 KiB (index-DvU5OjTX.js), precache 128 entries / 4397 KiB, data prompts-prose 0 KiB of 352 KiB derived ceiling / 0 KiB precached, boot 25 chunks / 1212 KiB
```

The `dev preview budget —` line is the **ceiling** block read out of `scripts/chunk-budget.json`,
including its reason after the allowance; the `dev preview margin —` line is the margin note beside
it. The first `budget —` line is the **measurement** of the dev-preview build that just ran; the
second `budget —` line, after the keeper build, is the keeper measurement. A reader who takes a
ceiling for a measurement reports a number that nobody measured.

### When a ceiling is red

A red ceiling means the build in front of you is bigger than the recorded one. Three moves are allowed
and one is not.

**Allowed:**

1. **Cut something that ships to nobody.** A chunk nobody opens, a data block nobody loads, a duplicate
   module in two chunks. This is the only move that makes the app smaller for a keeper, so it is the
   first one to look for.
2. **Re-record the figure, in the commit that justifies the growth.** Growing the app is allowed when
   somebody decided to; the record then has to say what grew and why, and
   `npm run verify:chunks -- --write-budget` (or `npm run verify:chunks -- --write-dev-preview-budget`
   on the dev-preview build at base `/<repo>/`, or
   `npm run verify:audit-budget -- --build --write-audit-budget`) writes it. A re-record with no
   reason in the message is the same defect as a figure with no
   command.
3. **Ask the owner to raise the ceiling.** That is her call, not an agent's, because a raised ceiling is
   a heavier app on a cheap phone. The keeper ceilings and the dev preview's 4 KiB allowance are hers
   by rule; quote her the measured number, the base and the direction when you ask.

**Not allowed:** raising a ceiling to clear a red on a guess, or widening a check so the number stops
being compared. If the honest answer is "the app grew and we accepted it", that is move 2 or 3, written
down, not a quiet edit to `scripts/chunk-budget.json`.

**Where the headroom is read.** There is no headroom command that prints a stored number, because a
stored number goes stale — which is the whole point of this page. `npm run measure -- --headroom` prints
the command and the line to read for each of the three directions:

- keeper — `npm run build && npm run verify:chunks`; the `budget —` line is your build. When a ceiling
  has slack the gate says so ("well under the N budget"); when it is breached the gate says by how much
  before the FAIL line.
- dev preview — `npm run verify:bundle-budget`; the `dev preview budget —` line is the ceiling block,
  the first `budget —` line after it is the dev-preview build, and the next `budget —` line is the
  keeper build.
- all modules — `npm run verify:audit-budget -- --build`; the `PASS` line prints the release total, the allowance and the derived ceiling, so the spare KiB is on the same line as the measurement.

**Who may re-record.** A red ceiling may be re-recorded without Bea's word, in the commit that justifies
the growth, and that commit carries the measured number, the base it was measured on, the direction it
moved and the reason. It is never re-recorded quietly. Raising a ceiling is Kim's decision alone.
Ruling: `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` § Ceilings.

**Hidden modules and the derived all-modules ceiling.** A hidden-module cut is not a way to buy
audit room: the derived all-modules ceiling (`AUDIT_ALLOWANCE_KIB` over the release total) ends
that line of work, and the 2,007 KiB of dev-only weight (711 KiB of prompt prose, the Admin
cluster, the hidden content screens) is not a target until a real size problem names it. A hidden
module is cut when a keeper-facing reason says so, not to make a build number smaller (answer to
Bea's ask: `docs/agent/team/ask/bo.md` 2026-12-14 06:22 CST; question
`docs/agent/team/ask/bea.md` 2026-12-14 04:00 CST).

### Rows that needed a fix before they could run

- **Heap** — this row was broken twice and is fixed. First it copied a seed profile out of the scratch
  folder, so a clean checkout could not run it at all. Then the seed imported the herd through the
  Import / Export hub's CSV control, which the keeper build can take off the page with the importer
  module, so the run stopped with `the Import / Export hub showed no Select CSV control`. Now
  `docs/agent/memory-map/seed-backup.ts` writes the herd as one backup `.JSON` in Node and `seed.mjs`
  writes that JSON into the app's own IndexedDB fallback record on the app origin before the first
  boot, so the keeper build's boot recovery builds its SQLite image with no click and no app change;
  `measure.mjs` starts the preview server on port 3001 itself and needs the keeper build in `dist/`;
  run `npm run build` first. Ran from a clean state on 2026-12-14:
  `rm -rf /tmp/mm-seed /tmp/mm-run-390 && npm run build && node docs/agent/memory-map/measure.mjs 390` printed all
  eight steps, and the same for 1280, and both JSONs were rewritten. The stored shape was proved
  against one real `Restore / Replace` first; the proof and the numbers are in
  `docs/agent/state/MEMORY_MAP.md`.
- Everything else on this page ran on the tree that landed it, on 2026-12-13, and printed a number. What
  each printed is in that day's wire entry, with the base and the direction beside it; the page keeps no
  measured figures on purpose, because a figure on a page goes stale and a command does not.

### Adding a number

Add the row to `MEASURE_ROWS` in `scripts/measure.ts`, then paste the script's `--all` output over the
table above. A row needs all seven things: the name, the command, the base, the direction, the file the
number lands in, one sentence on why the direction changes it, and a note when the command has a trap.
A number whose command does not exist yet is not a row — it is a plan step.
