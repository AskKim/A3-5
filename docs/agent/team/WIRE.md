# A3-5 — The wire

## PART 1 — FOR HUMANS

This file holds the short notes a teammate needs before repeating work someone already tried. Each
entry says what was measured and what not to try again. Newest first.

## PART 2 — FOR AI / DEVELOPERS

One entry per dead end or measured fact that another chat would otherwise pay for again. Keep the
three lines: what was measured, the commit, and `Do not repeat:`. A row here never replaces a plan
row or a decision; it only stops a repeat.

### 2026-12-13 — the install check counts the injected list, not what the worker installs

- Measured: the import summary card costs 2,947 B of precache. The keeper build at base `/` reads 132 entries / 4,403 KiB against its 4,488 KiB ceiling (4,400 KiB before the card); the dev preview at base `/A3-5/` with `GITHUB_REPOSITORY` and `DEV_PAGES_REPO` set reads 133 entries / 4,407 KiB against its 4,439 KiB ceiling. So the card fits both directions and no ceiling, count or exclusion moved. Seen on screen at 390 and 1280 px: `Imported 2 records: 2 animals.` / `They are saved in Willow Creek Rabbitry on this device — open Herd to see them.` / `Skipped 1 unreadable row, 2 duplicate ids.`, no clipping and no sideways scroll.
- Commit: `7923f44ff`.
- Do not repeat: excluding a file from the precache by filtering `self.__WB_MANIFEST` in `src/sw.ts` shows no gain in `verify:chunks`. The check reads the injected manifest literal in `dist/sw.js`, and a worker-side filter runs after that, so the measured entries and KiB stay the same. Only `injectManifest.globIgnores` in `vite.config.ts` moves that number; a runtime filter just weakens an offline first use for nothing. `sample-tools` was tried this way (52.1 KiB) and reverted unlanded.
