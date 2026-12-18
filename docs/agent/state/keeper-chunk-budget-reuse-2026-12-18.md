SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — keeper chunk budget 114 failure was the dev-preview dist reused as keeper

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and base.** Urgent fix on fresh `main` `f250d58f8`, base `/` keeper build. The Merge Train
  quarantined queue branches with `keeper (base /): chunk count: 114 exceeds the 112 budget`.
- **Reproduced red-first.** With the train's own environment (`GITHUB_REPOSITORY=AskKim/A3-5`,
  `DEV_PAGES_REPO=AskKim/A3-5`), the train's two build steps fail the same way:
  `npm run verify:audit-budget -- --build` then
  `npm run verify:bundle-budget -- --reuse-keeper-dist` prints
  `reusing existing keeper (base /) dist/.` and then
  `keeper (base /): chunk count: 114 exceeds the 112 budget` (114 chunks, 670 edges, 134 precache
  entries / 4,947 KiB). The real keeper build (`npm run build`, base `/`, no `DEV_PAGES_REPO`) is
  **107 chunks**, 626 edges, 127 entries / 4,587 KiB, and passes the unchanged 112 ceiling.
- **Cause — no source chunk was added.** `verify:audit-budget -- --build` restores the "release"
  bundle with `npm run build` while inheriting the train's `DEV_PAGES_REPO`. That makes it a
  dev-preview build: the Admin cluster ships and the tree has **114 chunks**, and its
  `hidden-omitted.json` still says `auditBuild: false`. `verify:bundle-budget --reuse-keeper-dist`
  trusted that flag alone and reused the 114-chunk preview tree as the keeper tree, so the keeper
  ceiling (112) was compared with the preview count (114). The 114 is the preview's own count, under
  its 115 ceiling; main's keeper count is 107, not 114. No two chunks were added on main, so there
  were no bytes to remove and no split chunks to merge back.
- **Fix.** `verify-audit-budget` now builds its release half as the keeper build
  (`PEDIGREE_HIDDEN_AUDIT` and `DEV_PAGES_REPO` overridden to empty, since `runBuild` spreads
  `process.env` under `extraEnv`); the keeper release total is 3,601 KiB against the derived audit
  ceiling 5,713 KiB (3,601 + 2,112), still PASS. The hidden-omission manifest records `devPreview`,
  and `verify-bundle-budget` reuses a `dist/` only when `auditBuild: false` **and**
  `devPreview: false`. So a preview tree can never be reused as keeper again, and the train's keeper
  reuse works on the real 107-chunk keeper dist.
- **Budgets unchanged.** `scripts/chunk-budget.json` is untouched: keeper `chunkCount` stays 112
  and dev preview `chunkCount` stays 115, `largestChunkKiB` stays 372 for both keeper and dev
  preview, and no ceiling was raised or lowered.

## PART 2 — FOR AI / DEVELOPERS

**Red (before the fix, train environment).**

- `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run verify:audit-budget -- --build`
  — PASS; leaves a dev-preview release `dist/` with 114 chunks, 134 precache entries / 4,947 KiB,
  `hidden-omitted.json` `{ auditBuild: false }`.
- `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run verify:bundle-budget -- --reuse-keeper-dist`
  — FAIL: `reusing existing keeper (base /) dist/.`, `114 chunks, 670 static edges`,
  `keeper (base /): chunk count: 114 exceeds the 112 budget — biggest file: index-CNR5Zqju.js (372 KiB)`.

**Green (after the fix, same train environment).**

- `verify:audit-budget -- --build` — PASS; release half is keeper: 3,601 KiB total, 107-chunk keeper
  `dist/`, `hidden-omitted.json` `{ auditBuild: false, devPreview: false }`.
- `verify:bundle-budget -- --reuse-keeper-dist` — PASS: keeper reuses the 107-chunk release dist
  (107 chunks, 626 edges, 127 entries / 4,587 KiB, largest 371 KiB) against the unchanged 112
  ceiling; dev preview builds fresh (114 chunks, 670 edges, 134 entries / 4,953 KiB, largest
  372 KiB) against the unchanged 115 ceiling and passes.
- `npx vitest run src/domain/__tests__/bundleBudgetGate.test.ts` — 4/4 PASS, including the new
  `isReusableKeeperManifest` cases (keeper release true; dev preview, audit build, old manifest with
  no `devPreview`, and `null` false).

**Files changed.**

- `scripts/verify-audit-budget.ts` — release build env forces keeper (`PEDIGREE_HIDDEN_AUDIT: ''`,
  `DEV_PAGES_REPO: ''`); header records that the restored release build is keeper and safe to reuse.
- `scripts/vite-plugin-omit-hidden-screens.ts` — writes `devPreview` into
  `dist/hidden-omitted.json`.
- `scripts/verify-hidden-omission.ts` — `OmittedManifest` type carries optional `devPreview`.
- `scripts/verify-bundle-budget.ts` — new exported `isReusableKeeperManifest(manifest)` requires
  `auditBuild === false && devPreview === false`; `hasReusableKeeperDist()` uses it.
- `src/domain/__tests__/bundleBudgetGate.test.ts` — one new test with five manifest-reuse assertions.
- this state page, README rows, and the `bo` wire entry.
- generated `KNOWLEDGE_BASE.md` and `docs/agent/team/wire/INDEX.md`.

**Never touched.** `scripts/chunk-budget.json` (`chunkCount` 112 keeper / 115 dev preview unchanged),
`prompts/master_system_prompt.md`, the scorecard, deploy files, the keep-off list, `AskKim/Pedigree`.
