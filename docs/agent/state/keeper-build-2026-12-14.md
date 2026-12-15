# Keeper build measurement — 2026-12-14

## PART 1 — FOR HUMANS

The keeper build — the build the live site, CI and a local `npm run build` produce — is inside every size limit it has. Its biggest file is 380,777 bytes (371.85 KiB); the limit is 372 KiB, so 151 bytes are left. The limit went back **down** to 372 KiB on 2026-12-14, because the platform import path was moved out of the entry chunk and the bytes were found; §6 has the detail, and §1's other rows are the `e09c6fa82` reading. All the files the app loads before the first screen come to 1,188.50 KiB against a 1,213 KiB limit, so 25,092 bytes are left. The install cache comes to 4,345.48 KiB against 4,488 KiB, so 145,943 bytes are left. Today's fix added 800 bytes to the biggest file and bought 1,024 bytes of new limit, leaving 236 bytes. No size decision is forced. Read §4 for the two warnings.

## PART 2 — FOR AI / DEVELOPERS

**Tree measured:** `origin/main` tip `e09c6fa82` (`chore(registry): auto-claim, renumber, and rebuild renders`), on branch `measure/keeper-build-2026-12-14`. Clean tree, `npm ci` from the lockfile.

**Direction:** the keeper build — no `DEV_PAGES_REPO`, base `/`. This is not the dev preview (base `/A3-5/`).

**Verdict:** the keeper build passes every chunk-budget check as it stands, with two warnings (see §4).

## 1. The numbers

KiB is bytes / 1024, two decimals. A ceiling is a whole KiB, so its byte value is that number x 1024.

| Measurement | Bytes | KiB | Ceiling (`scripts/chunk-budget.json`) | Slack |
| --- | --- | --- | --- | --- |
| Entry chunk `index-M1esbJ2H.js` | 380,777 | 371.85 | **372 KiB = 380,928 B** — top-level `largestChunkKiB` | 151 B |
| Largest chunk `index-M1esbJ2H.js` | 380,777 | 371.85 | **372 KiB = 380,928 B** — top-level `largestChunkKiB` | 151 B |
| Boot set (26 chunks) | 1,217,020 | 1188.50 | 1,213 KiB = 1,242,112 B — `boot.maxKiB` | 25,092 B |
| Boot set chunk count | 26 chunks | — | 29 — `boot.maxChunks` | 3 chunks |
| Chunk count | 110 chunks | — | 112 — top-level `chunkCount` | 2 chunks |
| Static edges | 619 | — | 641 — top-level `staticEdges` | 22 |
| Precache total | 4,449,769 | 4345.48 | 4,488 KiB = 4,595,712 B — top-level `precacheKiB` | 145,943 B |
| Precache entries | 130 | — | 132 — top-level `precacheEntries` | 2 |

The keeper build reads only the top-level keys and the `boot` block. It never reads the `devPreview` block, and it never reads that block's `bootAllowanceKiB` (4 KiB). So the boot ceiling for this build is 1,213 KiB, not 1,217 KiB.

The entry chunk and the largest chunk are the same file, so the same 151 B is the whole margin on that file. The two entry rows were re-measured on 2026-12-14 after the ceiling came back down (§6); the other rows are the `e09c6fa82` reading this page was written from and were not re-taken in that run.

## 2. Before today's two raises

From `scripts/chunk-budget.json` at `ece07d214` (2026-12-13 21:08 UTC, the last change before today) and from the reason fields themselves:

| Item | Before today | After today | Change |
| --- | --- | --- | --- |
| Keeper entry-chunk ceiling | 372 KiB (380,928 B) | 373 KiB (381,952 B) | +1,024 B |
| Keeper entry chunk, measured | 380,916 B (372 KiB less the recorded 12 B of slack) | 381,716 B | **+800 B** |
| Keeper entry-chunk slack | 12 B | 236 B | +224 B |
| Dev preview entry-chunk ceiling | 372 KiB | 374 KiB | +2,048 B |
| Dev preview entry chunk, measured | 381,238 B (372.30 KiB) | 382,455 B (373.49 KiB) | +1,217 B |

History of the file today:

- `b97cc27e5` — 2026-12-14 07:32 UTC — `chore(budget): re-record the dev preview entry-chunk ceiling at 373 KiB`. Cause: the save-failure short line and its notice store in the entry chunk. Dev preview measured 381,238 B = 372.30 KiB, 310 B over 372 KiB. The keeper direction stayed at 372 KiB and passed.
- `23705c4ce` — 2026-12-14 21:45 UTC — `fix(import): land F10-7 with the measured entry-chunk raise`. Cause: the import counts (`countWeightsLanded`, `countParentLinksLanded`, `describePlatformImportComplete` in `src/hooks/workspaceStore/useBackupFileTransfers.ts`), which run in the store and cannot leave the entry chunk. Keeper measured 381,716 B = 372.77 KiB, 800 B over 372 KiB, so the keeper ceiling went 372 → 373. Dev preview measured 382,455 B = 373.49 KiB, 503 B over 373 KiB, so it went 373 → 374.

**What the fix cost on the keeper build: 800 B.** The keeper ceiling bought 1,024 B to cover it. No other keeper ceiling was raised today: `chunkCount` 112, `staticEdges` 641, `precacheEntries` 132, `precacheKiB` 4,488 and `boot` 29 / 1,213 are unchanged.

The 380,916 B figure is arithmetic from the file's own note ("the keeper build had 12 B of slack before this change") — it was not re-measured by rebuilding the parent commit.

## 3. Commands

