# The dev preview chunk count is 116, and the boot gap is the hidden set

## PART 1 — FOR HUMANS

Two numbers in `scripts/chunk-budget.json` were named as stale records on 2026-12-14 19:55 (bo's wire
entry, from the precache work): `devPreview.chunkCount` said 118 where the dev preview build made
fewer chunks, and the boot block said 29 chunks where the build boots 26. They are not the same kind
of number. One is a record. One is a ceiling. They were not settled the same way.

**`devPreview.chunkCount` is a record. It now reads 116.** It is one of the five dev preview totals
that `recordDevPreviewBudget` writes from a measured dev preview build
(`npm run verify:chunks -- --write-dev-preview-budget`). It moved twice on 2026-12-15, each time to
a number five consecutive builds gave (the chunks count did not move in any run):

1. **118 → 117** on `origin/main` `90eba1239`: five dev preview builds each made 117 chunks (range
   117–117).
2. **117 → 116** after merging `28ac7f018` (main's fix that ships `deviceCapabilityDetector` as one
   chunk): five dev preview builds on the merged tree each made 116 chunks (range 116–116), with 671
   static edges, largest code chunk 373 KiB (`index-PEGxlFCa.js`), precache 131 entries / 4405 KiB,
   and boot 26 chunks / 1201 KiB.

The `chunkCountReason` line beside the field says what changed and why. No other number in the block
was raised. Note that the gate also reads the block as the dev preview direction's listed limit, so
each lowering is a one-chunk tightening of that direction too; the measured number was stable in
five builds at each step, so each lowering is allowed.

**The boot field is a ceiling. It stays at 29.** `boot.maxChunks` (29) and `boot.chunks` (the
29-name allowlist) are limits, read in both directions: `devPreviewCaps()` gives the dev preview
build the keeper boot chunk count and allowlist, and the gate compares the measured boot closure
with `ceiling('boot closure chunks', measured, 29)`. The 3-chunk gap (29 recorded, 26 measured) is
not a stale record. It is the hidden module set: 27 modules are hidden in the keeper list
(`HIDDEN_MODULE_IDS`), and `deviceCapability`, `genotypeParsing` and `primitives` have left the boot
closure. `verify:chunks` prints a warning for that and says to re-record with `--write-budget` when
the hidden set settles. Lowering the ceiling to 26 now would touch a ceiling, and it would fail when
those modules return. The 26 boot chunks were stable in the five builds too (range 26–26, 1201 KiB),
but stability does not turn a ceiling into a record. The gap and its cause are written down here
instead.

**The five dev preview builds on the merged tree.** Base `/A3-5/`, `GITHUB_REPOSITORY=AskKim/A3-5`
and `DEV_PAGES_REPO=AskKim/A3-5`, `npx vite build --base /A3-5/` then
`npx tsx scripts/verify-chunk-graph.ts`, five times in a row:

- chunk count: **116–116** (all five 116);
- boot count: **26–26** (all five 26 chunks / 1201 KiB).

Both counts are stable. Also stable in all five runs: 671 static edges, largest code chunk 373 KiB
(`index-PEGxlFCa.js`), precache 131 entries / 4405 KiB, `prompts-prose` 308 KiB of its 352 KiB
derived ceiling.

**Proof.** Before the final edit, on the merged tree with `chunkCount` still 117:
`npm run verify:bundle-budget` PASS in both directions — dev preview measured 116 chunks / 671 edges
/ 373 KiB / 131 entries / 4405 KiB / boot 26 chunks / 1201 KiB against the recorded 117 / 674 / 373
/ 131 / 4439 and boot 29 / 1213 KiB + 4 KiB; keeper measured 109 chunks / 628 edges / 372 KiB / 129
entries / 4400 KiB / boot 26 chunks / 1196 KiB against 112 / 641 / 372 / 132 / 4488 and boot 29 /
1213 KiB. After the edit: `npm run verify:bundle-budget` PASS in both directions (dev preview 116
against 116, keeper unchanged), `npm run build` exit 0, `npm run verify:chunks` PASS,
`npx tsc --noEmit` clean, `npm run verify:gates` PASS.

