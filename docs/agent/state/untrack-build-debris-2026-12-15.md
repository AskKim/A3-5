SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: untrack TypeScript build cache, 2026-12-15

**Last-Edited Timestamp:** 2026-12-16
**Job:** UNTRACK-BUILD-DEBRIS-1
**Branch:** `chore/untrack-build-debris-2026-12-15`
**Base:** fresh `origin/main` at `1bb0c4b7d26dfc88f9cd8bfd20aea115c429c3aa` (2026-12-16)

## PART 1 — FOR HUMANS

### What was tracked and what changed

`tsconfig.tsbuildinfo` was tracked on `origin/main` (blob `90c5e3b0b3f6f738cf310dc6b71f3aba96929761`).
The TypeScript compiler writes it, not a person, and no tracked code or config reads it as a source.
The only non-doc references were the `merge=ours` line in `.gitattributes` and the regenerated-path
entry in `scripts/merge-integrity.json`; both are gate/config files and were left unchanged. All
other tracked mentions are docs and dated history prose.

- Added `tsconfig.tsbuildinfo` to `.gitignore` beside the build output entries (`build/`, `dist/`,
  `coverage/`), with a comment that it is a compiler cache and never a source.
- Removed it from git's index with `git rm --cached tsconfig.tsbuildinfo`; the file stays on disk,
  byte for byte unchanged (sha256 `5c77a937feeace22af760c565ca2e50661b3dddba45dec7c8c291c0c9b77716f`).
- No other generated cache is tracked. `build/`, `dist/`, `coverage/`, `*.log`, `node_modules/`,
  deploy output and other build output were already ignored. `scripts/fixtures/hidden-boot-eager/dist/`
  is a committed made-up test fixture, not a build cache, and stays.
- Build caches are not tracked: `tsconfig.tsbuildinfo` stays only as a local ignored file on disk, and
  nobody re-adds a build cache to git.

### Files touched

- `.gitignore`: added the `tsconfig.tsbuildinfo` entry beside build output.
- Index: `tsconfig.tsbuildinfo` removed with `git rm --cached`; the file on disk is unchanged.
- `docs/agent/team/MISC_BRIDGE.md`: the build-cache verdict now says it is untracked and ignored.
- `docs/agent/state/untrack-build-debris-2026-12-15.md`: this state page.
- `docs/README.md`, `docs/agent/README.md`: state page index rows.
- `docs/agent/team/LANDED.md`: the landing line.

No app code, keeper-visible behavior, gate, budget, ceiling or deploy file was changed. No wire
entry was signed.

### What waits

Nothing waits on the owner. The local cache file stays on disk; the owner may delete it later.

### Next exact step

Queue `chore/untrack-build-debris-2026-12-15` through the merge train, confirm the commit is an
ancestor of `origin/main`, and record the landed merge in the report.

## PART 2 — FOR AI / DEVELOPERS

- Base: fresh `origin/main` `1bb0c4b7d26dfc88f9cd8bfd20aea115c429c3aa`; branch
  `chore/untrack-build-debris-2026-12-15`.
- Tracked before: `tsconfig.tsbuildinfo` (`100644`, hash object `90c5e3b0...`). Removed from the
  index with `git rm --cached tsconfig.tsbuildinfo`; on-disk file kept, sha256 unchanged.
- Ignore: `.gitignore` line 9 `tsconfig.tsbuildinfo` beside `build/`, `dist/`, `coverage/`.
- No other tracked build cache found. Other cache-like paths in the tree are only the committed
  hidden-boot fixture assets under `scripts/fixtures/hidden-boot-eager/dist/assets/`, exempted on
  purpose in `.gitignore`.
- Stale reader name counts in the tracked tree after untrack (`git grep`):
  `evansPedigreeImporter` 10 occurrences in 8 files; `evans-importer` 33 occurrences in 19 files;
  `pedigreeImportRouting` 12 occurrences in 6 files. Every remaining hit is under `docs/` (docs and
  history prose); zero non-doc tracked hits; zero hits in `MODULES.md`, `KNOWLEDGE_BASE.md`,
  `EXTRACTION_INVENTORY.md` or `CHANGELOG.md`.
- Clean-state proof: `npm run clean` (removed `dist` and `server.js`) then `npm run build` exit 0 — Vite built 2772 modules, `dist/sw.js` 28.06 kB, precache 128 entries / 4378.61 KiB. `npm run verify:gates` PASS — every gate in this half is green (coverage floor not run by this command); `npm run audit:docs -- --check` PASS — 3959 files scanned, 69 READMEs, 0 findings; `npm run verify:agent-doc-links` PASS — 1958 Markdown links across 352 files resolve, 216 fragments match; `npm run check:doc-claims` PASS — 1226 sources read; `git diff --check` clean. The on-disk `tsconfig.tsbuildinfo` kept the same sha256 and mtime through every command; no gate wrote or needed it.