```
git fetch origin main
git log --oneline -1 origin/main                 # e09c6fa82
git checkout -B measure/keeper-build-2026-12-14 origin/main
npm ci
npm run build                                    # keeper direction: base /, DEV_PAGES_REPO unset
npm run verify:chunks
npm run verify:hidden-omission                   # extra: same dist, checks the hidden set
```

`npm run verify:chunks` is the command that reads `scripts/chunk-budget.json` and prints the budget line. Its output on this build:

```
[verify:chunks] 110 chunks, 619 static edges, 0 distinct cycle(s)
[verify:chunks] budget — 110 chunks, 619 static edges, largest code chunk 373 KiB (index-D89ndihk.js), precache 130 entries / 4346 KiB, data prompts-prose 0 KiB of 352 KiB derived ceiling / 0 KiB precached, boot 26 chunks / 1189 KiB
[verify:chunks] WARNING — boot closure chunks: 26 is well under the 29 budget — tighten it with --write-budget
[verify:chunks] WARNING — boot allowlist no longer matches the build; remove: deviceCapability, genotypeParsing, primitives — allowed because 27 module(s) are hidden (...)
[verify:chunks] PASS — no new circular chunk imports, every bundle budget held.
```

Exit code 0. The byte figures in §1 come from reading `dist/assets` and `dist/sw.js` with the same rules the gate uses (static-import closure from `index`, `"url":"..."` entries in `sw.js`, sizes resolved on disk); the gate only prints whole KiB (rounded up).

## 4. Pass or fail, check by check

| Check | Result |
| --- | --- |
| Circular static chunk imports (0 found / 0 allowlisted) | PASS |
| Chunk count 110 ≤ 112 | PASS |
| Static edges 619 ≤ 641 | PASS |
| Largest chunk 372 ≤ 372 KiB | PASS (151 B of room) |
| Precache entries 130 ≤ 132 | PASS |
| Precache size 4,346 ≤ 4,488 KiB | PASS |
| Boot closure size 1,189 ≤ 1,213 KiB | PASS |
| Boot closure chunk count 26 ≤ 29 | PASS, warning (well under) |
| Boot closure allowlist | PASS with a warning: `deviceCapability`, `genotypeParsing`, `primitives` are missing from the build, allowed only because 27 modules are hidden |
| Precache duplicates / missing files | PASS (none) |
| Data chunk `prompts-prose` ceiling | PASS (0 KiB precached) — see note below |
| `verify:hidden-omission` | PASS (15 hidden screens absent from dist and precache) |

## 5. Notes for the owner (recorded, not fixed)

1. **The keeper budget records a bigger build than the tree produces.** The file says 112 chunks, 641 edges, 132 precache entries and a 29-chunk boot set. This build has 110 / 619 / 130 / 26, because 27 modules are hidden in it. The gate tolerates that with warnings, so part of the "slack" in the table above is the hidden set, not headroom that a change may spend.
2. **The boot allowlist only passes because the hidden set is not empty.** `deviceCapability`, `genotypeParsing` and `primitives` are listed in `boot.chunks` but are not in this boot set. If the hidden set ever became empty, `verify:chunks` would fail on those three names rather than warn.
3. **`data prompts-prose 0 KiB`** — the prompt-prose chunk is not in this build's output. The gate derives its ceiling from `/prompts/**/*.md` (352 KiB) and passes at 0 KiB. Recorded as printed; not investigated.
4. **The dev preview was not built here.** The dev-preview raise (373 → 374 KiB) is reported from the file's reason field and git history only. The user's brief calls the two raises "for one fix"; the history has two commits and two causes (the save-failure line at 07:32, then F10-7 at 21:45), and the keeper was only raised in the second.
5. This branch changes one Markdown file only. No budget, ceiling, gate, deploy or workflow file was touched.

## 6. 2026-12-14 — the entry ceiling came back down to 372 KiB

Why: the F10-7 note said the import counting code could not leave the entry chunk. It could, and now
does. The platform import already awaits `src/domain/syncAndExports.ts` (the `domain-backups` chunk)
for `mergeWorkspaceSnapshots` above the write, so the receipt never waits on a new chunk load.
`countPlatformImportGained`, `countPlatformImportAddedRecords` and `describePlatformImportComplete`
moved there, which freed 849 B, and the two copies of the import conflict card became one
`describeImportConflictCard` in `src/domain/animalConflicts.ts`, which freed 402 B. The ceiling was
then set to the tightest number that passes, measured first.

| Item | On `e09c6fa82` (this page) | On `main` 2026-12-14, after the move |
| --- | --- | --- |
| Keeper entry-chunk ceiling | 373 KiB (381,952 B) | **372 KiB (380,928 B)** |
| Keeper entry chunk, measured | 381,716 B (372.77 KiB) | **380,777 B (371.85 KiB)** |
| Keeper entry-chunk slack | 236 B | **151 B** |
| Dev preview entry-chunk ceiling | 374 KiB (382,848 B) | **373 KiB (381,952 B)** |
| Dev preview entry chunk, measured | 382,455 B (373.49 KiB) | **381,574 B (372.63 KiB)**, 378 B left |

Re-measured with `npm ci`, `npm run build` (base `/`) and `npm run verify:chunks` for the keeper
direction, and `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`
then `npx tsx scripts/verify-chunk-graph.ts` for the dev preview. The rest of §1 was not re-taken:
the keeper build printed 110 chunks, 629 static edges, 130 precache entries / 4,380 KiB and boot 26
chunks / 1,189 KiB on that tree, so those cells moved slightly with `main` and every one still passes.
`docs/agent/state/BUDGET_DIRECTIONS.md` carries the same two caps, and
`docs/agent/state/entry-chunk-room-2026-12-14.md` is the state page of the job.