**What waits on Kim.** Nothing for this landing. When the hidden module set settles, the keeper boot
block can be re-recorded with `npm run verify:chunks -- --write-budget` (removing the three stale
allowlist names and recording 26 boot chunks); that is a deliberate keeper re-record for another
day, not part of this change.

## PART 2 — FOR AI / DEVELOPERS

Tree measured: branch `freebuff/517fec1e00708f7def5fe568` after merging `origin/main` `d98aa40e7`,
which includes `28ac7f018` (device capability detector as one chunk) and `079100527` (precache 131).
Dev preview direction, base `/A3-5/`, `GITHUB_REPOSITORY` and `DEV_PAGES_REPO` set. Keeper direction,
base `/`, `DEV_PAGES_REPO` unset. The point of this page: `devPreview.chunkCount` is one of the five
dev preview totals the recorder writes from a measured build, so it is a record and moved to the
measured number; `boot` is a ceiling and an allowlist enforced in both directions
(`devPreviewCaps()` returns `bootMaxChunks: budget.boot.maxChunks`), so it is not moved.

### Field by field

| Field | Where | What it is | Before | After | Five-build range (merged tree) | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `chunkCount` | `devPreview` block | record of the dev preview build, written only by `recordDevPreviewBudget`; also read as the dev direction's limit | 118 | 116 | 116–116 | lowered 118 → 117 on `90eba1239`, then 117 → 116 after merging `28ac7f018`, with `chunkCountReason` |
| `boot.maxChunks` | top-level `boot` | ceiling, read in both directions (`devPreviewCaps().bootMaxChunks`) | 29 | 29 | 26–26 | not a record; not touched |
| `boot.chunks` | top-level `boot` | allowlist of boot chunk names (29 names), exact when no module is hidden | 29 names | 29 names | 26 present | not a record; not touched |
| `boot.maxKiB` | top-level `boot` | ceiling, keeper 1213 KiB plus the dev preview's 4 KiB `bootAllowanceKiB` | 1213 + 4 | 1213 + 4 | 1201–1201 | not touched |

The other `devPreview` totals were not part of this job and are unchanged: `staticEdges` 674
(measured 671), `largestChunkKiB` 373 (measured 373), `precacheEntries` 131 (main's `28ac7f018`
record; measured 131), `precacheKiB` 4439 (measured 4405), `bootAllowanceKiB` 4.

### Why the boot gap is there

`verify:chunks` on both directions prints:

```
[verify:chunks] WARNING — boot closure chunks: 26 is well under the 29 budget — tighten it with --write-budget
[verify:chunks] WARNING — boot allowlist no longer matches the build; remove: deviceCapability, genotypeParsing, primitives — allowed because 27 module(s) are hidden (...); re-record with --write-budget when that set settles
```

The removal path in `verify-chunk-graph.ts` (`bootGone`) fails an allowlist mismatch only when
`HIDDEN_MODULE_IDS.length === 0`; with hidden modules it warns. So the 29-name list and the
29-chunk ceiling pass only because the hidden set is not empty. The three missing names are
`deviceCapability`, `genotypeParsing`, `primitives`; they left the boot closure with the hidden
modules. That is a keeper boot-block ceiling, not a dev preview record, so it was left alone here.
Re-recording it (`npm run verify:chunks -- --write-budget` on the keeper build) is for when the
hidden set settles.

### Five builds (dev preview, base `/A3-5/`, env set, merged tree)

Each run: `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`
then `npx tsx scripts/verify-chunk-graph.ts`. Every run printed the same measured line:

```
[verify:chunks] budget — 116 chunks, 671 static edges, largest code chunk 373 KiB (index-PEGxlFCa.js), precache 131 entries / 4405 KiB, data prompts-prose 308 KiB of 352 KiB derived ceiling / 308 KiB precached, boot 26 chunks / 1201 KiB
```

