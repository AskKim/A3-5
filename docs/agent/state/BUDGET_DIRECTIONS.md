# Which build a bundle number came from

## PART 1 — FOR HUMANS

Two chats quoted "boot" as 1,213 and 1,214 KiB and both were right, because they measured different
builds. The same thing happened to the biggest chunk: a local build said 372 KiB and failed its 371 KiB
ceiling, the Merge Train said 372 KiB and passed its 372 KiB ceiling. Neither was lying. The local build
is the **keeper** build; the train builds the **dev preview**, which carries the Admin cluster.

**2026-12-19 — owner ruling:** Kim decided on 2026-12-19 to keep the keeper-direction build in the Merge Train and CI and to change no keeper ceiling; K2 in `workorder-keeper-budget-direction` is `[DONE]` and that finished plan file is deleted.

**2026-12-14 — both entry ceilings were lowered.** The
keeper `largestChunkKiB` went 374 → **372** and `devPreview.largestChunkKiB` 374 → **373**, paid for
by moving the platform import path out of the entry chunk: the counting and the import receipt
wording (`countPlatformImportGained`, `countPlatformImportAddedRecords`,
`describePlatformImportComplete`) left `src/hooks/workspaceStore/useBackupFileTransfers.ts` for
`src/domain/syncAndExports.ts` — the `domain-backups` chunk the import already awaits for
`mergeWorkspaceSnapshots` — which freed 849 B, and the two copies of the import conflict card became
one `describeImportConflictCard` in `src/domain/animalConflicts.ts`, which freed 402 B. Keeper entry
380,777 B = 371.85 KiB against 372, dev preview entry 381,574 B = 372.63 KiB against 373. The pair of
numbers in the paragraph above is the 2026-12-14 history that gave this page its point, not today's
cap: read the table for the cap.

What the train does, in its own lines:

- `scripts/merge-train.ts` — `{ label: 'verify:bundle-budget', cmd: 'npm', args: ['run', 'verify:bundle-budget'] }`. So yes, the train runs a ceiling check.
- `scripts/verify-bundle-budget.ts` — `budgetDirections()`: two builds, both measured before the merge is pushed. The dev preview is `npx vite build --base /<repo>/` with `DEV_PAGES_REPO` naming this repo (the identity `.github/workflows/land-queue.yml` passes); the keeper is `npx vite build --base /` with `DEV_PAGES_REPO` removed from the child environment.
- `scripts/chunk-budget.json` — `devPreview.*` is the number the preview build is compared against; the top-level numbers are the keeper's.

The keeper direction used to be measured only by CI, after the merge, so a keeper regression landed
green and was found on the next run. Both directions are measured now — by this step before the push,
and by the `build-size` job in CI, which runs beside the cheap gates rather than behind them — and
each failure line names its direction, so a quarantine reason cannot be read against the wrong block.

## PART 2 — FOR AI / DEVELOPERS

Quote a size with three things: direction (keeper or dev preview), base path (`/` or `/<repo>/`), and
the command that measured it. Without all three the number cannot be compared with a ceiling, because
`scripts/chunk-budget.json` holds two direction sets of numbers (the top-level keeper keys and the
`devPreview` block), plus separate `boot` and `auditBuild` blocks.

**2026-12-17 — the table below is the current reading.** Keeper entry 378,628 B = 369.75 KiB and
dev preview entry 379,674 B = 370.78 KiB, measured on fresh `origin/main` `f3c96f2d4` with
`npm run verify:chunks` and `npm run verify:bundle-budget`.

| Build | Direction | Base | Env | Chunks | Largest | Ceiling used | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `npm run build` then `verify:chunks` | keeper | `/` | none | 108 | 378,628 B = 369.75 KiB | 372 (`largestChunkKiB`) | PASS |
| `verify:bundle-budget`, first build | dev preview | `/A3-5/` | `GITHUB_REPOSITORY`, `DEV_PAGES_REPO` | 115 | 379,674 B = 370.78 KiB | 373 (`devPreview.largestChunkKiB`) | PASS |
| `verify:bundle-budget`, second build | keeper | `/` | `GITHUB_REPOSITORY`, no `DEV_PAGES_REPO` | 108 | 378,628 B = 369.75 KiB | 372 (`largestChunkKiB`) | PASS |

The two rows `verify:bundle-budget` prints are the two directions the Merge Train measures on the
tree about to land. The table is the 2026-12-17 reading; its counts move with the tree, and the
ceilings do not — and since 2026-12-14 they are 372 (keeper) and 373 (dev preview), so the same
381 KiB that passes the preview would fail the keeper build. Do not "fix" a keeper failure by
re-recording a dev-preview number, and do not compare a keeper measurement with `devPreview.*`.