| Run | Chunks | Boot chunks | Boot KiB | Edges | Largest KiB | Precache entries / KiB |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 116 | 26 | 1201 | 671 | 373 | 131 / 4405 |
| 2 | 116 | 26 | 1201 | 671 | 373 | 131 / 4405 |
| 3 | 116 | 26 | 1201 | 671 | 373 | 131 / 4405 |
| 4 | 116 | 26 | 1201 | 671 | 373 | 131 / 4405 |
| 5 | 116 | 26 | 1201 | 671 | 373 | 131 / 4405 |

Ranges: chunks 116–116, boot chunks 26–26, boot KiB 1201–1201. Stable in all five. (The earlier tip
`90eba1239` was also measured five times before `28ac7f018` merged: 117 chunks, 674 edges, 373 KiB,
132 precache entries / 4406 KiB, boot 26 chunks / 1201 KiB, range 117–117.)

### Proof runs

Before the final edit, on the merged tree with `chunkCount` at 117:

```
[verify:chunks] dev preview budget — 117 chunks, 674 edges, 131 precache entries / 4439 KiB; boot stays 29 chunks and 1213 KiB + 4 KiB allowance
[verify:chunks] budget — 116 chunks, 671 static edges, largest code chunk 373 KiB (index-PEGxlFCa.js), precache 131 entries / 4405 KiB, ... boot 26 chunks / 1201 KiB
[verify:chunks] PASS — no new circular chunk imports, every bundle budget held.
[verify:bundle-budget] PASS — the dev preview (base /A3-5/) tree is under every bundle ceiling.
[verify:chunks] budget — 109 chunks, 628 static edges, largest code chunk 372 KiB (index-Dqw9m3oR.js), precache 129 entries / 4400 KiB, ... boot 26 chunks / 1196 KiB
[verify:chunks] PASS — no new circular chunk imports, every bundle budget held.
[verify:bundle-budget] PASS — the keeper (base /) tree is under every bundle ceiling.
[verify:bundle-budget] PASS — every direction is under its own ceiling (dev preview (base /A3-5/); keeper (base /))
```

After the edit (`chunkCount` 116, `chunkCountReason`, MEASURING.md, README rows, wire entry):

- `npm run verify:bundle-budget`: PASS in both directions — dev preview 116 chunks / 671 edges / 373
  KiB / 131 entries / 4405 KiB / boot 26 chunks / 1201 KiB against the block's 116 / 674 / 373 / 131
  / 4439 and boot 29 / 1213 KiB + 4 KiB; keeper 109 chunks / 628 edges / 372 KiB / 129 entries / 4400
  KiB / boot 26 chunks / 1196 KiB against 112 / 641 / 372 / 132 / 4488 and boot 29 / 1213 KiB.
- `npm run build`: exit 0.
- `npm run verify:chunks`: PASS (keeper build, base `/`: 109 chunks / 628 edges / 372 KiB / 129
  entries / 4400 KiB / boot 26 chunks / 1196 KiB; the two boot warnings above are printed and are
  allowed while 27 modules are hidden).
- `npx tsc --noEmit`: clean.
- `npm run verify:gates`: PASS.

### Files touched

`scripts/chunk-budget.json` (`devPreview.chunkCount` 118 → 117 → 116 plus `chunkCountReason`;
main's `precacheEntries` 131 and its reason kept), `docs/agent/rules/MEASURING.md` (the dated example
lines), this page, `docs/README.md` and `docs/agent/README.md` (the page index), and the bo wire
entries plus their generated `INDEX.md`. No gate, allowlist, keep-off entry, prompt, scorecard or
deploy file was changed. `scripts/verify-bundle-budget.ts`,
`scripts/lib/chunk-budget-dev-preview.ts` and `scripts/verify-chunk-graph.ts` were read, not edited.
